import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Award, Check, ClipboardList, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import Modal from '../Modal'
import CellEntryForm from './CellEntryForm'
import GradingModal from './GradingModal'
import { entriesApi } from '../../services/api'
import type { ProductionEntry, ProductionEntryDraft } from '../../types'

function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value || '—'
  return date.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function CellEntries() {
  const [entries, setEntries] = useState<ProductionEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [lastAddedId, setLastAddedId] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [gradingOpen, setGradingOpen] = useState(false)
  const closeGrading = useCallback(() => setGradingOpen(false), [])
  const [pendingDelete, setPendingDelete] = useState<ProductionEntry | null>(null)
  const [viewingEntry, setViewingEntry] = useState<ProductionEntry | null>(null)
  const [editingEntry, setEditingEntry] = useState(false)
  const [editDraft, setEditDraft] = useState<ProductionEntryDraft | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const loadEntries = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      setEntries(await entriesApi.list())
    } catch {
      setLoadError('Could not load cell entries. Is the local database running? (npm run server)')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadEntries() }, [loadEntries])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => { setNotice(''); setLastAddedId(null) }, 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const closeModal = useCallback(() => setModalOpen(false), [])

  function handleSaved(entry: ProductionEntry) {
    setEntries((current) => [entry, ...current])
    setLastAddedId(entry.id)
    setNotice('Entry added')
    setQuery('')
    setModalOpen(false)
  }

  const closeDeleteDialog = useCallback(() => {
    if (deleting) return
    setPendingDelete(null)
    setDeleteError('')
  }, [deleting])

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await entriesApi.remove(pendingDelete.id)
      setEntries((current) => current.filter((entry) => entry.id !== pendingDelete.id))
      setNotice('Entry deleted')
      setPendingDelete(null)
    } catch {
      setDeleteError('Could not delete the entry. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  function startEditing(entry: ProductionEntry) {
    setEditDraft({
      cell: entry.cell,
      chemistry: entry.chemistry,
      cellType: entry.cellType,
      make: entry.make,
      testingPersonEmployeeCode: entry.testingPersonEmployeeCode,
      helper: entry.helper,
    })
    setEditError('')
    setEditingEntry(true)
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!viewingEntry || !editDraft) return
    setSavingEdit(true)
    setEditError('')
    try {
      const updated = await entriesApi.update(viewingEntry.id, editDraft)
      setEntries((current) => current.map((entry) => entry.id === updated.id ? updated : entry))
      setViewingEntry(updated)
      setEditingEntry(false)
    } catch {
      setEditError('Could not save changes. Please try again.')
    } finally {
      setSavingEdit(false)
    }
  }

  const visibleEntries = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return entries
    return entries.filter((entry) =>
      [entry.cell, entry.chemistry, entry.cellType, entry.make, entry.testingPersonEmployeeCode, entry.helper]
        .some((value) => value.toLowerCase().includes(term)),
    )
  }, [entries, query])

  return (
    <section className="entry-content">
      <div className="entries-heading">
        <div className="page-heading">
          <h1>Cell Entry</h1>
        </div>
        <div className="entries-heading-actions">
          <button className="entry-cancel start-grading-button" onClick={() => setGradingOpen(true)}><Award size={18} /> Start grading</button>
          <button className="entry-submit add-entry-button" onClick={() => setModalOpen(true)}><Plus size={18} /> Add cell entry</button>
        </div>
      </div>

      <div className="entries-card">
        <div className="entries-toolbar">
          <div className="entries-count"><strong>{entries.length}</strong> {entries.length === 1 ? 'cell' : 'cells'}</div>
          {notice && <span className="entry-status" role="status"><Check size={15} className="icon icon--green" /> {notice}</span>}
          <div className="entries-tools">
            <label className="entries-search">
              <Search size={16} className="icon icon--blue" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cells…" aria-label="Search cell entries" />
            </label>
            <button className="icon-button" aria-label="Refresh list" onClick={() => void loadEntries()}><RefreshCw size={17} className="icon icon--teal" /></button>
          </div>
        </div>

        {loading ? (
          <div className="entries-state"><span className="loader" /> Loading entries…</div>
        ) : loadError ? (
          <div className="entries-state entry-error">{loadError}</div>
        ) : entries.length === 0 ? (
          <div className="entries-state">
            <div className="empty-state-icon icon-chip icon-chip--blue"><ClipboardList size={24} /></div>
            <strong>No cells yet</strong>
            <span>Click “Add cell entry” to add the first one.</span>
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="entries-state">No cells match “{query}”.</div>
        ) : (
          <div className="entries-table-wrap">
            <table className="entries-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Cell</th>
                  <th>Chemistry</th>
                  <th>Cell Type</th>
                  <th>Make</th>
                  <th className="cell-actions"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visibleEntries.map((entry, index) => (
                  <tr
                    key={entry.id}
                    className={`entry-row ${entry.id === lastAddedId ? 'row-new' : ''}`}
                    onClick={() => setViewingEntry(entry)}
                    onKeyDown={(event) => {
                      if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                        event.preventDefault()
                        setViewingEntry(entry)
                      }
                    }}
                    tabIndex={0}
                    aria-label={`View details for cell ${entry.cell}`}
                  >
                    <td className="cell-num">{visibleEntries.length - index}</td>
                    <td className="cell-strong">{entry.cell}</td>
                    <td><span className="tag">{entry.chemistry}</span></td>
                    <td>{entry.cellType}</td>
                    <td>{entry.make}</td>
                    <td className="cell-actions">
                      <button className="icon-button row-delete" aria-label={`Delete entry ${entry.cell}`} title="Delete entry" onClick={(event) => { event.stopPropagation(); setPendingDelete(entry) }}>
                        <Trash2 size={16} className="icon icon--red" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <Modal title="Add cell entry" onClose={closeModal}>
          <CellEntryForm onSaved={handleSaved} onCancel={closeModal} />
        </Modal>
      )}

      {gradingOpen && (
        <GradingModal
          onClose={closeGrading}
          formatDateTime={formatDateTime}
          onEntryAdded={handleSaved}
          onEntryUpdated={(updated) => {
            setEntries((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
            setLastAddedId(updated.id)
            setNotice(`Grading saved for ${updated.cell}`)
          }}
        />
      )}

      {pendingDelete && (
        <Modal title="Delete this entry?" onClose={closeDeleteDialog}>
          <div className="delete-dialog">
            <p>
              Cell <strong>{pendingDelete.cell}</strong> ({pendingDelete.chemistry} · {pendingDelete.cellType} · {pendingDelete.make}),
              added {formatDateTime(pendingDelete.dateTime)}, will be permanently removed. This cannot be undone.
            </p>
            {deleteError && <p className="entry-status entry-error" role="alert">{deleteError}</p>}
            <div className="entry-form-actions">
              <button className="entry-cancel" type="button" onClick={closeDeleteDialog} disabled={deleting}>Cancel</button>
              <button className="entry-submit danger-button" type="button" onClick={() => void confirmDelete()} disabled={deleting}>
                <Trash2 size={16} /> {deleting ? 'Deleting…' : 'Delete entry'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {viewingEntry && (
        <Modal title={editingEntry ? 'Edit cell entry' : 'Cell entry details'} eyebrow="CELL ENTRY" onClose={() => { setViewingEntry(null); setEditingEntry(false); setEditDraft(null); setEditError('') }}>
          {editingEntry && editDraft ? (
            <form className="entry-edit-form" onSubmit={(event) => void saveEdit(event)}>
              <label className="entry-field"><span>Cell</span><input required value={editDraft.cell} onChange={(event) => setEditDraft({ ...editDraft, cell: event.target.value })} /></label>
              <label className="entry-field"><span>Chemistry</span><select value={editDraft.chemistry} onChange={(event) => setEditDraft({ ...editDraft, chemistry: event.target.value as ProductionEntryDraft['chemistry'] })}><option value="LFP">LFP</option><option value="NMC">NMC</option></select></label>
              <label className="entry-field"><span>Cell Type</span><select value={editDraft.cellType} onChange={(event) => setEditDraft({ ...editDraft, cellType: event.target.value as ProductionEntryDraft['cellType'] })}><option value="100">100</option><option value="150">150</option><option value="230">230</option><option value="314">314</option></select></label>
              <label className="entry-field"><span>Make</span><select value={editDraft.make} onChange={(event) => setEditDraft({ ...editDraft, make: event.target.value as ProductionEntryDraft['make'] })}><option value="EVE">EVE</option><option value="GP">GP</option></select></label>
              <label className="entry-field"><span>Testing Person / Employee Code</span><input required value={editDraft.testingPersonEmployeeCode} onChange={(event) => setEditDraft({ ...editDraft, testingPersonEmployeeCode: event.target.value })} /></label>
              <label className="entry-field"><span>Helper</span><input value={editDraft.helper} onChange={(event) => setEditDraft({ ...editDraft, helper: event.target.value })} /></label>
              {editError && <p className="entry-status entry-error" role="alert">{editError}</p>}
              <div className="entry-form-actions">
                <button className="entry-cancel" type="button" onClick={() => { setEditingEntry(false); setEditError('') }} disabled={savingEdit}>Cancel</button>
                <button className="entry-submit" type="submit" disabled={savingEdit}>{savingEdit ? 'Saving…' : 'Save changes'}</button>
              </div>
            </form>
          ) : (
            <>
              <dl className="entry-details">
                <div><dt>Cell</dt><dd>{viewingEntry.cell}</dd></div>
                <div><dt>Chemistry</dt><dd>{viewingEntry.chemistry}</dd></div>
                <div><dt>Cell Type</dt><dd>{viewingEntry.cellType}</dd></div>
                <div><dt>Make</dt><dd>{viewingEntry.make}</dd></div>
                <div><dt>Testing Person / Employee Code</dt><dd>{viewingEntry.testingPersonEmployeeCode}</dd></div>
                <div><dt>Helper</dt><dd>{viewingEntry.helper || '—'}</dd></div>
                <div><dt>Date and Time</dt><dd>{formatDateTime(viewingEntry.dateTime)}</dd></div>
              </dl>
              <div className="entry-form-actions entry-detail-actions"><button className="entry-submit" type="button" onClick={() => startEditing(viewingEntry)}>Edit</button></div>
            </>
          )}
        </Modal>
      )}
    </section>
  )
}
