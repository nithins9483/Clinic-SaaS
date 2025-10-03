from sqlalchemy.orm import Session
from app.models.models import (
    Clinic, User, Doctor, DoctorSchedule, Patient, Appointment,
    MedicalRecord, Prescription, Invoice, InvoiceItem, Payment,
    StaffAttendance, Branch, ClinicType, UserRole, AppointmentStatus,
    PaymentStatus, PaymentMethod, SubscriptionPlan, Gender, AttendanceStatus
)
from app.core.security import hash_password, get_initials
from datetime import date, time, datetime, timedelta
import random


def seed_demo_data(db: Session):
    # Check if already seeded
    if db.query(Clinic).filter(Clinic.slug == "demo-clinic").first():
        return

    # ── Clinic ──────────────────────────────────────────────────────────────
    clinic = Clinic(
        name="MediCare Multi-Specialty Clinic",
        slug="demo-clinic",
        type=ClinicType.MULTI,
        phone="+91 98765 43210",
        email="admin@medicare.clinic",
        address="12, MG Road, Koramangala",
        city="Bengaluru",
        state="Karnataka",
        pincode="560034",
        gstin="29ABCDE1234F1Z5",
        subscription_plan=SubscriptionPlan.PRO,
        subscription_expires=datetime.now() + timedelta(days=365),
        settings={"currency": "INR", "timezone": "Asia/Kolkata", "tax_rate": 0}
    )
    db.add(clinic)
    db.flush()

    # Branch
    branch = Branch(clinic_id=clinic.id, name="Koramangala Branch",
                    address="12, MG Road", phone="+91 98765 43210")
    db.add(branch)
    db.flush()

    # ── Users ────────────────────────────────────────────────────────────────
    owner = User(
        clinic_id=clinic.id, name="Dr. Anjali Sharma",
        email="owner@medicare.clinic", phone="+91 98765 43210",
        hashed_password=hash_password("demo1234"),
        role=UserRole.CLINIC_OWNER, avatar_initials="AS"
    )
    db.add(owner)

    receptionist = User(
        clinic_id=clinic.id, name="Priya Nair",
        email="receptionist@medicare.clinic", phone="+91 87654 32109",
        hashed_password=hash_password("demo1234"),
        role=UserRole.RECEPTIONIST, avatar_initials="PN"
    )
    db.add(receptionist)

    accountant = User(
        clinic_id=clinic.id, name="Rajan Mehta",
        email="accounts@medicare.clinic", phone="+91 76543 21098",
        hashed_password=hash_password("demo1234"),
        role=UserRole.ACCOUNTANT, avatar_initials="RM"
    )
    db.add(accountant)

    # Doctor users
    doc_data = [
        ("Dr. Vikram Patel", "vikram@medicare.clinic", "General Medicine", "MBBS, MD", 12, 600, 300),
        ("Dr. Sneha Reddy", "sneha@medicare.clinic", "Dermatology", "MBBS, DVD", 8, 800, 400),
        ("Dr. Arjun Iyer", "arjun@medicare.clinic", "Dental", "BDS, MDS", 10, 700, 350),
        ("Dr. Meena Krishnan", "meena@medicare.clinic", "Physiotherapy", "BPT, MPT", 6, 500, 250),
    ]
    doctor_users = []
    for name, email, spec, qual, exp, fee, ffee in doc_data:
        u = User(
            clinic_id=clinic.id, name=name, email=email,
            hashed_password=hash_password("demo1234"),
            role=UserRole.DOCTOR,
            avatar_initials=get_initials(name)
        )
        db.add(u)
        db.flush()
        doc = Doctor(
            user_id=u.id, clinic_id=clinic.id,
            specialization=spec, qualification=qual,
            experience_years=exp, consultation_fee=fee, follow_up_fee=ffee,
            available_days=["mon","tue","wed","thu","fri"],
            slot_duration=15
        )
        db.add(doc)
        db.flush()
        for day in range(5):
            sch = DoctorSchedule(
                doctor_id=doc.id, day_of_week=day,
                start_time=time(9, 0), end_time=time(17, 0)
            )
            db.add(sch)
        doctor_users.append((u, doc))
    db.flush()

    # ── Patients ─────────────────────────────────────────────────────────────
    patients_data = [
        ("Rajesh Kumar", "9876543001", Gender.MALE, date(1985, 3, 15), "B+"),
        ("Sunita Sharma", "9876543002", Gender.FEMALE, date(1990, 7, 22), "A+"),
        ("Mohammed Ali", "9876543003", Gender.MALE, date(1978, 11, 5), "O+"),
        ("Kavitha Rao", "9876543004", Gender.FEMALE, date(1995, 2, 28), "AB+"),
        ("Suresh Patil", "9876543005", Gender.MALE, date(1968, 9, 10), "B-"),
        ("Ananya Singh", "9876543006", Gender.FEMALE, date(2000, 6, 17), "A-"),
        ("Kiran Desai", "9876543007", Gender.MALE, date(1982, 4, 3), "O-"),
        ("Lakshmi Nair", "9876543008", Gender.FEMALE, date(1975, 12, 25), "B+"),
        ("Deepak Joshi", "9876543009", Gender.MALE, date(1992, 8, 14), "A+"),
        ("Pooja Agarwal", "9876543010", Gender.FEMALE, date(1988, 1, 30), "AB-"),
        ("Arun Menon", "9876543011", Gender.MALE, date(1970, 5, 8), "O+"),
        ("Shalini Gupta", "9876543012", Gender.FEMALE, date(1997, 10, 19), "B+"),
        ("Vijay Bhat", "9876543013", Gender.MALE, date(1960, 3, 22), "A+"),
        ("Rekha Pillai", "9876543014", Gender.FEMALE, date(1983, 7, 11), "O+"),
        ("Santosh Yadav", "9876543015", Gender.MALE, date(2003, 9, 6), "B+"),
    ]
    patients = []
    for i, (name, phone, gender, dob, bg) in enumerate(patients_data, 1):
        p = Patient(
            clinic_id=clinic.id,
            patient_id=f"MED-{i:04d}",
            name=name, phone=phone, gender=gender, dob=dob,
            blood_group=bg,
            address=f"{random.randint(1,99)}, {random.choice(['MG Road','Brigade Rd','Residency Rd'])}, Bengaluru",
            city="Bengaluru",
            total_visits=random.randint(1, 12)
        )
        db.add(p)
        patients.append(p)
    db.flush()

    # ── Appointments ─────────────────────────────────────────────────────────
    today = date.today()
    appt_times = [time(9, 0), time(9, 30), time(10, 0), time(10, 30),
                  time(11, 0), time(11, 30), time(14, 0), time(14, 30),
                  time(15, 0), time(15, 30)]
    statuses_past = [AppointmentStatus.COMPLETED, AppointmentStatus.COMPLETED,
                     AppointmentStatus.COMPLETED, AppointmentStatus.NO_SHOW,
                     AppointmentStatus.CANCELLED]
    statuses_today = [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED,
                      AppointmentStatus.CHECKED_IN, AppointmentStatus.COMPLETED,
                      AppointmentStatus.IN_PROGRESS]

    invoices_created = []
    token_counter = 1

    for day_offset in range(-14, 3):
        appt_date = today + timedelta(days=day_offset)
        count = random.randint(3, 8)
        for j in range(count):
            patient = random.choice(patients)
            _, doc = random.choice(doctor_users)
            appt_time = random.choice(appt_times)
            is_today = day_offset == 0
            is_future = day_offset > 0
            if is_future:
                status = AppointmentStatus.SCHEDULED
            elif is_today:
                status = random.choice(statuses_today)
            else:
                status = random.choice(statuses_past)

            appt = Appointment(
                clinic_id=clinic.id,
                patient_id=patient.id,
                doctor_id=doc.id,
                branch_id=branch.id,
                appointment_date=appt_date,
                appointment_time=appt_time,
                duration_minutes=15,
                status=status,
                token_number=token_counter if is_today else None,
                chief_complaint=random.choice([
                    "Fever and cold", "Back pain", "Skin rash", "Dental checkup",
                    "Knee pain", "Headache", "Cough", "Routine checkup"
                ]),
                is_walk_in=random.choice([True, False, False])
            )
            token_counter += 1
            db.add(appt)
            db.flush()

            # EMR for completed appointments
            if status == AppointmentStatus.COMPLETED:
                emr = MedicalRecord(
                    appointment_id=appt.id,
                    patient_id=patient.id,
                    doctor_id=doc.id,
                    clinic_id=clinic.id,
                    visit_date=appt_date,
                    symptoms=random.choice(["Fever, headache, body ache",
                                            "Lower back pain radiating to legs",
                                            "Dry skin, itching on arms",
                                            "Toothache, gum bleeding",
                                            "Knee pain while climbing stairs"]),
                    diagnosis=random.choice(["Viral fever", "Lumbar spondylosis",
                                             "Eczema", "Dental caries", "Osteoarthritis"]),
                    treatment_notes="Treatment as per standard protocol. Patient advised rest.",
                    vital_bp=random.choice(["120/80", "130/85", "110/70", "140/90"]),
                    vital_pulse=random.randint(65, 95),
                    vital_temp=round(random.uniform(97.0, 101.5), 1),
                    vital_weight=round(random.uniform(50, 90), 1),
                    follow_up_date=appt_date + timedelta(days=7)
                )
                db.add(emr)
                db.flush()
                presc = Prescription(
                    medical_record_id=emr.id,
                    medicine_name=random.choice(["Paracetamol 500mg", "Ibuprofen 400mg",
                                                  "Cetirizine 10mg", "Amoxicillin 500mg"]),
                    dosage="1 tablet",
                    frequency="Twice daily",
                    duration="5 days",
                    instructions="After food"
                )
                db.add(presc)

                # Invoice for completed
                inv_num = f"INV-{appt_date.strftime('%Y%m')}-{appt.id:04d}"
                subtotal = float(doc.consultation_fee)
                discount = random.choice([0, 0, 0, 50, 100])
                tax = 0
                total = subtotal - discount + tax
                paid = total if random.random() > 0.2 else 0
                inv = Invoice(
                    clinic_id=clinic.id,
                    patient_id=patient.id,
                    appointment_id=appt.id,
                    invoice_number=inv_num,
                    invoice_date=appt_date,
                    subtotal=subtotal,
                    discount=discount,
                    tax_amount=tax,
                    total=total,
                    amount_paid=paid,
                    balance=total - paid,
                    payment_status=PaymentStatus.PAID if paid >= total else PaymentStatus.PENDING,
                    payment_method=random.choice([PaymentMethod.CASH, PaymentMethod.UPI,
                                                  PaymentMethod.CARD]) if paid > 0 else None
                )
                db.add(inv)
                db.flush()
                item = InvoiceItem(
                    invoice_id=inv.id,
                    description=f"Consultation - {doc.specialization}",
                    quantity=1, unit_price=subtotal, total=subtotal
                )
                db.add(item)
                invoices_created.append(inv)

    # ── Attendance (last 7 days) ──────────────────────────────────────────────
    all_staff_users = [owner, receptionist, accountant] + [u for u, _ in doctor_users]
    for day_offset in range(-7, 0):
        att_date = today + timedelta(days=day_offset)
        if att_date.weekday() >= 5:
            continue
        for staff_user in all_staff_users:
            att = StaffAttendance(
                user_id=staff_user.id, clinic_id=clinic.id,
                date=att_date,
                status=random.choice([
                    AttendanceStatus.PRESENT, AttendanceStatus.PRESENT,
                    AttendanceStatus.PRESENT, AttendanceStatus.LEAVE,
                    AttendanceStatus.HALF_DAY
                ]),
                check_in=time(8, 45 + random.randint(0, 20)),
                check_out=time(17, 0 + random.randint(0, 30))
            )
            db.add(att)

    db.commit()
    print("✅ Demo clinic data seeded successfully!")
