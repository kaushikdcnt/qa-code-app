import { useState, type ReactNode } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

/** Signed-in page shell: sidebar, top bar and the page content. */
export default function AppLayout({ title, children }: { title: string; children: ReactNode }) {
  const [mobileMenu, setMobileMenu] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="app-shell">
      <Sidebar
        open={mobileMenu}
        onClose={() => setMobileMenu(false)}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
      />

      <main className="main-area">
        <Topbar title={title} onOpenMenu={() => setMobileMenu(true)} />
        {children}
      </main>

      {mobileMenu && <button className="backdrop" aria-label="Close menu" onClick={() => setMobileMenu(false)} />}
    </div>
  )
}
