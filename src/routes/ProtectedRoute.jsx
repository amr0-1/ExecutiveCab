// ═══════════════════════════════════════════════════════════════════════════
//  ProtectedRoute.jsx — Role-based route guard
//
//  Reads user from localStorage via devAuth.
//  Redirects to "/" if not logged in or role doesn't match.
// ═══════════════════════════════════════════════════════════════════════════

import { Navigate } from 'react-router-dom';
import { getUser } from '../utils/devAuth';

/**
 * @param {Object}  props
 * @param {string}  props.role     — Required role ('user' | 'admin').
 *                                    If 'admin', only admin users pass.
 *                                    If 'user', both 'user' and 'admin' pass.
 * @param {React.ReactNode} props.children
 */
export default function ProtectedRoute({ role, children }) {
  const user = getUser();

  // Not logged in → redirect home
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Role mismatch: admin route requires admin role specifically
  if (role === 'admin' && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
