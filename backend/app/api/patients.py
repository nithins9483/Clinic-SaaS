from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, func
from pydantic import BaseModel
from typing import Optional
from datetime import date
from app.db.database import get_db
from app.models.models import Patient, Appointment, Invoice, MedicalRecord, User, Gender
from app.core.security import get_current_user

router = APIRouter(prefix="/patients", tags=["patients"])


class PatientCreate(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    dob: Optional[date] = None
    age: Optional[int] = None
    gender: Optional[Gender] = None
    blood_group: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    notes: Optional[str] = None


def patient_to_dict(p: Patient) -> dict:
    return {
        "id": p.id, "patient_id": p.patient_id, "name": p.name,
        "phone": p.phone, "email": p.email,
        "dob": p.dob.isoformat() if p.dob else None,
        "age": p.age, "gender": p.gender, "blood_group": p.blood_group,
        "address": p.address, "city": p.city,
        "emergency_contact_name": p.emergency_contact_name,
        "emergency_contact_phone": p.emergency_contact_phone,
        "allergies": p.allergies, "chronic_conditions": p.chronic_conditions,
        "notes": p.notes, "total_visits": p.total_visits,
        "last_visit": p.last_visit.isoformat() if p.last_visit else None,
        "is_active": p.is_active,
        "created_at": p.created_at.isoformat() if p.created_at else None
    }


@router.get("/")
def list_patients(
    q: Optional[str] = Query(None),
    skip: int = 0, limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cid = current_user.clinic_id
    query = db.query(Patient).filter(Patient.clinic_id == cid, Patient.is_active == True)
    if q:
        query = query.filter(or_(
            Patient.name.ilike(f"%{q}%"),
            Patient.phone.ilike(f"%{q}%"),
            Patient.patient_id.ilike(f"%{q}%"),
            Patient.email.ilike(f"%{q}%")
        ))
    total = query.count()
    patients = query.order_by(Patient.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "patients": [patient_to_dict(p) for p in patients]}


@router.post("/", status_code=201)
def create_patient(data: PatientCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    count = db.query(func.count(Patient.id)).filter(Patient.clinic_id == cid).scalar() + 1
    clinic_prefix = "PAT"
    p = Patient(
        clinic_id=cid, patient_id=f"{clinic_prefix}-{count:04d}",
        **data.model_dump()
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return patient_to_dict(p)


@router.get("/{patient_id}")
def get_patient(patient_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(Patient).filter(Patient.id == patient_id, Patient.clinic_id == current_user.clinic_id).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    return patient_to_dict(p)


@router.put("/{patient_id}")
def update_patient(patient_id: int, data: PatientCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(Patient).filter(Patient.id == patient_id, Patient.clinic_id == current_user.clinic_id).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return patient_to_dict(p)


@router.get("/{patient_id}/history")
def patient_history(patient_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(Patient).filter(Patient.id == patient_id, Patient.clinic_id == current_user.clinic_id).first()
    if not p:
        raise HTTPException(404, "Patient not found")
    appts = db.query(Appointment).options(
        joinedload(Appointment.doctor)
    ).filter(Appointment.patient_id == patient_id).order_by(Appointment.appointment_date.desc()).limit(20).all()
    return {
        "patient": patient_to_dict(p),
        "visits": [{
            "id": a.id, "date": a.appointment_date.isoformat(),
            "time": a.appointment_time.strftime("%I:%M %p"),
            "doctor": a.doctor.user.name if a.doctor and a.doctor.user else "",
            "status": a.status, "type": a.type,
            "chief_complaint": a.chief_complaint
        } for a in appts]
    }
