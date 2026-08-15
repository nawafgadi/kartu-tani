import { HashRouter, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import HomePage from './pages/Home'

export default function App() {
  return (
    <HashRouter>
      <Toaster position="top-right" richColors theme="dark" />
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </HashRouter>
  )
}

