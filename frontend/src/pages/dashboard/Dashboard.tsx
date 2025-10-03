import { useEffect, useState } from 'react'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { StatCard, StatusBadge, BarChart, Spinner } from '../../components/ui'

const QUICK_ACTIONS = [
  { label: 'New Appointment', icon: '📅', href: '/appointments/new', color: 'bg-brand-50 hover:bg-brand-100 text-brand-700' },
  { label: 'Add Patient',     icon: '👤', href: '/patients/new',     color: 'bg-teal-50 hover:bg-teal-100 text-teal-700' },
  { label: 'Create Invoice',  icon: '₹',  href: '/billing/new',      color: 'bg-amber-50 hover:bg-amber-100 text-amber-700' },
  { label: 'Mark Attendance', icon: '✅', href: '/staff/attendance',  color: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700' },
]

export default function Dashboard() {
  const { user, clinic } = useAuth()
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/dashboard/stats').then(r => setStats(r.data)).finally(() => setLoading(false))
  }, [])

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between anim-up">
        <div>
          <h1 className="font-display font-bold text-ink text-2xl">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ').slice(0,2).join(' ')} 👋
          </h1>
          <p className="text-ink-3 text-sm mt-0.5">{today} · {clinic?.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <a href="/appointments/new" className="btn-primary">
            <span>+</span> New Appointment
          </a>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-4 gap-3 anim-up stagger-1">
        {QUICK_ACTIONS.map(a => (
          <a key={a.label} href={a.href}
             className={`flex items-center gap-2.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-150 ${a.color}`}>
            <span className="text-lg">{a.icon}</span> {a.label}
          </a>
        ))}
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Today's Appointments" value={stats?.today_appointments ?? 0}
            sub="total scheduled" color="blue"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>} />
          <StatCard label="Waiting / Checked In" value={stats?.patients_waiting ?? 0}
            sub="in queue right now" color="orange"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>} />
          <StatCard label="Revenue Today" value={`₹${(stats?.revenue_today ?? 0).toLocaleString('en-IN')}`}
            sub="collected so far" color="green" trend={8}
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>} />
          <StatCard label="Pending Payments" value={`₹${(stats?.pending_payments ?? 0).toLocaleString('en-IN')}`}
            sub="outstanding balance" color="red"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>} />
          <StatCard label="Completed Today" value={stats?.completed_today ?? 0}
            sub="consultations done" color="teal"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>} />
          <StatCard label="Follow-ups Due" value={stats?.follow_ups_due ?? 0}
            sub="due today" color="purple"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>} />
          <StatCard label="Total Patients" value={(stats?.total_patients ?? 0).toLocaleString('en-IN')}
            sub={`${stats?.new_patients_month ?? 0} new this month`} color="blue"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>} />
          <StatCard label="Staff Present" value={stats?.staff_present ?? 0}
            sub="checked in today" color="green"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>} />
        </div>
      )}

      {/* Bottom row */}
      <div className="grid grid-cols-3 gap-5">
        {/* Revenue chart */}
        <div className="card-lg col-span-2 anim-up stagger-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-ink">Revenue — Last 7 Days</h3>
            <span className="text-xs text-ink-4 bg-surface-2 px-2.5 py-1 rounded-full">INR</span>
          </div>
          {loading ? <div className="skeleton h-32 rounded-xl" /> : (
            <BarChart data={stats?.revenue_chart || []} valueKey="revenue" labelKey="date" color="#0c8ee8" />
          )}
        </div>

        {/* Today's queue */}
        <div className="card-lg anim-up stagger-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-ink">Today's Queue</h3>
            <span className="badge-blue text-[10px]">{stats?.today_appointments_list?.length ?? 0} total</span>
          </div>
          {loading ? (
            <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
          ) : !stats?.today_appointments_list?.length ? (
            <p className="text-ink-4 text-sm text-center py-8">No appointments today</p>
          ) : (
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {stats.today_appointments_list.map((a: any) => (
                <div key={a.id} className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-surface-2 transition-colors">
                  <div className="w-6 h-6 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 text-xs font-bold flex-shrink-0">
                    {a.token || '#'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">{a.patient_name}</p>
                    <p className="text-[10px] text-ink-4">{a.time} · {a.doctor_name?.split(' ').slice(-1)[0]}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
          <a href="/appointments" className="mt-3 block text-center text-xs text-brand-600 hover:underline font-medium">
            View all appointments →
          </a>
        </div>
      </div>
    </div>
  )
}
