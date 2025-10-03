import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { Spinner } from '../../components/ui'

const CLINIC_TYPES = [
  { value: 'general', label: 'General Medicine' },
  { value: 'dental',  label: 'Dental Clinic' },
  { value: 'skin',    label: 'Skin & Dermatology' },
  { value: 'physio',  label: 'Physiotherapy' },
  { value: 'ayurveda',label: 'Ayurveda' },
  { value: 'multi',   label: 'Multi-Specialty' },
]

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [form, setForm] = useState({ clinic_name: '', clinic_type: 'general', owner_name: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true)
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register-clinic'
      const payload = mode === 'login'
        ? { email: form.email, password: form.password }
        : { clinic_name: form.clinic_name, clinic_type: form.clinic_type, owner_name: form.owner_name, email: form.email, password: form.password, phone: form.phone }
      const res = await api.post(endpoint, payload)
      login(res.data.access_token, res.data.user, res.data.clinic)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Something went wrong. Please try again.')
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex bg-surface-2">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col w-1/2 bg-gradient-to-br from-brand-700 via-brand-600 to-teal-600 p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs><pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="white"/>
            </pattern></defs>
            <rect width="100%" height="100%" fill="url(#dots)"/>
          </svg>
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center font-bold text-white text-xl">C</div>
            <span className="font-display font-bold text-white text-xl">ClinicOS</span>
          </div>

          <h1 className="font-display font-bold text-white text-4xl leading-tight mb-4">
            The modern platform for Indian clinics
          </h1>
          <p className="text-brand-100 text-lg mb-10">
            Manage appointments, patients, billing and your team — all in one place.
          </p>

          <div className="space-y-4">
            {[
              { icon: '📅', title: 'Smart Scheduling', desc: 'Appointment calendar with token queue & reminders' },
              { icon: '📋', title: 'Digital EMR', desc: 'Prescriptions, diagnosis, vitals & follow-ups' },
              { icon: '₹',  title: 'GST Billing',  desc: 'Invoices, UPI payments & daily collections' },
              { icon: '📊', title: 'Reports',       desc: 'Revenue, patient trends & doctor performance' },
            ].map(f => (
              <div key={f.title} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-base flex-shrink-0">{f.icon}</div>
                <div>
                  <p className="font-semibold text-white text-sm">{f.title}</p>
                  <p className="text-brand-200 text-xs">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-auto">
          <p className="text-brand-200 text-xs">Trusted by 500+ clinics across India</p>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="font-display font-bold text-ink text-2xl mb-1">
              {mode === 'login' ? 'Welcome back' : 'Start your free trial'}
            </h2>
            <p className="text-ink-3 text-sm">
              {mode === 'login' ? 'Sign in to your clinic dashboard' : '14-day free trial, no credit card required'}
            </p>
          </div>

          {/* Demo hint */}
          {mode === 'login' && (
            <div className="mb-5 p-3 bg-brand-50 border border-brand-100 rounded-xl text-xs text-brand-700">
              <strong>Demo credentials:</strong><br/>
              owner@medicare.clinic / demo1234<br/>
              receptionist@medicare.clinic / demo1234
            </div>
          )}

          {/* Tabs */}
          <div className="flex bg-surface-3 rounded-xl p-1 mb-6 gap-1">
            {(['login', 'register'] as const).map(m => (
              <button key={m} onClick={() => { setMode(m); setError('') }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === m ? 'bg-white shadow-card text-ink font-semibold' : 'text-ink-3 hover:text-ink'}`}>
                {m === 'login' ? 'Sign In' : 'Register Clinic'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Clinic Name</label>
                    <input className="input" placeholder="MediCare Clinic" value={form.clinic_name}
                      onChange={e => set('clinic_name', e.target.value)} required />
                  </div>
                  <div>
                    <label className="label">Clinic Type</label>
                    <select className="select" value={form.clinic_type} onChange={e => set('clinic_type', e.target.value)}>
                      {CLINIC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label">Your Name (Owner)</label>
                  <input className="input" placeholder="Dr. Firstname Lastname" value={form.owner_name}
                    onChange={e => set('owner_name', e.target.value)} required />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input className="input" placeholder="+91 98765 43210" value={form.phone}
                    onChange={e => set('phone', e.target.value)} />
                </div>
              </>
            )}
            <div>
              <label className="label">Email Address</label>
              <input type="email" className="input" placeholder="you@clinic.com" value={form.email}
                onChange={e => set('email', e.target.value)} required />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" className="input" placeholder="••••••••" value={form.password}
                onChange={e => set('password', e.target.value)} required minLength={6} />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-red-600 text-sm anim-fade">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-2.5 disabled:opacity-60">
              {loading ? <Spinner size={4} /> : mode === 'login' ? 'Sign In' : 'Create Clinic & Continue'}
            </button>
          </form>

          <p className="text-center text-xs text-ink-4 mt-6">
            By continuing, you agree to our Terms of Service & Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  )
}
