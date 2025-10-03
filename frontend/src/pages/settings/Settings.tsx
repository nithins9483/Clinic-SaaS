import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { StatusBadge } from '../../components/ui'

const CLINIC_TYPES = [
  { value: 'general', label: 'General Medicine' }, { value: 'dental', label: 'Dental' },
  { value: 'skin', label: 'Skin & Dermatology' }, { value: 'physio', label: 'Physiotherapy' },
  { value: 'ayurveda', label: 'Ayurveda' }, { value: 'multi', label: 'Multi-Specialty' },
]

const ROLE_PERMISSIONS: Record<string, string[]> = {
  clinic_owner:  ['Dashboard', 'Appointments', 'Patients', 'Doctors', 'Billing', 'Reports', 'Staff', 'Settings', 'Subscription'],
  doctor:        ['Dashboard', 'Appointments (own)', 'Patients', 'EMR'],
  receptionist:  ['Dashboard', 'Appointments', 'Patients (add/edit)', 'Billing (create)'],
  accountant:    ['Dashboard', 'Billing (full)', 'Reports (financial)'],
  nurse:         ['Dashboard', 'Appointments (read)', 'Patients (read)', 'Vitals'],
}

export default function Settings() {
  const { user, clinic } = useAuth()
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="page-header"><h1 className="page-title">Settings</h1></div>

      {/* Clinic Profile */}
      <div className="card-lg">
        <h2 className="font-display font-semibold text-ink mb-5 flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center text-sm">🏥</span>
          Clinic Profile
        </h2>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div><label className="label">Clinic Name</label><input className="input" defaultValue={clinic?.name} /></div>
          <div>
            <label className="label">Clinic Type</label>
            <select className="select" defaultValue={clinic?.type}>
              {CLINIC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div><label className="label">Phone</label><input className="input" defaultValue={clinic?.phone} /></div>
          <div><label className="label">Email</label><input type="email" className="input" defaultValue={clinic?.email} /></div>
          <div><label className="label">City</label><input className="input" defaultValue={clinic?.city} /></div>
          <div><label className="label">GSTIN</label><input className="input" placeholder="29ABCDE1234F1Z5" /></div>
        </div>
        <div><label className="label">Full Address</label><textarea className="input min-h-[60px]" defaultValue="" /></div>
      </div>

      {/* Your Account */}
      <div className="card-lg">
        <h2 className="font-display font-semibold text-ink mb-5 flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center text-sm">👤</span>
          Your Account
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Full Name</label><input className="input" defaultValue={user?.name} /></div>
          <div><label className="label">Email</label><input type="email" className="input" defaultValue={user?.email} readOnly className="input bg-surface-3 cursor-not-allowed" /></div>
          <div><label className="label">Phone</label><input className="input" defaultValue={user?.phone} /></div>
          <div>
            <label className="label">Role</label>
            <div className="flex items-center gap-2 mt-1"><StatusBadge status={user?.role || ''} /></div>
          </div>
        </div>
      </div>

      {/* Billing Preferences */}
      <div className="card-lg">
        <h2 className="font-display font-semibold text-ink mb-5 flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-sm">₹</span>
          Billing Preferences
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">Currency</label>
            <select className="select"><option value="INR">₹ Indian Rupee (INR)</option><option value="USD">$ US Dollar (USD)</option></select>
          </div>
          <div>
            <label className="label">Default GST Rate (%)</label>
            <input type="number" className="input" defaultValue={0} min={0} max={28} />
          </div>
          <div>
            <label className="label">Invoice Prefix</label>
            <input className="input" defaultValue="INV" placeholder="e.g. MED, CLN" />
          </div>
        </div>
      </div>

      {/* Role Permissions */}
      <div className="card-lg">
        <h2 className="font-display font-semibold text-ink mb-5 flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center text-sm">🔐</span>
          Role Permissions Matrix
        </h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="th">Role</th>
                <th className="th">Permissions</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(ROLE_PERMISSIONS).map(([role, perms]) => (
                <tr key={role} className="tr">
                  <td className="td w-40"><StatusBadge status={role} /></td>
                  <td className="td">
                    <div className="flex flex-wrap gap-1.5">
                      {perms.map(p => (
                        <span key={p} className="badge badge-gray text-[11px]">{p}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ink-4 mt-3">Super Admin has full access to all features across all clinics.</p>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3">
        <button onClick={handleSave} className="btn-primary px-8">Save Changes</button>
        {saved && (
          <span className="text-emerald-600 text-sm flex items-center gap-1.5 anim-fade">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            Saved!
          </span>
        )}
      </div>
    </div>
  )
}
