// Ember Clash — the match: rounds, timer, hit detection, banners.
// Owns the renderer and wires fighters, arena, effects, HUD and sound
// together; the rules it applies live in rules.js.
import * as THREE from 'three';
import { ARENA, FIGHTER_STATS } from './config.js';
import { Fighter } from './fighter.js';
import { Arena } from './arena.js';
import { Effects } from './effects.js';
import { Hud } from './hud.js';
import { SoundBank } from './audio.js';
import { Keyboard } from './input.js';
import { resolveAttack, separateFighters, roundWinner, meterAfterHit } from './rules.js';

const MIN_GAP = 0.95;

export class Game {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('stage').appendChild(this.renderer.domElement);

    this.arena = new Arena();
    this.effects = new Effects(this.arena.scene);
    this.hud = new Hud();
    this.sfx = new SoundBank();
    this.keyboard = new Keyboard();
    this.keyboard.onFirstGesture = () => this.sfx.unlock();
    this.keyboard.onAnyKey = (code) => this.handleGlobalKey(code);

    this.p1 = new Fighter('kestrel', -2.5);
    this.p2 = new Fighter('boulder', 2.5);
    this.arena.scene.add(this.p1.group, this.p2.group);

    this.hud.onStart = () => this.startMatch();
    this.hud.onRematch = () => this.startMatch();
    this.hud.muteButton.addEventListener('click', () => {
      this.sfx.unlock();
      this.hud.setMuteLabel(this.sfx.toggleMute());
    });

    this.state = 'title';
    this.round = 1;
    this.timeLeft = ARENA.roundTimeSeconds;
    this.phaseTimer = 0;
    this.roundWinnerId = null;
    this.frozen = false;
    this.elapsed = 0;

