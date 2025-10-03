from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import date, timedelta
from typing import Optional
from app.db.database import get_db
from app.models.models import (
    Appointment, Patient, Invoice, Doctor, User,
    AppointmentStatus, PaymentStatus
)
from app.core.security import get_current_user

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/revenue")
def revenue_report(
    period: str = "monthly",  # daily, weekly, monthly
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cid = current_user.clinic_id
    today = date.today()

    if not date_from:
        date_from = today - timedelta(days=30 if period == "monthly" else 7)
    if not date_to:
        date_to = today

    # Daily revenue in range
    delta = (date_to - date_from).days + 1
    revenue_data = []
    for i in range(delta):
        d = date_from + timedelta(days=i)
        billed = db.query(func.sum(Invoice.total)).filter(
            Invoice.clinic_id == cid, Invoice.invoice_date == d
        ).scalar() or 0
        collected = db.query(func.sum(Invoice.amount_paid)).filter(
            Invoice.clinic_id == cid, Invoice.invoice_date == d
        ).scalar() or 0
        revenue_data.append({"date": d.strftime("%d %b"), "billed": round(billed, 2), "collected": round(collected, 2)})

    total_billed = sum(r["billed"] for r in revenue_data)
    total_collected = sum(r["collected"] for r in revenue_data)

    return {
        "period": period, "date_from": date_from.isoformat(), "date_to": date_to.isoformat(),
        "total_billed": round(total_billed, 2),
        "total_collected": round(total_collected, 2),
        "total_pending": round(total_billed - total_collected, 2),
        "data": revenue_data
    }


@router.get("/appointments")
def appointment_report(
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cid = current_user.clinic_id
    today = date.today()
    if not date_from:
        date_from = today - timedelta(days=30)
    if not date_to:
        date_to = today

    appts = db.query(Appointment).filter(
        Appointment.clinic_id == cid,
        Appointment.appointment_date >= date_from,
        Appointment.appointment_date <= date_to
    ).all()

    status_counts = {}
    for a in appts:
        status_counts[a.status] = status_counts.get(a.status, 0) + 1

    total = len(appts)
    completed = status_counts.get(AppointmentStatus.COMPLETED, 0)
    cancelled = status_counts.get(AppointmentStatus.CANCELLED, 0)
    no_show = status_counts.get(AppointmentStatus.NO_SHOW, 0)

    return {
        "total": total,
        "completed": completed,
        "cancelled": cancelled,
        "no_show": no_show,
        "completion_rate": round(completed / total * 100, 1) if total else 0,
        "cancellation_rate": round(cancelled / total * 100, 1) if total else 0,
        "no_show_rate": round(no_show / total * 100, 1) if total else 0,
        "by_status": status_counts
    }


@router.get("/patients")
def patient_report(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cid = current_user.clinic_id
    today = date.today()
    this_month_start = today.replace(day=1)
    last_month_start = (this_month_start - timedelta(days=1)).replace(day=1)

    total = db.query(func.count(Patient.id)).filter(Patient.clinic_id == cid).scalar()
    new_this_month = db.query(func.count(Patient.id)).filter(
        Patient.clinic_id == cid,
        Patient.created_at >= this_month_start
    ).scalar()
    new_last_month = db.query(func.count(Patient.id)).filter(
        Patient.clinic_id == cid,
        Patient.created_at >= last_month_start,
        Patient.created_at < this_month_start
    ).scalar()

    repeat_patients = db.query(func.count(Patient.id)).filter(
        Patient.clinic_id == cid,
        Patient.total_visits > 1
    ).scalar()

    return {
        "total_patients": total,
        "new_this_month": new_this_month,
        "new_last_month": new_last_month,
        "repeat_patients": repeat_patients,
        "new_patient_rate": round(new_this_month / total * 100, 1) if total else 0,
        "repeat_rate": round(repeat_patients / total * 100, 1) if total else 0,
    }


@router.get("/outstanding")
def outstanding_report(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    from sqlalchemy.orm import joinedload
    cid = current_user.clinic_id
    pending = db.query(Invoice).options(joinedload(Invoice.patient)).filter(
        Invoice.clinic_id == cid,
        Invoice.payment_status.in_([PaymentStatus.PENDING, PaymentStatus.PARTIAL])
    ).order_by(Invoice.invoice_date.asc()).all()

    total_outstanding = sum(i.balance for i in pending)
    return {
        "total_outstanding": round(total_outstanding, 2),
        "count": len(pending),
        "invoices": [{
            "id": i.id,
            "invoice_number": i.invoice_number,
            "patient_name": i.patient.name if i.patient else "",
            "invoice_date": i.invoice_date.isoformat() if i.invoice_date else None,
            "total": i.total,
            "amount_paid": i.amount_paid,
            "balance": i.balance,
            "status": i.payment_status
        } for i in pending]
    }
