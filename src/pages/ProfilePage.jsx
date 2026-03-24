// ═══════════════════════════════════════════════════════════════════════════
//  ProfilePage.jsx — Full profile & settings page
//
//  Route: /profile  (all roles: passenger, driver, admin)
//  5 collapsible smoked-glass accordion sections with Framer Motion.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, ChevronDown, User, Lock, Camera, MapPin, CreditCard,
  Pencil, Trash2, LockKeyhole,
} from 'lucide-react';
import useProfileStore from '../store/useProfileStore';
import { getUser } from '../utils/devAuth';
import './ProfilePage.css';

/* ─── Framer Motion presets ────────────────────────────────────────────── */
const SPRING = { type: 'spring', stiffness: 340, damping: 28 };

const SECTION_BODY = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1, transition: { height: { ...SPRING }, opacity: { duration: 0.25, delay: 0.08 } } },
  exit: { height: 0, opacity: 0, transition: { height: { ...SPRING }, opacity: { duration: 0.15 } } },
};

const CONTENT_FADE = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
};

/* ─── Section IDs ──────────────────────────────────────────────────────── */
const SECTIONS = [
  { id: 'personal', title: 'Personal Info',          icon: User },
  { id: 'password', title: 'Change Password',        icon: Lock },
  { id: 'photo',    title: 'Profile Photo',          icon: Camera },
  { id: 'address',  title: 'Saved Addresses',        icon: MapPin },
  { id: 'payment',  title: 'Saved Payment Methods',  icon: CreditCard },
];

/* ─── Helpers ──────────────────────────────────────────────────────────── */
function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return parts[0][0].toUpperCase();
}

/* ═══════════════════════════════════════════════════════════════════════════
   ProfilePage
   ═══════════════════════════════════════════════════════════════════════════ */
