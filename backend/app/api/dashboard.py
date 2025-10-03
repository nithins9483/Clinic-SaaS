from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, and_
from datetime import date, timedelta
from app.db.database import get_db
from app.models.models import (
    Appointment, Patient, Invoice, User, Doctor, StaffAttendance,
    AppointmentStatus, PaymentStatus, AttendanceStatus
)
from app.core.security import get_current_user

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats")
def get_stats(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    today = date.today()

    # Today's appointments
    today_appts = db.query(Appointment).filter(
        Appointment.clinic_id == cid,
        Appointment.appointment_date == today
    ).all()

    waiting = sum(1 for a in today_appts if a.status in [
        AppointmentStatus.CHECKED_IN, AppointmentStatus.CONFIRMED, AppointmentStatus.SCHEDULED
    ])
    completed_today = sum(1 for a in today_appts if a.status == AppointmentStatus.COMPLETED)
    in_progress = sum(1 for a in today_appts if a.status == AppointmentStatus.IN_PROGRESS)

    # Revenue today
    today_invoices = db.query(Invoice).filter(
        Invoice.clinic_id == cid,
        Invoice.invoice_date == today
    ).all()
    revenue_today = sum(i.amount_paid for i in today_invoices)
    pending_payments = db.query(func.sum(Invoice.balance)).filter(
        Invoice.clinic_id == cid,
        Invoice.payment_status != PaymentStatus.PAID
    ).scalar() or 0

    # Total patients
    total_patients = db.query(func.count(Patient.id)).filter(Patient.clinic_id == cid).scalar()
    new_patients_month = db.query(func.count(Patient.id)).filter(
        Patient.clinic_id == cid,
        Patient.created_at >= date.today().replace(day=1)
    ).scalar()

    # Follow-ups due today
    follow_ups = db.query(Appointment).filter(
        Appointment.clinic_id == cid,
        Appointment.follow_up_date == today
    ).count()

    # No-shows today
    no_shows = sum(1 for a in today_appts if a.status == AppointmentStatus.NO_SHOW)

    # Staff present
    staff_present = db.query(StaffAttendance).filter(
        StaffAttendance.clinic_id == cid,
        StaffAttendance.date == today,
        StaffAttendance.status == AttendanceStatus.PRESENT
    ).count()

    # Last 7 days revenue chart
    revenue_chart = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        amt = db.query(func.sum(Invoice.amount_paid)).filter(
            Invoice.clinic_id == cid,
            Invoice.invoice_date == d
        ).scalar() or 0
        revenue_chart.append({"date": d.strftime("%d %b"), "revenue": round(amt, 2)})

    # Today's appointment list
    appt_list = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(Doctor.user)
    ).filter(
        Appointment.clinic_id == cid,
        Appointment.appointment_date == today
    ).order_by(Appointment.appointment_time).limit(10).all()

    appt_data = []
    for a in appt_list:
        appt_data.append({
            "id": a.id,
            "patient_name": a.patient.name if a.patient else "",
            "patient_id": a.patient.patient_id if a.patient else "",
            "doctor_name": a.doctor.user.name if a.doctor and a.doctor.user else "",
            "time": a.appointment_time.strftime("%I:%M %p") if a.appointment_time else "",
            "status": a.status,
            "token": a.token_number,
            "type": a.type,
            "chief_complaint": a.chief_complaint or ""
        })

    return {
        "today_appointments": len(today_appts),
        "patients_waiting": waiting,
        "in_progress": in_progress,
        "completed_today": completed_today,
        "no_shows": no_shows,
        "revenue_today": round(revenue_today, 2),
        "pending_payments": round(pending_payments, 2),
        "follow_ups_due": follow_ups,
        "total_patients": total_patients,
        "new_patients_month": new_patients_month,
        "staff_present": staff_present,
        "revenue_chart": revenue_chart,
        "today_appointments_list": appt_data
    }
