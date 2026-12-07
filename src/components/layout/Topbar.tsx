import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, Menu } from 'lucide-react'
import { clearSession, getSession, getUserInitials } from '../../lib/session'

interface TopbarProps {
  title: string
  onOpenMenu: () => void
}

export default function Topbar({ title, onOpenMenu }: TopbarProps) {
  const navigate = useNavigate()
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const user = getSession()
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
        <div className="profile-menu-wrap">
          <button className="profile-menu-trigger" aria-label="Open profile menu" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen((open) => !open)}>
            <span className="profile-initials" aria-hidden="true">{getUserInitials(userName)}</span><ChevronDown size={14} />
          </button>
          {profileMenuOpen && (
            <div className="profile-dropdown">
              <div className="profile-dropdown-heading">{userName}</div>
              <button className="profile-dropdown-item" onClick={logout}><LogOut size={16} /> Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
