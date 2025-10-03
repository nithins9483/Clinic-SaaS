from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime, Float, Text,
    ForeignKey, Enum, Date, Time, JSON
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.db.database import Base


# ─── Enums ────────────────────────────────────────────────────────────────────

class UserRole(str, enum.Enum):
    SUPER_ADMIN = "super_admin"
    CLINIC_OWNER = "clinic_owner"
    DOCTOR = "doctor"
    RECEPTIONIST = "receptionist"
    ACCOUNTANT = "accountant"
    NURSE = "nurse"

class ClinicType(str, enum.Enum):
    GENERAL = "general"
    DENTAL = "dental"
    SKIN = "skin"
    PHYSIO = "physio"
    AYURVEDA = "ayurveda"
    MULTI = "multi"

class AppointmentStatus(str, enum.Enum):
    SCHEDULED = "scheduled"
    CONFIRMED = "confirmed"
    CHECKED_IN = "checked_in"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"
    RESCHEDULED = "rescheduled"

class PaymentStatus(str, enum.Enum):
    PENDING = "pending"
    PARTIAL = "partial"
    PAID = "paid"
    REFUNDED = "refunded"
    WAIVED = "waived"

class PaymentMethod(str, enum.Enum):
    CASH = "cash"
    CARD = "card"
    UPI = "upi"
    BANK = "bank"
    INSURANCE = "insurance"

class SubscriptionPlan(str, enum.Enum):
    TRIAL = "trial"
    BASIC = "basic"
    PRO = "pro"
    MULTI_BRANCH = "multi_branch"

