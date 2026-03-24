// ═══════════════════════════════════════════════════════════════════════════
//  ProtectedRoute.jsx — Role-based route guard
//
//  Reads user from localStorage via devAuth.
//  Redirects unauthenticated users to "/" and mismatched roles to their home.
// ═══════════════════════════════════════════════════════════════════════════

import { Navigate, useLocation } from 'react-router-dom';
import { getUser } from '../utils/devAuth';

const ROLE_HIERARCHY = {
  super_admin: ['super_admin'],
  admin:       ['super_admin', 'admin'],
  driver:      ['driver'],
  user:        ['super_admin', 'admin', 'user'],
  any:         ['super_admin', 'admin', 'driver', 'user'],
};

const ROLE_HOME = {
  super_admin: '/admin',
  admin:       '/admin',
  driver:      '/driver',
  user:        '/dashboard',
};

export default function ProtectedRoute({ role, children }) {
  const user = getUser();
  const location = useLocation();

  // Not logged in → redirect to landing with auth modal + returnTo
  if (!user) {
    return (
      <Navigate
        to="/?auth=true"
        replace
        state={{ returnTo: location.pathname }}
      />
    );
  }

  // Check if the user's role is allowed for this route
  const allowed = ROLE_HIERARCHY[role] || [];
  if (!allowed.includes(user.role)) {
    return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;
  }

  return children;
}
