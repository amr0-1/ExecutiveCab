import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import AdminPortal from './components/admin/AdminPortal.jsx'
import ToastProvider from './components/ToastSystem.jsx'

// /#admin → Admin Portal; everything else → user-facing booking app
const rootEl = document.getElementById('root');
createRoot(rootEl).render(
  <StrictMode>
    <ToastProvider>
      {window.location.hash === '#admin' ? <AdminPortal /> : <App />}
    </ToastProvider>
  </StrictMode>,
)
