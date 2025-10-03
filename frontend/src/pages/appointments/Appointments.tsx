import { useEffect, useState } from 'react'
import api from '../../api/client'
import { StatusBadge, Modal, Spinner, EmptyState } from '../../components/ui'

const STATUSES = ['scheduled','confirmed','checked_in','in_progress','completed','cancelled','no_show']
const STATUS_ACTIONS: Record<string, { next: string; label: string; cls: string }[]> = {
  scheduled:   [{ next: 'confirmed',   label: 'Confirm',    cls: 'btn-secondary' }, { next: 'cancelled',   label: 'Cancel',   cls: 'btn-danger' }],
  confirmed:   [{ next: 'checked_in',  label: 'Check In',   cls: 'btn-primary'   }, { next: 'cancelled',   label: 'Cancel',   cls: 'btn-danger' }],
  checked_in:  [{ next: 'in_progress', label: 'Start',      cls: 'btn-primary'   }, { next: 'no_show',     label: 'No Show',  cls: 'btn-danger' }],
  in_progress: [{ next: 'completed',   label: '✓ Complete', cls: 'btn-success'   }],
}

function NewAppointmentModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [patients, setPatients] = useState<any[]>([])
  const [doctors, setDoctors] = useState<any[]>([])
  const [form, setForm] = useState({ patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '09:00', type: 'consultation', chief_complaint: '', is_walk_in: false })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/api/patients/?limit=100').then(r => setPatients(r.data.patients))
    api.get('/api/doctors/').then(r => setDoctors(r.data))
  }, [])

  const submit = async () => {
    if (!form.patient_id || !form.doctor_id || !form.appointment_date) { setError('Please fill all required fields'); return }
    setSaving(true)
    try {
      await api.post('/api/appointments/', { ...form, patient_id: +form.patient_id, doctor_id: +form.doctor_id })
      onCreated()
    } catch (e: any) { setError(e.response?.data?.detail || 'Failed to create appointment') }
    finally { setSaving(false) }
  }

  return (
    <Modal title="New Appointment" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className="label">Patient *</label>
          <select className="select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}>
            <option value="">Select patient…</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.name} — {p.phone}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Doctor *</label>
          <select className="select" value={form.doctor_id} onChange={e => setForm(f => ({ ...f, doctor_id: e.target.value }))}>
            <option value="">Select doctor…</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.name} — {d.specialization}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Date *</label>
            <input type="date" className="input" value={form.appointment_date}
              min={new Date().toISOString().split('T')[0]}
              onChange={e => setForm(f => ({ ...f, appointment_date: e.target.value }))} />
          </div>
          <div>
            <label className="label">Time *</label>
            <input type="time" className="input" value={form.appointment_time}
              onChange={e => setForm(f => ({ ...f, appointment_time: e.target.value }))} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Type</label>
            <select className="select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              <option value="consultation">Consultation</option>
              <option value="follow_up">Follow-up</option>
              <option value="procedure">Procedure</option>
            </select>
          </div>
          <div className="flex items-end pb-2.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_walk_in}
                onChange={e => setForm(f => ({ ...f, is_walk_in: e.target.checked }))} className="rounded" />
              <span className="text-sm text-ink-2">Walk-in patient</span>
            </label>
          </div>
        </div>
        <div>
          <label className="label">Chief Complaint</label>
          <input className="input" placeholder="e.g. Fever, headache…" value={form.chief_complaint}
            onChange={e => setForm(f => ({ ...f, chief_complaint: e.target.value }))} />
        </div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <div className="flex gap-3 justify-end pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={saving} className="btn-primary">
            {saving ? <Spinner size={4} /> : 'Book Appointment'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default function Appointments() {
  const [appts, setAppts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [filter, setFilter] = useState({ status: '', date: new Date().toISOString().split('T')[0] })

  const load = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filter.date) { params.set('date_from', filter.date); params.set('date_to', filter.date) }
    if (filter.status) params.set('status', filter.status)
    api.get(`/api/appointments/?${params}&limit=100`)
      .then(r => setAppts(r.data.appointments))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [filter])

  const updateStatus = async (id: number, status: string) => {
    await api.patch(`/api/appointments/${id}/status`, { status })
    load()
  }

  return (
    <div className="space-y-5">
      {showNew && <NewAppointmentModal onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); load() }} />}

      <div className="page-header">
        <div>
          <h1 className="page-title">Appointments</h1>
          <p className="text-ink-4 text-xs mt-0.5">{appts.length} appointments shown</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">+ New Appointment</button>
      </div>

      {/* Filters */}
      <div className="card flex items-center gap-3 flex-wrap py-3">
        <div>
          <label className="label">Date</label>
          <input type="date" className="input-sm w-40"
            value={filter.date} onChange={e => setFilter(f => ({ ...f, date: e.target.value }))} />
        </div>
        <div>
          <label className="label">Status</label>
          <select className="select w-40 py-2 text-xs" value={filter.status}
            onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="ml-auto mt-4">
          <button onClick={() => setFilter({ status: '', date: new Date().toISOString().split('T')[0] })}
            className="btn-ghost text-xs">Today</button>
        </div>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {['Token', 'Patient', 'Doctor', 'Time', 'Type', 'Complaint', 'Status', 'Actions'].map(h =>
                <th key={h} className="th">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(6)].map((_, i) => (
                <tr key={i}><td className="td" colSpan={8}><div className="skeleton h-8 rounded-lg" /></td></tr>
              ))
            ) : appts.length === 0 ? (
              <tr><td className="td text-center text-ink-4" colSpan={8}>No appointments found</td></tr>
            ) : appts.map(a => (
              <tr key={a.id} className="tr">
                <td className="td">
                  <span className="font-mono text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-lg">
                    #{a.token_number || '—'}
                  </span>
                </td>
                <td className="td">
                  <div>
                    <p className="font-medium text-ink text-sm">{a.patient_name}</p>
                    <p className="text-xs text-ink-4 font-mono">{a.patient_pid}</p>
                  </div>
                </td>
                <td className="td">
                  <div>
                    <p className="text-sm text-ink">{a.doctor_name}</p>
                    <p className="text-xs text-ink-4">{a.doctor_specialization}</p>
                  </div>
                </td>
                <td className="td font-mono text-xs">
                  {a.appointment_time}<br/>
                  <span className="text-ink-4">{a.appointment_date}</span>
                </td>
                <td className="td">
                  <span className={`badge ${a.type === 'follow_up' ? 'badge-purple' : a.type === 'procedure' ? 'badge-teal' : 'badge-blue'}`}>
                    {a.type.replace('_', ' ')}
                  </span>
                </td>
                <td className="td text-xs text-ink-3 max-w-32 truncate">{a.chief_complaint || '—'}</td>
                <td className="td"><StatusBadge status={a.status} /></td>
                <td className="td">
                  <div className="flex gap-1">
                    {(STATUS_ACTIONS[a.status] || []).map(action => (
                      <button key={action.next} onClick={() => updateStatus(a.id, action.next)}
                        className={`${action.cls} text-xs px-2 py-1 rounded-lg`}>
                        {action.label}
                      </button>
                    ))}
                    <a href={`/appointments/${a.id}`} className="btn-ghost text-xs px-2 py-1">View</a>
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
