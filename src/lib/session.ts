import type { LocalUser } from '../types'

const SESSION_KEY = 'belding-qa-code-info-user'

export type SessionUser = Pick<LocalUser, 'id' | 'name' | 'empcode'>

export function saveSession(user: SessionUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, name: user.name, empcode: user.empcode }))
}

export function hasSession() {
  return localStorage.getItem(SESSION_KEY) !== null
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}
