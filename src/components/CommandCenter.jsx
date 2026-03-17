import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { formatINR } from '../utils/currency';
import { rideBookingSchema } from '../utils/validationSchemas';
import { FieldError } from './FormComponents';
import { getUser } from '../utils/devAuth';

// ─── Design-system font stacks ───────────────────────────────────────────────
const FONT_MONO = "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace";
const FONT_SANS = "system-ui, 'Helvetica Neue', Arial, sans-serif";

// ─── Inline style tokens – "Vantablack & Machined Metal" ─────────────────────
const S = {
  // Outer positioner: pins sheet to bottom-center, constrains width
  anchor: {
    position:        'fixed',
    bottom:          32,
    left:            '50%',
    transform:       'translateX(-50%)',
    width:           '92%',
    maxWidth:        420,
    zIndex:          50,
    pointerEvents:   'none',   // pass clicks through to map; card re-enables
    boxSizing:       'border-box',
  },

  // Smoked-glass card
  sheet: {
    pointerEvents:   'auto',
    backgroundColor: 'var(--ec-bg-glass)',
    backdropFilter:  'var(--ec-blur)',
    WebkitBackdropFilter: 'var(--ec-blur)',
    border:          '1px solid var(--ec-border-accent)',
    borderRadius:    24,
    padding:         '20px 20px 24px',
    display:         'flex',
    flexDirection:   'column',
    gap:             14,
  },

  handleWrap: {
    display:         'flex',
    flexDirection:   'column',
    alignItems:      'center',
    gap:             6,
    cursor:          'pointer',
    paddingBottom:   2,
    userSelect:      'none',
    WebkitUserSelect:'none',
  },

  handle: {
    width:           36,
    height:          4,
    borderRadius:    999,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
  },

  sectionLabel: {
    fontFamily:      FONT_SANS,
    fontSize:        10,
    fontWeight:      600,
    letterSpacing:   '0.14em',
    textTransform:   'uppercase',
    color:           'rgba(200, 191, 176, 0.50)',
    paddingLeft:     16,
    marginBottom:    2,
  },

  inputRow: {
    display:         'flex',
    alignItems:      'center',
    gap:             10,
    backgroundColor: 'var(--ec-bg-glass)',
    borderRadius:    999,
    padding:         '13px 18px',
    border:          '1px solid var(--ec-border)',
  },

  inputDot: (color) => ({
    width:           8,
    height:          8,
    borderRadius:    '50%',
    backgroundColor: color,
    flexShrink:      0,
  }),

  input: {
    flex:            1,
    background:      'transparent',
    color:           '#ffffff',
    fontFamily:      FONT_SANS,
    fontSize:        14,
    fontWeight:      400,
    letterSpacing:   '0.01em',
    caretColor:      'rgba(200, 191, 176, 0.85)',
  },

  divider: {
    height:          1,
    backgroundColor: 'var(--ec-border)',
    margin:          '2px 0',
  },

  metaRow: {
    display:         'flex',
    justifyContent:  'space-between',
    alignItems:      'center',
    padding:         '4px 2px',
  },

  metaItem: {
    flex:            1,
    display:         'flex',
    flexDirection:   'column',
    alignItems:      'center',
    gap:             3,
  },

  metaValue: {
    fontFamily:      FONT_MONO,
    fontSize:        16,
    fontWeight:      600,
    color:           'rgba(255,255,255,0.92)',
    letterSpacing:   '-0.02em',
  },

  metaLabel: {
    fontFamily:      FONT_SANS,
    fontSize:        9,
    fontWeight:      500,
    letterSpacing:   '0.12em',
    textTransform:   'uppercase',
    color:           'rgba(255,255,255,0.28)',
  },

  metaDivider: {
    width:           1,
    alignSelf:       'stretch',
    backgroundColor: 'var(--ec-border)',
    margin:          '4px 0',
  },

  confirmBtn: {
    width:           '100%',
    padding:         '15px 24px',
    borderRadius:    999,
    background:      'linear-gradient(135deg, #c0b7a9 0%, #a8a091 40%, #b8b0a4 70%, #ccc3b5 100%)',
    color:           'var(--ec-bg-surface)',
    fontFamily:      FONT_SANS,
    fontSize:        14,
    fontWeight:      700,
    letterSpacing:   '0.08em',
    textTransform:   'uppercase',
    textAlign:       'center',
    boxShadow:       '0 2px 14px rgba(200, 191, 176, 0.14), inset 0 1px 0 rgba(255,255,255,0.22)',
    userSelect:      'none',
    WebkitUserSelect:'none',
  },
};

// ─── Spring presets ──────────────────────────────────────────────────────────
const SPRING_SHEET = { type: 'spring', damping: 25, stiffness: 120, mass: 1.2 };
const SPRING_BTN   = { type: 'spring', stiffness: 420, damping: 26 };

