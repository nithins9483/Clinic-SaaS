import { ReactNode, ButtonHTMLAttributes } from 'react'

// ── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 4 }: { size?: number }) {
  return (
    <div
      className={`w-${size} h-${size} rounded-full border-2 border-brand-200 border-t-brand-600 anim-spin`}
      style={{ width: `${size * 4}px`, height: `${size * 4}px` }}
    />
  )
}

// ── Avatar ───────────────────────────────────────────────────────────────────
export function Avatar({ initials, size = 8, color = 'blue' }: { initials?: string; size?: number; color?: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-brand-100 text-brand-700', teal: 'bg-teal-100 text-teal-700',
    green: 'bg-emerald-100 text-emerald-700', purple: 'bg-violet-100 text-violet-700',
    orange: 'bg-orange-100 text-orange-700', red: 'bg-red-100 text-red-700',
  }
  const s = `${size * 4}px`
  return (
    <div className={`rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 ${colors[color] || colors.blue}`}
         style={{ width: s, height: s }}>
      {initials || '?'}
    </div>
  )
}

// ── Status Badge ─────────────────────────────────────────────────────────────
const STATUS_MAP: Record<string, { cls: string; label: string }> = {
  scheduled:    { cls: 'badge-blue',   label: 'Scheduled' },
  confirmed:    { cls: 'badge-teal',   label: 'Confirmed' },
  checked_in:   { cls: 'badge-purple', label: 'Checked In' },
  in_progress:  { cls: 'badge-yellow', label: 'In Progress' },
  completed:    { cls: 'badge-green',  label: 'Completed' },
  cancelled:    { cls: 'badge-red',    label: 'Cancelled' },
  no_show:      { cls: 'badge-gray',   label: 'No Show' },
  rescheduled:  { cls: 'badge-yellow', label: 'Rescheduled' },
  paid:         { cls: 'badge-green',  label: 'Paid' },
  pending:      { cls: 'badge-yellow', label: 'Pending' },
  partial:      { cls: 'badge-blue',   label: 'Partial' },
  refunded:     { cls: 'badge-gray',   label: 'Refunded' },
  present:      { cls: 'badge-green',  label: 'Present' },
  absent:       { cls: 'badge-red',    label: 'Absent' },
  half_day:     { cls: 'badge-yellow', label: 'Half Day' },
  leave:        { cls: 'badge-purple', label: 'Leave' },
  not_marked:   { cls: 'badge-gray',   label: '—' },
  male:         { cls: 'badge-blue',   label: 'Male' },
  female:       { cls: 'badge-purple', label: 'Female' },
  other:        { cls: 'badge-gray',   label: 'Other' },
  doctor:       { cls: 'badge-blue',   label: 'Doctor' },
  receptionist: { cls: 'badge-teal',   label: 'Receptionist' },
  accountant:   { cls: 'badge-purple', label: 'Accountant' },
  nurse:        { cls: 'badge-green',  label: 'Nurse' },
  clinic_owner: { cls: 'badge-yellow', label: 'Owner' },
  trial:        { cls: 'badge-yellow', label: 'Trial' },
  basic:        { cls: 'badge-blue',   label: 'Basic' },
  pro:          { cls: 'badge-teal',   label: 'Pro' },
  multi_branch: { cls: 'badge-purple', label: 'Multi-Branch' },
}

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status?.toLowerCase()] || { cls: 'badge-gray', label: status }
  return <span className={s.cls}>{s.label}</span>
}

// ── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ title, onClose, children, width = 'max-w-lg' }:
  { title: string; onClose: () => void; children: ReactNode; width?: string }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${width} anim-up`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-display font-semibold text-ink">{title}</h2>
          <button onClick={onClose} className="btn-ghost btn-icon text-ink-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

// ── Empty State ───────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, desc }: { icon: string; title: string; desc?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-3">{icon}</div>
      <p className="font-display font-semibold text-ink mb-1">{title}</p>
      {desc && <p className="text-ink-4 text-sm max-w-xs">{desc}</p>}
    </div>
  )
}

// ── Section Header ────────────────────────────────────────────────────────────
export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-display font-semibold text-ink text-sm">{title}</h3>
      {action}
    </div>
  )
}

// ── Stats Card ────────────────────────────────────────────────────────────────
export function StatCard({
  label, value, sub, icon, color = 'blue', trend
}: {
  label: string; value: string | number; sub?: string
  icon: ReactNode; color?: string; trend?: number
}) {
  const colors: Record<string, string> = {
    blue: 'bg-brand-50 text-brand-600',
    green: 'bg-emerald-50 text-emerald-600',
    teal: 'bg-teal-50 text-teal-600',
    orange: 'bg-orange-50 text-orange-600',
    purple: 'bg-violet-50 text-violet-600',
    red: 'bg-red-50 text-red-600',
  }
  return (
    <div className="stat-card anim-up">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>{icon}</div>
        {trend !== undefined && (
          <span className={`text-xs font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-ink mt-2">{value}</p>
        <p className="text-xs font-medium text-ink-3 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-ink-4 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

// ── Confirm Dialog ────────────────────────────────────────────────────────────
export function ConfirmDialog({
  title, message, onConfirm, onCancel, danger = false
}: { title: string; message: string; onConfirm: () => void; onCancel: () => void; danger?: boolean }) {
  return (
    <div className="modal-overlay">
      <div className="modal max-w-sm anim-up">
        <div className="p-6">
          <h3 className="font-display font-bold text-ink mb-2">{title}</h3>
          <p className="text-ink-3 text-sm mb-6">{message}</p>
          <div className="flex gap-3 justify-end">
            <button onClick={onCancel} className="btn-secondary">Cancel</button>
            <button onClick={onConfirm} className={danger ? 'btn-danger' : 'btn-primary'}>Confirm</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Simple bar chart ──────────────────────────────────────────────────────────
export function BarChart({ data, valueKey, labelKey, color = '#0c8ee8' }:
  { data: any[]; valueKey: string; labelKey: string; color?: string }) {
  if (!data?.length) return null
  const max = Math.max(...data.map(d => d[valueKey] || 0)) || 1
  return (
    <div className="flex items-end gap-1.5 h-32 w-full">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
          <div className="relative w-full rounded-t-md transition-all duration-500"
               style={{ height: `${Math.max((d[valueKey] / max) * 112, 4)}px`, background: color, opacity: 0.8 }}>
            <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-ink text-white text-xs px-1.5 py-0.5 rounded
                            opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
              {typeof d[valueKey] === 'number' ? d[valueKey].toLocaleString('en-IN') : d[valueKey]}
            </div>
          </div>
          <span className="text-[10px] text-ink-4 truncate w-full text-center">{d[labelKey]}</span>
        </div>
      ))}
    </div>
  )
}
