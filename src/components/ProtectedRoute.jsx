import { Navigate } from 'react-router-dom'
import { useAppStore } from '@/store/useAppStore'

export function ProtectedRoute({ children, allowedRoles }) {
  const { user, profile } = useAppStore()
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && profile && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/" replace />
  }
  return children
}
