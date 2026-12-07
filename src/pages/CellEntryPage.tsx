import { useState } from 'react'
import Sidebar from '../components/layout/Sidebar'
import Topbar from '../components/layout/Topbar'
import CellEntries from '../components/cell-entry/CellEntries'

export default function CellEntryPage() {
  const [mobileMenu, setMobileMenu] = useState(false)

  return (
    <div className="app-shell">
      <Sidebar open={mobileMenu} onClose={() => setMobileMenu(false)} />

      <main className="main-area">
        <Topbar title="Cell Entry" onOpenMenu={() => setMobileMenu(true)} />
        <CellEntries />
      </main>

      {mobileMenu && <button className="backdrop" aria-label="Close menu" onClick={() => setMobileMenu(false)} />}
    </div>
  )
}
