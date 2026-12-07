import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, ClipboardList, Plus, RefreshCw, Search } from 'lucide-react'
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
    if (!lastAddedId) return
    const timer = window.setTimeout(() => setLastAddedId(null), 4000)
    return () => window.clearTimeout(timer)
  }, [lastAddedId])

  const closeModal = useCallback(() => setModalOpen(false), [])

  function handleSaved(entry: ProductionEntry) {
    setEntries((current) => [entry, ...current])
    setLastAddedId(entry.id)
    setQuery('')
    setModalOpen(false)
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
        <div className="dashboard-heading">
          <h1>Cell Entry</h1>
        </div>
        <button className="entry-submit add-entry-button" onClick={() => setModalOpen(true)}><Plus size={18} /> Add cell entry</button>
      </div>

      <div className="entries-card">
        <div className="entries-toolbar">
          <div className="entries-count"><strong>{entries.length}</strong> {entries.length === 1 ? 'cell' : 'cells'}</div>
          {lastAddedId && <span className="entry-status" role="status"><Check size={15} /> Entry added</span>}
          <div className="entries-tools">
            <label className="entries-search">
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cells…" aria-label="Search cell entries" />
            </label>
            <button className="icon-button" aria-label="Refresh list" onClick={() => void loadEntries()}><RefreshCw size={17} /></button>
          </div>
        </div>

        {loading ? (
          <div className="entries-state"><span className="loader" /> Loading entries…</div>
        ) : loadError ? (
          <div className="entries-state entry-error">{loadError}</div>
        ) : entries.length === 0 ? (
          <div className="entries-state">
            <div className="dashboard-empty-mark"><ClipboardList size={24} /></div>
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
                  <th>Coil Type</th>
                  <th>Make</th>
                  <th>Testing Person / Emp. Code</th>
                  <th>Helper</th>
                  <th>Date and Time</th>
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
    </section>
  )
}
