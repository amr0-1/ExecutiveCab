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

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './BroadcastConsole.css';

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
  const [target,  setTarget]  = useState('all-drivers');
  const [message, setMessage] = useState('');

  const handleSend = useCallback(() => {
    if (!message.trim()) return;
    onSend?.({ target, message: message.trim() });
    setMessage('');
    onClose?.();
  }, [target, message, onSend, onClose]);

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
                        onChange={() => setTarget(t.id)}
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
              </div>

              {/* Message textarea */}
              <div className="bc-section">
                <span className="bc-section__title">MESSAGE BODY</span>
                <textarea
                  className="bc-textarea"
                  placeholder="Enter broadcast message…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  maxLength={500}
                  aria-label="Broadcast message"
                />
                <span className="bc-charcount">{message.length} / 500</span>
              </div>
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
                type="button"
                className="bc-btn bc-btn--send"
                disabled={!message.trim()}
                onClick={handleSend}
              >
                TRANSMIT
              </button>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
