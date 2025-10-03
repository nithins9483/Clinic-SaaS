import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Spinner } from '../ui'

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface-2">
      <div className="text-center">
        <Spinner size={8} />
        <p className="text-ink-4 text-sm mt-3">Loading ClinicOS…</p>
      </div>
    </div>
  )
  return token ? <>{children}</> : <Navigate to="/login" replace />
}
