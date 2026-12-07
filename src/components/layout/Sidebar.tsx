import { useState } from 'react'
import { ClipboardList, Eraser, MoreHorizontal, X } from 'lucide-react'
import BrandLogo from '../BrandLogo'
import { getSession, getUserInitials } from '../../lib/session'

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const [cacheMessage, setCacheMessage] = useState('')
  const user = getSession()
  const userName = user?.name || user?.empcode || 'User'

  async function cleanCache() {
    try {
      if ('caches' in window) {
        const cacheNames = await window.caches.keys()
        await Promise.all(cacheNames.map((cacheName) => window.caches.delete(cacheName)))
      }
      setCacheMessage('Cache cleared')
    } catch {
      setCacheMessage('Could not clear cache')
    }
    window.setTimeout(() => setCacheMessage(''), 3000)
  }

  return (
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="brand">
        <BrandLogo />
        <button className="icon-button mobile-close" aria-label="Close menu" onClick={onClose}><X size={17} /></button>
      </div>

      <div className="nav-label">WORKSPACE</div>
      <nav className="main-nav">
        <button className="nav-item active" aria-current="page" onClick={onClose}>
          <span className="icon-chip icon-chip--blue"><ClipboardList size={20} /></span><span>Cell Entry</span>
        </button>
      </nav>

      <div className="sidebar-bottom">
        <button className="nav-item clean-cache-button" onClick={cleanCache}><span className="icon-chip icon-chip--orange"><Eraser size={18} /></span><span>Clean cache</span></button>
        {cacheMessage && <div className="cache-message" role="status">{cacheMessage}</div>}
        <div className="profile">
          <div className="avatar">{getUserInitials(userName)}</div>
          <div className="profile-copy"><strong>{userName}</strong><small>Personal space</small></div>
          <MoreHorizontal size={19} />
        </div>
      </div>
    </aside>
  )
}
