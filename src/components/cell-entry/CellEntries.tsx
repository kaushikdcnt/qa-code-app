import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, ClipboardList, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import Modal from '../Modal'
import CellEntryForm from './CellEntryForm'
import { entriesApi } from '../../services/api'
import type { ProductionEntry } from '../../types'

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
  const [pendingDelete, setPendingDelete] = useState<ProductionEntry | null>(null)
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

  const visibleEntries = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return entries
    return entries.filter((entry) =>
      [entry.cell, entry.chemistry, entry.coilType, entry.make, entry.testingPersonEmployeeCode, entry.helper]
        .some((value) => value.toLowerCase().includes(term)),
    )
  }, [entries, query])

  return (
    <section className="entry-content">
      <div className="entries-heading">
        <div className="page-heading">
          <h1>Cell Entry</h1>
        </div>
        <button className="entry-submit add-entry-button" onClick={() => setModalOpen(true)}><Plus size={18} /> Add cell entry</button>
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
                  <th>Testing Person</th>
                  <th>Helper</th>
                  <th>Date and Time</th>
                  <th className="cell-actions"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visibleEntries.map((entry, index) => (
                  <tr key={entry.id} className={entry.id === lastAddedId ? 'row-new' : ''}>
                    <td className="cell-num">{visibleEntries.length - index}</td>
                    <td className="cell-strong">{entry.cell}</td>
                    <td><span className="tag">{entry.chemistry}</span></td>
                    <td>{entry.coilType}</td>
                    <td>{entry.make}</td>
                    <td>{entry.testingPersonEmployeeCode}</td>
                    <td>{entry.helper || '—'}</td>
                    <td className="cell-date">{formatDateTime(entry.dateTime)}</td>
                    <td className="cell-actions">
                      <button className="icon-button row-delete" aria-label={`Delete entry ${entry.cell}`} title="Delete entry" onClick={() => setPendingDelete(entry)}>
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

      {pendingDelete && (
        <Modal title="Delete this entry?" onClose={closeDeleteDialog}>
          <div className="delete-dialog">
            <p>
              Cell <strong>{pendingDelete.cell}</strong> ({pendingDelete.chemistry} · {pendingDelete.coilType} · {pendingDelete.make}),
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
    </section>
  )
}
