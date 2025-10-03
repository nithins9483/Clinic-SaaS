from fastapi import APIRouter, HTTPException, Depends, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app.db.database import get_db
from app.models.models import User, Clinic, UserRole, SubscriptionPlan
from app.core.security import hash_password, verify_password, create_access_token, get_current_user, get_initials
from datetime import datetime, timedelta

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterClinicRequest(BaseModel):
    clinic_name: str
    clinic_type: str = "general"
    owner_name: str
    email: str
    password: str
    phone: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str


def user_to_dict(user: User) -> dict:
    return {
        "id": user.id, "name": user.name, "email": user.email,
        "phone": user.phone, "role": user.role,
        "avatar_initials": user.avatar_initials,
        "clinic_id": user.clinic_id,
        "created_at": user.created_at.isoformat() if user.created_at else None
    }


def clinic_to_dict(clinic: Clinic) -> dict:
    return {
        "id": clinic.id, "name": clinic.name, "slug": clinic.slug,
        "type": clinic.type, "phone": clinic.phone, "email": clinic.email,
        "city": clinic.city, "subscription_plan": clinic.subscription_plan,
        "subscription_expires": clinic.subscription_expires.isoformat() if clinic.subscription_expires else None,
        "settings": clinic.settings or {}
    }


@router.post("/register-clinic", status_code=status.HTTP_201_CREATED)
def register_clinic(data: RegisterClinicRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "Email already registered")

    slug = data.clinic_name.lower().replace(" ", "-")[:50]
    base_slug = slug
    counter = 1
    while db.query(Clinic).filter(Clinic.slug == slug).first():
        slug = f"{base_slug}-{counter}"
        counter += 1

    clinic = Clinic(
        name=data.clinic_name, slug=slug, type=data.clinic_type,
        email=data.email,
        subscription_plan=SubscriptionPlan.TRIAL,
        subscription_expires=datetime.now() + timedelta(days=14),
        settings={"currency": "INR", "timezone": "Asia/Kolkata", "tax_rate": 0}
    )
    db.add(clinic)
    db.flush()

    owner = User(
        clinic_id=clinic.id, name=data.owner_name, email=data.email,
        phone=data.phone, hashed_password=hash_password(data.password),
        role=UserRole.CLINIC_OWNER, avatar_initials=get_initials(data.owner_name)
    )
    db.add(owner)
    db.commit()
    db.refresh(owner)

    token = create_access_token({"sub": owner.email, "clinic_id": clinic.id, "role": owner.role})
    return {"access_token": token, "token_type": "bearer",
            "user": user_to_dict(owner), "clinic": clinic_to_dict(clinic)}


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email, User.is_active == True).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(401, "Invalid credentials")
    clinic = db.query(Clinic).filter(Clinic.id == user.clinic_id).first() if user.clinic_id else None
    token = create_access_token({"sub": user.email, "clinic_id": user.clinic_id, "role": user.role})
    return {"access_token": token, "token_type": "bearer",
            "user": user_to_dict(user),
            "clinic": clinic_to_dict(clinic) if clinic else None}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    clinic = db.query(Clinic).filter(Clinic.id == current_user.clinic_id).first() if current_user.clinic_id else None
    return {"user": user_to_dict(current_user), "clinic": clinic_to_dict(clinic) if clinic else None}
