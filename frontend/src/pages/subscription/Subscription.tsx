import { useAuth } from '../../context/AuthContext'
import { StatusBadge } from '../../components/ui'

const PLANS = [
  {
    key: 'trial', name: '14-Day Trial', price: 0, cycle: 'free',
    color: 'border-slate-200 bg-white',
    highlight: false,
    features: ['1 Doctor', 'Up to 50 patients', 'Basic appointments', 'Billing', 'Email support']
  },
  {
    key: 'basic', name: 'Basic', price: 999, cycle: '/month',
    color: 'border-brand-200 bg-white',
    highlight: false,
    features: ['3 Doctors', 'Unlimited patients', 'Appointments + EMR', 'Billing & Invoices', 'Reports', 'WhatsApp reminders', 'Email support']
  },
  {
    key: 'pro', name: 'Pro', price: 2499, cycle: '/month',
    color: 'border-brand-500 bg-brand-600',
    highlight: true,
    features: ['10 Doctors', 'Unlimited patients', 'Full EMR + Prescriptions', 'GST Billing', 'Advanced Reports', 'Staff attendance', 'WhatsApp + SMS', 'Priority support', 'PDF exports']
  },
  {
    key: 'multi_branch', name: 'Multi-Branch', price: 4999, cycle: '/month',
    color: 'border-violet-300 bg-white',
    highlight: false,
    features: ['Unlimited Doctors', 'Unlimited patients', 'Multi-branch management', 'Everything in Pro', 'Dedicated account manager', 'Custom branding', 'API access', 'SLA support']
  },
]

export default function Subscription() {
  const { clinic } = useAuth()
  const currentPlan = clinic?.subscription_plan || 'trial'

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Subscription</h1>
          <p className="text-ink-4 text-xs mt-0.5">Manage your ClinicOS plan</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-ink-3">Current plan:</span>
          <StatusBadge status={currentPlan} />
        </div>
      </div>

      {/* Current plan info */}
      <div className="card-lg bg-gradient-to-r from-brand-50 to-teal-50 border-brand-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-ink-3 mb-1">Your Current Plan</p>
            <p className="font-display font-bold text-ink text-xl capitalize">{currentPlan.replace('_', ' ')} Plan</p>
            <p className="text-ink-3 text-sm mt-1">
              {clinic?.subscription_plan === 'trial' ? '14-day free trial — no credit card required' : 'Active subscription'}
            </p>
          </div>
          <div className="text-right">
            {currentPlan === 'trial' && (
              <p className="text-amber-600 font-semibold text-sm mb-1">⚡ Upgrade to unlock all features</p>
            )}
            <button className="btn-primary">Manage Billing</button>
          </div>
        </div>
      </div>

      {/* Plans grid */}
      <div>
        <h2 className="font-display font-semibold text-ink text-lg mb-5 text-center">Choose a Plan</h2>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {PLANS.map(plan => (
            <div key={plan.key}
              className={`rounded-2xl border-2 p-5 flex flex-col transition-all hover:shadow-card-lg ${plan.color} ${currentPlan === plan.key ? 'ring-2 ring-brand-500 ring-offset-2' : ''}`}>
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <p className={`font-display font-bold ${plan.highlight ? 'text-white' : 'text-ink'}`}>{plan.name}</p>
                  {currentPlan === plan.key && <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${plan.highlight ? 'bg-white/20 text-white' : 'bg-brand-100 text-brand-700'}`}>Current</span>}
                  {plan.highlight && currentPlan !== plan.key && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/20 text-white">Popular</span>}
                </div>
                <div className={`text-3xl font-display font-bold ${plan.highlight ? 'text-white' : 'text-ink'}`}>
                  {plan.price === 0 ? 'Free' : `₹${plan.price.toLocaleString('en-IN')}`}
                  <span className={`text-sm font-normal ${plan.highlight ? 'text-white/70' : 'text-ink-4'}`}>{plan.cycle}</span>
                </div>
              </div>

              <ul className="space-y-2 flex-1 mb-5">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <svg className={`w-4 h-4 flex-shrink-0 mt-0.5 ${plan.highlight ? 'text-teal-300' : 'text-emerald-500'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    <span className={plan.highlight ? 'text-white/90' : 'text-ink-2'}>{f}</span>
                  </li>
                ))}
              </ul>

              {currentPlan === plan.key ? (
                <button disabled className={`btn w-full justify-center py-2 text-sm opacity-60 cursor-not-allowed ${plan.highlight ? 'bg-white/20 text-white' : 'btn-secondary'}`}>
                  Current Plan
                </button>
              ) : (
                <button className={`btn w-full justify-center py-2 text-sm ${plan.highlight ? 'bg-white text-brand-600 hover:bg-white/90 font-bold' : 'btn-primary'}`}>
                  {currentPlan === 'trial' ? 'Start Plan' : 'Switch Plan'}
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-ink-4 mt-4">All prices in INR · GST applicable · Cancel anytime</p>
      </div>

      {/* Feature comparison */}
      <div className="card-lg">
        <h3 className="font-display font-semibold text-ink mb-4">Feature Comparison</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="th">Feature</th>
                {PLANS.map(p => <th key={p.key} className="th text-center">{p.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {[
                ['Doctors', '1', '3', '10', 'Unlimited'],
                ['Patients', '50', 'Unlimited', 'Unlimited', 'Unlimited'],
                ['Appointments', '✓', '✓', '✓', '✓'],
                ['EMR & Prescriptions', '—', '✓', '✓', '✓'],
                ['GST Billing', '—', '✓', '✓', '✓'],
                ['Reports', 'Basic', 'Basic', 'Advanced', 'Advanced'],
                ['Staff Management', '—', '—', '✓', '✓'],
                ['Multi-Branch', '—', '—', '—', '✓'],
                ['WhatsApp Reminders', '—', '✓', '✓', '✓'],
                ['API Access', '—', '—', '—', '✓'],
              ].map(([feature, ...vals]) => (
                <tr key={feature} className="tr">
                  <td className="td font-medium text-sm">{feature}</td>
                  {vals.map((v, i) => (
                    <td key={i} className="td text-center text-sm">
                      {v === '✓' ? <span className="text-emerald-500 font-bold">✓</span>
                       : v === '—' ? <span className="text-ink-4">—</span>
                       : <span className="text-ink-2">{v}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
