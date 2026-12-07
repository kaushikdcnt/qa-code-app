import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, Check, ImagePlus, X } from 'lucide-react'
import { entriesApi } from '../../services/api'
import type { ProductionEntryDraft } from '../../types'

const emptyEntry: ProductionEntryDraft = {
  cell: '',
  chemistry: 'LPD',
  coilType: '100',
  make: 'EVE',
  testingPersonEmployeeCode: '',
  helper: '',
  dateTime: '',
}

export default function CellEntryForm() {
  const [form, setForm] = useState<ProductionEntryDraft>(emptyEntry)
  const [status, setStatus] = useState('')
  const [scanStatus, setScanStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const isError = status.startsWith('Could not')

  function setField<K extends keyof ProductionEntryDraft>(key: K, value: ProductionEntryDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus('')
    setSaving(true)
    try {
      await entriesApi.create(form)
      setForm(emptyEntry)
      setStatus('Entry submitted successfully.')
    } catch {
      setStatus('Could not submit the entry. Please try again.')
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
    setScanStatus('')
    if (!window.BarcodeDetector) {
      setScanStatus('Barcode scanning is not supported by this browser. Try Chrome or Edge.')
      return
    }
    let bitmap: ImageBitmap | undefined
    try {
      const detector = await createBarcodeDetector()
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
    <section className="entry-content">
      <div className="dashboard-heading">
        <p className="dashboard-eyebrow">PRODUCTION DETAILS</p>
        <h1>Cell Entry</h1>
      </div>
      <form className="entry-form" onSubmit={handleSubmit}>
        <div className="entry-form-grid">
          <div className="entry-field cell-entry-field"><label htmlFor="cell-value">Cell</label>
            <input id="cell-value" value={form.cell} onChange={(event) => setField('cell', event.target.value)} placeholder="Enter cell or scan a code" required />
            <div className="cell-scan-actions"><button type="button" className="scan-button" onClick={() => { setScanStatus(''); setCameraOpen(true) }}><Camera size={17} /> Scan QR Code</button><label className="scan-button" htmlFor="cell-barcode-image"><ImagePlus size={17} /> Attach Barcode Image</label><input id="cell-barcode-image" className="file-input-hidden" type="file" accept="image/*" onChange={(event) => { void scanImage(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} /></div>
            {scanStatus && <span className={`scan-message ${scanStatus.startsWith('No ') || scanStatus.startsWith('Could not') || scanStatus.startsWith('Barcode scanning') ? 'scan-error' : ''}`} role="status">{scanStatus}</span>}
          </div>
          <label className="entry-field"><span>Chemistry</span>
            <select value={form.chemistry} onChange={(event) => setField('chemistry', event.target.value as ProductionEntryDraft['chemistry'])}>
              <option value="LPD">LPD</option>
              <option value="AMC">AMC</option>
            </select>
          </label>
          <label className="entry-field"><span>Coil Type</span>
            <select value={form.coilType} onChange={(event) => setField('coilType', event.target.value as ProductionEntryDraft['coilType'])}>
              <option value="100">100</option>
              <option value="150">150</option>
              <option value="230">230</option>
              <option value="314">314</option>
            </select>
          </label>
          <label className="entry-field"><span>Make</span>
            <select value={form.make} onChange={(event) => setField('make', event.target.value as ProductionEntryDraft['make'])}>
              <option value="EVE">EVE</option>
              <option value="GP">GP</option>
            </select>
          </label>
          <label className="entry-field"><span>Testing Person / Employee Code</span>
            <input value={form.testingPersonEmployeeCode} onChange={(event) => setField('testingPersonEmployeeCode', event.target.value)} placeholder="Enter name or employee code" required />
          </label>
          <label className="entry-field"><span>Helper</span>
            <input value={form.helper} onChange={(event) => setField('helper', event.target.value)} placeholder="Enter helper name" />
          </label>
          <label className="entry-field"><span>Date and Time</span>
            <input type="datetime-local" value={form.dateTime} onChange={(event) => setField('dateTime', event.target.value)} required />
          </label>
        </div>
        <div className="entry-form-footer">
          {status && (
            <p className={`entry-status ${isError ? 'entry-error' : ''}`} role="status">
              {!isError && <Check size={15} />}{status}
            </p>
          )}
          <button className="entry-submit" type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit entry'}</button>
        </div>
      </form>
      {cameraOpen && <CameraScanner onDetected={acceptScannedValue} onClose={() => setCameraOpen(false)} />}
    </section>
  )
}

const barcodeFormats = ['qr_code', 'code_128', 'code_39', 'code_93', 'ean_13', 'ean_8', 'itf', 'upc_a', 'upc_e', 'codabar', 'data_matrix', 'aztec', 'pdf417']

async function createBarcodeDetector() {
  const Detector = window.BarcodeDetector
  if (!Detector) throw new Error('Unsupported barcode scanner')
  const supported = await Detector.getSupportedFormats?.()
  const formats = supported ? barcodeFormats.filter((format) => supported.includes(format)) : undefined
  return new Detector(formats?.length ? { formats } : undefined)
}

function CameraScanner({ onDetected, onClose }: { onDetected: (value: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let stream: MediaStream | undefined
    let timer: number | undefined
    let scanning = false

    async function start() {
      if (!window.BarcodeDetector) {
        setError('Code scanning is not supported by this browser. Try Chrome or Edge.')
        return
      }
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
        const detector = await createBarcodeDetector()
        timer = window.setInterval(async () => {
          if (!active || scanning || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return
          scanning = true
          try {
            const results = await detector.detect(video)
            if (active && results[0]?.rawValue) onDetected(results[0].rawValue)
          } catch {
            setError('Could not read the code. Hold it steady and try again.')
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
  }, [onDetected])

  return <div className="scanner-overlay"><section className="scanner-dialog" role="dialog" aria-modal="true" aria-labelledby="scanner-title"><div className="scanner-header"><div><p className="dashboard-eyebrow">CELL ENTRY</p><h2 id="scanner-title">Scan QR Code or Barcode</h2></div><button type="button" className="icon-button" aria-label="Close scanner" onClick={onClose}><X size={19} /></button></div><div className="scanner-view">{!error && <video ref={videoRef} muted playsInline />}{error && <p>{error}</p>}<span className="scanner-guide" /></div><p className="scanner-help">Point the camera at a code. Cell will fill automatically.</p><button type="button" className="scanner-cancel" onClick={onClose}>Cancel</button></section></div>
}
