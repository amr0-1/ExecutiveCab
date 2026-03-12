import { clearUser } from './devAuth';

const TOKEN_KEY    = 'executive_token';
const STORAGE_KEY  = 'executive_user';
const REDIRECT     = '/';

export async function logout(navigate) {
  const token = localStorage.getItem(TOKEN_KEY);

  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (_) {
    /* best-effort — clear client state regardless */
  }

  clearUser();
  sessionStorage.clear();
  navigate(REDIRECT, { replace: true });
}
