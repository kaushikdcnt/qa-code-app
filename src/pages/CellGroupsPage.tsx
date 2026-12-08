import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Boxes } from 'lucide-react'
import AppLayout from '../components/layout/AppLayout'

export default function CellGroupsPage() {
  const navigate = useNavigate()

  return (
    <AppLayout title="Cell Groups">
      <section className="blank-page">
        <div className="coming-soon">
          <span className="coming-soon-icon icon-chip icon-chip--orange"><Boxes size={30} /></span>
          <span className="coming-soon-badge">Coming soon</span>
          <h1>Cell Groups</h1>
          <p>We're working on this page. Check back soon.</p>
          <button className="entry-submit back-home-button" onClick={() => navigate('/')}>
            <ArrowLeft size={18} /> Back to Home
          </button>
        </div>
      </section>
    </AppLayout>
  )
}
