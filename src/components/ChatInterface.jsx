import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send } from 'lucide-react';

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

/* ─── Single message bubble ────────────────────────────────────────────────── */
function ChatBubble({ message }) {
  const isSelf = message.sender === 'user';
  return (
    <motion.div
      variants={MSG_VARIANTS}
      initial="hidden"
      animate="visible"
      className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[75%] px-4 py-2.5 rounded-2xl font-sans text-sm tracking-wide ${
          isSelf
            ? 'bg-gradient-to-r from-[#E5E4E2]/20 to-[#F7E7CE]/20 text-white/85 rounded-br-md border border-white/10'
            : 'bg-white/5 text-white/70 rounded-bl-md border border-white/8'
        }`}
      >
        {message.text}
      </div>
    </motion.div>
  );
}

/* ─── Chat Interface ───────────────────────────────────────────────────────── */
export default function ChatInterface({ driverName, onClose }) {
  const [messages, setMessages] = useState([
    { id: 1, sender: 'driver', text: `Hi, I'm ${driverName}. I'm on my way to you.` },
  ]);
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  function handleSend(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    setMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: 'user', text: trimmed },
    ]);
    setInput('');

    // Simulate driver reply after a short delay
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'driver', text: 'Got it, see you shortly!' },
      ]);
    }, 1800);
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[200] flex items-end justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Backdrop */}
        <motion.div
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Chat panel */}
        <motion.div
          className="relative w-full max-w-[420px] flex flex-col rounded-t-2xl overflow-hidden"
          style={{
            height: '70vh',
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
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
            <div className="flex flex-col">
              <span className="font-sans text-[10px] font-semibold tracking-[0.25em] uppercase text-white/30">
                Chat with driver
              </span>
              <span className="font-sans text-sm font-bold text-white/80 mt-0.5">
                {driverName}
              </span>
            </div>
            <motion.button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/50 hover:text-white transition-colors cursor-pointer"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_HEAVY}
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>

          {/* ── Messages ─────────────────────────────────────────────────── */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3"
          >
            {messages.map((msg) => (
              <ChatBubble key={msg.id} message={msg} />
            ))}
          </div>

          {/* ── Input bar ────────────────────────────────────────────────── */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-3 px-4 py-3 border-t border-white/8 bg-black/30"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message…"
              className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 font-sans text-sm text-white/80 placeholder:text-white/20 outline-none tracking-wide"
            />
            <motion.button
              type="submit"
              className="w-10 h-10 rounded-full bg-gradient-to-r from-[#E5E4E2] to-[#F7E7CE] flex items-center justify-center text-black cursor-pointer"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_HEAVY}
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </motion.button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
