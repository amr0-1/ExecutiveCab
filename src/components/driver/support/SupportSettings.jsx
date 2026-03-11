/* ─────────────────────────────────────────────────────
   SupportSettings
   Combined settings (language, preferences) + help desk
   Premium Executive Ride-Booking · Vantablack / Metal
   ───────────────────────────────────────────────────── */
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Settings, HelpCircle, ChevronRight, ChevronDown, ChevronUp,
  Globe, Bell, Moon, Volume2, Navigation, Shield, Headphones,
} from 'lucide-react';
import './SupportSettings.css';

const HEAVY_SPRING = { damping: 24, stiffness: 130, mass: 1.2 };

const TABS = [
  { key: 'settings', label: 'Settings', Icon: Settings },
  { key: 'help', label: 'Help Desk', Icon: HelpCircle },
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'mr', label: 'मराठी' },
];

const FAQ = [
  { id: 1, q: 'How do I update my vehicle documents?', a: 'Go to Profile → Documents tab. Tap on the expired document and upload a new photo. Verification usually takes 24–48 hours.' },
  { id: 2, q: 'When are my earnings deposited?', a: 'Earnings are deposited daily by 6:00 AM to your linked bank account. Weekend earnings are processed on Monday.' },
  { id: 3, q: 'How do I change my vehicle?', a: 'Contact support with your new vehicle RC and insurance. We will update your profile after verification.' },
  { id: 4, q: 'What if a passenger damages my vehicle?', a: 'Report the incident immediately through the ride history. Take photos and our claims team will assist within 24 hours.' },
  { id: 5, q: 'How is surge pricing calculated?', a: 'Surge is determined by real-time demand in your area. Higher demand means higher fares. Surge multiplier is shown before you accept a ride.' },
];

/* ── Toggle helper ── */
function Toggle({ on, onToggle }) {
  return (
    <div
      className={`ss__toggle-track ${on ? 'ss__toggle-track--on' : ''}`}
      onClick={onToggle}
      role="switch"
      aria-checked={on}
    >
      <motion.div
        className="ss__toggle-knob"
        animate={{ left: on ? 20 : 2 }}
        transition={{ type: 'spring', damping: 22, stiffness: 180 }}
      />
    </div>
  );
}

/* ── FAQ accordion item ── */
function FaqItem({ item }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="ss__help-card">
      <div className="ss__help-q" onClick={() => setExpanded((p) => !p)}>
        <span>{item.q}</span>
        {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div
            className="ss__help-a"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 180 }}
            style={{ overflow: 'hidden' }}
          >
            {item.a}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SupportSettings({ open, onClose }) {
  const [activeTab, setActiveTab] = useState('settings');
  const [lang, setLang] = useState('en');
  const [pushNotif, setPushNotif] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [autoNav, setAutoNav] = useState(true);

  const tabIndex = TABS.findIndex((t) => t.key === activeTab);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="ss__overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          <motion.div
            className="ss__sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', ...HEAVY_SPRING }}
          >
            <div className="ss__handle" />

            {/* header */}
            <div className="ss__header">
              <span className="ss__title">Settings & Support</span>
              <button className="ss__close-btn" onClick={onClose}>
                <X size={16} />
              </button>
            </div>

            {/* tabs */}
            <div className="ss__tabs">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  className={`ss__tab ${activeTab === t.key ? 'ss__tab--active' : ''}`}
                  onClick={() => setActiveTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
              <motion.div
                className="ss__tab-indicator"
                layoutId="ss-tab-ind"
                style={{ left: `${tabIndex * 50}%`, width: '50%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              />
            </div>

            {/* body */}
            <div className="ss__body">
              <AnimatePresence mode="wait">
                {activeTab === 'settings' ? (
                  <motion.div
                    key="settings"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ type: 'spring', ...HEAVY_SPRING }}
                  >
                    {/* Language */}
                    <div className="ss__section">
                      <div className="ss__section-label">Language</div>
                      <div className="ss__row">
                        <div className="ss__row-icon"><Globe size={18} /></div>
                        <div className="ss__row-text">
                          <div className="ss__row-title">App Language</div>
                          <div className="ss__row-sub">Interface & notifications</div>
                        </div>
                        <select
                          className="ss__select"
                          value={lang}
                          onChange={(e) => setLang(e.target.value)}
                        >
                          {LANGUAGES.map((l) => (
                            <option key={l.code} value={l.code}>{l.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Preferences */}
                    <div className="ss__section">
                      <div className="ss__section-label">Preferences</div>
                      <div className="ss__row">
                        <div className="ss__row-icon"><Bell size={18} /></div>
                        <div className="ss__row-text">
                          <div className="ss__row-title">Push Notifications</div>
                          <div className="ss__row-sub">Ride alerts & updates</div>
                        </div>
                        <Toggle on={pushNotif} onToggle={() => setPushNotif((p) => !p)} />
                      </div>
                      <div className="ss__row">
                        <div className="ss__row-icon"><Moon size={18} /></div>
                        <div className="ss__row-text">
                          <div className="ss__row-title">Dark Mode</div>
                          <div className="ss__row-sub">Always-on premium theme</div>
                        </div>
                        <Toggle on={darkMode} onToggle={() => setDarkMode((p) => !p)} />
                      </div>
                      <div className="ss__row">
                        <div className="ss__row-icon"><Volume2 size={18} /></div>
                        <div className="ss__row-text">
                          <div className="ss__row-title">Sound Effects</div>
                          <div className="ss__row-sub">Ride request & alerts</div>
                        </div>
                        <Toggle on={soundOn} onToggle={() => setSoundOn((p) => !p)} />
                      </div>
                      <div className="ss__row">
                        <div className="ss__row-icon"><Navigation size={18} /></div>
                        <div className="ss__row-text">
                          <div className="ss__row-title">Auto Navigation</div>
                          <div className="ss__row-sub">Open map on ride accept</div>
                        </div>
                        <Toggle on={autoNav} onToggle={() => setAutoNav((p) => !p)} />
                      </div>
                    </div>

                    {/* Privacy */}
                    <div className="ss__section">
                      <div className="ss__section-label">Privacy & Security</div>
                      <div className="ss__row">
                        <div className="ss__row-icon"><Shield size={18} /></div>
                        <div className="ss__row-text">
                          <div className="ss__row-title">Privacy Policy</div>
                          <div className="ss__row-sub">Data handling & rights</div>
                        </div>
                        <ChevronRight size={16} className="ss__row-chevron" />
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="help"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ type: 'spring', ...HEAVY_SPRING }}
                  >
                    {/* FAQ */}
                    <div className="ss__section">
                      <div className="ss__section-label">Frequently Asked</div>
                      {FAQ.map((item) => (
                        <FaqItem key={item.id} item={item} />
                      ))}
                    </div>

                    {/* Contact */}
                    <div className="ss__section">
                      <div className="ss__section-label">Need More Help?</div>
                      <button className="ss__contact-btn">
                        <Headphones size={18} />
                        Contact Support
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
