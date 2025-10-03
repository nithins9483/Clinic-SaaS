import { useEffect, useState } from 'react'
import api from '../../api/client'
import { Avatar, Modal, Spinner, StatusBadge, EmptyState } from '../../components/ui'

function AddDoctorModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: 'doctor123', specialization: '', qualification: '', registration_number: '', experience_years: 0, consultation_fee: 0, follow_up_fee: 0, bio: '', slot_duration: 15 })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }))
  const SPECS = ['General Medicine','Dermatology','Dental','Physiotherapy','Ayurveda','ENT','Cardiology','Orthopedics','Pediatrics','Gynecology','Ophthalmology','Psychiatry']

  const submit = async () => {
    if (!form.name || !form.email || !form.specialization) { setError('Name, email and specialization are required'); return }
    setSaving(true)
    try { await api.post('/api/doctors/', form); onCreated() }
    catch (e: any) { setError(e.response?.data?.detail || 'Failed to add doctor') }
    finally { setSaving(false) }
  }

  return (
    <Modal title="Add Doctor" onClose={onClose} width="max-w-xl">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Dr. Firstname Lastname" /></div>
          <div><label className="label">Email *</label><input type="email" className="input" value={form.email} onChange={e => set('email', e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
          <div>
            <label className="label">Specialization *</label>
            <select className="select" value={form.specialization} onChange={e => set('specialization', e.target.value)}>
              <option value="">Select…</option>{SPECS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Qualification</label><input className="input" value={form.qualification} onChange={e => set('qualification', e.target.value)} placeholder="MBBS, MD" /></div>
          <div><label className="label">Registration No.</label><input className="input" value={form.registration_number} onChange={e => set('registration_number', e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className="label">Experience (yrs)</label><input type="number" className="input" value={form.experience_years} onChange={e => set('experience_years', +e.target.value)} /></div>
          <div><label className="label">Consultation Fee (₹)</label><input type="number" className="input" value={form.consultation_fee} onChange={e => set('consultation_fee', +e.target.value)} /></div>
          <div><label className="label">Follow-up Fee (₹)</label><input type="number" className="input" value={form.follow_up_fee} onChange={e => set('follow_up_fee', +e.target.value)} /></div>
        </div>
        <div><label className="label">Bio</label><textarea className="input min-h-[60px]" value={form.bio} onChange={e => set('bio', e.target.value)} placeholder="Short bio…" /></div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <div className="flex gap-3 justify-end pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={saving} className="btn-primary">{saving ? <Spinner size={4} /> : 'Add Doctor'}</button>
        </div>
      </div>
    </Modal>
  )
}

export default function Doctors() {
  const [doctors, setDoctors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)

  const load = () => { setLoading(true); api.get('/api/doctors/').then(r => setDoctors(r.data)).finally(() => setLoading(false)) }
  useEffect(load, [])

  const initials = (name: string) => { const p = name.split(' '); return p.length >= 2 ? (p[0][0]+p.at(-1)![0]).toUpperCase() : name.slice(0,2).toUpperCase() }

  return (
    <div className="space-y-5">
      {showAdd && <AddDoctorModal onClose={() => setShowAdd(false)} onCreated={() => { setShowAdd(false); load() }} />}
      <div className="page-header">
        <div><h1 className="page-title">Doctors</h1><p className="text-ink-4 text-xs mt-0.5">{doctors.length} registered doctors</p></div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">+ Add Doctor</button>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <div key={i} className="skeleton h-44 rounded-2xl" />)}</div>
      ) : doctors.length === 0 ? (
        <EmptyState icon="🩺" title="No doctors added yet" desc="Add your first doctor to get started" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {doctors.map((d, i) => (
            <div key={d.id} className={`card hover:shadow-card-md transition-shadow anim-up stagger-${Math.min(i+1,5)}`}>
              <div className="flex items-start gap-3 mb-3">
                <Avatar initials={initials(d.name)} size={11} color={['blue','teal','green','purple','orange'][i % 5]} />
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-ink">{d.name}</p>
                  <p className="text-sm text-brand-600">{d.specialization}</p>
                  <p className="text-xs text-ink-4 mt-0.5">{d.qualification}</p>
                </div>
                <div className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 ${d.is_available ? 'bg-emerald-400' : 'bg-slate-300'}`} title={d.is_available ? 'Available' : 'Unavailable'} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center py-3 bg-surface-2 rounded-xl mb-3">
                <div><p className="font-bold text-ink text-sm">{d.experience_years}</p><p className="text-[10px] text-ink-4">Years Exp.</p></div>
                <div><p className="font-bold text-ink text-sm">₹{d.consultation_fee.toLocaleString('en-IN')}</p><p className="text-[10px] text-ink-4">Consult Fee</p></div>
                <div><p className="font-bold text-ink text-sm">{d.slot_duration}m</p><p className="text-[10px] text-ink-4">Slot</p></div>
              </div>

              <div className="flex gap-2 mt-auto">
                <a href={`/appointments/new?doctor=${d.id}`} className="btn-primary flex-1 justify-center text-xs py-1.5">Book Slot</a>
                <button className="btn-secondary text-xs px-3 py-1.5">Schedule</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
