from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import Optional
from datetime import date, time, timedelta
from app.db.database import get_db
from app.models.models import Appointment, Patient, Doctor, User, AppointmentStatus
from app.core.security import get_current_user

router = APIRouter(prefix="/appointments", tags=["appointments"])


class AppointmentCreate(BaseModel):
    patient_id: int
    doctor_id: int
    appointment_date: date
    appointment_time: str  # "HH:MM"
    type: str = "consultation"
    chief_complaint: Optional[str] = None
    notes: Optional[str] = None
    is_walk_in: bool = False
    duration_minutes: int = 15


class StatusUpdate(BaseModel):
    status: AppointmentStatus
    cancelled_reason: Optional[str] = None


def appt_to_dict(a: Appointment) -> dict:
    return {
        "id": a.id,
        "patient_id": a.patient_id,
        "patient_name": a.patient.name if a.patient else "",
        "patient_phone": a.patient.phone if a.patient else "",
        "patient_pid": a.patient.patient_id if a.patient else "",
        "doctor_id": a.doctor_id,
        "doctor_name": a.doctor.user.name if a.doctor and a.doctor.user else "",
        "doctor_specialization": a.doctor.specialization if a.doctor else "",
        "appointment_date": a.appointment_date.isoformat(),
        "appointment_time": a.appointment_time.strftime("%H:%M") if a.appointment_time else "",
        "duration_minutes": a.duration_minutes,
        "status": a.status,
        "type": a.type,
        "token_number": a.token_number,
        "chief_complaint": a.chief_complaint,
        "notes": a.notes,
        "is_walk_in": a.is_walk_in,
        "follow_up_date": a.follow_up_date.isoformat() if a.follow_up_date else None,
        "created_at": a.created_at.isoformat() if a.created_at else None
    }


@router.get("/")
def list_appointments(
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    doctor_id: Optional[int] = None,
    status: Optional[str] = None,
    skip: int = 0, limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cid = current_user.clinic_id
    q = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(Doctor.user)
    ).filter(Appointment.clinic_id == cid)

    if date_from:
        q = q.filter(Appointment.appointment_date >= date_from)
    if date_to:
        q = q.filter(Appointment.appointment_date <= date_to)
    if doctor_id:
        q = q.filter(Appointment.doctor_id == doctor_id)
    if status:
        q = q.filter(Appointment.status == status)

    total = q.count()
    appts = q.order_by(Appointment.appointment_date.desc(), Appointment.appointment_time).offset(skip).limit(limit).all()
    return {"total": total, "appointments": [appt_to_dict(a) for a in appts]}


@router.get("/today")
def today_appointments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    today = date.today()
    appts = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(Doctor.user)
    ).filter(
        Appointment.clinic_id == cid,
        Appointment.appointment_date == today
    ).order_by(Appointment.appointment_time).all()
    return [appt_to_dict(a) for a in appts]


@router.get("/calendar")
def calendar_view(
    year: int, month: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    from calendar import monthrange
    cid = current_user.clinic_id
    start = date(year, month, 1)
    _, last_day = monthrange(year, month)
    end = date(year, month, last_day)

    appts = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(Doctor.user)
    ).filter(
        Appointment.clinic_id == cid,
        Appointment.appointment_date >= start,
        Appointment.appointment_date <= end
    ).all()

    calendar_data = {}
    for a in appts:
        d = a.appointment_date.isoformat()
        if d not in calendar_data:
            calendar_data[d] = {"count": 0, "appointments": []}
        calendar_data[d]["count"] += 1
        calendar_data[d]["appointments"].append(appt_to_dict(a))
    return calendar_data


@router.post("/", status_code=201)
def create_appointment(data: AppointmentCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    h, m = map(int, data.appointment_time.split(":"))
    appt_time = time(h, m)

    # Token number for today
    token = None
    if data.appointment_date == date.today():
        last = db.query(Appointment).filter(
            Appointment.clinic_id == cid,
            Appointment.appointment_date == data.appointment_date
        ).count()
        token = last + 1

    appt = Appointment(
        clinic_id=cid,
        patient_id=data.patient_id,
        doctor_id=data.doctor_id,
        appointment_date=data.appointment_date,
        appointment_time=appt_time,
        type=data.type,
        chief_complaint=data.chief_complaint,
        notes=data.notes,
        is_walk_in=data.is_walk_in,
        duration_minutes=data.duration_minutes,
        token_number=token
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)

    # Reload with relationships
    appt = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(Doctor.user)
    ).filter(Appointment.id == appt.id).first()
    return appt_to_dict(appt)


@router.patch("/{appt_id}/status")
def update_status(appt_id: int, data: StatusUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    appt = db.query(Appointment).filter(Appointment.id == appt_id, Appointment.clinic_id == current_user.clinic_id).first()
    if not appt:
        raise HTTPException(404, "Appointment not found")
    appt.status = data.status
    if data.cancelled_reason:
        appt.cancelled_reason = data.cancelled_reason
    db.commit()
    db.refresh(appt)
    appt = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(Doctor.user)
    ).filter(Appointment.id == appt_id).first()
    return appt_to_dict(appt)


@router.get("/{appt_id}")
def get_appointment(appt_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    appt = db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(Doctor.user)
    ).filter(Appointment.id == appt_id, Appointment.clinic_id == current_user.clinic_id).first()
    if not appt:
        raise HTTPException(404, "Appointment not found")
    return appt_to_dict(appt)
