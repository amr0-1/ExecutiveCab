// ═══════════════════════════════════════════════════════════════════════════
//  DriverRoster.jsx — Scrollable fleet list inside the Smoked Glass sidebar
//
//  Each item shows:
//    • Pulsing status dot  (Champagne = idle, Emerald = on-trip, Grey = offline)
//    • Driver name         (Cormorant Garamond serif)
//    • Vehicle model       (JetBrains Mono, de-emphasised)
//    • License plate       (JetBrains Mono, faint)
//
//  Clicking any item raises onDriverSelect(driver) so GlobalFleetMap can
//  map.flyTo() their GPS coordinates.
//
//  Props:
//    selectedDriverId  {string|null}   id of the currently selected driver
//    onDriverSelect    {(driver)=>void} callback when a list item is clicked
// ═══════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import './DriverRoster.css';
import { FLEET_ROSTER } from '../../utils/mockAdminData';

// ─── Status counts from roster (used only in the sub-header) ─────────────
const STATUS_LABEL = { 'idle': 'Idle', 'on-trip': 'On Trip', 'offline': 'Offline' };

// ─── Pulsing dot indicator ────────────────────────────────────────────────
function StatusDot({ status }) {
  const isAnimated = status !== 'offline';
  return (
    <span
      className={`roster-dot roster-dot--${status}`}
      role="img"
      aria-label={STATUS_LABEL[status] ?? status}
    >
      {isAnimated && (
        <>
          <span className="roster-dot__pulse" aria-hidden="true" />
          <span className="roster-dot__pulse roster-dot__pulse--delay" aria-hidden="true" />
        </>
      )}
      <span className="roster-dot__core" aria-hidden="true" />
    </span>
  );
}

// ─── Main component ───────────────────────────────────────────────────────
export default function DriverRoster({ selectedDriverId, onDriverSelect }) {
  return (
    <div className="roster" aria-label="Fleet driver roster">
      {/* Sub-header */}
      <div className="roster__header" aria-hidden="true">
        <span className="roster__title">Fleet Roster</span>
        <span className="roster__count">{FLEET_ROSTER.length}</span>
      </div>

      {/* Scrollable list */}
      <ul className="roster__list" role="list">
        {FLEET_ROSTER.map((driver) => {
          const isSelected = driver.id === selectedDriverId;
          return (
            <motion.li
              key={driver.id}
              className={`roster__item${isSelected ? ' roster__item--selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${driver.name} — ${driver.vehicleModel} — ${STATUS_LABEL[driver.status]}`}
              onClick={() => onDriverSelect(driver)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onDriverSelect(driver);
                }
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            >
              <StatusDot status={driver.status} />

              <div className="roster__item-info">
                <span className="roster__item-name">{driver.name}</span>
                <span className="roster__item-vehicle">{driver.vehicleModel}</span>
                <span className="roster__item-plate">{driver.licensePlate}</span>
              </div>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
