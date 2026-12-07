import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, Menu, UserRound } from 'lucide-react'
import { clearSession } from '../../lib/session'

interface TopbarProps {
  title: string
  onOpenMenu: () => void
}

export default function Topbar({ title, onOpenMenu }: TopbarProps) {
  const navigate = useNavigate()
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  function logout() {
    clearSession()
    navigate('/login', { replace: true })
  }

  return (
    <header className="topbar">
      <button className="icon-button menu-button" aria-label="Open menu" onClick={onOpenMenu}><Menu size={19} /></button>
      <div className="breadcrumbs"><span>My workspace</span><span className="crumb-slash">/</span><strong>{title}</strong></div>
      <div className="topbar-right">
        <Link className="register-link" to="/registration">Register</Link>
        <div className="profile-menu-wrap">
          <button className="profile-menu-trigger" aria-label="Open profile menu" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen((open) => !open)}>
            <UserRound size={19} /><ChevronDown size={14} />
          </button>
          {profileMenuOpen && (
            <div className="profile-dropdown">
              <div className="profile-dropdown-heading">Account</div>
              <button className="profile-dropdown-item" onClick={logout}><LogOut size={16} /> Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
