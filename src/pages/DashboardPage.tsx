import { useState } from 'react'
import Sidebar, { type DashboardView } from '../components/layout/Sidebar'
import Topbar from '../components/layout/Topbar'
import DashboardHome from '../components/dashboard/DashboardHome'
import CellEntryForm from '../components/dashboard/CellEntryForm'

const viewTitles: Record<DashboardView, string> = {
  dashboard: 'Dashboard',
  entry: 'Cell Entry',
}

export default function DashboardPage() {
  const [mobileMenu, setMobileMenu] = useState(false)
  const [activeView, setActiveView] = useState<DashboardView>('dashboard')

  function navigate(view: DashboardView) {
    setActiveView(view)
    setMobileMenu(false)
  }

  return (
    <div className="app-shell">
      <Sidebar open={mobileMenu} activeView={activeView} onNavigate={navigate} onClose={() => setMobileMenu(false)} />

      <main className="main-area">
        <Topbar title={viewTitles[activeView]} onOpenMenu={() => setMobileMenu(true)} />
        {activeView === 'dashboard' ? <DashboardHome /> : <CellEntryForm />}
        <footer className="footer"><span>Made for a little more clarity <span className="footer-heart">♥</span></span></footer>
      </main>

      {mobileMenu && <button className="backdrop" aria-label="Close menu" onClick={() => setMobileMenu(false)} />}
    </div>
  )
}
