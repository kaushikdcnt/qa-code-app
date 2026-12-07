import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BadgeCheck, ChevronDown, ClipboardList, Clock, IdCard, LogOut, Menu } from 'lucide-react'
import { clearSession, getSession, getUserInitials } from '../../lib/session'
import { entriesApi } from '../../services/api'

function formatLoginTime(value?: string) {
  if (!value) return 'This session'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'This session'
  return date.toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function isToday(value: string) {
  const date = new Date(value)
  return date.toDateString() === new Date().toDateString()
}

interface TopbarProps {
  title: string
  onOpenMenu: () => void
}

export default function Topbar({ title, onOpenMenu }: TopbarProps) {
  const navigate = useNavigate()
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const user = getSession()
  const [entryStats, setEntryStats] = useState<{ today: number; total: number } | null>(null)

  // Refresh "your entries" counts each time the menu opens.
  useEffect(() => {
    if (!profileMenuOpen || !user?.empcode) return
    let cancelled = false
    entriesApi.list()
      .then((entries) => {
        if (cancelled) return
        const mine = entries.filter((entry) => entry.testingPersonEmployeeCode === user.empcode)
        setEntryStats({ total: mine.length, today: mine.filter((entry) => isToday(entry.dateTime)).length })
      })
      .catch(() => { if (!cancelled) setEntryStats(null) })
    return () => { cancelled = true }
  }, [profileMenuOpen, user?.empcode])

  // Close the profile menu on outside click/tap, Escape, or when focus leaves it.
  useEffect(() => {
    if (!profileMenuOpen) return
    function handlePointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setProfileMenuOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setProfileMenuOpen(false)
    }
    function handleFocusIn(event: FocusEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setProfileMenuOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('focusin', handleFocusIn)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('focusin', handleFocusIn)
    }
  }, [profileMenuOpen])
  const userName = user?.name || user?.empcode || 'User'

  function logout() {
    clearSession()
    navigate('/login', { replace: true })
  }

  return (
    <header className="topbar">
      <button className="icon-button menu-button" aria-label="Open menu" onClick={onOpenMenu}><Menu size={19} /></button>
      <div className="breadcrumbs"><span>My workspace</span><span className="crumb-slash">/</span><strong>{title}</strong></div>
      <div className="topbar-right">
        <div className="profile-menu-wrap" ref={menuRef}>
          <button className="profile-menu-trigger" aria-label="Open profile menu" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen((open) => !open)}>
            <span className="profile-initials" aria-hidden="true">{getUserInitials(userName)}</span><ChevronDown size={14} />
          </button>
          {profileMenuOpen && (
            <div className="profile-dropdown profile-dropdown-rich">
              <div className="profile-card">
                <span className="profile-card-avatar" aria-hidden="true">{getUserInitials(userName)}</span>
                <div className="profile-card-text">
                  <strong>{userName}</strong>
                  <span><BadgeCheck size={13} /> Testing person</span>
                </div>
              </div>
              <dl className="profile-details">
                <div><dt><IdCard size={15} className="icon icon--blue" /> Employee code</dt><dd>{user?.empcode ?? '—'}</dd></div>
                <div><dt><Clock size={15} className="icon icon--purple" /> Logged in</dt><dd>{formatLoginTime(user?.loginAt)}</dd></div>
                <div><dt><ClipboardList size={15} className="icon icon--green" /> Your entries</dt><dd>{entryStats ? `${entryStats.today} today · ${entryStats.total} total` : '—'}</dd></div>
              </dl>
              <button className="profile-dropdown-item profile-logout" onClick={logout}><LogOut size={16} /> Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
