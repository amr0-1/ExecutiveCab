// ═══════════════════════════════════════════════════════════════════════════
//  useProfileStore.js — Profile state management
//
//  Uses React 19's useSyncExternalStore for a Zustand-like API surface
//  without any new npm packages. Token read from localStorage('executive_token').
//  On 401 → clearUser() from devAuth.js (same path as logout).
// ═══════════════════════════════════════════════════════════════════════════

import { useSyncExternalStore } from 'react';
import { clearUser } from '../utils/devAuth';

const TOKEN_KEY = 'executive_token';

// ─── Module-level state ────────────────────────────────────────────────────
let state = {
  profile: null,
  loading: false,
  error: null,
};

const listeners = new Set();

function setState(partial) {
  state = { ...state, ...partial };
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function handle401(res) {
  if (res.status === 401) {
    clearUser();
  }
}

// ─── Actions ───────────────────────────────────────────────────────────────

async function fetchProfile() {
  setState({ loading: true, error: null });
  try {
    const res = await fetch('/api/profile', { headers: authHeaders() });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to fetch profile');
    setState({ profile: json.user, loading: false });
  } catch (err) {
    setState({ error: err.message, loading: false });
  }
}

async function updatePersonalInfo(data) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch('/api/profile/personal', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update personal info');
    setState({ profile: json.user, loading: false });
    return json.user;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

async function updateProfilePhoto(base64String) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch('/api/profile/photo', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ photo: base64String }),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to update photo');
    setState({
      profile: state.profile ? { ...state.profile, profilePhoto: json.profilePhoto } : null,
      loading: false,
    });
    return json.profilePhoto;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

async function changePassword(currentPassword, newPassword) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch('/api/profile/password', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to change password');
    setState({ loading: false });
    return json;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

async function addSavedAddress(addressData) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch('/api/profile/addresses', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(addressData),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to add address');
    setState({
      profile: state.profile ? { ...state.profile, savedAddresses: json.savedAddresses } : null,
      loading: false,
    });
    return json.savedAddresses;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

async function deleteSavedAddress(addressId) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch(`/api/profile/addresses/${addressId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to delete address');
    setState({
      profile: state.profile ? { ...state.profile, savedAddresses: json.savedAddresses } : null,
      loading: false,
    });
    return json.savedAddresses;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

async function addPaymentMethod(paymentData) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch('/api/profile/payments', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(paymentData),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to add payment method');
    setState({
      profile: state.profile
        ? { ...state.profile, savedPaymentMethods: json.savedPaymentMethods }
        : null,
      loading: false,
    });
    return json.savedPaymentMethods;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

async function deletePaymentMethod(paymentId) {
  setState({ loading: true, error: null });
  try {
    const res = await fetch(`/api/profile/payments/${paymentId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    handle401(res);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to delete payment method');
    setState({
      profile: state.profile
        ? { ...state.profile, savedPaymentMethods: json.savedPaymentMethods }
        : null,
      loading: false,
    });
    return json.savedPaymentMethods;
  } catch (err) {
    setState({ error: err.message, loading: false });
    throw err;
  }
}

// ─── Exported actions object ───────────────────────────────────────────────
export const profileActions = {
  fetchProfile,
  updatePersonalInfo,
  updateProfilePhoto,
  changePassword,
  addSavedAddress,
  deleteSavedAddress,
  addPaymentMethod,
  deletePaymentMethod,
};

// ─── React hook ────────────────────────────────────────────────────────────
export default function useProfileStore() {
  const snap = useSyncExternalStore(subscribe, getSnapshot);
  return { ...snap, ...profileActions };
}
