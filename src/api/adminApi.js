// ═══════════════════════════════════════════════════════════════════════════
//  adminApi.js — Centralised API layer for Admin Portal
//
//  All admin fetch calls go through this module. Each function:
//    1. Reads the JWT from localStorage('executive_token')
//    2. Calls the Vite-proxied /api/admin/* endpoint
//    3. Returns the parsed JSON (throws on HTTP errors)
//
//  Protected by `protect + restrictTo('admin', 'super_admin')` on the server.
// ═══════════════════════════════════════════════════════════════════════════

const BASE_URL = '/api/admin';

function authHeaders() {
  const token = localStorage.getItem('executive_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: authHeaders(),
    ...options,
  });

  const data = await res.json();

  if (!res.ok) {
    const err = new Error(data.message || `API error ${res.status}`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }

  return data;
}

// ─── Ride endpoints ──────────────────────────────────────────────────────────

/** Fetch all non-terminal rides for fleet monitoring */
export const getActiveRides = () => apiFetch('/rides/active');

/** Fetch terminal rides with pagination & optional filters */
export const getArchivedRides = ({ page = 1, limit = 20, driverId, passengerId, status } = {}) => {
  const params = new URLSearchParams({ page, limit });
  if (driverId) params.set('driverId', driverId);
  if (passengerId) params.set('passengerId', passengerId);
  if (status) params.set('status', status);
  return apiFetch(`/rides/archive?${params}`);
};

// ─── Revenue & metrics ───────────────────────────────────────────────────────

/** Aggregated KPI metrics (revenue, rides, avg fare, active count) */
export const getRevenueMetrics = () => apiFetch('/metrics/revenue');

// ─── Transactions ────────────────────────────────────────────────────────────

/** Paginated transaction ledger */
export const getTransactions = ({ page = 1, limit = 20, status, type } = {}) => {
  const params = new URLSearchParams({ page, limit });
  if (status) params.set('status', status);
  if (type) params.set('type', type);
  return apiFetch(`/transactions?${params}`);
};

// ─── Surge endpoints ─────────────────────────────────────────────────────────

/** Get all surge zones */
export const getSurgeZones = () => apiFetch('/surge');

/** Create a new surge zone */
export const createSurgeZone = (data) => apiFetch('/surge', {
  method: 'POST',
  body: JSON.stringify(data),
});

/** Update surge zone (use 'global' for global parameters) */
export const updateSurgeZone = (id, data) => apiFetch(`/surge/${id}`, {
  method: 'PUT',
  body: JSON.stringify(data),
});

/** Delete a surge zone */
export const deleteSurgeZone = (id) => apiFetch(`/surge/${id}`, {
  method: 'DELETE',
});

// ─── Incidents / Complaints endpoints ────────────────────────────────────────

/** Get all incidents/complaints */
export const getIncidents = () => apiFetch('/incidents');

/** Create a new incident/complaint */
export const createIncident = (data) => apiFetch('/incidents', {
  method: 'POST',
  body: JSON.stringify(data),
});

/** Get all user-submitted complaints (from both passengers AND drivers) */
export const getComplaints = ({ page = 1, limit = 100, status, priority, category } = {}) => {
  const params = new URLSearchParams({ page, limit });
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  if (category) params.set('category', category);
  return apiFetch(`/complaints?${params}`);
};

// ─── Audit Log endpoints ───────────────────────────────────────────────────────

/** Get audit logs */
export const getAuditLogs = () => apiFetch('/logs');
