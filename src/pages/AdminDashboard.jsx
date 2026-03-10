// ═══════════════════════════════════════════════════════════════════════════
//  AdminDashboard.jsx — Admin page wrapper (accessible at /admin)
//
//  Renders the existing AdminPortal component inside the routing system.
//  Preserves all existing admin sub-components and their CSS.
// ═══════════════════════════════════════════════════════════════════════════

import AdminPortal from '../components/admin/AdminPortal';

export default function AdminDashboard() {
  return <AdminPortal />;
}
