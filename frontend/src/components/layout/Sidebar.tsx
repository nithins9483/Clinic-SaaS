import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Avatar, StatusBadge } from '../ui'

const NAV = [
  { path: '/dashboard',     label: 'Dashboard',    icon: '◉', roles: ['*'] },
  { path: '/appointments',  label: 'Appointments', icon: '📅', roles: ['*'] },
  { path: '/patients',      label: 'Patients',     icon: '👤', roles: ['*'] },
  { path: '/doctors',       label: 'Doctors',      icon: '🩺', roles: ['clinic_owner','receptionist','super_admin'] },
  { path: '/billing',       label: 'Billing',      icon: '₹', roles: ['clinic_owner','accountant','receptionist','super_admin'] },
  { path: '/reports',       label: 'Reports',      icon: '📊', roles: ['clinic_owner','accountant','super_admin'] },
  { path: '/staff',         label: 'Staff',        icon: '👥', roles: ['clinic_owner','super_admin'] },
  { path: '/settings',      label: 'Settings',     icon: '⚙', roles: ['clinic_owner','super_admin'] },
  { path: '/subscription',  label: 'Subscription', icon: '⚡', roles: ['clinic_owner','super_admin'] },
]

export default function Sidebar() {
  const { user, clinic, logout } = useAuth()
  const navigate = useNavigate()

  const allowed = (roles: string[]) =>
    roles.includes('*') || roles.includes(user?.role || '')

  return (
    <aside className="w-60 min-h-screen bg-white sidebar-shadow flex flex-col flex-shrink-0 border-r border-border">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 flex items-center justify-center text-white text-sm font-bold shadow-sm">
            C
          </div>
          <div>
            <p className="font-display font-bold text-ink text-sm leading-tight">ClinicOS</p>
            <p className="text-[10px] text-ink-4 leading-tight truncate max-w-[120px]">
              {clinic?.name || 'Loading…'}
            </p>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto">
        <p className="text-[10px] font-semibold text-ink-4 uppercase tracking-wider px-3 mb-1">Main Menu</p>
        {NAV.map(item => !allowed(item.roles) ? null : (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="w-5 text-center text-base leading-none">{item.icon}</span>
            <span className="text-sm">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Plan badge */}
      <div className="px-3 py-2 border-t border-border">
        <div className="px-3 py-2 rounded-xl bg-surface-2 flex items-center gap-2">
          <StatusBadge status={clinic?.subscription_plan || 'trial'} />
          <span className="text-xs text-ink-4 ml-auto">{clinic?.city || 'India'}</span>
        </div>
      </div>

      {/* User */}
      <div className="px-2 pb-3 border-t border-border pt-2">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-surface-2 transition-colors cursor-pointer">
          <Avatar initials={user?.avatar_initials || user?.name?.[0]} size={8} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-ink truncate">{user?.name}</p>
            <p className="text-[10px] text-ink-4 truncate capitalize">{user?.role?.replace('_', ' ')}</p>
          </div>
          <button
            onClick={() => { logout(); navigate('/login') }}
            className="text-ink-4 hover:text-red-500 transition-colors"
            title="Sign out"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </div>
    </aside>
  )
}
