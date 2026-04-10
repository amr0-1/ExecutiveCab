import { clearUser } from './devAuth';
import { rideActions } from '../store/useRideStore';

const TOKEN_KEY   = 'executive_token';

/**
 * Complete session cleanse:
 *  1. Blacklist the JWT server-side via POST /api/auth/logout
 *  2. Clear localStorage (token + user) and sessionStorage
 *  3. Reset in-memory ride store state
 *  4. Hard browser reset via window.location.href to completely flush
 *     stale React state memory and force auth guard re-evaluation
 */
export async function logout() {
  const token = localStorage.getItem(TOKEN_KEY);

  // 1) Server-side token blacklist (best-effort)
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (_) {
    /* network failure — client cleanup proceeds regardless */
  }

  // 2) Wipe all persisted auth state
  clearUser();
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem('token');
  sessionStorage.clear();

  // 3) Flush Zustand-like in-memory ride state
  rideActions.clearRideState();

  // 4) Hard browser reset — bypasses React Router entirely to ensure
  //    no stale component state survives across the logout boundary.
  window.location.href = '/login';
}