class Gender(str, enum.Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"

class AttendanceStatus(str, enum.Enum):
    PRESENT = "present"
    ABSENT = "absent"
    HALF_DAY = "half_day"
    LEAVE = "leave"


# ─── Clinic (Tenant) ──────────────────────────────────────────────────────────

class Clinic(Base):
    __tablename__ = "clinics"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    slug = Column(String(100), unique=True, index=True)
    type = Column(Enum(ClinicType), default=ClinicType.GENERAL)
    phone = Column(String(20))
    email = Column(String(200))
    address = Column(Text)
    city = Column(String(100))
    state = Column(String(100))
    pincode = Column(String(10))
    gstin = Column(String(20))
    logo_url = Column(String(500))
    subscription_plan = Column(Enum(SubscriptionPlan), default=SubscriptionPlan.TRIAL)
    subscription_expires = Column(DateTime)
    is_active = Column(Boolean, default=True)
    max_branches = Column(Integer, default=1)
    settings = Column(JSON, default={})
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    users = relationship("User", back_populates="clinic")
    patients = relationship("Patient", back_populates="clinic")
    appointments = relationship("Appointment", back_populates="clinic")
    invoices = relationship("Invoice", back_populates="clinic")
    branches = relationship("Branch", back_populates="clinic")


class Branch(Base):
    __tablename__ = "branches"

    id = Column(Integer, primary_key=True, index=True)
    clinic_id = Column(Integer, ForeignKey("clinics.id"), nullable=False)
    name = Column(String(200), nullable=False)
    address = Column(Text)
    phone = Column(String(20))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    clinic = relationship("Clinic", back_populates="branches")


# ─── User ─────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    clinic_id = Column(Integer, ForeignKey("clinics.id"), nullable=True)
    name = Column(String(200), nullable=False)
    email = Column(String(200), unique=True, index=True, nullable=False)
    phone = Column(String(20))
    hashed_password = Column(String(500), nullable=False)
    role = Column(Enum(UserRole), nullable=False)
    avatar_initials = Column(String(5))
    is_active = Column(Boolean, default=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    clinic = relationship("Clinic", back_populates="users")
    doctor_profile = relationship("Doctor", back_populates="user", uselist=False)
    audit_logs = relationship("AuditLog", back_populates="user")


# ─── Doctor Profile ───────────────────────────────────────────────────────────

class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    clinic_id = Column(Integer, ForeignKey("clinics.id"))
    specialization = Column(String(200))
    qualification = Column(String(500))
    registration_number = Column(String(100))
    experience_years = Column(Integer, default=0)
    consultation_fee = Column(Float, default=0)
    follow_up_fee = Column(Float, default=0)
    bio = Column(Text)
    available_days = Column(JSON, default=[])   # ["mon","tue","wed"]
    slot_duration = Column(Integer, default=15)  # minutes
    is_available = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="doctor_profile")
    schedules = relationship("DoctorSchedule", back_populates="doctor")
    appointments = relationship("Appointment", back_populates="doctor")


class DoctorSchedule(Base):
    __tablename__ = "doctor_schedules"

    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"))
    day_of_week = Column(Integer)  # 0=Mon … 6=Sun
    start_time = Column(Time)
    end_time = Column(Time)
    is_available = Column(Boolean, default=True)

    doctor = relationship("Doctor", back_populates="schedules")


# ─── Patient ──────────────────────────────────────────────────────────────────

class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    clinic_id = Column(Integer, ForeignKey("clinics.id"), nullable=False)
    patient_id = Column(String(20), index=True)   # e.g. CLN-0042
    name = Column(String(200), nullable=False)
    phone = Column(String(20), index=True)
    email = Column(String(200))
    dob = Column(Date)
    age = Column(Integer)
    gender = Column(Enum(Gender))
    blood_group = Column(String(5))
    address = Column(Text)
    city = Column(String(100))
    emergency_contact_name = Column(String(200))
    emergency_contact_phone = Column(String(20))
    allergies = Column(Text)
    chronic_conditions = Column(Text)
    notes = Column(Text)
    is_active = Column(Boolean, default=True)
    total_visits = Column(Integer, default=0)
    last_visit = Column(DateTime)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    clinic = relationship("Clinic", back_populates="patients")
    appointments = relationship("Appointment", back_populates="patient")
    medical_records = relationship("MedicalRecord", back_populates="patient")
    invoices = relationship("Invoice", back_populates="patient")
    documents = relationship("PatientDocument", back_populates="patient")


class PatientDocument(Base):
    __tablename__ = "patient_documents"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    name = Column(String(300))
    file_url = Column(String(1000))
    file_type = Column(String(50))  # lab_report, xray, prescription, etc.
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

    patient = relationship("Patient", back_populates="documents")


# ─── Appointment ──────────────────────────────────────────────────────────────

class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    clinic_id = Column(Integer, ForeignKey("clinics.id"), nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=True)
    appointment_date = Column(Date, nullable=False, index=True)
    appointment_time = Column(Time, nullable=False)
    duration_minutes = Column(Integer, default=15)
    status = Column(Enum(AppointmentStatus), default=AppointmentStatus.SCHEDULED)
    type = Column(String(50), default="consultation")  # consultation, follow_up, procedure
    token_number = Column(Integer)
    chief_complaint = Column(Text)
    notes = Column(Text)
    is_walk_in = Column(Boolean, default=False)
    reminder_sent = Column(Boolean, default=False)
    follow_up_date = Column(Date)
    cancelled_reason = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    clinic = relationship("Clinic", back_populates="appointments")
    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")
    medical_record = relationship("MedicalRecord", back_populates="appointment", uselist=False)
    invoice = relationship("Invoice", back_populates="appointment", uselist=False)


# ─── Medical Record (EMR) ─────────────────────────────────────────────────────

class MedicalRecord(Base):
    __tablename__ = "medical_records"

    id = Column(Integer, primary_key=True, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), unique=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    doctor_id = Column(Integer, ForeignKey("doctors.id"))
    clinic_id = Column(Integer, ForeignKey("clinics.id"))
    visit_date = Column(Date)
    symptoms = Column(Text)
    diagnosis = Column(Text)
    treatment_notes = Column(Text)
    follow_up_date = Column(Date)
    follow_up_notes = Column(Text)
    vital_bp = Column(String(20))
    vital_pulse = Column(Integer)
    vital_temp = Column(Float)
    vital_weight = Column(Float)
    vital_height = Column(Float)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    appointment = relationship("Appointment", back_populates="medical_record")
    patient = relationship("Patient", back_populates="medical_records")
    prescriptions = relationship("Prescription", back_populates="medical_record")


class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    medical_record_id = Column(Integer, ForeignKey("medical_records.id"))
    medicine_name = Column(String(300))
    dosage = Column(String(100))
    frequency = Column(String(100))
    duration = Column(String(100))
    instructions = Column(Text)

    medical_record = relationship("MedicalRecord", back_populates="prescriptions")


# ─── Billing & Invoice ────────────────────────────────────────────────────────

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    clinic_id = Column(Integer, ForeignKey("clinics.id"), nullable=False)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=True)
    invoice_number = Column(String(50), unique=True, index=True)
    invoice_date = Column(Date)
    subtotal = Column(Float, default=0)
    discount = Column(Float, default=0)
    discount_type = Column(String(10), default="flat")  # flat or percent
    tax_rate = Column(Float, default=18.0)
    tax_amount = Column(Float, default=0)
    total = Column(Float, default=0)
    amount_paid = Column(Float, default=0)
    balance = Column(Float, default=0)
    payment_status = Column(Enum(PaymentStatus), default=PaymentStatus.PENDING)
    payment_method = Column(Enum(PaymentMethod), nullable=True)
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    clinic = relationship("Clinic", back_populates="invoices")
    patient = relationship("Patient", back_populates="invoices")
    appointment = relationship("Appointment", back_populates="invoice")
    line_items = relationship("InvoiceItem", back_populates="invoice")
    payments = relationship("Payment", back_populates="invoice")


