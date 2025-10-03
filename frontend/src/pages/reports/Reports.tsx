import { useEffect, useState } from 'react'
import api from '../../api/client'
import { StatCard, BarChart, Spinner } from '../../components/ui'

type Tab = 'revenue' | 'appointments' | 'patients' | 'outstanding'

export default function Reports() {
  const [tab, setTab] = useState<Tab>('revenue')
  const [revenue, setRevenue] = useState<any>(null)
  const [apptStats, setApptStats] = useState<any>(null)
  const [patientStats, setPatientStats] = useState<any>(null)
  const [outstanding, setOutstanding] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 29); return d.toISOString().split('T')[0]
  })
  const [dateTo] = useState(() => new Date().toISOString().split('T')[0])

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.get(`/api/reports/revenue?date_from=${dateFrom}&date_to=${dateTo}`),
      api.get(`/api/reports/appointments?date_from=${dateFrom}&date_to=${dateTo}`),
      api.get('/api/reports/patients'),
      api.get('/api/reports/outstanding')
    ]).then(([r, a, p, o]) => {
      setRevenue(r.data); setApptStats(a.data); setPatientStats(p.data); setOutstanding(o.data)
    }).finally(() => setLoading(false))
  }, [dateFrom])

  const TABS: { key: Tab; label: string; icon: string }[] = [
    { key: 'revenue',      label: 'Revenue',      icon: '₹' },
    { key: 'appointments', label: 'Appointments',  icon: '📅' },
    { key: 'patients',     label: 'Patients',      icon: '👤' },
    { key: 'outstanding',  label: 'Outstanding',   icon: '⚠️' },
  ]

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div><h1 className="page-title">Reports & Analytics</h1></div>
        <div className="flex items-center gap-2">
          <div>
            <label className="label">From</label>
            <input type="date" className="input-sm" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div>
            <label className="label">To</label>
            <input type="date" className="input-sm" value={dateTo} readOnly />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-3 p-1 rounded-xl w-fit">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t.key ? 'bg-white shadow-card text-ink font-semibold' : 'text-ink-3 hover:text-ink'}`}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-4">{[...Array(8)].map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}</div>
      ) : (
        <>
          {/* Revenue Tab */}
          {tab === 'revenue' && revenue && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <StatCard label="Total Billed" value={`₹${revenue.total_billed.toLocaleString('en-IN')}`} color="blue"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>} />
                <StatCard label="Total Collected" value={`₹${revenue.total_collected.toLocaleString('en-IN')}`} color="green"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>} />
                <StatCard label="Total Pending" value={`₹${revenue.total_pending.toLocaleString('en-IN')}`} color="red"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>} />
              </div>
              <div className="card-lg">
                <h3 className="font-display font-semibold text-ink mb-4">Daily Collections</h3>
                <BarChart data={revenue.data} valueKey="collected" labelKey="date" color="#0c8ee8" />
              </div>
              <div className="card-lg">
                <h3 className="font-display font-semibold text-ink mb-3">Daily Breakdown</h3>
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th className="th">Date</th><th className="th text-right">Billed (₹)</th><th className="th text-right">Collected (₹)</th><th className="th text-right">Pending (₹)</th></tr></thead>
                    <tbody>
                      {revenue.data.filter((d: any) => d.billed > 0 || d.collected > 0).map((d: any, i: number) => (
                        <tr key={i} className="tr">
                          <td className="td text-sm">{d.date}</td>
                          <td className="td text-right font-mono text-sm">₹{d.billed.toLocaleString('en-IN')}</td>
                          <td className="td text-right font-mono text-sm text-emerald-600">₹{d.collected.toLocaleString('en-IN')}</td>
                          <td className="td text-right font-mono text-sm text-red-500">₹{(d.billed - d.collected).toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Appointments Tab */}
          {tab === 'appointments' && apptStats && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <StatCard label="Total Appointments" value={apptStats.total} color="blue"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>} />
                <StatCard label="Completed" value={`${apptStats.completed} (${apptStats.completion_rate}%)`} color="green"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>} />
                <StatCard label="Cancelled / No-show" value={`${apptStats.cancelled + apptStats.no_show}`} color="red"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>} />
              </div>
              <div className="card-lg">
                <h3 className="font-display font-semibold text-ink mb-4">Status Distribution</h3>
                <div className="space-y-3">
                  {Object.entries(apptStats.by_status || {}).map(([status, count]: [string, any]) => {
                    const pct = apptStats.total > 0 ? Math.round((count / apptStats.total) * 100) : 0
                    const colors: Record<string, string> = { completed: 'bg-emerald-500', cancelled: 'bg-red-400', no_show: 'bg-slate-400', scheduled: 'bg-brand-500', confirmed: 'bg-teal-500', checked_in: 'bg-violet-500', in_progress: 'bg-amber-500' }
                    return (
                      <div key={status} className="flex items-center gap-3">
                        <span className="text-sm text-ink-3 w-28 capitalize">{status.replace('_', ' ')}</span>
                        <div className="flex-1 bg-surface-3 rounded-full h-2.5 overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-700 ${colors[status] || 'bg-slate-400'}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-sm font-semibold text-ink w-16 text-right">{count} <span className="text-ink-4 font-normal text-xs">({pct}%)</span></span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Patients Tab */}
          {tab === 'patients' && patientStats && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard label="Total Patients" value={patientStats.total_patients.toLocaleString('en-IN')} color="blue"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>} />
                <StatCard label="New This Month" value={patientStats.new_this_month} sub={`vs ${patientStats.new_last_month} last month`} color="teal"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>} />
                <StatCard label="Repeat Patients" value={patientStats.repeat_patients} sub={`${patientStats.repeat_rate}% of total`} color="green"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.51"/></svg>} />
                <StatCard label="New Patient Rate" value={`${patientStats.new_patient_rate}%`} color="purple"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>} />
              </div>
              <div className="card-lg">
                <h3 className="font-display font-semibold text-ink mb-4">Patient Growth</h3>
                <div className="grid grid-cols-2 gap-8">
                  {[
                    { label: 'New Patients', value: patientStats.new_this_month, max: Math.max(patientStats.new_this_month, patientStats.new_last_month), color: 'bg-brand-500' },
                    { label: 'Repeat Patients', value: patientStats.repeat_patients, max: patientStats.total_patients, color: 'bg-teal-500' },
                  ].map(m => (
                    <div key={m.label}>
                      <div className="flex justify-between mb-2"><span className="text-sm text-ink-2 font-medium">{m.label}</span><span className="font-bold text-ink">{m.value}</span></div>
                      <div className="h-3 bg-surface-3 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${m.color} transition-all duration-700`}
                          style={{ width: m.max > 0 ? `${(m.value / m.max) * 100}%` : '0%' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Outstanding Tab */}
          {tab === 'outstanding' && outstanding && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <StatCard label="Total Outstanding" value={`₹${outstanding.total_outstanding.toLocaleString('en-IN')}`} color="red"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>} />
                <StatCard label="Pending Invoices" value={outstanding.count} color="orange"
                  icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>} />
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th className="th">Invoice</th><th className="th">Date</th><th className="th">Patient</th><th className="th text-right">Total</th><th className="th text-right">Paid</th><th className="th text-right">Balance</th><th className="th">Status</th></tr></thead>
                  <tbody>
                    {outstanding.invoices.length === 0 ? (
                      <tr><td colSpan={7} className="td text-center text-ink-4 py-8">No outstanding payments 🎉</td></tr>
                    ) : outstanding.invoices.map((inv: any) => (
                      <tr key={inv.id} className="tr">
                        <td className="td font-mono text-xs text-brand-600">{inv.invoice_number}</td>
                        <td className="td text-xs">{inv.invoice_date}</td>
                        <td className="td font-medium text-sm">{inv.patient_name}</td>
                        <td className="td text-right font-mono text-sm">₹{inv.total.toLocaleString('en-IN')}</td>
                        <td className="td text-right font-mono text-sm text-emerald-600">₹{inv.amount_paid.toLocaleString('en-IN')}</td>
                        <td className="td text-right font-mono text-sm font-bold text-red-500">₹{inv.balance.toLocaleString('en-IN')}</td>
                        <td className="td"><span className="badge-yellow">{inv.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
