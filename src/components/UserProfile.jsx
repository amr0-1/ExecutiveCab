import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  User, MapPin, Clock, CreditCard, ChevronRight, Shield,
  Plus, Star, X, Car, ArrowLeft, Pencil, Phone, Mail, Save,
  AlertTriangle, XCircle, Loader,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { formatINR } from '../utils/currency';
import { editProfileSchema, creditCardSchema } from '../utils/validationSchemas';
import { ValidatedInput, SubmitButton } from './FormComponents';
import useProfileStore from '../store/useProfileStore';
import useRideStore from '../store/useRideStore';
import './UserProfile.css';

/* ─── Framer Motion presets ────────────────────────────────────────────────── */
const SPRING = { type: 'spring', stiffness: 340, damping: 28 };
const STAGGER = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};
const FADE_UP = {
  hidden:  { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: SPRING },
};

const SPRING_HEAVY = { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 };

/* ─── Styled dark input — now uses ValidatedInput from FormComponents ──── */

/* ─── Edit Profile Bottom Sheet ───────────────────────────────────────────── */
function EditProfileSheet({ user, onClose, onSave }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(editProfileSchema),
    defaultValues: { name: user.name, email: user.email, phone: user.phone },
  });

  function onValid(data) {
    onSave(data);
  }

  return (
    <motion.div
      className="profile-edit-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Scrim */}
      <motion.div
        className="profile-edit-scrim"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />

      {/* Sheet */}
      <motion.div
        className="profile-edit-sheet"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={SPRING_HEAVY}
      >
        {/* Drag handle */}
        <div className="profile-edit-sheet__handle" aria-hidden="true">
          <span className="profile-edit-sheet__handle-bar" />
        </div>

        {/* Header */}
        <div className="profile-edit-sheet__header">
          <h3 className="profile-edit-sheet__title">Edit Profile</h3>
          <motion.button
            className="profile-edit-sheet__close"
            onClick={onClose}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING}
            type="button"
            aria-label="Close edit profile"
          >
            <X size={16} />
          </motion.button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onValid)} className="profile-edit-sheet__form" noValidate>
          <ValidatedInput
            label="Full Name"
            error={errors.name?.message}
            icon={User}
            {...register('name')}
          />
          <ValidatedInput
            label="Email"
            type="email"
            error={errors.email?.message}
            icon={Mail}
            {...register('email')}
          />
          <ValidatedInput
            label="Phone"
            type="tel"
            error={errors.phone?.message}
            icon={Phone}
            {...register('phone')}
          />

          <SubmitButton
            label="Save Changes"
            loading={isSubmitting}
            loadingText="[ SAVING... ]"
            icon={<Save size={14} />}
          />
        </form>
      </motion.div>
    </motion.div>
  );
}

/* ─── Add Payment Bottom Sheet ───────────────────────────────────────────── */
function AddPaymentSheet({ onClose, onSave }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(creditCardSchema),
    defaultValues: { cardNumber: '', expiryMonth: '', expiryYear: '', cvv: '', holderName: '' },
  });

  return (
    <motion.div
      className="profile-edit-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        className="profile-edit-scrim"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        className="profile-edit-sheet"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={SPRING_HEAVY}
        style={{ zIndex: 100 }}
      >
        <div className="profile-edit-sheet__handle" aria-hidden="true">
          <span className="profile-edit-sheet__handle-bar" />
        </div>
        <div className="profile-edit-sheet__header">
          <h3 className="profile-edit-sheet__title">Add Card</h3>
          <motion.button
            className="profile-edit-sheet__close"
            onClick={onClose}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING}
            type="button"
            aria-label="Close"
          >
            <X size={16} />
          </motion.button>
        </div>
        <form onSubmit={handleSubmit(onSave)} className="profile-edit-sheet__form" noValidate>
          <ValidatedInput
            label="Card Number"
            type="text"
            error={errors.cardNumber?.message}
            mono
            icon={CreditCard}
            placeholder="•••• •••• •••• ••••"
            {...register('cardNumber')}
          />
          <div className="grid grid-cols-2 gap-4">
            <ValidatedInput
              label="Expiry Month (MM)"
              type="text"
              error={errors.expiryMonth?.message}
              mono
              placeholder="MM"
              {...register('expiryMonth')}
            />
            <ValidatedInput
              label="Expiry Year (YYYY)"
              type="text"
              error={errors.expiryYear?.message}
              mono
              placeholder="YYYY"
              {...register('expiryYear')}
            />
          </div>
          <ValidatedInput
            label="CVV"
            type="password"
            error={errors.cvv?.message}
            mono
            placeholder="•••"
            {...register('cvv')}
          />
          <ValidatedInput
            label="Card Holder Name"
            type="text"
            error={errors.holderName?.message}
            placeholder="Name on card"
            {...register('holderName')}
          />
          <SubmitButton
            label="Save Card"
            loading={isSubmitting}
            loadingText="[ VERIFYING... ]"
            icon={<Save size={14} />}
          />
        </form>
      </motion.div>
    </motion.div>
  );
}

