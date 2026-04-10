import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send } from 'lucide-react';
import socketService from '../services/socketService';

/* ─── Framer presets ───────────────────────────────────────────────────────── */
const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const PANEL_VARIANTS = {
  hidden:  { y: '100%', opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 } },
  exit:    { y: '100%', opacity: 0, transition: { duration: 0.3, ease: 'easeIn' } },
};

const MSG_VARIANTS = {
  hidden:  { opacity: 0, y: 12, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: SPRING_HEAVY },
};

const TOKEN_KEY = 'executive_token';

function authHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/* ─── Single message bubble ────────────────────────────────────────────────── */
function ChatBubble({ message, isOwnMessage }) {
  return (
    <motion.div
      variants={MSG_VARIANTS}
      initial="hidden"
      animate="visible"
      style={{
        display: 'flex',
        justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
      }}
    >
      <div
        style={{
          maxWidth: '75%',
          padding: '10px 16px',
          borderRadius: isOwnMessage ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
          fontFamily: "'Inter', sans-serif",
          fontSize: '13px',
          letterSpacing: '0.02em',
          lineHeight: 1.5,
          ...(isOwnMessage
            ? {
                background: 'linear-gradient(135deg, rgba(229,228,226,0.2), rgba(247,231,206,0.2))',
                color: 'rgba(255,255,255,0.85)',
                border: '1px solid rgba(255,255,255,0.1)',
              }
            : {
                background: 'rgba(255,255,255,0.05)',
                color: 'rgba(255,255,255,0.7)',
                border: '1px solid rgba(255,255,255,0.08)',
              }),
        }}
      >
        {!isOwnMessage && message.sender?.name && (
          <div style={{
            fontSize: '10px',
            fontWeight: 600,
            color: 'rgba(200,191,176,0.6)',
            marginBottom: '4px',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
          }}>
            {message.sender.name}
          </div>
        )}
        {message.text}
      </div>
    </motion.div>
  );
}

/* ─── Chat Interface ───────────────────────────────────────────────────────── */
export default function ChatInterface({ driverName, rideId, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);
  const currentUserId = useRef(null);

  // Get current user ID from localStorage
  useEffect(() => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        currentUserId.current = payload.id;
      }
    } catch { /* ignore */ }
  }, []);

  // ── Load existing messages on mount ────────────────────────────────────────
  useEffect(() => {
    if (!rideId) return;

    const loadMessages = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/chat/${rideId}`, { headers: authHeaders() });
        const json = await res.json();
        if (res.ok && json.success) {
          setMessages(json.messages);
        }
      } catch (err) {
        console.error('[ChatInterface] Failed to load messages:', err.message);
      } finally {
        setLoading(false);
      }
    };

    loadMessages();
  }, [rideId]);

  // ── Listen for real-time messages ──────────────────────────────────────────
  useEffect(() => {
    if (!rideId) return;

    const unsub = socketService.onMessageReceived((data) => {
      if (data.ride !== rideId) return;

      // Avoid duplicates
      setMessages((prev) => {
        if (prev.some((m) => m._id === data._id)) return prev;
        return [...prev, data];
      });
    });

    return unsub;
  }, [rideId]);

  // ── Auto-scroll on new messages ────────────────────────────────────────────
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // ── Send message via API ───────────────────────────────────────────────────
  const handleSend = useCallback(async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !rideId) return;

    setInput('');

    try {
      const res = await fetch(`/api/chat/${rideId}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ text: trimmed }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        // Message will arrive via socket — but add immediately for snappy UX
        setMessages((prev) => {
          if (prev.some((m) => m._id === json.message._id)) return prev;
          return [...prev, json.message];
        });
      }
    } catch (err) {
      console.error('[ChatInterface] Failed to send message:', err.message);
    }
  }, [input, rideId]);

  return (
    <AnimatePresence>
      <motion.div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 200,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Backdrop */}
        <motion.div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
          onClick={onClose}
        />

        {/* Chat panel */}
        <motion.div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '420px',
            height: '70vh',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: '16px 16px 0 0',
            overflow: 'hidden',
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderBottom: 'none',
            boxShadow: '0 -12px 40px rgba(0,0,0,0.6)',
          }}
          variants={PANEL_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {/* ── Header ───────────────────────────────────────────────────── */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: '10px',
                fontWeight: 600,
                letterSpacing: '0.25em',
                textTransform: 'uppercase',
                color: 'rgba(255,255,255,0.3)',
              }}>
                Chat with driver
              </span>
              <span style={{
                fontFamily: "'Inter', sans-serif",
                fontSize: '14px',
                fontWeight: 700,
                color: 'rgba(255,255,255,0.8)',
                marginTop: '2px',
              }}>
                {driverName}
              </span>
            </div>
            <motion.button
              onClick={onClose}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(255,255,255,0.5)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                transition: 'color 0.2s',
              }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_HEAVY}
              aria-label="Close chat"
            >
              <X style={{ width: '16px', height: '16px' }} />
            </motion.button>
          </div>

          {/* ── Messages ─────────────────────────────────────────────────── */}
          <div
            ref={scrollRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {loading && (
              <div style={{
                textAlign: 'center',
                fontFamily: "'Inter', sans-serif",
                fontSize: '11px',
                color: 'rgba(255,255,255,0.3)',
                padding: '20px 0',
              }}>
                Loading messages…
              </div>
            )}
            {!loading && messages.length === 0 && (
              <div style={{
                textAlign: 'center',
                fontFamily: "'Inter', sans-serif",
                fontSize: '11px',
                color: 'rgba(255,255,255,0.3)',
                padding: '20px 0',
              }}>
                No messages yet. Say hello!
              </div>
            )}
            {messages.map((msg) => (
              <ChatBubble
                key={msg._id}
                message={msg}
                isOwnMessage={
                  msg.sender?._id === currentUserId.current ||
                  msg.sender === currentUserId.current
                }
              />
            ))}
          </div>

          {/* ── Input bar ────────────────────────────────────────────────── */}
          <form
            onSubmit={handleSend}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(0,0,0,0.3)',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message…"
              style={{
                flex: 1,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '999px',
                padding: '10px 16px',
                fontFamily: "'Inter', sans-serif",
                fontSize: '13px',
                color: 'rgba(255,255,255,0.8)',
                outline: 'none',
                letterSpacing: '0.02em',
              }}
            />
            <motion.button
              type="submit"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #E5E4E2, #F7E7CE)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#000',
                border: 'none',
                cursor: 'pointer',
                flexShrink: 0,
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_HEAVY}
              aria-label="Send message"
            >
              <Send style={{ width: '16px', height: '16px' }} />
            </motion.button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
