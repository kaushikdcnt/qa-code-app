import type { LocalUser, LocalUserDraft, ProductionEntry, ProductionEntryDraft } from '../types'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (!response.ok) {
    throw new Error(`Local database request failed (${response.status})`)
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export const usersApi = {
  findByEmpcode: async (empcode: string) => {
    const users = await request<LocalUser[]>(`/users?empcode=${encodeURIComponent(empcode)}`)
    return users[0] ?? null
  },
  create: (draft: LocalUserDraft) =>
    request<LocalUser>('/users', {
      method: 'POST',
      body: JSON.stringify({ ...draft, id: crypto.randomUUID(), createdAt: new Date().toISOString() }),
    }),
}

export const entriesApi = {
  list: () => request<ProductionEntry[]>('/formEntries?_sort=createdAt&_order=desc'),
  findByCell: (cell: string) =>
    request<ProductionEntry[]>(`/formEntries?cell=${encodeURIComponent(cell)}&_sort=createdAt&_order=desc`),
  remove: (id: string) => request<void>(`/formEntries/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  update: (id: string, draft: ProductionEntryDraft) =>
    request<ProductionEntry>(`/formEntries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(draft),
    }),
  saveGrading: (id: string, grading: { voltage: number; ir: number }) =>
    request<ProductionEntry>(`/formEntries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...grading, gradedAt: new Date().toISOString() }),
    }),
  create: (draft: ProductionEntryDraft) => {
    const now = new Date().toISOString()
    return request<ProductionEntry>('/formEntries', {
      method: 'POST',
      body: JSON.stringify({ ...draft, id: crypto.randomUUID(), dateTime: now, createdAt: now }),
    })
  },
}