class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"))
    description = Column(String(500))
    quantity = Column(Float, default=1)
    unit_price = Column(Float, default=0)
    total = Column(Float, default=0)

    invoice = relationship("Invoice", back_populates="line_items")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"))
    amount = Column(Float)
    method = Column(Enum(PaymentMethod))
    reference = Column(String(200))
    paid_at = Column(DateTime(timezone=True), server_default=func.now())

    invoice = relationship("Invoice", back_populates="payments")


# ─── Staff Attendance ─────────────────────────────────────────────────────────

class StaffAttendance(Base):
    __tablename__ = "staff_attendance"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    clinic_id = Column(Integer, ForeignKey("clinics.id"))
    date = Column(Date, nullable=False)
    status = Column(Enum(AttendanceStatus), default=AttendanceStatus.PRESENT)
    check_in = Column(Time)
    check_out = Column(Time)
    notes = Column(Text)


class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    clinic_id = Column(Integer, ForeignKey("clinics.id"))
    from_date = Column(Date)
    to_date = Column(Date)
    reason = Column(Text)
    status = Column(String(20), default="pending")  # pending, approved, rejected
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ─── Audit Log ────────────────────────────────────────────────────────────────

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    clinic_id = Column(Integer, ForeignKey("clinics.id"), nullable=True)
    action = Column(String(200))
    entity = Column(String(100))
    entity_id = Column(Integer)
    details = Column(JSON)
    ip_address = Column(String(50))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="audit_logs")


# ─── Subscription Plan ────────────────────────────────────────────────────────

class SubscriptionOrder(Base):
    __tablename__ = "subscription_orders"

    id = Column(Integer, primary_key=True, index=True)
    clinic_id = Column(Integer, ForeignKey("clinics.id"))
    plan = Column(Enum(SubscriptionPlan))
    billing_cycle = Column(String(10))  # monthly, yearly
    amount = Column(Float)
    status = Column(String(20), default="active")
    starts_at = Column(DateTime)
    expires_at = Column(DateTime)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
