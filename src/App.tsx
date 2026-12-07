import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Archive, Check, ChevronDown, FileText, Hash, Menu, MoreHorizontal, Pin, Plus, Search, Sparkles, Trash2, X } from 'lucide-react'
import { notesApi } from './api'
import type { Note, NoteColor, NoteDraft } from './types'

const colors: NoteColor[] = ['cream', 'lavender', 'peach', 'sage', 'blue']
const colorNames: Record<NoteColor, string> = { cream: 'Butter', lavender: 'Lilac', peach: 'Peach', sage: 'Sage', blue: 'Sky' }
const todayLabel = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()

function formatDate(value: string) {
  const date = new Date(value)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return `Today, ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function App() {
  const [notes, setNotes] = useState<Note[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [activeView, setActiveView] = useState<'all' | 'pinned'>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)

  useEffect(() => {
    notesApi.list()
      .then((data) => { setNotes(data); setError('') })
      .catch(() => setError('Could not connect to the local database. Start it with “npm run dev:all”.'))
      .finally(() => setLoading(false))
  }, [])

  const visibleNotes = useMemo(() => notes
    .filter((note) => activeView !== 'pinned' || note.pinned)
    .filter((note) => `${note.title} ${note.body}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt)), [notes, activeView, query])

  const selected = notes.find((note) => note.id === selectedId) ?? null

  async function createNote() {
    setSaving(true)
    try {
      const note = await notesApi.create({ title: '', body: '', color: 'cream', pinned: false })
      setNotes((current) => [note, ...current])
      setSelectedId(note.id)
      setError('')
    } catch { setError('Could not create a note. Check that the local database is running.') }
    finally { setSaving(false) }
  }

  async function saveNote(draft: NoteDraft) {
    if (!selected) return
    const updated = { ...selected, ...draft }
    setNotes((current) => current.map((note) => note.id === selected.id ? updated : note))
    try {
      const saved = await notesApi.update(updated)
      setNotes((current) => current.map((note) => note.id === saved.id ? saved : note))
      setError('')
    } catch { setError('Your change could not be saved. Check that the local database is running.') }
  }

  async function deleteNote(id: string) {
    setNotes((current) => current.filter((note) => note.id !== id))
    if (selectedId === id) setSelectedId(null)
    try { await notesApi.remove(id); setError('') }
    catch { setError('Could not delete that note. Check that the local database is running.') }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Sparkles size={17} /></div><span>daynote</span><button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileMenu(false)}><X size={17} /></button></div>
        <button className="new-note-button" onClick={createNote} disabled={saving}><Plus size={17} strokeWidth={2.4} /> New note <span className="shortcut">N</span></button>
        <div className="nav-label">YOUR SPACE</div>
        <nav className="main-nav">
          <button className={`nav-item ${activeView === 'all' ? 'active' : ''}`} onClick={() => { setActiveView('all'); setMobileMenu(false) }}><FileText size={17} /><span>All notes</span><span className="nav-count">{notes.length}</span></button>
          <button className={`nav-item ${activeView === 'pinned' ? 'active' : ''}`} onClick={() => { setActiveView('pinned'); setMobileMenu(false) }}><Pin size={17} /><span>Pinned</span><span className="nav-count">{notes.filter((n) => n.pinned).length}</span></button>
          <div className="nav-item muted"><Archive size={17} /><span>Archive</span></div>
        </nav>
        <div className="sidebar-bottom"><div className="local-badge"><span className="status-dot" /><div><strong>Local storage</strong><small>Your notes stay on this device</small></div><ChevronDown size={15} /></div><div className="profile"><div className="avatar">Y</div><div className="profile-copy"><strong>Your notebook</strong><small>Personal space</small></div><MoreHorizontal size={19} /></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><button className="icon-button menu-button" aria-label="Open menu" onClick={() => setMobileMenu(true)}><Menu size={19} /></button><div className="breadcrumbs"><span>My workspace</span><span className="crumb-slash">/</span><strong>{activeView === 'pinned' ? 'Pinned' : 'All notes'}</strong></div><div className="topbar-right"><span className="saved-status"><span className="status-dot" /> Saved locally</span><button className="top-new" onClick={createNote}><Plus size={16} /> New note</button></div></header>
        <div className="workspace">
          <section className="notes-column">
            <div className="page-heading"><div><div className="eyebrow">{todayLabel}</div><h1>{activeView === 'pinned' ? 'Pinned notes' : 'Your notes'} <span className="heading-sparkle">✳</span></h1><p>A quiet place for everything on your mind.</p></div><div className="note-total"><strong>{visibleNotes.length.toString().padStart(2, '0')}</strong><span>NOTES</span></div></div>
            {error && <div className="error-banner" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss"><X size={14} /></button></div>}
            <div className="search-wrap"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your notes..." aria-label="Search notes" /><kbd>⌘ K</kbd></div>
            <div className="list-label"><span>{query ? 'SEARCH RESULTS' : activeView === 'pinned' ? 'PINNED' : 'RECENT'}</span><button className="sort-button"><Hash size={14} /> Last edited <ChevronDown size={14} /></button></div>
            {loading ? <div className="loading-state"><span className="loader" />Gathering your notes...</div> : visibleNotes.length ? <div className="notes-list">{visibleNotes.map((note) => <button key={note.id} onClick={() => { setSelectedId(note.id); setMobileMenu(false) }} className={`note-row ${selectedId === note.id ? 'selected' : ''}`}><span className={`note-color-dot ${note.color}`} /><span className="note-row-content"><span className="note-row-title">{note.title || 'Untitled note'} {note.pinned && <Pin size={12} className="inline-pin" />}</span><span className="note-row-preview">{note.body || 'No additional text'}</span></span><span className="note-row-date">{formatDate(note.updatedAt)}</span></button>)}</div> : <div className="empty-list"><div className="empty-icon"><FileText size={20} /></div><strong>{query ? 'No notes found' : 'Nothing here yet'}</strong><span>{query ? 'Try a different search.' : 'Create a note and let the ideas flow.'}</span></div>}
            <button className="add-row" onClick={createNote}><Plus size={16} /> Add a note</button>
          </section>

          <section className="editor-column">
            {selected ? <NoteEditor key={selected.id} note={selected} onSave={saveNote} onDelete={() => deleteNote(selected.id)} /> : <div className="editor-empty"><div className="empty-art"><div className="art-sun" /><div className="art-paper"><span /><span /><span /><i>✳</i></div><div className="art-plant">✳</div></div><h2>Your thoughts, <em>all in one place.</em></h2><p>Select a note to read it, or start fresh with a new one.</p><button className="create-cta" onClick={createNote}><Plus size={16} /> Create a note</button><div className="editor-hint"><span>TIP</span> Press <kbd>N</kbd> to start a new note</div></div>}
          </section>
        </div>
        <footer className="footer"><span>Made for a little more clarity <span className="footer-heart">♥</span></span><span><span className="footer-dot" /> All changes saved to your local database</span></footer>
      </main>
      {mobileMenu && <button className="backdrop" aria-label="Close menu" onClick={() => setMobileMenu(false)} />}
    </div>
  )
}

