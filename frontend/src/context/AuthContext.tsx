import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '../api/client'

export interface ClinicUser {
  id: number; name: string; email: string; phone?: string
  role: string; avatar_initials?: string; clinic_id?: number
}
export interface Clinic {
  id: number; name: string; slug: string; type: string
  phone?: string; email?: string; city?: string
  subscription_plan: string; settings: Record<string, any>
}

interface AuthCtx {
  user: ClinicUser | null
  clinic: Clinic | null
  token: string | null
  loading: boolean
  login: (token: string, user: ClinicUser, clinic: Clinic | null) => void
  logout: () => void
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClinicUser | null>(null)
  const [clinic, setClinic] = useState<Clinic | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) {
      setToken(t)
      api.get('/api/auth/me')
        .then(r => { setUser(r.data.user); setClinic(r.data.clinic) })
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false))
    } else setLoading(false)
  }, [])

  const login = (t: string, u: ClinicUser, c: Clinic | null) => {
    localStorage.setItem('token', t); setToken(t); setUser(u); setClinic(c)
  }
  const logout = () => {
    localStorage.removeItem('token'); setToken(null); setUser(null); setClinic(null)
  }

  return <Ctx.Provider value={{ user, clinic, token, loading, login, logout }}>{children}</Ctx.Provider>
}

export const useAuth = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be inside AuthProvider')
  return c
}
