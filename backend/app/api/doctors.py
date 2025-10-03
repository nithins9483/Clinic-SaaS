from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import Optional, List
from app.db.database import get_db
from app.models.models import Doctor, User, UserRole, DoctorSchedule
from app.core.security import get_current_user, hash_password, get_initials

router = APIRouter(prefix="/doctors", tags=["doctors"])


class DoctorCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    password: str = "doctor123"
    specialization: str
    qualification: Optional[str] = None
    registration_number: Optional[str] = None
    experience_years: int = 0
    consultation_fee: float = 0
    follow_up_fee: float = 0
    bio: Optional[str] = None
    slot_duration: int = 15


def doctor_to_dict(d: Doctor) -> dict:
    return {
        "id": d.id,
        "user_id": d.user_id,
        "name": d.user.name if d.user else "",
        "email": d.user.email if d.user else "",
        "phone": d.user.phone if d.user else "",
        "avatar_initials": d.user.avatar_initials if d.user else "",
        "specialization": d.specialization,
        "qualification": d.qualification,
        "registration_number": d.registration_number,
        "experience_years": d.experience_years,
        "consultation_fee": d.consultation_fee,
        "follow_up_fee": d.follow_up_fee,
        "bio": d.bio,
        "available_days": d.available_days or [],
        "slot_duration": d.slot_duration,
        "is_available": d.is_available,
    }


@router.get("/")
def list_doctors(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    doctors = db.query(Doctor).options(joinedload(Doctor.user)).filter(
        Doctor.clinic_id == current_user.clinic_id
    ).all()
    return [doctor_to_dict(d) for d in doctors]


@router.post("/", status_code=201)
def create_doctor(data: DoctorCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "Email already in use")

    user = User(
        clinic_id=cid, name=data.name, email=data.email, phone=data.phone,
        hashed_password=hash_password(data.password),
        role=UserRole.DOCTOR, avatar_initials=get_initials(data.name)
    )
    db.add(user)
    db.flush()

    doc = Doctor(
        user_id=user.id, clinic_id=cid,
        specialization=data.specialization,
        qualification=data.qualification,
        registration_number=data.registration_number,
        experience_years=data.experience_years,
        consultation_fee=data.consultation_fee,
        follow_up_fee=data.follow_up_fee,
        bio=data.bio,
        slot_duration=data.slot_duration,
        available_days=["mon","tue","wed","thu","fri"]
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    doc = db.query(Doctor).options(joinedload(Doctor.user)).filter(Doctor.id == doc.id).first()
    return doctor_to_dict(doc)


@router.get("/{doctor_id}")
def get_doctor(doctor_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    doc = db.query(Doctor).options(joinedload(Doctor.user)).filter(
        Doctor.id == doctor_id, Doctor.clinic_id == current_user.clinic_id
    ).first()
    if not doc:
        raise HTTPException(404, "Doctor not found")
    return doctor_to_dict(doc)
