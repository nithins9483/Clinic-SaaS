import { useEffect, useState, useCallback } from 'react'
import api from '../../api/client'
import { StatusBadge, Modal, Spinner, EmptyState, StatCard } from '../../components/ui'

function CreateInvoiceModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [patients, setPatients] = useState<any[]>([])
  const [form, setForm] = useState({ patient_id: '', discount: 0, discount_type: 'flat', tax_rate: 0, notes: '', payment_method: '', amount_paid: 0 })
  const [items, setItems] = useState([{ description: '', quantity: 1, unit_price: 0 }])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { api.get('/api/patients/?limit=200').then(r => setPatients(r.data.patients)) }, [])

  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }))
  const setItem = (i: number, k: string, v: any) => setItems(items => items.map((item, idx) => idx === i ? { ...item, [k]: k === 'description' ? v : +v } : item))
  const addItem = () => setItems(i => [...i, { description: '', quantity: 1, unit_price: 0 }])
  const removeItem = (i: number) => setItems(items => items.filter((_, idx) => idx !== i))

  const subtotal = items.reduce((s, i) => s + i.quantity * i.unit_price, 0)
  const disc = form.discount_type === 'flat' ? +form.discount : subtotal * +form.discount / 100
  const tax = (subtotal - disc) * +form.tax_rate / 100
  const total = subtotal - disc + tax

  const submit = async () => {
    if (!form.patient_id) { setError('Select a patient'); return }
    if (items.every(i => !i.description)) { setError('Add at least one item'); return }
    setSaving(true)
    try {
      await api.post('/api/billing/', {
        patient_id: +form.patient_id, items, discount: +form.discount,
        discount_type: form.discount_type, tax_rate: +form.tax_rate,
        notes: form.notes, payment_method: form.payment_method || null,
        amount_paid: +form.amount_paid
      })
      onCreated()
    } catch (e: any) { setError(e.response?.data?.detail || 'Failed to create invoice') }
    finally { setSaving(false) }
  }

  return (
    <Modal title="Create Invoice" onClose={onClose} width="max-w-2xl">
      <div className="space-y-4">
        <div>
          <label className="label">Patient *</label>
          <select className="select" value={form.patient_id} onChange={e => set('patient_id', e.target.value)}>
            <option value="">Select patient…</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.name} — {p.phone}</option>)}
          </select>
        </div>

        {/* Line Items */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label mb-0">Services / Items</label>
            <button onClick={addItem} className="text-xs text-brand-600 hover:underline font-medium">+ Add Item</button>
          </div>
          <div className="border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface-2">
                <tr>
                  <th className="text-left text-xs text-ink-3 px-3 py-2 font-medium">Description</th>
                  <th className="text-right text-xs text-ink-3 px-3 py-2 font-medium w-20">Qty</th>
                  <th className="text-right text-xs text-ink-3 px-3 py-2 font-medium w-28">Rate (₹)</th>
                  <th className="text-right text-xs text-ink-3 px-3 py-2 font-medium w-24">Amount</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-2 py-1.5">
                      <input className="input-sm border-0 bg-transparent focus:bg-white focus:border-brand-400" value={item.description}
                        onChange={e => setItem(i, 'description', e.target.value)} placeholder="e.g. Consultation Fee" />
                    </td>
                    <td className="px-2 py-1.5">
                      <input type="number" className="input-sm text-right w-full" value={item.quantity} min={1}
                        onChange={e => setItem(i, 'quantity', e.target.value)} />
                    </td>
                    <td className="px-2 py-1.5">
                      <input type="number" className="input-sm text-right w-full" value={item.unit_price} min={0}
                        onChange={e => setItem(i, 'unit_price', e.target.value)} />
                    </td>
                    <td className="px-3 py-1.5 text-right font-medium text-sm text-ink">
                      ₹{(item.quantity * item.unit_price).toLocaleString('en-IN')}
                    </td>
                    <td className="px-1">
                      {items.length > 1 && (
                        <button onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600 text-xs px-1">✕</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Discount & Tax */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Discount</label>
            <div className="flex gap-1">
              <input type="number" className="input flex-1" value={form.discount} min={0}
                onChange={e => set('discount', e.target.value)} />
              <select className="input w-20" value={form.discount_type} onChange={e => set('discount_type', e.target.value)}>
                <option value="flat">₹</option><option value="percent">%</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">GST Rate (%)</label>
            <input type="number" className="input" value={form.tax_rate} min={0} max={28}
              onChange={e => set('tax_rate', e.target.value)} placeholder="0 / 5 / 12 / 18" />
          </div>
          <div className="bg-surface-2 rounded-xl px-3 py-2 text-sm space-y-0.5">
            <div className="flex justify-between text-ink-3"><span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
            {disc > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-₹{disc.toLocaleString('en-IN')}</span></div>}
            {tax > 0 && <div className="flex justify-between text-ink-3"><span>GST</span><span>₹{tax.toFixed(2)}</span></div>}
            <div className="flex justify-between font-bold text-ink border-t border-border pt-1 mt-1"><span>Total</span><span>₹{total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></div>
          </div>
        </div>

        {/* Payment */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Payment Method</label>
            <select className="select" value={form.payment_method} onChange={e => set('payment_method', e.target.value)}>
              <option value="">— Pay Later —</option>
              <option value="cash">Cash</option><option value="card">Card</option>
              <option value="upi">UPI</option><option value="bank">Bank Transfer</option>
            </select>
          </div>
          <div>
            <label className="label">Amount Paid (₹)</label>
            <input type="number" className="input" value={form.amount_paid} min={0} max={total}
              onChange={e => set('amount_paid', e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Notes</label>
          <input className="input" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Optional notes…" />
        </div>

        {error && <p className="text-red-500 text-xs">{error}</p>}
        <div className="flex gap-3 justify-end pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={saving} className="btn-primary">
            {saving ? <Spinner size={4} /> : 'Create Invoice'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

function PaymentModal({ invoice, onClose, onPaid }: { invoice: any; onClose: () => void; onPaid: () => void }) {
  const [form, setForm] = useState({ amount: invoice.balance, method: 'cash', reference: '' })
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    setSaving(true)
    try { await api.post(`/api/billing/${invoice.id}/payment`, form); onPaid() }
    finally { setSaving(false) }
  }

  return (
    <Modal title={`Record Payment — ${invoice.invoice_number}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="bg-surface-2 rounded-xl p-3 text-sm">
          <div className="flex justify-between"><span className="text-ink-3">Invoice Total</span><span className="font-medium">₹{invoice.total.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between"><span className="text-ink-3">Paid So Far</span><span className="font-medium text-emerald-600">₹{invoice.amount_paid.toLocaleString('en-IN')}</span></div>
          <div className="flex justify-between border-t border-border mt-1 pt-1"><span className="font-semibold">Balance Due</span><span className="font-bold text-red-500">₹{invoice.balance.toLocaleString('en-IN')}</span></div>
        </div>
        <div>
          <label className="label">Amount (₹)</label>
          <input type="number" className="input" value={form.amount} max={invoice.balance}
            onChange={e => setForm(f => ({ ...f, amount: +e.target.value }))} />
        </div>
        <div>
          <label className="label">Payment Method</label>
          <select className="select" value={form.method} onChange={e => setForm(f => ({ ...f, method: e.target.value }))}>
            <option value="cash">Cash</option><option value="card">Card</option>
            <option value="upi">UPI</option><option value="bank">Bank Transfer</option>
          </select>
        </div>
        <div>
          <label className="label">Reference / UTR (optional)</label>
          <input className="input" value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} />
        </div>
        <div className="flex gap-3 justify-end pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={saving} className="btn-primary">{saving ? <Spinner size={4} /> : 'Record Payment'}</button>
        </div>
      </div>
    </Modal>
  )
}

export default function Billing() {
  const [invoices, setInvoices] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [payInvoice, setPayInvoice] = useState<any>(null)
  const [filter, setFilter] = useState({ status: '', date_from: '', date_to: '' })
  const [summary, setSummary] = useState<any>(null)

  const load = useCallback(() => {
    setLoading(true)
    const p = new URLSearchParams()
    if (filter.status) p.set('status', filter.status)
    if (filter.date_from) p.set('date_from', filter.date_from)
    if (filter.date_to) p.set('date_to', filter.date_to)
    Promise.all([
      api.get(`/api/billing/?${p}`),
      api.get('/api/billing/summary/daily')
    ]).then(([inv, sum]) => {
      setInvoices(inv.data.invoices); setTotal(inv.data.total)
      setSummary(sum.data)
    }).finally(() => setLoading(false))
  }, [filter])

  useEffect(() => { load() }, [load])

  return (
    <div className="space-y-5">
      {showNew && <CreateInvoiceModal onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); load() }} />}
      {payInvoice && <PaymentModal invoice={payInvoice} onClose={() => setPayInvoice(null)} onPaid={() => { setPayInvoice(null); load() }} />}

      <div className="page-header">
        <div><h1 className="page-title">Billing</h1><p className="text-ink-4 text-xs mt-0.5">{total} invoices</p></div>
        <button onClick={() => setShowNew(true)} className="btn-primary">+ Create Invoice</button>
      </div>

      {/* Today's summary */}
      {summary && (
        <div className="grid grid-cols-4 gap-4">
          <StatCard label="Today's Invoices" value={summary.total_invoices} color="blue"
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>} />
          <StatCard label="Billed Today" value={`₹${summary.total_billed.toLocaleString('en-IN')}`} color="teal"
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>} />
          <StatCard label="Collected Today" value={`₹${summary.total_collected.toLocaleString('en-IN')}`} color="green"
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>} />
          <StatCard label="Pending Today" value={`₹${summary.total_pending.toLocaleString('en-IN')}`} color="red"
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>} />
        </div>
      )}

      {/* Filters */}
      <div className="card py-3 flex items-center gap-3 flex-wrap">
        <div>
          <label className="label">Status</label>
          <select className="select w-36 py-2 text-xs" value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}>
            <option value="">All</option><option value="pending">Pending</option>
            <option value="partial">Partial</option><option value="paid">Paid</option>
          </select>
        </div>
        <div>
          <label className="label">From</label>
          <input type="date" className="input-sm w-36" value={filter.date_from} onChange={e => setFilter(f => ({ ...f, date_from: e.target.value }))} />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" className="input-sm w-36" value={filter.date_to} onChange={e => setFilter(f => ({ ...f, date_to: e.target.value }))} />
        </div>
        <button onClick={() => setFilter({ status: '', date_from: '', date_to: '' })} className="btn-ghost text-xs mt-4">Clear</button>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead><tr>{['Invoice #','Date','Patient','Services','Subtotal','Discount','Total','Paid','Balance','Status','Actions'].map(h => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>
            {loading ? [...Array(6)].map((_, i) => (
              <tr key={i}><td className="td" colSpan={11}><div className="skeleton h-9 rounded-lg" /></td></tr>
            )) : invoices.length === 0 ? (
              <tr><td colSpan={11} className="td py-12 text-center">
                <EmptyState icon="📄" title="No invoices yet" desc="Create your first invoice" />
              </td></tr>
            ) : invoices.map(inv => (
              <tr key={inv.id} className="tr">
                <td className="td font-mono text-xs text-brand-600 font-medium">{inv.invoice_number}</td>
                <td className="td text-xs">{inv.invoice_date}</td>
                <td className="td">
                  <p className="font-medium text-sm text-ink">{inv.patient_name}</p>
                  <p className="text-xs text-ink-4 font-mono">{inv.patient_pid}</p>
                </td>
                <td className="td text-xs text-ink-3 max-w-[150px] truncate">
                  {inv.items?.map((i: any) => i.description).join(', ') || '—'}
                </td>
                <td className="td text-sm font-mono">₹{inv.subtotal.toLocaleString('en-IN')}</td>
                <td className="td text-sm font-mono text-emerald-600">{inv.discount > 0 ? `-₹${inv.discount.toLocaleString('en-IN')}` : '—'}</td>
                <td className="td text-sm font-mono font-semibold">₹{inv.total.toLocaleString('en-IN')}</td>
                <td className="td text-sm font-mono text-emerald-600">₹{inv.amount_paid.toLocaleString('en-IN')}</td>
                <td className="td text-sm font-mono text-red-500 font-medium">{inv.balance > 0 ? `₹${inv.balance.toLocaleString('en-IN')}` : '—'}</td>
                <td className="td"><StatusBadge status={inv.payment_status} /></td>
                <td className="td">
                  <div className="flex gap-1">
                    {inv.payment_status !== 'paid' && (
                      <button onClick={() => setPayInvoice(inv)} className="btn-success text-xs px-2 py-1">Pay</button>
                    )}
                    <button className="btn-ghost text-xs px-2 py-1">Print</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