// Props:
//   onRouteConfirmed  {(pickup: string, dropoff: string) => void}
export default function CommandCenter({ onRouteConfirmed }) {
  const [collapsed, setCollapsed] = useState(false);
  const [, setSearchParams] = useSearchParams();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(rideBookingSchema),
    defaultValues: { pickup: '', dropoff: '' },
  });

  const pickupValue      = watch('pickup');
  const destinationValue = watch('dropoff');
  const isAuthenticated  = !!getUser();

  function onValid(data) {
    if (!isAuthenticated) {
      setSearchParams({ auth: 'true' });
      return;
    }
    onRouteConfirmed?.(data.pickup, data.dropoff);
  }

  return (
    <div style={S.anchor}>
      <motion.form
  style={S.sheet}
  initial={{ y: 80, opacity: 0 }}
  animate={{ y: 0, opacity: 1 }}
  transition={SPRING_SHEET}
  layout
  role="region"
  aria-label="Ride booking panel"
  onSubmit={handleSubmit(onValid)}
  noValidate
>

  {/* ── Drag handle ──────────────────────────────────────────────── */}
  <div
    style={S.handleWrap}
    onClick={() => setCollapsed(c => !c)}
    role="button"
    aria-label={collapsed ? 'Expand booking panel' : 'Collapse booking panel'}
    aria-expanded={!collapsed}
  >
    <div style={S.handle} />
    <motion.svg
      width="12" height="7" viewBox="0 0 12 7" fill="none"
      animate={{ rotate: collapsed ? 180 : 0 }}
      transition={{ duration: 0.24, ease: 'easeInOut' }}
      style={{ opacity: 0.4, display: 'block' }}
      aria-hidden="true"
    >
      <path d="M1 1L6 6L11 1" stroke="rgba(255,255,255,0.85)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </motion.svg>
  </div>

  <AnimatePresence initial={false}>
    {!collapsed && (
      <motion.div
        key="content"
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
        style={{ overflow: "hidden", display: "flex", flexDirection: "column", gap: 14 }}
      >

        {/* ── Pickup ───────────────────────────────────────────────────── */}
        <p style={S.sectionLabel}>Pickup</p>
        <div style={S.inputRow}>
          <span style={S.inputDot('rgba(200, 191, 176, 0.9)')} aria-hidden="true" />
          <input
            style={{
              ...S.input,
              ...(errors.pickup ? { caretColor: '#8B0000' } : {}),
            }}
            type="text"
            placeholder="Current location"
            aria-label="Pickup location"
            autoComplete="off"
            spellCheck={false}
            {...register('pickup')}
          />
        </div>
        <FieldError message={errors.pickup?.message} />

        {/* ── Destination ──────────────────────────────────────────────── */}
        <p style={S.sectionLabel}>Destination</p>
        <div style={S.inputRow}>
          <span style={S.inputDot('rgba(120, 120, 120, 0.65)')} aria-hidden="true" />
          <input
            style={{
              ...S.input,
              ...(errors.dropoff ? { caretColor: '#8B0000' } : {}),
            }}
            type="text"
            placeholder="Where to?"
            aria-label="Drop-off destination"
            autoComplete="off"
            spellCheck={false}
            {...register('dropoff')}
          />
        </div>
        <FieldError message={errors.dropoff?.message} />

        <div style={S.divider} aria-hidden="true" />

        {/* ── Metrics row — 4 columns with vertical dividers ───────────── */}
        <div style={S.metaRow} aria-label="Journey estimates">
          <div style={S.metaItem}>
            <span style={S.metaValue}>3 min</span>
            <span style={S.metaLabel}>ETA</span>
          </div>
          <div style={S.metaDivider} />
          <div style={S.metaItem}>
            <span style={S.metaValue}>2.4 km</span>
            <span style={S.metaLabel}>Distance</span>
          </div>
          <div style={S.metaDivider} />
          <div style={S.metaItem}>
            <span style={S.metaValue}>{formatINR(180)}</span>
            <span style={S.metaLabel}>Fare Est.</span>
          </div>
          <div style={S.metaDivider} />
          <div style={S.metaItem}>
            <span style={S.metaValue}>Executive</span>
            <span style={S.metaLabel}>Class</span>
          </div>
        </div>

        <div style={S.divider} aria-hidden="true" />

        {/* ── Auth hint ───────────────────────────────────────────────── */}
        {!isAuthenticated && pickupValue && destinationValue && (
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 12,
              color: 'var(--ec-accent-gold)',
              letterSpacing: '0.04em',
              marginTop: 0,
              textAlign: 'center',
            }}
          >
            ◆ Sign in to confirm your ride
          </motion.p>
        )}

        {/* ── Confirm CTA ─────────────────────────────────────────────── */}
        <motion.button
          style={S.confirmBtn}
          whileHover={{
            scale: 1.02,
            boxShadow: '0 4px 20px rgba(200, 191, 176, 0.22), inset 0 1px 0 rgba(255,255,255,0.28)',
          }}
          whileTap={{ scale: 0.97 }}
          transition={SPRING_BTN}
          aria-label="Confirm ride booking"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, letterSpacing: '0.2em', opacity: 0.6 }} className="animate-pulse">
              [ BOOKING... ]
            </span>
          ) : (
            'Confirm Ride'
          )}
        </motion.button>

      </motion.div>
    )}
  </AnimatePresence>

</motion.form>
    </div>
  );
}
