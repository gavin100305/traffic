import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from '@/context/ThemeContext'
import { SimulationProvider } from '@/context/SimulationContext'
import LandingPage from '@/pages/LandingPage'
import DashboardPage from '@/pages/DashboardPage'

export default function App() {
  return (
    <ThemeProvider>
      <SimulationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
          </Routes>
        </BrowserRouter>
      </SimulationProvider>
    </ThemeProvider>
  )
}