    window.addEventListener('resize', () => this.onResize());
    this.syncHud();
  }

  onResize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.arena.camera.aspect = window.innerWidth / window.innerHeight;
    this.arena.camera.updateProjectionMatrix();
  }

  handleGlobalKey(code) {
    if (code === 'Enter') {
      if (this.state === 'title' || this.state === 'matchEnd') this.startMatch();
    } else if (code === 'KeyP') {
      if (this.state === 'fight' || this.state === 'paused') {
        this.state = this.state === 'fight' ? 'paused' : 'fight';
        if (this.state === 'paused') this.hud.showBanner('PAUSED', 'Press P to resume');
        else this.hud.hideBanner();
      }
    } else if (code === 'KeyM') {
      this.sfx.unlock();
      this.hud.setMuteLabel(this.sfx.toggleMute());
    }
  }

  startMatch() {
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.round = 1;
    this.hud.hidePanel();
    this.startRound();
  }

  startRound() {
    this.p1.resetForRound(-2.5);
    this.p2.resetForRound(2.5);
    this.timeLeft = ARENA.roundTimeSeconds;
    this.state = 'intro';
    this.phaseTimer = 0;
    this.hud.setRound(this.round);
    this.hud.showBanner(`ROUND ${this.round}`, 'First to two round wins takes the match');
    this.sfx.bell();
    this.syncHud();
  }

  endRound(winnerId) {
    this.roundWinnerId = winnerId;
    const winner = winnerId === 'p1' ? this.p1 : winnerId === 'p2' ? this.p2 : null;
    if (winner) winner.wins += 1;
    if (winner) {
      winner.state = 'win';
      winner.stateFrames = 0;
    }
    this.state = 'roundEnd';
    this.phaseTimer = 0;
    const loserDead = winnerId !== 'draw' && (this.p1.health <= 0 || this.p2.health <= 0);
    if (winnerId === 'draw') {
      this.hud.showBanner('DRAW', 'No one takes the round');
    } else if (loserDead) {
      this.hud.showBanner('K.O.!', `${winner.stats.name} takes round ${this.round}`);
      this.sfx.ko();
    } else {
      this.hud.showBanner('TIME!', `${winner.stats.name} takes round ${this.round}`);
      this.sfx.bell();
    }
    this.syncHud();
  }

  endMatch() {
    const winner = this.p1.wins > this.p2.wins ? this.p1 : this.p2;
    this.state = 'matchEnd';
    this.hud.hideBanner();
    const loser = winner === this.p1 ? this.p2 : this.p1;
    this.hud.showPanel(
      `<h1>${winner.stats.name} WINS</h1>` +
        `<h2>${winner.stats.name} ${winner.stats.title} takes the match ${winner.wins} &ndash; ${loser.wins}</h2>` +
        `<div class="versus"><div class="fighter-card ${winner.stats.id}"><div class="dot"></div>` +
        `<div class="fname">${winner.stats.name}</div><div class="ftitle">Champion of the ember ring</div></div></div>` +
        `<button class="big" type="button">REMATCH &mdash; ENTER</button>` +
        `<div class="note">Same keyboard, same arena. First to two rounds.</div>`,
    );
  }

  syncHud() {
    this.hud.setHealth(0, this.p1.health / ARENA.maxHealth);
    this.hud.setHealth(1, this.p2.health / ARENA.maxHealth);
    this.hud.setMeter(0, this.p1.meter / ARENA.maxMeter);
    this.hud.setMeter(1, this.p2.meter / ARENA.maxMeter);
    this.hud.setWins(0, this.p1.wins);
    this.hud.setWins(1, this.p2.wins);
    this.hud.setTimer(this.timeLeft);
    this.hud.setRound(this.round);
  }

  /** One attack connecting: damage, meter, sparks, shake, sound. */
  applyHit(attacker, defender) {
    const move = attacker.currentMove;
    const distance = Math.abs(attacker.x - defender.x);
    const outcome = resolveAttack(move, distance, defender);
    if (!outcome) return;
    attacker.attackHasHit = true;
    defender.takeHit(outcome);
    attacker.meter = meterAfterHit(attacker.meter, outcome.meterGain);
    const contactX = (attacker.x + defender.x) / 2 + attacker.facing * 0.4;
    const contactY = 1.4;
    if (outcome.blocked) {
      this.effects.spawnSparks(contactX, contactY, 8, false);
      this.effects.addShake(0.06);
      this.sfx.block();
    } else {
      const big = move === 'heavy' || move === 'special';
      this.effects.spawnSparks(contactX, contactY, big ? 26 : 14, big);
      this.effects.addShake(big ? 0.28 : 0.14);
      this.effects.addHitStop(big ? 0.09 : 0.05);
      this.sfx.hit(outcome.damage);
      if (move === 'special') {
        this.sfx.special();
        if (attacker.stats.id === 'boulder') this.effects.spawnShockwave(defender.x, 0);
        else this.effects.spawnSparks(attacker.x, 1.0, 20, true);
      }
    }
    this.syncHud();
  }

  checkHits() {
    for (const [attacker, defender] of [
      [this.p1, this.p2],
      [this.p2, this.p1],
    ]) {
      if (attacker.attackIsActive && !attacker.attackHasHit && defender.alive) {
        this.applyHit(attacker, defender);
      }
    }
  }

  step(dt) {
    if (this.frozen) {
      this.renderFrame();
      return;
    }
    this.elapsed += dt;

    if (this.effects.hitStopSeconds > 0) {
      this.effects.hitStopSeconds -= dt;
      this.renderFrame();
      return;
    }

    if (this.state === 'title') {
      const idle = { move: 0, jump: false, block: false, jab: false, heavy: false, special: false };
      this.p1.update(dt, idle, this.p2);
      this.p2.update(dt, idle, this.p1);
      this.arena.frameTitle(this.elapsed);
    } else if (this.state === 'intro') {
      this.phaseTimer += dt;
      this.p1.update(dt, { move: 0, jump: false, block: false, jab: false, heavy: false, special: false }, this.p2);
      this.p2.update(dt, { move: 0, jump: false, block: false, jab: false, heavy: false, special: false }, this.p1);
      if (this.phaseTimer > 1.5) {
        this.state = 'fight';
        this.hud.showBanner('FIGHT!', '');
        this.phaseTimer = 0;
      }
    } else if (this.state === 'fight') {
      this.phaseTimer += dt;
      if (this.phaseTimer > 0.8) this.hud.hideBanner();
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const intents = this.keyboard.readBothPlayers();
      this.p1.update(dt, intents.p1, this.p2);
      this.p2.update(dt, intents.p2, this.p1);
      const [x1, x2] = separateFighters(this.p1.x, this.p2.x, MIN_GAP);
      this.p1.x = x1;
      this.p2.x = x2;
      this.checkHits();
      // Footstep dust and landing puffs.
      if (this.p1.state === 'walk' && Math.random() < dt * 4) this.effects.spawnDust(this.p1.x, 0.05, 1);
      if (this.p2.state === 'walk' && Math.random() < dt * 4) this.effects.spawnDust(this.p2.x, 0.05, 1);
      const winner = roundWinner(this.p1.health, this.p2.health, this.timeLeft);
      if (winner) this.endRound(winner);
      else this.syncHud();
    } else if (this.state === 'roundEnd') {
      this.phaseTimer += dt;
      const idle = { move: 0, jump: false, block: false, jab: false, heavy: false, special: false };
      this.p1.update(dt, idle, this.p2);
      this.p2.update(dt, idle, this.p1);
      if (this.phaseTimer > 2.4) {
        this.hud.hideBanner();
        if (this.p1.wins >= ARENA.roundsToWin || this.p2.wins >= ARENA.roundsToWin) {
          this.endMatch();
        } else {
          this.round += 1;
          this.startRound();
        }
      }
    } else if (this.state === 'matchEnd' || this.state === 'paused') {
      // Hold the final pose; the panel or banner stays up.
    }

    this.arena.update(dt, this.elapsed);
    this.effects.update(dt);
    this.keyboard.endFrame();
    const [shakeX, shakeY] = this.effects.shakeOffset();
    if (this.state !== 'title') this.arena.frameFighters(this.p1.x, this.p2.x, shakeX, shakeY);
    this.renderFrame();
  }

  renderFrame() {
    this.renderer.render(this.arena.scene, this.arena.camera);
  }
}