function NoteEditor({ note, onSave, onDelete }: { note: Note; onSave: (draft: NoteDraft) => void; onDelete: () => void }) {
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.body)
  const [color, setColor] = useState<NoteColor>(note.color)
  const [pinned, setPinned] = useState(note.pinned)
  const [showPalette, setShowPalette] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => onSave({ title, body, color, pinned }), 500)
    return () => window.clearTimeout(timer)
  }, [title, body, color, pinned]) // Autosave after a short pause.

  function submit(event: FormEvent) { event.preventDefault() }

  return <form className="note-editor" onSubmit={submit}><div className="editor-toolbar"><div className="editing-label"><span className="edit-dot" /> EDITING NOTE <span className="toolbar-divider">/</span> <span>{formatDate(note.updatedAt)}</span></div><div className="editor-actions"><div className="palette-wrap"><button type="button" className="icon-button color-picker" aria-label="Change note color" onClick={() => setShowPalette(!showPalette)}><span className={`palette-dot ${color}`} /></button>{showPalette && <div className="palette-popover">{colors.map((option) => <button type="button" key={option} className={`palette-option ${option}`} title={colorNames[option]} aria-label={`Set ${colorNames[option]} color`} onClick={() => { setColor(option); setShowPalette(false) }}>{color === option && <Check size={14} />}</button>)}</div>}</div><button type="button" className={`icon-button ${pinned ? 'pin-active' : ''}`} aria-label={pinned ? 'Unpin note' : 'Pin note'} onClick={() => setPinned(!pinned)}><Pin size={17} /></button><button type="button" className="icon-button delete-button" aria-label="Delete note" onClick={onDelete}><Trash2 size={17} /></button></div></div><div className="editor-paper"><div className="paper-meta"><span className="paper-date">{new Date(note.updatedAt).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</span><span className="paper-private"><span className="status-dot" /> PRIVATE NOTE</span></div><input className="title-input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give your note a title..." aria-label="Note title" /><div className="editor-rule" /><textarea className="body-input" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Start writing whatever's on your mind..." aria-label="Note content" /><div className="paper-footer"><span><span className="saved-check"><Check size={11} /></span> Autosaved to your local database</span><span>{body.trim() ? body.trim().split(/\s+/).length : 0} words</span></div></div><div className="editor-bottom"><span>✳ &nbsp;Take your time. There’s no rush.</span><button type="button" className="done-button" onClick={() => onSave({ title, body, color, pinned })}>Done <Check size={15} /></button></div></form>
}

export default App
