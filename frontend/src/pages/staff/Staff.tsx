import { useEffect, useState, useCallback } from 'react'
import api from '../../api/client'
import { Avatar, StatusBadge, Modal, Spinner, EmptyState } from '../../components/ui'

const ROLES = ['doctor','receptionist','accountant','nurse','clinic_owner']

function AddStaffModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'receptionist', password: 'staff123' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const submit = async () => {
    if (!form.name || !form.email) { setError('Name and email required'); return }
    setSaving(true)
    try { await api.post('/api/staff/', form); onCreated() }
    catch (e: any) { setError(e.response?.data?.detail || 'Failed to add staff') }
    finally { setSaving(false) }
  }

  return (
    <Modal title="Add Staff Member" onClose={onClose}>
      <div className="space-y-4">
        <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Full name" /></div>
        <div><label className="label">Email *</label><input type="email" className="input" value={form.email} onChange={e => set('email', e.target.value)} /></div>
        <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
        <div>
          <label className="label">Role *</label>
          <select className="select" value={form.role} onChange={e => set('role', e.target.value)}>
            {ROLES.map(r => <option key={r} value={r}>{r.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Temporary Password</label>
          <input className="input" value={form.password} onChange={e => set('password', e.target.value)} />
          <p className="text-xs text-ink-4 mt-1">Staff can change this after first login</p>
        </div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <div className="flex gap-3 justify-end pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={saving} className="btn-primary">{saving ? <Spinner size={4} /> : 'Add Staff'}</button>
        </div>
      </div>
    </Modal>
  )
}

type TabKey = 'staff' | 'attendance' | 'leave'

export default function Staff() {
  const [tab, setTab] = useState<TabKey>('staff')
  const [staff, setStaff] = useState<any[]>([])
  const [attendance, setAttendance] = useState<any[]>([])
  const [leaves, setLeaves] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0])
  const [saving, setSaving] = useState<number | null>(null)

  const loadStaff = () => api.get('/api/staff/').then(r => setStaff(r.data))
  const loadAttendance = useCallback(() => {
    return api.get(`/api/staff/attendance?date_val=${attDate}`).then(r => setAttendance(r.data))
  }, [attDate])
  const loadLeaves = () => api.get('/api/staff/leave-requests').then(r => setLeaves(r.data))

  useEffect(() => {
    setLoading(true)
    Promise.all([loadStaff(), loadAttendance(), loadLeaves()]).finally(() => setLoading(false))
  }, [loadAttendance])

  const markAtt = async (userId: number, status: string) => {
    setSaving(userId)
    try {
      await api.post('/api/staff/attendance', { user_id: userId, date: attDate, status })
      await loadAttendance()
    } finally { setSaving(null) }
  }

  const initials = (name: string) => {
    const p = name?.trim().split(' ') || []
    return p.length >= 2 ? (p[0][0] + p.at(-1)![0]).toUpperCase() : (name || '?').slice(0, 2).toUpperCase()
  }

  const roleColors: Record<string, string> = { doctor: 'blue', receptionist: 'teal', accountant: 'purple', nurse: 'green', clinic_owner: 'orange' }

  const TABS: { key: TabKey; label: string }[] = [{ key: 'staff', label: 'All Staff' }, { key: 'attendance', label: 'Attendance' }, { key: 'leave', label: 'Leave Requests' }]

  const present = attendance.filter(a => a.status === 'present').length
  const absent = attendance.filter(a => a.status === 'absent').length
  const notMarked = attendance.filter(a => a.status === 'not_marked').length

  return (
    <div className="space-y-5">
      {showAdd && <AddStaffModal onClose={() => setShowAdd(false)} onCreated={() => { setShowAdd(false); loadStaff() }} />}

      <div className="page-header">
        <div><h1 className="page-title">Staff Management</h1><p className="text-ink-4 text-xs mt-0.5">{staff.length} team members</p></div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">+ Add Staff</button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-3 p-1 rounded-xl w-fit">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.key ? 'bg-white shadow-card text-ink font-semibold' : 'text-ink-3 hover:text-ink'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-4">{[...Array(8)].map((_, i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>
      ) : (
        <>
          {/* Staff List */}
          {tab === 'staff' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {staff.length === 0 ? (
                <div className="col-span-3"><EmptyState icon="👥" title="No staff added yet" desc="Add your first team member" /></div>
              ) : staff.map((s, i) => (
                <div key={s.id} className={`card hover:shadow-card-md transition-shadow anim-up stagger-${Math.min(i+1,5)}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar initials={initials(s.name)} size={10} color={roleColors[s.role] || 'blue'} />
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-semibold text-ink">{s.name}</p>
                      <p className="text-xs text-ink-4 truncate">{s.email}</p>
                    </div>
                    <div className={`w-2 h-2 rounded-full ${s.is_active ? 'bg-emerald-400' : 'bg-slate-300'}`} />
                  </div>
                  <div className="flex items-center justify-between">
                    <StatusBadge status={s.role} />
                    {s.phone && <span className="text-xs text-ink-4 font-mono">{s.phone}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Attendance */}
          {tab === 'attendance' && (
            <div className="space-y-4">
              <div className="card flex items-center gap-4">
                <div>
                  <label className="label">Date</label>
                  <input type="date" className="input-sm w-40" value={attDate}
                    onChange={e => setAttDate(e.target.value)} />
                </div>
                <div className="flex gap-4 ml-auto text-sm">
                  <span className="flex items-center gap-1.5 text-emerald-600"><span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />{present} Present</span>
                  <span className="flex items-center gap-1.5 text-red-500"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" />{absent} Absent</span>
                  <span className="flex items-center gap-1.5 text-ink-4"><span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />{notMarked} Not marked</span>
                </div>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th className="th">Staff Member</th><th className="th">Role</th><th className="th">Check In</th><th className="th">Check Out</th><th className="th">Status</th><th className="th">Mark</th></tr></thead>
                  <tbody>
                    {attendance.map(a => (
                      <tr key={a.user_id} className="tr">
                        <td className="td">
                          <div className="flex items-center gap-2.5">
                            <Avatar initials={initials(a.name)} size={8} color={roleColors[a.role] || 'blue'} />
                            <span className="font-medium text-sm">{a.name}</span>
                          </div>
                        </td>
                        <td className="td"><StatusBadge status={a.role} /></td>
                        <td className="td font-mono text-xs">{a.check_in || '—'}</td>
                        <td className="td font-mono text-xs">{a.check_out || '—'}</td>
                        <td className="td"><StatusBadge status={a.status} /></td>
                        <td className="td">
                          <div className="flex gap-1">
                            {[{s:'present',l:'P',cls:'btn-success'},{s:'absent',l:'A',cls:'btn-danger'},{s:'half_day',l:'H',cls:'btn-secondary'},{s:'leave',l:'L',cls:'btn-ghost'}].map(({s,l,cls}) => (
                              <button key={s} onClick={() => markAtt(a.user_id, s)}
                                disabled={saving === a.user_id}
                                className={`${cls} text-xs px-2 py-1 ${a.status === s ? 'ring-2 ring-offset-1 ring-brand-400' : ''}`}>
                                {saving === a.user_id ? '…' : l}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Leave Requests */}
          {tab === 'leave' && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th className="th">Staff</th><th className="th">From</th><th className="th">To</th><th className="th">Days</th><th className="th">Reason</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
                <tbody>
                  {leaves.length === 0 ? (
                    <tr><td colSpan={7} className="td text-center text-ink-4 py-10">No leave requests</td></tr>
                  ) : leaves.map(l => {
                    const days = Math.ceil((new Date(l.to_date).getTime() - new Date(l.from_date).getTime()) / 86400000) + 1
                    return (
                      <tr key={l.id} className="tr">
                        <td className="td font-medium text-sm">{l.user_name}</td>
                        <td className="td text-xs">{l.from_date}</td>
                        <td className="td text-xs">{l.to_date}</td>
                        <td className="td"><span className="badge-blue">{days}d</span></td>
                        <td className="td text-xs text-ink-3 max-w-[180px] truncate">{l.reason}</td>
                        <td className="td"><StatusBadge status={l.status} /></td>
                        <td className="td">
                          {l.status === 'pending' && (
                            <div className="flex gap-1">
                              <button className="btn-success text-xs px-2 py-1">Approve</button>
                              <button className="btn-danger text-xs px-2 py-1">Reject</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
