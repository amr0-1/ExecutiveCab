// ═══════════════════════════════════════════════════════════════════════════
//  AuthRoute.jsx — Redirects authenticated users away from auth pages
//
//  If the user is already logged in, redirect to their role's home page.
//  Wraps /login and /register so signed-in users can't re-enter auth flows.
//  Counterpart to ProtectedRoute.jsx (which blocks unauthenticated users).
// ═══════════════════════════════════════════════════════════════════════════

import { Navigate } from 'react-router-dom';
import { getUser } from '../utils/devAuth';

const ROLE_HOME = {
  super_admin: '/admin',
  admin:       '/admin',
  driver:      '/driver',
  user:        '/app',
};

export default function AuthRoute({ children }) {
  const user = getUser();

  // Already authenticated → redirect to role-appropriate home
  if (user) {
    const destination = ROLE_HOME[user.role] || '/';
    return <Navigate to={destination} replace />;
  }

  // Not authenticated → render the auth page
  return children;
}
