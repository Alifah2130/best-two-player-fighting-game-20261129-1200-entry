// Ember Clash — keyboard state for two players on one keyboard.
// Tracks held keys and one-frame "just pressed" edges so a tap reads as
// exactly one attack even while the key stays down.
import { KEYS } from './config.js';

export class Keyboard {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onFirstGesture = null;
    this.onAnyKey = null;
    this.handleDown = (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.pressed.add(event.code);
        if (this.onFirstGesture) this.onFirstGesture();
        if (this.onAnyKey) this.onAnyKey(event.code);
      }
      this.held.add(event.code);
    };
    this.handleUp = (event) => {
      this.held.delete(event.code);
    };
    this.handleBlur = () => {
      this.held.clear();
      this.pressed.clear();
    };
    window.addEventListener('keydown', this.handleDown);
    window.addEventListener('keyup', this.handleUp);
    window.addEventListener('blur', this.handleBlur);
  }

  isDown(code) {
    return this.held.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Clear the one-frame edges; called once per game tick. */
  endFrame() {
    this.pressed.clear();
  }

  /** The current intent of one player, read from their key map. */
  readPlayer(map) {
    const left = this.isDown(map.left);
    const right = this.isDown(map.right);
    return {
      move: (right ? 1 : 0) - (left ? 1 : 0),
      jump: this.wasPressed(map.jump),
      block: this.isDown(map.block),
      jab: this.wasPressed(map.jab) || (map.jabAlt ? this.wasPressed(map.jabAlt) : false),
      heavy: this.wasPressed(map.heavy) || (map.heavyAlt ? this.wasPressed(map.heavyAlt) : false),
      special:
        this.wasPressed(map.special) || (map.specialAlt ? this.wasPressed(map.specialAlt) : false),
    };
  }

  readBothPlayers() {
    return { p1: this.readPlayer(KEYS.p1), p2: this.readPlayer(KEYS.p2) };
  }
}
