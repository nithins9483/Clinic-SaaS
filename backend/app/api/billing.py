from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from app.db.database import get_db
from app.models.models import Invoice, InvoiceItem, Payment, Patient, User, PaymentStatus, PaymentMethod
from app.core.security import get_current_user

router = APIRouter(prefix="/billing", tags=["billing"])


class LineItemIn(BaseModel):
    description: str
    quantity: float = 1
    unit_price: float


class InvoiceCreate(BaseModel):
    patient_id: int
    appointment_id: Optional[int] = None
    items: List[LineItemIn]
    discount: float = 0
    discount_type: str = "flat"
    tax_rate: float = 0
    notes: Optional[str] = None
    payment_method: Optional[PaymentMethod] = None
    amount_paid: float = 0


class PaymentIn(BaseModel):
    amount: float
    method: PaymentMethod
    reference: Optional[str] = None


def invoice_to_dict(inv: Invoice) -> dict:
    return {
        "id": inv.id,
        "invoice_number": inv.invoice_number,
        "invoice_date": inv.invoice_date.isoformat() if inv.invoice_date else None,
        "patient_id": inv.patient_id,
        "patient_name": inv.patient.name if inv.patient else "",
        "patient_pid": inv.patient.patient_id if inv.patient else "",
        "appointment_id": inv.appointment_id,
        "subtotal": inv.subtotal,
        "discount": inv.discount,
        "discount_type": inv.discount_type,
        "tax_rate": inv.tax_rate,
        "tax_amount": inv.tax_amount,
        "total": inv.total,
        "amount_paid": inv.amount_paid,
        "balance": inv.balance,
        "payment_status": inv.payment_status,
        "payment_method": inv.payment_method,
        "notes": inv.notes,
        "items": [{"description": i.description, "quantity": i.quantity,
                   "unit_price": i.unit_price, "total": i.total}
                  for i in (inv.line_items or [])],
        "created_at": inv.created_at.isoformat() if inv.created_at else None
    }


def compute_invoice(items, discount, discount_type, tax_rate, amount_paid):
    subtotal = sum(i.quantity * i.unit_price for i in items)
    disc = discount if discount_type == "flat" else subtotal * discount / 100
    taxable = subtotal - disc
    tax_amount = taxable * tax_rate / 100
    total = taxable + tax_amount
    balance = total - amount_paid
    return subtotal, disc, tax_amount, total, balance


@router.get("/")
def list_invoices(
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    skip: int = 0, limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cid = current_user.clinic_id
    q = db.query(Invoice).options(joinedload(Invoice.patient), joinedload(Invoice.line_items)).filter(Invoice.clinic_id == cid)
    if status:
        q = q.filter(Invoice.payment_status == status)
    if date_from:
        q = q.filter(Invoice.invoice_date >= date_from)
    if date_to:
        q = q.filter(Invoice.invoice_date <= date_to)
    total = q.count()
    invoices = q.order_by(Invoice.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "invoices": [invoice_to_dict(i) for i in invoices]}


@router.post("/", status_code=201)
def create_invoice(data: InvoiceCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    count = db.query(func.count(Invoice.id)).filter(Invoice.clinic_id == cid).scalar() + 1
    today = date.today()

    # Build line items
    line_items = [LineItemIn(**i.model_dump()) for i in data.items]
    subtotal, disc, tax_amount, total, balance = compute_invoice(
        line_items, data.discount, data.discount_type, data.tax_rate, data.amount_paid
    )

    ps = PaymentStatus.PAID if balance <= 0 else (PaymentStatus.PARTIAL if data.amount_paid > 0 else PaymentStatus.PENDING)

    inv = Invoice(
        clinic_id=cid, patient_id=data.patient_id,
        appointment_id=data.appointment_id,
        invoice_number=f"INV-{today.strftime('%Y%m')}-{count:04d}",
        invoice_date=today,
        subtotal=subtotal, discount=disc, discount_type=data.discount_type,
        tax_rate=data.tax_rate, tax_amount=tax_amount,
        total=total, amount_paid=data.amount_paid, balance=max(balance, 0),
        payment_status=ps, payment_method=data.payment_method,
        notes=data.notes
    )
    db.add(inv)
    db.flush()

    for item in data.items:
        db.add(InvoiceItem(
            invoice_id=inv.id, description=item.description,
            quantity=item.quantity, unit_price=item.unit_price,
            total=item.quantity * item.unit_price
        ))

    if data.amount_paid > 0 and data.payment_method:
        db.add(Payment(invoice_id=inv.id, amount=data.amount_paid, method=data.payment_method))

    db.commit()
    db.refresh(inv)
    inv = db.query(Invoice).options(joinedload(Invoice.patient), joinedload(Invoice.line_items)).filter(Invoice.id == inv.id).first()
    return invoice_to_dict(inv)


@router.post("/{invoice_id}/payment")
def record_payment(invoice_id: int, data: PaymentIn, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id, Invoice.clinic_id == current_user.clinic_id).first()
    if not inv:
        raise HTTPException(404, "Invoice not found")
    inv.amount_paid += data.amount
    inv.balance = max(inv.total - inv.amount_paid, 0)
    inv.payment_status = PaymentStatus.PAID if inv.balance <= 0 else PaymentStatus.PARTIAL
    inv.payment_method = data.method
    db.add(Payment(invoice_id=inv.id, amount=data.amount, method=data.method, reference=data.reference))
    db.commit()
    db.refresh(inv)
    inv = db.query(Invoice).options(joinedload(Invoice.patient), joinedload(Invoice.line_items)).filter(Invoice.id == inv.id).first()
    return invoice_to_dict(inv)


@router.get("/summary/daily")
def daily_summary(day: Optional[date] = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cid = current_user.clinic_id
    target = day or date.today()
    invs = db.query(Invoice).options(joinedload(Invoice.patient)).filter(
        Invoice.clinic_id == cid, Invoice.invoice_date == target
    ).all()
    total_billed = sum(i.total for i in invs)
    total_collected = sum(i.amount_paid for i in invs)
    total_pending = sum(i.balance for i in invs)
    return {
        "date": target.isoformat(),
        "total_invoices": len(invs),
        "total_billed": round(total_billed, 2),
        "total_collected": round(total_collected, 2),
        "total_pending": round(total_pending, 2),
        "invoices": [invoice_to_dict(i) for i in invs]
    }