export default function ProfilePage() {
  const navigate = useNavigate();
  const authUser = getUser();
  const { profile, loading, error, fetchProfile, updatePersonalInfo, updateProfilePhoto, changePassword, addSavedAddress, deleteSavedAddress, addPaymentMethod, deletePaymentMethod } = useProfileStore();

  const [openSection, setOpenSection] = useState(null);

  useEffect(() => { fetchProfile(); }, []);

  const toggleSection = useCallback((id) => {
    setOpenSection((prev) => (prev === id ? null : id));
  }, []);

  return (
    <div className="profile-page">
      <div className="profile-page__inner">
        {/* ── Sticky top bar ──────────────────────────────────────────── */}
        <motion.div
          className="profile-topbar"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.05, ...SPRING }}
        >
          <motion.button
            className="profile-topbar__back"
            onClick={() => navigate(-1)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING}
            type="button"
            aria-label="Go back"
          >
            <ArrowLeft size={18} />
          </motion.button>
          <span className="profile-topbar__title">Profile &amp; Settings</span>
          {authUser?.role && (
            <span className="profile-topbar__role-badge">{authUser.role.toUpperCase()}</span>
          )}
        </motion.div>

        {/* ── Accordion sections ───────────────────────────────────────── */}
        {SECTIONS.map((sec) => {
          const isOpen = openSection === sec.id;
          const Icon = sec.icon;
          return (
            <div className="profile-section" key={sec.id}>
              <button
                className="profile-section__header"
                onClick={() => toggleSection(sec.id)}
                type="button"
                aria-expanded={isOpen}
              >
                <span className="profile-section__header-icon"><Icon size={16} /></span>
                <span className="profile-section__header-text">{sec.title}</span>
                <ChevronDown
                  size={16}
                  className={`profile-section__chevron ${isOpen ? 'profile-section__chevron--open' : ''}`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key={`${sec.id}-body`}
                    variants={SECTION_BODY}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    style={{ overflow: 'hidden' }}
                  >
                    <motion.div className="profile-section__body" {...CONTENT_FADE}>
                      {sec.id === 'personal' && <PersonalInfoSection profile={profile} loading={loading} error={error} onSave={updatePersonalInfo} />}
                      {sec.id === 'password' && <PasswordSection loading={loading} error={error} onSave={changePassword} />}
                      {sec.id === 'photo' && <PhotoSection profile={profile} loading={loading} error={error} onSave={updateProfilePhoto} />}
                      {sec.id === 'address' && <AddressSection profile={profile} loading={loading} onAdd={addSavedAddress} onDelete={deleteSavedAddress} />}
                      {sec.id === 'payment' && <PaymentSection profile={profile} loading={loading} onAdd={addPaymentMethod} onDelete={deletePaymentMethod} />}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Section 1 — Personal Info
   ═══════════════════════════════════════════════════════════════════════════ */
function PersonalInfoSection({ profile, loading, error, onSave }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [flash, setFlash] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  async function handleSave() {
    if (!name.trim()) return;
    try {
      await onSave({ name: name.trim(), phone });
      setEditing(false);
      setFlash('Profile updated');
      setTimeout(() => setFlash(''), 2500);
    } catch (_) { /* error shown via store */ }
  }

  if (!profile) return <div className="pp-empty">Loading profile…</div>;

  return (
    <>
      {flash && <motion.div className="pp-success-flash" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>{flash}</motion.div>}
      {error && <div className="pp-error-inline">{error}</div>}

      {!editing ? (
        <>
          <div className="pp-field-header">
            <div />
            <button className="pp-btn-icon" onClick={() => setEditing(true)} type="button" aria-label="Edit personal info">
              <Pencil size={14} />
            </button>
          </div>
          <div className="pp-info-name">{profile.name}</div>
          <div className="pp-info-row">
            <LockKeyhole size={13} className="pp-field__lock-icon" />
            <span className="pp-info-value pp-info-muted">{profile.email}</span>
            <span className="pp-field__lock-tooltip">Email cannot be changed</span>
          </div>
          {profile.phone && (
            <div className="pp-info-row">
              <span className="pp-info-value">{profile.phone}</span>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="pp-field">
            <label className="pp-field__label">Name</label>
            <input className="pp-field__input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="pp-field">
            <label className="pp-field__label">Email</label>
            <div className="pp-field__email-row">
              <input className="pp-field__input pp-field__input--readonly" value={profile.email} readOnly tabIndex={-1} />
              <LockKeyhole size={14} className="pp-field__lock-icon" />
            </div>
            <span className="pp-field__lock-tooltip">Email cannot be changed</span>
          </div>
          <div className="pp-field">
            <label className="pp-field__label">Phone</label>
            <input className="pp-field__input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Optional" />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="pp-btn-primary" onClick={handleSave} disabled={loading} type="button">Save</button>
            <button className="pp-btn-secondary" onClick={() => { setEditing(false); setName(profile.name || ''); setPhone(profile.phone || ''); }} type="button">Cancel</button>
          </div>
        </>
      )}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Section 2 — Change Password
   ═══════════════════════════════════════════════════════════════════════════ */
function PasswordSection({ loading, error, onSave }) {
  const [current, setCurrent] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [flash, setFlash] = useState('');
  const [localErr, setLocalErr] = useState('');

  async function handleSave() {
    setLocalErr('');
    if (newPw.length < 8) { setLocalErr('New password must be at least 8 characters'); return; }
    if (newPw !== confirm) { setLocalErr('Passwords do not match'); return; }
    try {
      await onSave(current, newPw);
      setCurrent(''); setNewPw(''); setConfirm('');
      setFlash('Password changed');
      setTimeout(() => setFlash(''), 2500);
    } catch (_) { /* store error displayed */ }
  }

  const displayError = localErr || error;

  return (
    <>
      {flash && <motion.div className="pp-success-flash" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>{flash}</motion.div>}
      {displayError && <div className="pp-error-inline">{displayError}</div>}
      <div className="pp-field">
        <label className="pp-field__label">Current Password</label>
        <input className="pp-field__input" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </div>
      <div className="pp-field">
        <label className="pp-field__label">New Password</label>
        <input className="pp-field__input" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} minLength={8} />
      </div>
      <div className="pp-field">
        <label className="pp-field__label">Confirm New Password</label>
        <input className="pp-field__input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <button className="pp-btn-primary" onClick={handleSave} disabled={loading} type="button">Change Password</button>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Section 3 — Profile Photo
   ═══════════════════════════════════════════════════════════════════════════ */
function PhotoSection({ profile, loading, error, onSave }) {
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [flash, setFlash] = useState('');
  const [localErr, setLocalErr] = useState('');

  function handleFileChange(e) {
    setLocalErr('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setLocalErr('File exceeds 2 MB limit');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    if (!preview) return;
    try {
      await onSave(preview);
      setPreview(null);
      setFlash('Photo updated');
      setTimeout(() => setFlash(''), 2500);
    } catch (_) { /* store error */ }
  }

  const displayPhoto = preview || profile?.profilePhoto;

  return (
    <>
      {flash && <motion.div className="pp-success-flash" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>{flash}</motion.div>}
      {(localErr || error) && <div className="pp-error-inline">{localErr || error}</div>}
      <div className="pp-avatar-wrap">
        <div className="pp-avatar">
          {displayPhoto ? (
            <img className="pp-avatar__img" src={displayPhoto} alt="Profile" />
          ) : (
            <span className="pp-avatar__initials">{getInitials(profile?.name)}</span>
          )}
        </div>
        <div className="pp-avatar-actions">
          <button className="pp-btn-secondary" onClick={() => fileRef.current?.click()} type="button">
            <Camera size={14} /> Change Photo
          </button>
          {preview && (
            <button className="pp-btn-primary" onClick={handleSave} disabled={loading} type="button">
              Save Photo
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Section 4 — Saved Addresses
   ═══════════════════════════════════════════════════════════════════════════ */
function AddressSection({ profile, loading, onAdd, onDelete }) {
  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');

  async function handleAdd() {
    if (!label.trim() || !address.trim()) return;
    try {
      await onAdd({ label: label.trim(), address: address.trim() });
      setLabel(''); setAddress('');
    } catch (_) {}
  }

  const addresses = profile?.savedAddresses || [];

  return (
    <>
      {addresses.length === 0 && <div className="pp-empty">No saved addresses</div>}
      {addresses.map((a) => (
        <div className="pp-list-item" key={a._id}>
          <div className="pp-list-item__body">
            <div className="pp-list-item__label">{a.label}</div>
            <div className="pp-list-item__sub">{a.address}</div>
          </div>
          <button className="pp-btn-danger" onClick={() => onDelete(a._id)} type="button" aria-label={`Delete ${a.label}`}>
            <Trash2 size={14} />
          </button>
        </div>
      ))}

      <div className="pp-add-form">
        <div className="pp-add-form__title">Add Address</div>
        <div className="pp-add-form__row">
          <input className="pp-field__input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder='Label (e.g. "Home")' />
          <input className="pp-field__input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" />
        </div>
        <button className="pp-btn-primary" onClick={handleAdd} disabled={loading || !label.trim() || !address.trim()} type="button">Save Address</button>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Section 5 — Saved Payment Methods
   ═══════════════════════════════════════════════════════════════════════════ */
function PaymentSection({ profile, loading, onAdd, onDelete }) {
  const [cardType, setCardType] = useState('Visa');
  const [lastFour, setLastFour] = useState('');
  const [expiry, setExpiry] = useState('');
  const [localErr, setLocalErr] = useState('');

  async function handleAdd() {
    setLocalErr('');
    if (!/^\d{4}$/.test(lastFour)) { setLocalErr('Last 4 digits must be exactly 4 numeric characters'); return; }
    if (!/^\d{2}\/\d{2}$/.test(expiry)) { setLocalErr('Expiry must be in MM/YY format'); return; }
    try {
      await onAdd({ cardType, lastFour, expiry });
      setLastFour(''); setExpiry(''); setCardType('Visa');
    } catch (_) {}
  }

  const methods = profile?.savedPaymentMethods || [];

  return (
    <>
      {localErr && <div className="pp-error-inline">{localErr}</div>}

      {methods.length === 0 && <div className="pp-empty">No saved payment methods</div>}
      {methods.map((m) => (
        <div className="pp-list-item" key={m._id}>
          <div className="pp-list-item__body">
            <span className="pp-list-item__card-type">{m.cardType}</span>
            <div className="pp-list-item__card-info">•••• {m.lastFour} | {m.expiry}</div>
          </div>
          <button className="pp-btn-danger" onClick={() => onDelete(m._id)} type="button" aria-label={`Delete card ending ${m.lastFour}`}>
            <Trash2 size={14} />
          </button>
        </div>
      ))}

      <div className="pp-add-form">
        <div className="pp-add-form__title">Add Card</div>
        <div className="pp-field" style={{ marginBottom: 10 }}>
          <label className="pp-field__label">Card Type</label>
          <select className="pp-field__input pp-field__input--select" value={cardType} onChange={(e) => setCardType(e.target.value)}>
            <option value="Visa">Visa</option>
            <option value="Mastercard">Mastercard</option>
            <option value="Amex">Amex</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div className="pp-add-form__row">
          <div>
            <label className="pp-field__label">Last 4 Digits</label>
            <input className="pp-field__input" value={lastFour} onChange={(e) => setLastFour(e.target.value)} maxLength={4} placeholder="1234" />
          </div>
          <div>
            <label className="pp-field__label">Expiry</label>
            <input className="pp-field__input" value={expiry} onChange={(e) => setExpiry(e.target.value)} maxLength={5} placeholder="MM/YY" />
          </div>
        </div>
        <button className="pp-btn-primary" onClick={handleAdd} disabled={loading} type="button">Add Card</button>
      </div>

      <div className="pp-disclaimer">
        Card details are saved for reference only. No payment is processed here.
      </div>
    </>
  );
}
