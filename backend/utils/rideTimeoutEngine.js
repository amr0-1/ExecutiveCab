// ═══════════════════════════════════════════════════════════════════════════════
//  rideTimeoutEngine.js — Ghost Ride Timeout Engine
//
//  Dual-phase timeout mechanism to prevent "ghost rides" (stuck pending rides):
//    Phase A (60s): Emit ride:timeout-warning to passenger
//    Phase B (60s): Auto-cancel ride if still pending
//
//  Usage:
//    const { startRideTimeout, clearRideTimeout } = require('./utils/rideTimeoutEngine');
//    startRideTimeout(rideId, io);
//    clearRideTimeout(rideId); // when ride is accepted or cancelled
// ═══════════════════════════════════════════════════════════════════════════════

const Ride = require('../models/Ride');
const User = require('../models/User');

const rideTimers = new Map();
const RIDE_TIMEOUT_WARNING_MS = 60000;  // 60 seconds - emit warning
const RIDE_TIMEOUT_CANCEL_MS = 60000;  // Another 60 seconds - auto cancel

function startRideTimeout(rideId, io) {
  if (rideTimers.has(rideId)) return;

  const timers = {};

  // Phase A: Warning timer (60 seconds)
  timers.warningTimer = setTimeout(() => {
    if (io) {
      io.to(`ride:${rideId}`).emit('ride:timeout-warning', {
        rideId,
        message: 'No drivers nearby. Keep searching or cancel?',
        expiresAt: Date.now() + RIDE_TIMEOUT_CANCEL_MS,
      });
    }
    console.log(`[rideTimeoutEngine] ride:timeout-warning emitted for ride ${rideId}`);

    // Phase B: Auto-cancel timer (another 60 seconds)
    timers.cancelTimer = setTimeout(async () => {
      try {
        const ride = await Ride.findByIdAndUpdate(
          rideId,
          {
            status: 'cancelled',
            cancelled_at: new Date(),
            cancellation_reason: 'No driver available - system timeout',
            cancelled_by: null,
          },
          { returnDocument: 'after' }
        ).lean();

        if (ride && ride.status === 'cancelled') {
          rideTimers.delete(rideId);

          if (io) {
            io.to(`ride:${rideId}`).emit('ride:auto-canceled', {
              rideId,
              reason: 'No driver available after extended search',
              cancelledBy: 'system',
            });
          }

          if (ride.passenger) {
            await User.findByIdAndUpdate(ride.passenger, { active_ride: null });
          }

          console.log(`[rideTimeoutEngine] ride:auto-canceled for ride ${rideId}`);
        }
      } catch (err) {
        console.error(`[rideTimeoutEngine] Auto-cancel error for ride ${rideId}:`, err.message);
      }
    }, RIDE_TIMEOUT_CANCEL_MS);

  }, RIDE_TIMEOUT_WARNING_MS);

  rideTimers.set(rideId, timers);
}

function clearRideTimeout(rideId) {
  const timers = rideTimers.get(rideId);
  if (timers) {
    if (timers.warningTimer) clearTimeout(timers.warningTimer);
    if (timers.cancelTimer) clearTimeout(timers.cancelTimer);
    rideTimers.delete(rideId);
    console.log(`[rideTimeoutEngine] Timeout cleared for ride ${rideId}`);
  }
}

module.exports = { startRideTimeout, clearRideTimeout };
