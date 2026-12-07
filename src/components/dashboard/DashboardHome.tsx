import { LayoutDashboard } from 'lucide-react'

export default function DashboardHome() {
  return (
    <section className="dashboard-content">
      <div className="dashboard-heading">
        <p className="dashboard-eyebrow">BELDING QA CODE INFO</p>
        <h1>Dashboard</h1>
      </div>
      <div className="dashboard-empty">
        <div className="dashboard-empty-mark"><LayoutDashboard size={24} /></div>
        <h2>Your dashboard is ready</h2>
        <p>There’s nothing here yet.</p>
      </div>
    </section>
  )
}
