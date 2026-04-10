import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import Home from './components/Home.jsx'
import ToastProvider from './components/ToastSystem.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import AuthRoute from './routes/AuthRoute.jsx'
import Dashboard from './pages/Dashboard.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import UserProfile from './components/UserProfile.jsx'
import Support from './pages/Support.jsx'
import Privacy from './pages/Privacy.jsx'
import Terms from './pages/Terms.jsx'
import DriverHome from "./components/driver/dashboard/DriverDashboard.jsx";
import AuthGate from './components/AuthGate.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import ActivateDriver from './pages/driver/ActivateDriver.jsx';
import DriverReupload from './pages/driver/DriverReupload.jsx';

const rootEl = document.getElementById('root');
createRoot(rootEl).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthGate />
        <Routes>
          <Route path="/" element={<App />} />
          <Route
            path="/app"
            element={
              <ProtectedRoute role="user">
                <App />
              </ProtectedRoute>
            }
          />
          <Route
            path="/login"
            element={
              <AuthRoute>
                <Home initialAuthOpen initialAuthMode="login" />
              </AuthRoute>
            }
          />
          <Route
            path="/register"
            element={
              <AuthRoute>
                <Home initialAuthOpen initialAuthMode="register" />
              </AuthRoute>
            }
          />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/driver-activate/:token" element={<ActivateDriver />} />
          <Route path="/driver-reupload/:token" element={<DriverReupload />} />
          <Route path="/support" element={<Support />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute role="user">
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute role="user">
                <UserProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/driver"
            element={
              <ProtectedRoute role="driver">
                <DriverHome />
              </ProtectedRoute>
            }
          />
          {/* <Route path="/admin" element={<AdminDashboard />} />
<Route path="/driver" element={<DriverHome />} /> */}
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
)
