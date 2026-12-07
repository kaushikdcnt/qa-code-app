import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { hasSession } from '../lib/session'

export default function RequireLogin({ children }: { children: ReactNode }) {
  return hasSession() ? <>{children}</> : <Navigate to="/login" replace />
}
