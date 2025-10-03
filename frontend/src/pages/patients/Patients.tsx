import { useEffect, useState, useCallback } from 'react'
import api from '../../api/client'
import { StatusBadge, Modal, Spinner, EmptyState, Avatar } from '../../components/ui'

function PatientForm({ initial, onSave, onClose }: { initial?: any; onSave: (data: any) => Promise<void>; onClose: () => void }) {
  const [form, setForm] = useState(initial || {
    name: '', phone: '', email: '', dob: '', age: '', gender: 'male',
    blood_group: '', address: '', city: '', emergency_contact_name: '',
    emergency_contact_phone: '', allergies: '', chronic_conditions: '', notes: ''
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }))

  const submit = async () => {
    if (!form.name || !form.phone) { setError('Name and phone are required'); return }
    setSaving(true)
    try { await onSave(form) }
    catch (e: any) { setError(e.response?.data?.detail || 'Failed to save patient') }
    finally { setSaving(false) }
  }

  return (
    <Modal title={initial ? 'Edit Patient' : 'New Patient'} onClose={onClose} width="max-w-2xl">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Full Name *</label>
            <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Patient full name" />
          </div>
          <div>
            <label className="label">Phone *</label>
            <input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98765 43210" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Date of Birth</label>
            <input type="date" className="input" value={form.dob} onChange={e => set('dob', e.target.value)} />
          </div>
          <div>
            <label className="label">Gender</label>
            <select className="select" value={form.gender} onChange={e => set('gender', e.target.value)}>
              <option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="label">Blood Group</label>
            <select className="select" value={form.blood_group} onChange={e => set('blood_group', e.target.value)}>
              <option value="">Select</option>
              {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => <option key={b}>{b}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Email</label>
            <input className="input" value={form.email} onChange={e => set('email', e.target.value)} placeholder="patient@email.com" />
          </div>
          <div>
            <label className="label">City</label>
            <input className="input" value={form.city} onChange={e => set('city', e.target.value)} placeholder="Bengaluru" />
          </div>
        </div>
        <div>
          <label className="label">Address</label>
          <input className="input" value={form.address} onChange={e => set('address', e.target.value)} placeholder="Street address" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Emergency Contact Name</label>
            <input className="input" value={form.emergency_contact_name} onChange={e => set('emergency_contact_name', e.target.value)} />
          </div>
          <div>
            <label className="label">Emergency Contact Phone</label>
            <input className="input" value={form.emergency_contact_phone} onChange={e => set('emergency_contact_phone', e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Known Allergies</label>
            <input className="input" value={form.allergies} onChange={e => set('allergies', e.target.value)} placeholder="e.g. Penicillin, Sulpha" />
          </div>
          <div>
            <label className="label">Chronic Conditions</label>
            <input className="input" value={form.chronic_conditions} onChange={e => set('chronic_conditions', e.target.value)} placeholder="e.g. Diabetes, Hypertension" />
          </div>
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea className="input min-h-[60px]" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Additional notes…" />
        </div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <div className="flex gap-3 justify-end pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={saving} className="btn-primary">
            {saving ? <Spinner size={4} /> : initial ? 'Save Changes' : 'Add Patient'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default function Patients() {
  const [patients, setPatients] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [editing, setEditing] = useState<any>(null)

  const load = useCallback(() => {
    setLoading(true)
    const params = search ? `?q=${encodeURIComponent(search)}` : ''
    api.get(`/api/patients/${params}`).then(r => { setPatients(r.data.patients); setTotal(r.data.total) }).finally(() => setLoading(false))
  }, [search])

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t) }, [load])

  const createPatient = async (data: any) => {
    await api.post('/api/patients/', data); setShowNew(false); load()
  }
  const updatePatient = async (data: any) => {
    await api.put(`/api/patients/${editing.id}`, data); setEditing(null); load()
  }

  const initials = (name: string) => {
    const p = name.trim().split(' ')
    return p.length >= 2 ? (p[0][0] + p[p.length-1][0]).toUpperCase() : name.slice(0,2).toUpperCase()
  }

  return (
    <div className="space-y-5">
      {showNew && <PatientForm onSave={createPatient} onClose={() => setShowNew(false)} />}
      {editing && <PatientForm initial={editing} onSave={updatePatient} onClose={() => setEditing(null)} />}

      <div className="page-header">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="text-ink-4 text-xs mt-0.5">{total.toLocaleString('en-IN')} total patients</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">+ Add Patient</button>
      </div>

      {/* Search */}
      <div className="card py-3 flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input className="input-sm pl-8" placeholder="Search by name, phone, ID…" value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        {search && <button onClick={() => setSearch('')} className="btn-ghost text-xs">Clear</button>}
        <span className="text-xs text-ink-4 ml-auto">{patients.length} shown</span>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>{['Patient', 'ID', 'Phone', 'Age / Gender', 'Blood', 'Visits', 'Allergies', 'Actions'].map(h => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(8)].map((_, i) => (
                <tr key={i}><td className="td" colSpan={8}><div className="skeleton h-10 rounded-lg" /></td></tr>
              ))
            ) : patients.length === 0 ? (
              <tr><td colSpan={8} className="td text-center py-12">
                <EmptyState icon="👤" title={search ? 'No patients found' : 'No patients yet'} desc={search ? 'Try a different search term' : 'Click "Add Patient" to get started'} />
              </td></tr>
            ) : patients.map(p => (
              <tr key={p.id} className="tr">
                <td className="td">
                  <div className="flex items-center gap-2.5">
                    <Avatar initials={initials(p.name)} size={8}
                      color={p.gender === 'female' ? 'purple' : p.gender === 'other' ? 'teal' : 'blue'} />
                    <div>
                      <p className="font-medium text-ink text-sm">{p.name}</p>
                      <p className="text-xs text-ink-4 truncate max-w-[140px]">{p.city || p.email || '—'}</p>
                    </div>
                  </div>
                </td>
                <td className="td font-mono text-xs text-brand-600">{p.patient_id}</td>
                <td className="td text-sm">{p.phone}</td>
                <td className="td">
                  <div className="flex items-center gap-1.5">
                    {p.dob ? <span className="text-sm">{new Date().getFullYear() - new Date(p.dob).getFullYear()} yr</span>
                           : p.age ? <span className="text-sm">{p.age} yr</span> : <span className="text-ink-4">—</span>}
                    {p.gender && <StatusBadge status={p.gender} />}
                  </div>
                </td>
                <td className="td">
                  {p.blood_group
                    ? <span className="badge badge-red font-mono">{p.blood_group}</span>
                    : <span className="text-ink-4 text-xs">—</span>}
                </td>
                <td className="td">
                  <span className="font-semibold text-ink">{p.total_visits}</span>
                  <span className="text-ink-4 text-xs ml-1">visits</span>
                </td>
                <td className="td text-xs text-red-500 max-w-[100px] truncate">
                  {p.allergies || <span className="text-ink-4">None</span>}
                </td>
                <td className="td">
                  <div className="flex gap-1">
                    <a href={`/patients/${p.id}`} className="btn-ghost text-xs px-2 py-1">View</a>
                    <button onClick={() => setEditing(p)} className="btn-secondary text-xs px-2 py-1">Edit</button>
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
