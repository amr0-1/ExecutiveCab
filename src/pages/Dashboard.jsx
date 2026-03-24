// ═══════════════════════════════════════════════════════════════════════════
//  Dashboard.jsx — User dashboard page (accessible at /dashboard)
//
//  Shows a summary view for logged-in users. Placeholder content that
//  can be expanded with real booking history, profile data, etc.
// ═══════════════════════════════════════════════════════════════════════════

import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getUser } from '../utils/devAuth';
import { logout } from '../utils/logout';

export default function Dashboard() {
  const navigate = useNavigate();
  const user = getUser();

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center"
      style={{
        background: 'radial-gradient(ellipse at 50% 40%, #1a1a1a 0%, #0a0a0a 100%)',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-lg mx-4 rounded-2xl overflow-hidden"
        style={{
          background: 'rgba(0, 0, 0, 0.55)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.5)',
        }}
      >
        <div className="px-8 pt-10 pb-8">
          {/* Header */}
          <span className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-[#dfd0b8]/40">
            Dashboard
          </span>
          <h2 className="font-sans text-2xl font-bold tracking-tight text-[#e5e4e2] mt-2">
            Welcome, {user?.name || 'User'}
          </h2>
          <div
            className="mx-auto mt-4 h-px w-12"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(229,228,226,0.3) 50%, transparent)',
            }}
          />

          {/* Info cards */}
          <div className="mt-8 space-y-4">
            <div className="rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <span className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">Email</span>
              <p className="text-[#e5e4e2] text-sm mt-1">{user?.email || '—'}</p>
            </div>
            <div className="rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <span className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">Role</span>
              <p className="text-[#e5e4e2] text-sm mt-1 capitalize">{user?.role || '—'}</p>
            </div>
            <div className="rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <span className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">Recent Rides</span>
              <p className="text-white/40 text-sm mt-1">No rides yet</p>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex gap-3">
            <button
              onClick={() => navigate('/', { state: { scrollTo: 'ride-section' } })}
              className="flex-1 font-sans text-xs font-medium tracking-[0.14em] uppercase px-6 py-3 rounded-full border border-[#dfd0b8]/25 text-[#dfd0b8]/70 hover:text-[#dfd0b8] hover:border-[#dfd0b8]/50 transition-all duration-300"
            >
              Book a Ride
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="flex-1 font-sans text-xs font-medium tracking-[0.14em] uppercase px-6 py-3 rounded-full border border-[#dfd0b8]/25 text-[#dfd0b8]/70 hover:text-[#dfd0b8] hover:border-[#dfd0b8]/50 transition-all duration-300"
            >
              Profile &amp; Settings
            </button>
          </div>
          <div className="mt-3 flex">
            <button
              onClick={() => logout(navigate)}
              className="flex-1 font-sans text-xs font-medium tracking-[0.14em] uppercase px-6 py-3 rounded-full border border-white/10 text-white/40 hover:text-white/70 hover:border-white/25 transition-all duration-300"
            >
              Sign Out
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
