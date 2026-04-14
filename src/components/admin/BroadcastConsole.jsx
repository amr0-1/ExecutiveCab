// ═══════════════════════════════════════════════════════════════════════════
//  BroadcastConsole.jsx — God-Eye Broadcast Modal
//
//  A dead-centre modal (max-w 420 px) floating over a dark backdrop.
//  Contains:
//    • Textarea with metallic border focus state
//    • Mechanical push-button radio selectors: All Drivers / Surge Zone / Clients
//    • Send + Cancel actions
//
//  Aesthetic: Matte-Platinum machined metal · Dark back-drop · Rigid UI
// ═══════════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { broadcastSchema } from '../../utils/validationSchemas';
import { FieldError } from '../FormComponents';
import './BroadcastConsole.css';

const TOKEN_KEY = 'executive_token';
const API_BASE = import.meta.env.VITE_API_URL || '';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Map UI target IDs → API audience values
const AUDIENCE_MAP = {
  'all-drivers': 'drivers',
  'surge-zone':  'drivers',
  'clients':     'passengers',
};

const TARGETS = [
  { id: 'all-drivers',  label: 'ALL DRIVERS',  icon: '📡' },
  { id: 'surge-zone',   label: 'SURGE ZONE',   icon: '⚡' },
  { id: 'clients',      label: 'CLIENTS',       icon: '👤' },
];

// ─── Backdrop + Modal entrance ────────────────────────────────────────────
const backdropVariants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18 } },
  exit:    { opacity: 0, transition: { duration: 0.12 } },
};

const modalVariants = {
  hidden:  { opacity: 0, scale: 0.92, y: 18 },
  visible: { opacity: 1, scale: 1,    y: 0,  transition: { type: 'spring', stiffness: 420, damping: 32 } },
  exit:    { opacity: 0, scale: 0.94, y: 12, transition: { duration: 0.12 } },
};

// ═══════════════════════════════════════════════════════════════════════════
export default function BroadcastConsole({ open, onClose, onSend }) {
  const [apiError, setApiError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(broadcastSchema),
    defaultValues: { target: 'all-drivers', message: '' },
  });

  const target  = watch('target');
  const message = watch('message');

  // Reset form when modal reopens
  useEffect(() => {
    if (open) {
      reset({ target: 'all-drivers', message: '' });
      setApiError(null);
      setSuccessMsg(null);
    }
  }, [open, reset]);

  const onValid = useCallback(async (data) => {
    setApiError(null);
    setSuccessMsg(null);
    try {
      const audience = AUDIENCE_MAP[data.target] || 'all';
      const res = await fetch(`${API_BASE}/api/admin/broadcast`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: 'Broadcast Message',
          message: data.message,
          audience,
          priority: 'normal',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setApiError(json.message || 'Broadcast failed');
        return;
      }
      setSuccessMsg(`Sent to ${json.recipientCount} user(s)`);
      onSend?.({ target: data.target, message: data.message });

      // Auto-close after success
      setTimeout(() => {
        reset();
        onClose?.();
      }, 1200);
    } catch (err) {
      setApiError(err.message || 'Network error');
    }
  }, [onSend, onClose, reset]);

  const handleBackdropClick = useCallback((e) => {
    if (e.target === e.currentTarget) onClose?.();
  }, [onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="bc-backdrop"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={handleBackdropClick}
          aria-modal="true"
          role="dialog"
          aria-label="Broadcast Console"
        >
          <motion.div
            className="bc-modal"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <form onSubmit={handleSubmit(onValid)} noValidate>
            {/* ── Header ──────────────────────────────────────────── */}
            <header className="bc-header">
              <div className="bc-header__left">
                <span className="bc-header__icon" aria-hidden="true">📢</span>
                <div>
                  <h2 className="bc-header__title">BROADCAST</h2>
                  <p className="bc-header__sub">COMMAND TRANSMISSION</p>
                </div>
              </div>
              <span className="bc-header__status">
                <span className="bc-header__dot" aria-hidden="true" />
                LIVE LINK
              </span>
            </header>

            {/* ── Body ────────────────────────────────────────────── */}
            <div className="bc-body">

              {/* Target selector — mechanical push-buttons */}
              <div className="bc-section">
                <span className="bc-section__title">TARGET AUDIENCE</span>
                <div className="bc-targets" role="radiogroup" aria-label="Broadcast target">
                  {TARGETS.map((t) => (
                    <label
                      key={t.id}
                      className={`bc-pushbtn${target === t.id ? ' bc-pushbtn--active' : ''}`}
                      htmlFor={`bc-target-${t.id}`}
                    >
                      <input
                        type="radio"
                        id={`bc-target-${t.id}`}
                        name="bc-target"
                        value={t.id}
                        checked={target === t.id}
                        onChange={() => setValue('target', t.id, { shouldValidate: true })}
                        className="bc-pushbtn__input"
                      />
                      <span className="bc-pushbtn__face">
                        <span className="bc-pushbtn__icon" aria-hidden="true">{t.icon}</span>
                        <span className="bc-pushbtn__label">{t.label}</span>
                      </span>
                      {/* Depressed indicator light */}
                      <span className="bc-pushbtn__led" aria-hidden="true" />
                    </label>
                  ))}
                </div>
                <FieldError message={errors.target?.message} />
              </div>

              {/* Message textarea */}
              <div className="bc-section">
                <span className="bc-section__title">MESSAGE BODY</span>
                <textarea
                  className={`bc-textarea ${
                    errors.message
                      ? 'border-[#8B0000]/50 shadow-[inset_0_0_6px_rgba(139,0,0,0.15)]'
                      : ''
                  }`}
                  placeholder="Enter broadcast message…"
                  rows={5}
                  maxLength={500}
                  aria-label="Broadcast message"
                  {...register('message')}
                />
                <span className="bc-charcount" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{message.length} / 500</span>
                <FieldError message={errors.message?.message} />
              </div>

              {/* API status messages */}
              {apiError && (
                <div className="bc-section" style={{ color: '#a03a3a', fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>
                  ⚠ {apiError}
                </div>
              )}
              {successMsg && (
                <div className="bc-section" style={{ color: '#8a9a6e', fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>
                  ✓ {successMsg}
                </div>
              )}
            </div>

            {/* ── Footer actions ──────────────────────────────────── */}
            <footer className="bc-footer">
              <button
                type="button"
                className="bc-btn bc-btn--cancel"
                onClick={onClose}
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="bc-btn bc-btn--send"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span className="font-mono text-[10px] tracking-[0.2em] animate-pulse">[ TRANSMITTING... ]</span>
                ) : (
                  'TRANSMIT'
                )}
              </button>
            </footer>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
