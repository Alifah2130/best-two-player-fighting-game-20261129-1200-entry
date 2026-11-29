// Ember Clash — pure combat rules, no rendering, no input, no state.
// Everything here is a plain function of its arguments, so the fight's
// math can be tested in Node without a browser.
import { ARENA, MOVES } from './config.js';

/** The move definition for a move name, or null for an unknown name. */
export function moveDef(name) {
  return Object.prototype.hasOwnProperty.call(MOVES, name) ? MOVES[name] : null;
}

/** Frames at 60fps converted to seconds. */
export function framesToSeconds(frames) {
  return frames / 60;
}

/** Distance between two fighters standing on the X axis. */
export function gapBetween(xA, xB) {
  return Math.abs(xA - xB);
}

/**
 * Resolve one attack's active frame against a defender.
 * Returns null when the attack whiffs; otherwise the outcome the game
 * applies: damage (0 when blocked, chip only), stun, knockback, meter.
 * A defender who is already down or already in hitstun cannot be hit again
 * by the same swing — the caller guards that with attackHasHit.
 */
export function resolveAttack(moveName, distance, defender) {
  const move = moveDef(moveName);
  if (!move) return null;
  if (defender.state === 'down' || defender.state === 'ko') return null;
  if (distance > move.range) return null;
  const blocked = defender.state === 'block' || defender.blocking === true;
  const damage = blocked ? move.chipDamage : move.damage;
  return {
    hit: true,
    blocked,
    damage,
    stunFrames: blocked ? move.blockstunFrames : move.hitstunFrames,
    knockback: blocked ? move.knockback * 0.25 : move.knockback,
    meterGain: move.meterGain,
    meterGainTaken: blocked ? 2 : move.meterGainTaken,
  };
}

/** Clamp a fighter's X position inside the arena. */
export function clampArenaX(x) {
  return Math.max(-ARENA.halfWidth, Math.min(ARENA.halfWidth, x));
}

/** A fighter may not walk through the other: keep a minimum gap. */
export function separateFighters(xA, xB, minGap) {
  const gap = xB - xA;
  if (Math.abs(gap) >= minGap) return [xA, xB];
  const mid = (xA + xB) / 2;
  const half = minGap / 2;
  if (gap >= 0) return [mid - half, mid + half];
  return [mid + half, mid - half];
}

/**
 * Who won the round, from health and the clock.
 * Returns 'p1', 'p2', 'draw', or null when the round is still going.
 */
export function roundWinner(healthP1, healthP2, timeLeftSeconds) {
  const p1Dead = healthP1 <= 0;
  const p2Dead = healthP2 <= 0;
  if (p1Dead && p2Dead) return 'draw';
  if (p1Dead) return 'p2';
  if (p2Dead) return 'p1';
  if (timeLeftSeconds <= 0) {
    if (healthP1 === healthP2) return 'draw';
    return healthP1 > healthP2 ? 'p1' : 'p2';
  }
  return null;
}

/** A special needs a half-full meter; every other move is always ready. */
export function canUseMove(moveName, meter) {
  if (moveName === 'special') return meter >= ARENA.specialMeterCost;
  return moveDef(moveName) !== null;
}

/** Meter after landing a hit (attacker) or taking one (defender). */
export function meterAfterHit(meter, gained) {
  return Math.max(0, Math.min(ARENA.maxMeter, meter + gained));
}

/** Meter after paying for a special. */
export function meterAfterSpecial(meter) {
  return Math.max(0, meter - ARENA.specialMeterCost);
}
