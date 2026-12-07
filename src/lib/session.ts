import type { LocalUser } from '../types'

const SESSION_KEY = 'belding-qa-code-info-user'

export type SessionUser = Pick<LocalUser, 'id' | 'name' | 'empcode'>

export function saveSession(user: SessionUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, name: user.name, empcode: user.empcode }))
}

export function getSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as SessionUser) : null
  } catch {
    return null
  }
}

export function getUserInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function hasSession() {
  return localStorage.getItem(SESSION_KEY) !== null
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}
