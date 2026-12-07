export type NoteColor = 'cream' | 'lavender' | 'peach' | 'sage' | 'blue'

export interface Note {
  id: string
  title: string
  body: string
  color: NoteColor
  pinned: boolean
  updatedAt: string
}

export type NoteDraft = Pick<Note, 'title' | 'body' | 'color' | 'pinned'>
