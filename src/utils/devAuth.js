    // ═══════════════════════════════════════════════════════════════════════════
    //  devAuth.js — Temporary role simulation (UI development only)
    //
    //  Stores a lightweight user object in localStorage under "executive_user".
    //  When a real backend is ready, replace these with actual API auth calls.
    // ═══════════════════════════════════════════════════════════════════════════

    const STORAGE_KEY = 'executive_user';

    /** Persist a user object into localStorage. */
    function persist(user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    window.dispatchEvent(new Event('executive_auth_change'));
    }

    /** Set current user as super admin (dev helper). */
    export function setSuperAdmin() {
    persist({ name: 'Dev SuperAdmin', email: 'superadmin@executive.dev', role: 'super_admin' });
    }

    /** Set current user as admin (dev helper). */
    export function setAdmin() {
    persist({ name: 'Dev Admin', email: 'admin@executive.dev', role: 'admin' });
    }

    /** Set current user as regular user (dev helper). */
    export function setUser() {
    persist({ name: 'Dev User', email: 'user@executive.dev', role: 'user' });
    }

    /** Get the current user object, or null if not logged in. */
    export function getUser() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
    }

    /** Save a custom user object (used by AuthModal integration). */
    export function loginUser({ name, email, role = 'user' }) {
    persist({ name, email, role });
    }

    /** Clear the stored user (logout). */
    export function clearUser() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('executive_token');
    window.dispatchEvent(new Event('executive_auth_change'));
    }
