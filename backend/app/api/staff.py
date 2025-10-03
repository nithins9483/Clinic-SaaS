from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import date, time
from app.db.database import get_db
from app.models.models import User, StaffAttendance, LeaveRequest, UserRole, AttendanceStatus
from app.core.security import get_current_user, hash_password, get_initials

router = APIRouter(prefix="/staff", tags=["staff"])


class StaffCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    role: UserRole
    password: str = "staff123"


class AttendanceIn(BaseModel):
    user_id: int
    date: date
    status: AttendanceStatus
    check_in: Optional[str] = None
    check_out: Optional[str] = None
    notes: Optional[str] = None


class LeaveRequestIn(BaseModel):
    from_date: date
    to_date: date
    reason: str


def user_to_dict(u: User) -> dict:
    return {
        "id": u.id, "name": u.name, "email": u.email, "phone": u.phone,
        "role": u.role, "avatar_initials": u.avatar_initials,
        "is_active": u.is_active,
        "created_at": u.created_at.isoformat() if u.created_at else None
    }


@router.get("/")
def list_staff(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    staff = db.query(User).filter(
        User.clinic_id == cid,
        User.role != UserRole.SUPER_ADMIN
    ).all()
    return [user_to_dict(u) for u in staff]


@router.post("/", status_code=201)
def create_staff(data: StaffCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "Email already in use")
    u = User(
        clinic_id=current_user.clinic_id,
        name=data.name, email=data.email, phone=data.phone,
        role=data.role, hashed_password=hash_password(data.password),
        avatar_initials=get_initials(data.name)
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return user_to_dict(u)


@router.get("/attendance")
def get_attendance(
    date_val: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cid = current_user.clinic_id
    target = date_val or date.today()
    records = db.query(StaffAttendance).filter(
        StaffAttendance.clinic_id == cid,
        StaffAttendance.date == target
    ).all()
    staff = db.query(User).filter(User.clinic_id == cid).all()
    staff_map = {u.id: u for u in staff}
    att_map = {r.user_id: r for r in records}

    result = []
    for u in staff:
        att = att_map.get(u.id)
        result.append({
            "user_id": u.id,
            "name": u.name,
            "role": u.role,
            "avatar_initials": u.avatar_initials,
            "date": target.isoformat(),
            "status": att.status if att else "not_marked",
            "check_in": att.check_in.strftime("%H:%M") if att and att.check_in else None,
            "check_out": att.check_out.strftime("%H:%M") if att and att.check_out else None,
        })
    return result


@router.post("/attendance")
def mark_attendance(data: AttendanceIn, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    existing = db.query(StaffAttendance).filter(
        StaffAttendance.user_id == data.user_id,
        StaffAttendance.clinic_id == cid,
        StaffAttendance.date == data.date
    ).first()

    ci = time(*map(int, data.check_in.split(":"))) if data.check_in else None
    co = time(*map(int, data.check_out.split(":"))) if data.check_out else None

    if existing:
        existing.status = data.status
        existing.check_in = ci
        existing.check_out = co
        existing.notes = data.notes
    else:
        existing = StaffAttendance(
            user_id=data.user_id, clinic_id=cid, date=data.date,
            status=data.status, check_in=ci, check_out=co, notes=data.notes
        )
        db.add(existing)
    db.commit()
    return {"message": "Attendance marked"}


@router.post("/leave-request")
def submit_leave(data: LeaveRequestIn, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    req = LeaveRequest(
        user_id=current_user.id, clinic_id=current_user.clinic_id,
        from_date=data.from_date, to_date=data.to_date, reason=data.reason
    )
    db.add(req)
    db.commit()
    return {"message": "Leave request submitted"}


@router.get("/leave-requests")
def get_leave_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    reqs = db.query(LeaveRequest).filter(
        LeaveRequest.clinic_id == current_user.clinic_id
    ).order_by(LeaveRequest.created_at.desc()).all()
    users = {u.id: u for u in db.query(User).filter(User.clinic_id == current_user.clinic_id).all()}
    return [{
        "id": r.id, "user_name": users.get(r.user_id, User()).name,
        "from_date": r.from_date.isoformat(),
        "to_date": r.to_date.isoformat(),
        "reason": r.reason, "status": r.status,
        "created_at": r.created_at.isoformat() if r.created_at else None
    } for r in reqs]
