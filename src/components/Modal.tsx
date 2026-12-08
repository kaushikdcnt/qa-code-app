import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  title: string
  eyebrow?: string
  /** Extra controls shown in the header, before the close button. */
  headerActions?: ReactNode
  className?: string
  onClose: () => void
  children: ReactNode
}

export default function Modal({ title, eyebrow, headerActions, className, onClose, children }: ModalProps) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  return (
    <div className="modal-overlay">
      <section className={`modal-dialog ${className ?? ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-header">
          <div>
            {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
            <h2 id="modal-title">{title}</h2>
          </div>
          <div className="modal-header-actions">
            {headerActions}
            <button type="button" className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button>
          </div>
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  )
}
