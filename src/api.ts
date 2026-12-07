import type { Note, NoteDraft } from './types'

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

export const notesApi = {
  list: () => request<Note[]>('/notes?_sort=updatedAt&_order=desc'),
  create: (draft: NoteDraft) =>
    request<Note>('/notes', {
      method: 'POST',
      body: JSON.stringify({ ...draft, id: crypto.randomUUID(), updatedAt: new Date().toISOString() }),
    }),
  update: (note: Note) =>
    request<Note>(`/notes/${encodeURIComponent(note.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...note, updatedAt: new Date().toISOString() }),
    }),
  remove: (id: string) => request<void>(`/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
