from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from app.db.database import get_db
from app.models.models import MedicalRecord, Prescription, Appointment, Patient, User
from app.core.security import get_current_user

router = APIRouter(prefix="/emr", tags=["emr"])


class PrescriptionIn(BaseModel):
    medicine_name: str
    dosage: str
    frequency: str
    duration: str
    instructions: Optional[str] = None


class EMRCreate(BaseModel):
    appointment_id: int
    symptoms: Optional[str] = None
    diagnosis: Optional[str] = None
    treatment_notes: Optional[str] = None
    follow_up_date: Optional[date] = None
    follow_up_notes: Optional[str] = None
    vital_bp: Optional[str] = None
    vital_pulse: Optional[int] = None
    vital_temp: Optional[float] = None
    vital_weight: Optional[float] = None
    vital_height: Optional[float] = None
    prescriptions: List[PrescriptionIn] = []


def emr_to_dict(r: MedicalRecord) -> dict:
    return {
        "id": r.id,
        "appointment_id": r.appointment_id,
        "patient_id": r.patient_id,
        "visit_date": r.visit_date.isoformat() if r.visit_date else None,
        "symptoms": r.symptoms,
        "diagnosis": r.diagnosis,
        "treatment_notes": r.treatment_notes,
        "follow_up_date": r.follow_up_date.isoformat() if r.follow_up_date else None,
        "follow_up_notes": r.follow_up_notes,
        "vitals": {
            "bp": r.vital_bp,
            "pulse": r.vital_pulse,
            "temp": r.vital_temp,
            "weight": r.vital_weight,
            "height": r.vital_height,
        },
        "prescriptions": [
            {"medicine_name": p.medicine_name, "dosage": p.dosage,
             "frequency": p.frequency, "duration": p.duration,
             "instructions": p.instructions}
            for p in (r.prescriptions or [])
        ],
        "created_at": r.created_at.isoformat() if r.created_at else None
    }


@router.post("/", status_code=201)
def create_emr(data: EMRCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    appt = db.query(Appointment).filter(
        Appointment.id == data.appointment_id,
        Appointment.clinic_id == current_user.clinic_id
    ).first()
    if not appt:
        raise HTTPException(404, "Appointment not found")

    existing = db.query(MedicalRecord).filter(MedicalRecord.appointment_id == data.appointment_id).first()
    if existing:
        for k, v in data.model_dump(exclude={"prescriptions"}, exclude_unset=True).items():
            setattr(existing, k, v)
        db.query(Prescription).filter(Prescription.medical_record_id == existing.id).delete()
        for presc in data.prescriptions:
            db.add(Prescription(medical_record_id=existing.id, **presc.model_dump()))
        db.commit()
        db.refresh(existing)
        rec = db.query(MedicalRecord).options(joinedload(MedicalRecord.prescriptions)).filter(MedicalRecord.id == existing.id).first()
        return emr_to_dict(rec)

    rec = MedicalRecord(
        appointment_id=data.appointment_id,
        patient_id=appt.patient_id,
        doctor_id=appt.doctor_id,
        clinic_id=current_user.clinic_id,
        visit_date=appt.appointment_date,
        symptoms=data.symptoms,
        diagnosis=data.diagnosis,
        treatment_notes=data.treatment_notes,
        follow_up_date=data.follow_up_date,
        follow_up_notes=data.follow_up_notes,
        vital_bp=data.vital_bp,
        vital_pulse=data.vital_pulse,
        vital_temp=data.vital_temp,
        vital_weight=data.vital_weight,
        vital_height=data.vital_height,
    )
    db.add(rec)
    db.flush()
    for presc in data.prescriptions:
        db.add(Prescription(medical_record_id=rec.id, **presc.model_dump()))

    # Update appointment follow-up
    if data.follow_up_date:
        appt.follow_up_date = data.follow_up_date

    db.commit()
    db.refresh(rec)
    rec = db.query(MedicalRecord).options(joinedload(MedicalRecord.prescriptions)).filter(MedicalRecord.id == rec.id).first()
    return emr_to_dict(rec)


@router.get("/appointment/{appt_id}")
def get_emr_by_appointment(appt_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rec = db.query(MedicalRecord).options(joinedload(MedicalRecord.prescriptions)).filter(
        MedicalRecord.appointment_id == appt_id,
        MedicalRecord.clinic_id == current_user.clinic_id
    ).first()
    if not rec:
        raise HTTPException(404, "No EMR found for this appointment")
    return emr_to_dict(rec)


@router.get("/patient/{patient_id}")
def get_patient_emr(patient_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    records = db.query(MedicalRecord).options(joinedload(MedicalRecord.prescriptions)).filter(
        MedicalRecord.patient_id == patient_id,
        MedicalRecord.clinic_id == current_user.clinic_id
    ).order_by(MedicalRecord.visit_date.desc()).all()
    return [emr_to_dict(r) for r in records]
