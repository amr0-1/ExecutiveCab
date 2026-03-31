// ═══════════════════════════════════════════════════════════════════════════
//  AuthGate.jsx — URL-driven auth modal wrapper
//
//  Reads ?auth=true from the URL and renders the existing AuthModal.
//  On successful auth, redirects to location.state.returnTo (if any)
//  or simply clears the search param.
//  Mounted ONCE in the root layout (main.jsx).
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import AuthModal from './auth/AuthModal';
import { getUser, normalizeRole } from '../utils/devAuth';

const ROLE_HOME = {
  super_admin: '/admin',
  admin:       '/admin',
  driver:      '/driver',
  user:        '/',
};

export default function AuthGate() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location  = useLocation();
  const navigate  = useNavigate();
  const isOpen    = searchParams.get('auth') === 'true';

  // Track auth state reactively via the existing executive_auth_change event
  const [user, setUser] = useState(() => getUser());
  useEffect(() => {
    const sync = () => setUser(getUser());
    window.addEventListener('executive_auth_change', sync);
    return () => window.removeEventListener('executive_auth_change', sync);
  }, []);

  // If user becomes authenticated while modal is open → close + redirect
  useEffect(() => {
    if (user && isOpen) {
      // Clear ?auth param
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete('auth');
        return next;
      });

      const returnTo = location.state?.returnTo;
      if (returnTo) {
        navigate(returnTo, { replace: true });
      }
    }
  }, [user, isOpen, setSearchParams, navigate, location.state?.returnTo]);

  const handleClose = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('auth');
      return next;
    });
  }, [setSearchParams]);

  const handleSuccess = useCallback((role) => {
    const normalizedRole = normalizeRole(role);

    // Clear ?auth param
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('auth');
      return next;
    });

    // Navigate to returnTo or role's home
    const returnTo = location.state?.returnTo;
    if (returnTo) {
      navigate(returnTo, { replace: true });
    } else {
      const dest = ROLE_HOME[normalizedRole] || '/';
      navigate(dest, { replace: true });
    }
  }, [setSearchParams, navigate, location.state]);

  return (
    <AnimatePresence>
      {isOpen && !user && (
        <AuthModal onClose={handleClose} onSuccess={handleSuccess} />
      )}
    </AnimatePresence>
  );
}
