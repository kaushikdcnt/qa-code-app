import { useState, type FormEvent } from 'react'
import { Camera, Check, CircleAlert, ImagePlus, Loader2, Plus, Info, ScanLine } from 'lucide-react'
import Modal from '../Modal'
import CameraScanner, { readCodeFromImage } from './CameraScanner'
import CellEntryForm from './CellEntryForm'
import { entriesApi } from '../../services/api'
import type { ProductionEntry } from '../../types'

type Lookup =
  | { state: 'idle' }
  | { state: 'reading' }
  | { state: 'loading'; code: string }
  | { state: 'found'; code: string; entry: ProductionEntry }
  | { state: 'not-found'; code: string }
  | { state: 'adding'; code: string }
  | { state: 'error'; message: string }

interface GradingModalProps {
  onClose: () => void
  formatDateTime: (value: string) => string
  /** A new entry was created from this screen (cell was not in the list). */
  onEntryAdded: (entry: ProductionEntry) => void
  /** Voltage / IR were saved on an existing entry; the modal closes right after. */
  onEntryUpdated: (entry: ProductionEntry) => void
}

export default function GradingModal({ onClose, formatDateTime, onEntryAdded, onEntryUpdated }: GradingModalProps) {
  const [cameraOpen, setCameraOpen] = useState(false)
  const [lookup, setLookup] = useState<Lookup>({ state: 'idle' })

  async function findEntry(rawValue: string) {
    const code = rawValue.trim()
    setCameraOpen(false)
    if (!code) return
    setLookup({ state: 'loading', code })
    try {
      const [entry] = await entriesApi.findByCell(code)
      setLookup(entry ? { state: 'found', code, entry } : { state: 'not-found', code })
    } catch {
      setLookup({ state: 'error', message: 'Could not load the entry. Check the connection and try again.' })
    }
  }

  async function attachImage(file: File | undefined) {
    if (!file) return
    setLookup({ state: 'reading' })
    try {
      const value = await readCodeFromImage(file)
      if (value) await findEntry(value)
      else setLookup({ state: 'error', message: 'No QR code or barcode found in that image.' })
    } catch {
      setLookup({ state: 'error', message: 'Could not read that image. Try a clearer QR code or barcode image.' })
    }
  }

  function handleAdded(entry: ProductionEntry) {
    onEntryAdded(entry)
    // Continue straight to grading the cell that was just added.
    setLookup({ state: 'found', code: entry.cell, entry })
  }

  function handleGraded(entry: ProductionEntry) {
    onEntryUpdated(entry)
    onClose()
  }

  // While the add form is open it has its own Scan/Attach for the Cell field.
  const headerActions = lookup.state === 'adding' ? undefined : (
    <div className="grading-header-actions">
      <button type="button" className="scan-button" onClick={() => setCameraOpen(true)} title="Scan a QR code or barcode with the camera">
        <Camera size={17} className="icon icon--blue" /><span>Scan</span>
      </button>
      <label className="scan-button" htmlFor="grading-barcode-image" title="Attach a photo of a QR code or barcode">
        <ImagePlus size={17} className="icon icon--purple" /><span>Attach</span>
      </label>
      <input id="grading-barcode-image" className="file-input-hidden" type="file" accept="image/*" onChange={(event) => { void attachImage(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
    </div>
  )

  return (
    <>
      <Modal title={lookup.state === 'adding' ? 'Add cell entry' : 'Start grading'} eyebrow="GRADING" headerActions={headerActions} onClose={onClose}>
        <div className="grading-body" aria-live="polite">
          {lookup.state === 'idle' && (
            <div className="grading-empty">
              <span className="grading-empty-icon"><ScanLine size={28} /></span>
              <strong>Scan or attach a cell code</strong>
              <span>Use <b>Scan</b> or <b>Attach</b> above. The matching cell entry will appear here.</span>
            </div>
          )}

          {(lookup.state === 'reading' || lookup.state === 'loading') && (
            <div className="grading-empty">
              <Loader2 size={26} className="grading-spinner" />
              <span>{lookup.state === 'reading' ? 'Reading code…' : <>Looking up <b>{lookup.code}</b>…</>}</span>
            </div>
          )}

          {lookup.state === 'not-found' && (
            <div className="grading-empty">
              <p className="grading-info grading-info--new"><Info size={14} /> New cell. <b className="grading-code">{lookup.code}</b> is not in the entry list yet.</p>
              <button type="button" className="entry-submit grading-add-button" onClick={() => setLookup({ state: 'adding', code: lookup.code })}>
                <Plus size={18} /> Add entry
              </button>
            </div>
          )}

          {lookup.state === 'adding' && (
            <CellEntryForm
              initialCell={lookup.code}
              onSaved={handleAdded}
              onCancel={() => setLookup({ state: 'not-found', code: lookup.code })}
            />
          )}

          {lookup.state === 'error' && (
            <div className="grading-empty grading-empty--warn">
              <span className="grading-empty-icon"><CircleAlert size={26} /></span>
              <span>{lookup.message}</span>
            </div>
          )}

          {lookup.state === 'found' && (
            <div className="grading-result" key={lookup.entry.id}>
              <p className="grading-info grading-info--present"><Info size={14} /> Cell present. Added on <b>{formatDateTime(lookup.entry.dateTime)}</b></p>
              <div className="grading-entry">
                <div className="grading-cell grading-cell--hero">
                  <span className="grading-cell-label">Cell</span>
                  <span className="grading-cell-value grading-code">{lookup.entry.cell}</span>
                </div>
                <div className="grading-cell"><span className="grading-cell-label">Chemistry</span><span className="grading-cell-value">{lookup.entry.chemistry}</span></div>
                <div className="grading-cell"><span className="grading-cell-label">Cell Type</span><span className="grading-cell-value">{lookup.entry.cellType}</span></div>
                <div className="grading-cell"><span className="grading-cell-label">Make</span><span className="grading-cell-value">{lookup.entry.make}</span></div>
                <div className="grading-cell"><span className="grading-cell-label">Testing Person / Employee Code</span><span className="grading-cell-value">{lookup.entry.testingPersonEmployeeCode}</span></div>
                <div className="grading-cell"><span className="grading-cell-label">Helper</span><span className="grading-cell-value">{lookup.entry.helper || '—'}</span></div>
                <div className="grading-cell"><span className="grading-cell-label">Date and Time</span><span className="grading-cell-value">{formatDateTime(lookup.entry.dateTime)}</span></div>
              </div>
              <GradingForm entry={lookup.entry} onSaved={handleGraded} />
            </div>
          )}
        </div>
      </Modal>
      {cameraOpen && (
        <CameraScanner eyebrow="GRADING" help="Point the camera at a cell code. Its entry will open automatically." onDetected={(value) => void findEntry(value)} onClose={() => setCameraOpen(false)} />
      )}
    </>
  )
}

function GradingForm({ entry, onSaved }: { entry: ProductionEntry; onSaved: (entry: ProductionEntry) => void }) {
  const [voltage, setVoltage] = useState(entry.voltage?.toString() ?? '')
  const [ir, setIr] = useState(entry.ir?.toString() ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaved(false)
    const voltageValue = Number(voltage)
    const irValue = Number(ir)
    if (!Number.isFinite(voltageValue) || !Number.isFinite(irValue)) {
      setError('Enter valid numbers for Voltage and IR.')
      return
    }
    setSaving(true)
    try {
      const updated = await entriesApi.saveGrading(entry.id, { voltage: voltageValue, ir: irValue })
      setSaved(true)
      onSaved(updated)
    } catch {
      setError('Could not save the grading. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="grading-form" onSubmit={(event) => void handleSubmit(event)}>
      <div className="grading-form-fields">
        <label className="entry-field"><span>Voltage (V) <span className="required-mark" aria-hidden="true">*</span></span>
          <input type="number" inputMode="decimal" step="any" min="0" required autoFocus value={voltage} onChange={(event) => { setVoltage(event.target.value); setSaved(false) }} placeholder="e.g. 3.285" />
        </label>
        <label className="entry-field"><span>IR (mΩ) <span className="required-mark" aria-hidden="true">*</span></span>
          <input type="number" inputMode="decimal" step="any" min="0" required value={ir} onChange={(event) => { setIr(event.target.value); setSaved(false) }} placeholder="e.g. 0.18" />
        </label>
      </div>
      <div className="entry-form-footer">
        {error ? <p className="entry-status entry-error" role="alert">{error}</p>
          : saved ? <span className="entry-status" role="status"><Check size={15} className="icon icon--green" /> Grading saved</span>
          : <span />}
        <div className="entry-form-actions">
          <button className="entry-submit" type="submit" disabled={saving}>{saving ? 'Saving…' : entry.gradedAt ? 'Update grading' : 'Save grading'}</button>
        </div>
      </div>
    </form>
  )
}
