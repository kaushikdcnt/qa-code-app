import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, ImagePlus, X } from 'lucide-react'
import { entriesApi } from '../../services/api'
import { getSession } from '../../lib/session'
import { createBarcodeDetector } from '../../lib/barcode'
import type { ProductionEntry, ProductionEntryDraft } from '../../types'

const emptyEntry: ProductionEntryDraft = {
  cell: '',
  chemistry: 'LPD',
  coilType: '100',
  make: 'EVE',
  testingPersonEmployeeCode: '',
  helper: '',
}

interface CellEntryFormProps {
  onSaved: (entry: ProductionEntry) => void
  onCancel: () => void
}

export default function CellEntryForm({ onSaved, onCancel }: CellEntryFormProps) {
  // Testing person is always the logged-in user's employee code.
  const [form, setForm] = useState<ProductionEntryDraft>(() => ({ ...emptyEntry, testingPersonEmployeeCode: getSession()?.empcode ?? '' }))
  const [error, setError] = useState('')
  const [scanStatus, setScanStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)

  function setField<K extends keyof ProductionEntryDraft>(key: K, value: ProductionEntryDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const empcode = getSession()?.empcode
    if (!empcode) {
      setError('Your session has expired. Please log in again.')
      return
    }
    setSaving(true)
    try {
      const entry = await entriesApi.create({ ...form, testingPersonEmployeeCode: empcode })
      onSaved(entry)
    } catch {
      setError('Could not submit the entry. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  function acceptScannedValue(value: string) {
    setField('cell', value)
    setScanStatus('Cell filled from code.')
    setCameraOpen(false)
  }

  async function scanImage(file: File | undefined) {
    if (!file) return
    setScanStatus('Reading code…')
    let bitmap: ImageBitmap | undefined
    try {
      const detector = createBarcodeDetector()
      bitmap = await createImageBitmap(file)
      const results = await detector.detect(bitmap)
      if (results[0]?.rawValue) acceptScannedValue(results[0].rawValue)
      else setScanStatus('No QR code or barcode found in that image.')
    } catch {
      setScanStatus('Could not read that image. Try a clearer QR code or barcode image.')
    } finally {
      bitmap?.close()
    }
  }

  return (
    <>
      <form className="entry-form entry-form-modal" onSubmit={handleSubmit}>
        <p className="required-note"><RequiredMark /> Required fields</p>
        <div className="entry-form-grid entry-form-layout">
          <div className="entry-field field-full cell-entry-field"><label htmlFor="cell-value">Cell <RequiredMark /></label>
            <input id="cell-value" value={form.cell} onChange={(event) => setField('cell', event.target.value)} placeholder="Enter cell or scan a code" required />
            <div className="cell-scan-actions"><button type="button" className="scan-button" title="Scan a QR code or barcode with the camera" onClick={() => { setScanStatus(''); setCameraOpen(true) }}><Camera size={17} /> Scan</button><label className="scan-button" htmlFor="cell-barcode-image" title="Attach a photo of a QR code or barcode"><ImagePlus size={17} /> Attach</label><input id="cell-barcode-image" className="file-input-hidden" type="file" accept="image/*" onChange={(event) => { void scanImage(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} /></div>
            {scanStatus && <span className={`scan-message ${scanStatus.startsWith('No ') || scanStatus.startsWith('Could not') ? 'scan-error' : ''}`} role="status">{scanStatus}</span>}
          </div>
          <label className="entry-field field-third"><span>Chemistry <RequiredMark /></span>
            <select required value={form.chemistry} onChange={(event) => setField('chemistry', event.target.value as ProductionEntryDraft['chemistry'])}>
              <option value="LPD">LPD</option>
              <option value="AMC">AMC</option>
            </select>
          </label>
          <label className="entry-field field-third"><span>Coil Type <RequiredMark /></span>
            <select required value={form.coilType} onChange={(event) => setField('coilType', event.target.value as ProductionEntryDraft['coilType'])}>
              <option value="100">100</option>
              <option value="150">150</option>
              <option value="230">230</option>
              <option value="314">314</option>
            </select>
          </label>
          <label className="entry-field field-third"><span>Make <RequiredMark /></span>
            <select required value={form.make} onChange={(event) => setField('make', event.target.value as ProductionEntryDraft['make'])}>
              <option value="EVE">EVE</option>
              <option value="GP">GP</option>
            </select>
          </label>
          <label className="entry-field field-half"><span>Testing Person / Employee Code <RequiredMark /></span>
            <input className="input-locked" value={form.testingPersonEmployeeCode} readOnly aria-readonly="true" title="Filled from your login" />
            <small className="field-hint">Filled automatically from your login</small>
          </label>
          <label className="entry-field field-half"><span>Helper <span className="optional-tag">(optional)</span></span>
            <input value={form.helper} onChange={(event) => setField('helper', event.target.value)} placeholder="Enter helper name" />
          </label>
        </div>
        <div className="entry-form-footer">
          {error ? <p className="entry-status entry-error" role="alert">{error}</p> : <span />}
          <div className="entry-form-actions">
            <button className="entry-cancel" type="button" onClick={onCancel} disabled={saving}>Cancel</button>
            <button className="entry-submit" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save entry'}</button>
          </div>
        </div>
      </form>
      {cameraOpen && <CameraScanner onDetected={acceptScannedValue} onClose={() => setCameraOpen(false)} />}
    </>
  )
}

function RequiredMark() {
  return <span className="required-mark" aria-hidden="true">*</span>
}

function CameraScanner({ onDetected, onClose }: { onDetected: (value: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')
  // Keep the latest callback in a ref so parent re-renders don't restart the camera.
  const onDetectedRef = useRef(onDetected)
  onDetectedRef.current = onDetected

  useEffect(() => {
    let active = true
    let stream: MediaStream | undefined
    let timer: number | undefined
    let scanning = false

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera access is unavailable. Attach a barcode image instead.')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
        if (!active) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        const detector = createBarcodeDetector()
        timer = window.setInterval(async () => {
          if (!active || scanning || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return
          scanning = true
          try {
            const results = await detector.detect(video)
            if (active && results[0]?.rawValue) onDetectedRef.current(results[0].rawValue)
          } catch {
            // A single unreadable frame is normal; keep scanning.
          } finally {
            scanning = false
          }
        }, 250)
      } catch {
        setError('Camera access was denied or unavailable. Attach a barcode image instead.')
      }
    }

    void start()
    return () => {
      active = false
      if (timer !== undefined) window.clearInterval(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return <div className="scanner-overlay"><section className="scanner-dialog" role="dialog" aria-modal="true" aria-labelledby="scanner-title"><div className="scanner-header"><div><p className="dashboard-eyebrow">CELL ENTRY</p><h2 id="scanner-title">Scan QR Code or Barcode</h2></div><button type="button" className="icon-button" aria-label="Close scanner" onClick={onClose}><X size={19} /></button></div><div className="scanner-view">{!error && <video ref={videoRef} muted playsInline />}{error && <p>{error}</p>}<span className="scanner-guide" /></div><p className="scanner-help">Point the camera at a code. Cell will fill automatically.</p><button type="button" className="scanner-cancel" onClick={onClose}>Cancel</button></section></div>
}
