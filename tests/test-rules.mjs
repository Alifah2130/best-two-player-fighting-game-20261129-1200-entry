// Tests for the pure combat rules (game/src/rules.js).
// Run: node --test tests/test-rules.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  moveDef,
  framesToSeconds,
  resolveAttack,
  clampArenaX,
  separateFighters,
  roundWinner,
  canUseMove,
  meterAfterHit,
  meterAfterSpecial,
} from '../game/src/rules.js';

const standing = { state: 'idle', blocking: false };
const blocking = { state: 'block', blocking: true };
const down = { state: 'down', blocking: false };

test('jab lands inside range and deals full damage', () => {
  const out = resolveAttack('jab', 1.0, standing);
  assert.equal(out.hit, true);
  assert.equal(out.blocked, false);
  assert.equal(out.damage, 6);
  assert.equal(out.stunFrames, 12);
});

test('jab whiffs beyond its range', () => {
  assert.equal(resolveAttack('jab', 2.0, standing), null);
});

test('heavy reaches further than jab and hits harder', () => {
  const out = resolveAttack('heavy', 2.0, standing);
  assert.equal(out.hit, true);
  assert.equal(out.damage, 12);
  assert.equal(resolveAttack('jab', 2.0, standing), null);
});

test('a blocking defender takes chip damage only and less knockback', () => {
  const out = resolveAttack('heavy', 1.5, blocking);
  assert.equal(out.blocked, true);
  assert.equal(out.damage, 2);
  assert.equal(out.stunFrames, 12);
  assert.ok(out.knockback < 1.3);
});

test('a downed fighter cannot be hit', () => {
  assert.equal(resolveAttack('jab', 0.5, down), null);
});

test('unknown move resolves to nothing', () => {
  assert.equal(moveDef('uppercut'), null);
  assert.equal(resolveAttack('uppercut', 0.5, standing), null);
});

test('fighters stay inside the arena', () => {
  assert.equal(clampArenaX(99), 7.2);
  assert.equal(clampArenaX(-99), -7.2);
  assert.equal(clampArenaX(3), 3);
});

test('fighters never overlap: separation keeps a minimum gap', () => {
  const [a, b] = separateFighters(0, 0.3, 0.9);
  assert.ok(Math.abs(b - a) >= 0.9 - 1e-9);
  const [c, d] = separateFighters(-2, 2, 0.9);
  assert.deepEqual([c, d], [-2, 2]);
});

test('round winner: KO, timeout by health, and draws', () => {
  assert.equal(roundWinner(0, 40, 30), 'p2');
  assert.equal(roundWinner(55, 0, 30), 'p1');
  assert.equal(roundWinner(0, 0, 30), 'draw');
  assert.equal(roundWinner(80, 40, 0), 'p1');
  assert.equal(roundWinner(40, 80, 0), 'p2');
  assert.equal(roundWinner(50, 50, 0), 'draw');
  assert.equal(roundWinner(80, 40, 30), null);
});

test('special needs half a meter; jab is always ready', () => {
  assert.equal(canUseMove('special', 49), false);
  assert.equal(canUseMove('special', 50), true);
  assert.equal(canUseMove('jab', 0), true);
  assert.equal(canUseMove('uppercut', 100), false);
});

test('meter clamps at 0 and 100 and pays for a special', () => {
  assert.equal(meterAfterHit(95, 8), 100);
  assert.equal(meterAfterHit(10, -50), 0);
  assert.equal(meterAfterSpecial(80), 30);
  assert.equal(meterAfterSpecial(40), 0);
});

test('frames convert to seconds at 60fps', () => {
  assert.equal(framesToSeconds(60), 1);
  assert.equal(framesToSeconds(30), 0.5);
});
