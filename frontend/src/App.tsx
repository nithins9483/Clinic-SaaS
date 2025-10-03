import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/layout/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import LoginPage from './pages/auth/Login'
import Dashboard from './pages/dashboard/Dashboard'
import Appointments from './pages/appointments/Appointments'
import Patients from './pages/patients/Patients'
import Doctors from './pages/doctors/Doctors'
import Billing from './pages/billing/Billing'
import Reports from './pages/reports/Reports'
import Staff from './pages/staff/Staff'
import Settings from './pages/settings/Settings'
import Subscription from './pages/subscription/Subscription'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard"    element={<Dashboard />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="appointments/new" element={<Appointments />} />
            <Route path="patients"     element={<Patients />} />
            <Route path="patients/new" element={<Patients />} />
            <Route path="doctors"      element={<Doctors />} />
            <Route path="billing"      element={<Billing />} />
            <Route path="billing/new"  element={<Billing />} />
            <Route path="reports"      element={<Reports />} />
            <Route path="staff"        element={<Staff />} />
            <Route path="staff/attendance" element={<Staff />} />
            <Route path="settings"     element={<Settings />} />
            <Route path="subscription" element={<Subscription />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
