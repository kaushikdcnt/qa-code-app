import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RequireLogin from './routes/RequireLogin'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import RegistrationPage from './pages/RegistrationPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RequireLogin><DashboardPage /></RequireLogin>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registration" element={<RegistrationPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