/* ─── Mock user data fallback ─────────────────────────────────────────────── */
const MOCK_USER = {
  name:     'Arjun Patel',
  initials: 'AP',
  email:    'arjun.patel@email.com',
  phone:    '+91 98765 43210',
  member:   'Executive Elite',
  rides:    47,
  rating:   4.92,
  totalSpent: 18500,
};

const MOCK_CARDS = [
  {
    id:      'card-01',
    type:    'visa',
    last4:   '4291',
    expiry:  '09/28',
    holder:  'ARJUN PATEL',
    variant: 'platinum',   // gradient variant
    primary: true,
  },
  {
    id:      'card-02',
    type:    'mastercard',
    last4:   '8107',
    expiry:  '03/27',
    holder:  'ARJUN PATEL',
    variant: 'charcoal',
    primary: false,
  },
];

/* ─── Sub-components ──────────────────────────────────────────────────────── */

function ProfileHeader({ user }) {
  return (
    <motion.div className="profile-header" variants={FADE_UP}>
      {/* Avatar */}
      <div className="profile-header__avatar">
        <span className="profile-header__initials">{user.initials}</span>
        <div className="profile-header__badge">
          <Shield size={10} />
        </div>
      </div>

      <div className="profile-header__info">
        <h2 className="profile-header__name">{user.name}</h2>
        <span className="profile-header__tier">{user.member}</span>
      </div>

      {/* Stats row */}
      <div className="profile-header__stats">
        <div className="profile-stat">
          <span className="profile-stat__value font-mono">{user.rides}</span>
          <span className="profile-stat__label">Rides</span>
        </div>
        <div className="profile-stat__divider" />
        <div className="profile-stat">
          <span className="profile-stat__value font-mono">{user.rating}</span>
          <span className="profile-stat__label">Rating</span>
        </div>
        <div className="profile-stat__divider" />
        <div className="profile-stat">
          <span className="profile-stat__value font-mono">
            {formatINR(user.totalSpent || 0)}
          </span>
          <span className="profile-stat__label">Total Spent</span>
        </div>
      </div>
    </motion.div>
  );
}

function PaymentCard({ card }) {
  return (
    <motion.div
      className={`payment-card payment-card--${card.variant}`}
      variants={FADE_UP}
      whileHover={{ y: -4, scale: 1.02 }}
      transition={SPRING}
    >
      {/* Metallic sheen overlay */}
      <div className="payment-card__sheen" />

      {/* Card network icon */}
      <div className="payment-card__top">
        <span className="payment-card__network">
          {card.type === 'visa' ? 'VISA' : 'MC'}
        </span>
        {card.primary && (
          <span className="payment-card__primary-tag">PRIMARY</span>
        )}
      </div>

      {/* Card number */}
      <div className="payment-card__number font-mono">
        <span className="payment-card__dots">••••</span>
        <span className="payment-card__dots">••••</span>
        <span className="payment-card__dots">••••</span>
        <span>{card.last4}</span>
      </div>

      {/* Bottom row */}
      <div className="payment-card__bottom">
        <div className="payment-card__holder-block">
          <span className="payment-card__label">CARD HOLDER</span>
          <span className="payment-card__holder">{card.holder}</span>
        </div>
        <div className="payment-card__expiry-block">
          <span className="payment-card__label">EXPIRES</span>
          <span className="payment-card__expiry font-mono">{card.expiry}</span>
        </div>
      </div>
    </motion.div>
  );
}

function RideHistoryItem({ ride }) {
  const tierColor = ride.tier === 'Black'
    ? 'text-white'
    : ride.tier === 'Executive'
      ? 'text-champagne'
      : 'text-white/50';

  return (
    <motion.div className="ride-history-item" variants={FADE_UP}>
      <div className="ride-history-item__icon">
        <Car size={16} />
      </div>

      <div className="ride-history-item__body">
        <div className="ride-history-item__route">
          <span className="ride-history-item__from">{ride.from}</span>
          <ChevronRight size={12} className="ride-history-item__arrow" />
          <span className="ride-history-item__to">{ride.to}</span>
        </div>
        <div className="ride-history-item__meta">
          <span className="font-mono ride-history-item__date">{ride.date}</span>
          <span className="ride-history-item__dot">·</span>
          <span className="font-mono ride-history-item__time">{ride.time}</span>
          <span className="ride-history-item__dot">·</span>
          <span className={`ride-history-item__tier ${tierColor}`}>{ride.tier}</span>
        </div>
      </div>

      <div className="ride-history-item__fare">
        <span className="font-mono">{formatINR(ride.fare)}</span>
        <div className="ride-history-item__stars">
          {Array.from({ length: ride.rating }, (_, i) => (
            <Star key={i} size={8} fill="currentColor" />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Active/Pending Ride Card ────────────────────────────────────────────── */
function ActiveRideCard({ ride, onCancel, loading }) {
  const rideId = ride?._id || ride?.id || null;
  const status = ride?.status || 'pending';
  const isPending = status === 'pending' || status === 'accepted' || status === 'en_route_to_pickup';
  
  const pickupAddress = ride?.pickup_address || '—';
  const dropoffAddress = ride?.dropoff_address || '—';
  const estimatedFare = ride?.estimated_fare || ride?.final_fare || 0;
  const tier = ride?.tier || 'Economy';

  const handleCancel = () => {
    if (rideId && onCancel) {
      onCancel(rideId);
    }
  };

  return (
    <motion.div 
      className={`active-ride-card${isPending ? ' active-ride-card--pending' : ''}`}
      variants={FADE_UP}
    >
      {/* Status indicator */}
      <div className="active-ride-card__status">
        <span className="active-ride-card__status-dot" aria-hidden="true" />
        <span className="active-ride-card__status-text">
          {status === 'pending' ? 'SEARCHING FOR DRIVER' : 'RIDE IN PROGRESS'}
        </span>
      </div>

      {/* Route info */}
      <div className="active-ride-card__route">
        <div className="active-ride-card__route-point">
          <div className="active-ride-card__route-marker active-ride-card__route-marker--pickup" />
          <div className="active-ride-card__route-details">
            <span className="active-ride-card__route-label">PICKUP</span>
            <span className="active-ride-card__route-addr">{pickupAddress}</span>
          </div>
        </div>
        <div className="active-ride-card__route-line" aria-hidden="true" />
        <div className="active-ride-card__route-point">
          <div className="active-ride-card__route-marker active-ride-card__route-marker--drop" />
          <div className="active-ride-card__route-details">
            <span className="active-ride-card__route-label">DROPOFF</span>
            <span className="active-ride-card__route-addr">{dropoffAddress}</span>
          </div>
        </div>
      </div>

      {/* Fare and tier */}
      <div className="active-ride-card__meta">
        <span className="active-ride-card__tier">{tier}</span>
        <span className="active-ride-card__fare font-mono">{formatINR(estimatedFare)}</span>
      </div>

      {/* Cancel button */}
      <motion.button
        className="active-ride-card__cancel-btn"
        onClick={handleCancel}
        disabled={loading}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      >
        {loading ? (
          <>
            <Loader size={14} className="active-ride-card__cancel-spinner" />
            <span>CANCELLING...</span>
          </>
        ) : (
          <>
            <XCircle size={14} />
            <span>Cancel Ride</span>
          </>
        )}
      </motion.button>
    </motion.div>
  );
}

/* ─── Tabs ─────────────────────────────────────────────────────────────────── */
const TABS = [
  { id: 'rides',   label: 'Ride History',     icon: Clock },
  { id: 'payment', label: 'Payment Methods',  icon: CreditCard },
];

/* ═══════════════════════════════════════════════════════════════════════════════
   UserProfile — Full-screen overlay page
   ═══════════════════════════════════════════════════════════════════════════════ */
export default function UserProfile({ onClose }) {
  const { profile, fetchProfile, updatePersonalInfo, addPaymentMethod } = useProfileStore();
  const { 
    fetchRideHistory, 
    rideHistory, 
    pagination, 
    loading, 
    error,
    activeRide,
    fetchActiveRide,
    cancelRide,
    clearRideState,
  } = useRideStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('rides');
  const [editing, setEditing]     = useState(false);
  const [addingCard, setAddingCard] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [cancellingRideId, setCancellingRideId] = useState(null);

  // Check if we should highlight the active ride (navigated from conflict modal)
  const shouldHighlightActive = location.state?.highlightActiveRide === true;

  useEffect(() => {
    fetchProfile();
    fetchActiveRide();
  }, []);

  useEffect(() => {
    fetchRideHistory(currentPage, 10);
  }, [currentPage]);

  // Handle cancellation of active/pending ride
  const handleCancelRide = async (rideId) => {
    setCancellingRideId(rideId);
    try {
      await cancelRide(rideId, 'Cancelled by user from profile');
      // Clear all ride state and reset to discovery
      clearRideState();
      // Navigate back to app
      if (onClose) onClose();
    } catch (err) {
      console.error('Failed to cancel ride:', err);
    } finally {
      setCancellingRideId(null);
    }
  };

  // Map backend profile to UI props
  const user = profile ? {
    name:     profile.name || '',
    initials: profile.name ? profile.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?',
    email:    profile.email || '',
    phone:    profile.phone || '',
    member:   profile.role ? profile.role.toUpperCase() : 'USER',
    rides:    pagination?.total || 0,
    rating:   '5.0', // Backend does not track this yet
    totalSpent: rideHistory.reduce((s, r) => s + (r.final_fare || 0), 0) // naive estimate for current page
  } : MOCK_USER;


  const displayCards = (profile?.savedPaymentMethods || []).map((c, i) => ({
    id:      c._id || `card-${Date.now()}-${i}`,
    type:    c.cardType?.toLowerCase() === 'mastercard' ? 'mastercard' : 'visa',
    last4:   c.lastFour,
    expiry:  c.expiry,
    holder:  (profile.name || '').toUpperCase(),
    variant: i % 2 === 0 ? 'charcoal' : 'platinum',
    primary: i === 0,
  }));

  const uiCards = profile ? displayCards : MOCK_CARDS;

  async function handleSaveProfile(updated) {
    try {
      await updatePersonalInfo({ name: updated.name, phone: updated.phone });
      setEditing(false);
    } catch (_) {
      // Errors handled by store
    }
  }

  async function handleAddCard(cardData) {
    try {
      await addPaymentMethod({
        cardType: 'Visa', // Defaulting for now
        lastFour: String(cardData.cardNumber).slice(-4),
        expiry: `${String(cardData.expiryMonth).padStart(2, '0')}/${String(cardData.expiryYear).slice(-2)}`,
      });
      setAddingCard(false);
    } catch (_) {}
  }

  return (
    <motion.div
      className="profile-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: 'easeInOut' }}
    >
      {/* Scroll container */}
      <div className="profile-scroll">

        <div className="profile-container">

          {/* ── Top bar ──────────────────────────────────────────────────── */}
          <motion.div
            className="profile-topbar"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, ...SPRING }}
          >
            <motion.button
              className="profile-topbar__back"
              onClick={() => (onClose ? onClose() : navigate('/app'))}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING}
              aria-label="Close profile"
              type="button"
            >
              <ArrowLeft size={18} />
            </motion.button>
            <span className="profile-topbar__title">Profile</span>
            <motion.button
              className="profile-topbar__edit"
              onClick={() => setEditing(true)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING}
              aria-label="Edit profile"
              type="button"
            >
              <Pencil size={14} />
            </motion.button>
          </motion.div>

          {/* ── User header ──────────────────────────────────────────────── */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={STAGGER}
          >
            <ProfileHeader user={user} />
          </motion.div>

          {/* ── Quick details ────────────────────────────────────────────── */}
          <motion.div
            className="profile-details"
            initial="hidden"
            animate="visible"
            variants={STAGGER}
          >
            <motion.div className="profile-detail-row" variants={FADE_UP}>
              <MapPin size={14} className="profile-detail-row__icon" />
              <span>Rajkot, Gujarat, India</span>
            </motion.div>
            <motion.div className="profile-detail-row" variants={FADE_UP}>
              <User size={14} className="profile-detail-row__icon" />
              <span>{user.email}</span>
            </motion.div>
          </motion.div>

          {/* ── Tab switcher ─────────────────────────────────────────────── */}
          <div className="profile-tabs">
            {TABS.map((tab) => (
              <motion.button
                key={tab.id}
                className={`profile-tab ${activeTab === tab.id ? 'profile-tab--active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
                whileTap={{ scale: 0.95 }}
                type="button"
              >
                <tab.icon size={14} />
                <span>{tab.label}</span>
                {activeTab === tab.id && (
                  <motion.div
                    className="profile-tab__indicator"
                    layoutId="profile-tab-indicator"
                    initial={false}
                  />
                )}
              </motion.button>
            ))}
          </div>

          {/* ── Tab content ──────────────────────────────────────────────── */}
          <AnimatePresence mode="wait">
            {activeTab === 'rides' ? (
              <motion.div
                key="rides-tab"
                className="profile-tab-content"
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0, y: -10 }}
                variants={STAGGER}
              >
                {/* ── Active/Pending Ride Card (highlighted at top) ─────── */}
                {activeRide && (
                  <ActiveRideCard
                    ride={activeRide}
                    onCancel={handleCancelRide}
                    loading={cancellingRideId === (activeRide?._id || activeRide?.id)}
                    highlight={shouldHighlightActive}
                  />
                )}

                {loading && <div style={{ color: 'rgba(255,255,255,0.4)', textAlign: 'center', padding: '20px' }}>Loading rides...</div>}
                {error && <div style={{ color: 'red', textAlign: 'center', padding: '20px' }}>{error}</div>}
                {!loading && !error && rideHistory.length === 0 && !activeRide && (
                   <div style={{ color: 'rgba(255,255,255,0.4)', textAlign: 'center', padding: '20px' }}>No rides found.</div>
                )}
                {!loading && !error && rideHistory.map((ride) => {
                  // Skip active ride if it's also in history
                  const rideId = ride?._id || ride?.id;
                  if (activeRide && (activeRide?._id === rideId || activeRide?.id === rideId)) {
                    return null;
                  }
                  const mappedRide = {
                    id: rideId,
                    from: ride?.pickup_address || '—',
                    to: ride?.dropoff_address || '—',
                    date: new Date(ride?.createdAt).toLocaleDateString(),
                    time: new Date(ride?.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    fare: ride?.final_fare || ride?.estimated_fare || 0,
                    tier: ride?.tier || 'Executive',
                    rating: 5,
                  };
                  return <RideHistoryItem key={rideId} ride={mappedRide} />;
                })}
                
                {/* Pagination Controls */}
                {!loading && !error && pagination && pagination.totalPages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                    <button 
                      className="payment-add-btn" 
                      style={{ padding: '8px 16px', width: 'auto', opacity: currentPage === 1 ? 0.3 : 1 }}
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    >Prev</button>
                    <span style={{ color: 'rgba(255,255,255,0.6)', alignSelf: 'center', fontSize: '13px' }}>Page {currentPage} of {pagination.totalPages}</span>
                    <button 
                      className="payment-add-btn"
                      style={{ padding: '8px 16px', width: 'auto', opacity: currentPage === pagination.totalPages ? 0.3 : 1 }}
                      disabled={currentPage === pagination.totalPages}
                      onClick={() => setCurrentPage(p => Math.min(pagination.totalPages, p + 1))}
                    >Next</button>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="payment-tab"
                className="profile-tab-content"
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0, y: -10 }}
                variants={STAGGER}
              >
                {uiCards.map((card) => (
                  <PaymentCard key={card.id} card={card} />
                ))}

                {/* Add new card button */}
                <motion.button
                  className="payment-add-btn"
                  onClick={() => setAddingCard(true)}
                  variants={FADE_UP}
                  whileHover={{ scale: 1.02, borderColor: 'rgba(200, 191, 176, 0.35)' }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING}
                  type="button"
                >
                  <Plus size={16} />
                  <span>Add Payment Method</span>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>

      {/* ── Edit Profile Bottom Sheet ───────────────────────────────────── */}
      <AnimatePresence>
        {editing && (
          <EditProfileSheet
            user={user}
            onClose={() => setEditing(false)}
            onSave={handleSaveProfile}
          />
        )}
        {addingCard && (
          <AddPaymentSheet 
            onClose={() => setAddingCard(false)}
            onSave={handleAddCard}
          />
        )}
      </AnimatePresence>

    </motion.div>
  );
}
