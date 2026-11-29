// Ember Clash — one fighter: movement, attacks, stun, and the body.
// The body is built from plain geometry (boxes, spheres, cones) so the
// game needs no model files; Kestrel and Boulder differ in proportion,
// palette and silhouette extras, which is what makes them readable.
import * as THREE from 'three';
import { ARENA, FIGHTER_STATS, MOVES } from './config.js';
import {
  framesToSeconds,
  moveDef,
  clampArenaX,
  canUseMove,
  meterAfterHit,
  meterAfterSpecial,
} from './rules.js';

function box(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.1 }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

function ball(r, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(r, 14, 10),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.15 }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

export class Fighter {
  constructor(statsId, startX) {
    this.stats = FIGHTER_STATS[statsId];
    this.side = startX < 0 ? 1 : -1;
    this.x = startX;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.side;
    this.grounded = true;
    this.state = 'idle';
    this.stateFrames = 0;
    this.currentMove = null;
    this.attackHasHit = false;
    this.health = ARENA.maxHealth;
    this.meter = 0;
    this.wins = 0;
    this.blocking = false;
    this.walkPhase = 0;
    this.flashFrames = 0;
    this.group = this.buildBody();
    this.group.position.set(this.x, 0, 0);
  }

  buildBody() {
    const s = this.stats;
    const tall = s.id === 'kestrel';
    const group = new THREE.Group();
    const body = new THREE.Group();
    body.position.y = 0;
    group.add(body);
    this.body = body;

    // Legs pivot at the hip so a walk swing reads.
    this.legL = new THREE.Group();
    this.legL.position.set(0, 0.95, 0.16);
    this.legL.add(box(0.22, 0.95, 0.26, s.dark, 0, -0.45, 0));
    this.legL.add(box(0.24, 0.12, 0.42, s.secondary, 0, -0.92, 0.08));
    this.legR = new THREE.Group();
    this.legR.position.set(0, 0.95, -0.16);
    this.legR.add(box(0.22, 0.95, 0.26, s.dark, 0, -0.45, 0));
    this.legR.add(box(0.24, 0.12, 0.42, s.secondary, 0, -0.92, 0.08));
    body.add(this.legL, this.legR);

    // Torso: a broad chest plate and a waist sash.
    this.torso = new THREE.Group();
    this.torso.position.y = 0.95;
    const chestW = tall ? 0.62 : 0.92;
    this.torso.add(box(chestW, 0.72, 0.5, s.primary, 0, 0.36, 0));
    this.torso.add(box(chestW + 0.06, 0.16, 0.54, s.secondary, 0, 0.02, 0));
    this.torso.add(box(0.16, 0.5, 0.52, s.dark, 0, 0.36, 0));
    body.add(this.torso);

    // Head with a visor band and a crest (Kestrel) or a stone brow (Boulder).
    // Positioned inside the torso group, whose origin sits at hip height.
    this.head = new THREE.Group();
    this.head.position.y = 0.85;
    this.head.add(ball(0.26, s.skin, 0, 0, 0));
    this.head.add(box(0.3, 0.1, 0.54, s.dark, 0.05, 0.05, 0));
    if (tall) {
      const crest = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.55, 4),
        new THREE.MeshStandardMaterial({ color: s.secondary, roughness: 0.5, emissive: 0x662200 }),
      );
      crest.position.set(-0.08, 0.32, 0);
      crest.rotation.z = 0.5;
      crest.castShadow = true;
      this.head.add(crest);
    } else {
      this.head.add(box(0.5, 0.14, 0.4, s.secondary, 0.02, 0.24, 0));
    }
    this.torso.add(this.head);

    // Arms pivot at the shoulder; the lead arm throws the jab.
    this.armLead = new THREE.Group();
    this.armLead.position.set(0.1, 1.62, 0.2);
    this.armLead.add(box(0.2, 0.62, 0.22, s.primary, 0.28, 0, 0));
    this.armLead.add(ball(0.13, s.skin, 0.56, 0, 0));
    this.armRear = new THREE.Group();
    this.armRear.position.set(-0.08, 1.62, -0.2);
    this.armRear.add(box(0.2, 0.62, 0.22, s.primary, 0.28, 0, 0));
    this.armRear.add(ball(0.13, s.skin, 0.56, 0, 0));
    body.add(this.armLead, this.armRear);

    // Silhouette extras: wing fins for the hawk, boulder shoulders for the golem.
    if (tall) {
      for (const zSide of [0.3, -0.3]) {
        const wing = new THREE.Mesh(
          new THREE.ConeGeometry(0.22, 0.9, 4),
          new THREE.MeshStandardMaterial({
            color: s.secondary,
            roughness: 0.5,
            emissive: 0x441100,
          }),
        );
        wing.position.set(-0.28, 1.5, zSide);
        wing.rotation.set(0, 0, -0.9);
        wing.scale.set(1, 1, 0.35);
        wing.castShadow = true;
        body.add(wing);
      }
    } else {
      this.torso.add(ball(0.3, s.secondary, 0.05, 0.62, 0.42));
      this.torso.add(ball(0.3, s.secondary, 0.05, 0.62, -0.42));
      this.torso.add(ball(0.22, s.dark, 0.1, 0.3, 0.48));
      this.torso.add(ball(0.22, s.dark, 0.1, 0.3, -0.48));
    }
    return group;
  }

  resetForRound(x) {
    this.x = x;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = x < 0 ? 1 : -1;
    this.grounded = true;
    this.state = 'idle';
    this.stateFrames = 0;
    this.currentMove = null;
    this.attackHasHit = false;
    this.health = ARENA.maxHealth;
    this.meter = 0;
    this.blocking = false;
    this.flashFrames = 0;
    this.group.rotation.set(0, 0, 0);
    this.group.position.set(this.x, 0, 0);
  }

  get alive() {
    return this.health > 0 && this.state !== 'ko' && this.state !== 'down';
  }

  get busy() {
    return (
      this.state === 'attack' ||
      this.state === 'hitstun' ||
      this.state === 'down' ||
      this.state === 'ko' ||
      this.state === 'win'
    );
  }

  startMove(name) {
    const move = moveDef(name);
    if (!move) return false;
    if (name === 'special' && !canUseMove(name, this.meter)) return false;
    if (name === 'special') this.meter = meterAfterSpecial(this.meter);
    this.state = 'attack';
    this.stateFrames = 0;
    this.currentMove = name;
    this.attackHasHit = false;
    const lunge = move.lunge;
    this.vx = this.facing * lunge * 4;
    return true;
  }

  /** True while the current attack can connect (its active frames). */
  get attackIsActive() {
    if (this.state !== 'attack' || !this.currentMove) return false;
    const move = MOVES[this.currentMove];
    const f = this.stateFrames;
    return f >= move.startupFrames && f < move.startupFrames + move.activeFrames;
  }

  get attackHitRange() {
    if (!this.currentMove) return 0;
    return MOVES[this.currentMove].range;
  }

  takeHit(outcome) {
    this.health = Math.max(0, this.health - outcome.damage);
    this.meter = meterAfterHit(this.meter, outcome.meterGainTaken);
    this.flashFrames = 6;
    this.vx = -this.facing * outcome.knockback * 2.2;
    if (this.health <= 0) {
      this.state = 'down';
      this.stateFrames = 0;
      this.currentMove = null;
      return;
    }
    this.state = 'hitstun';
    this.stateFrames = 0;
    this.currentMove = null;
    this.stunFrames = outcome.stunFrames;
  }

  update(dt, intent, opponent) {
    this.stateFrames += 1;
    if (this.flashFrames > 0) this.flashFrames -= 1;
    this.facing = this.x < opponent.x ? 1 : -1;

    // Gravity and landing.
    if (!this.grounded) {
      this.vy -= ARENA.gravity * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.grounded = true;
        if (this.state === 'jump') this.state = 'idle';
      }
    }

    if (this.state === 'hitstun') {
      this.x += this.vx * dt;
      this.vx *= 0.86;
      if (this.stateFrames >= (this.stunFrames || 12)) {
        this.state = 'idle';
        this.stateFrames = 0;
      }
    } else if (this.state === 'attack') {
      const move = MOVES[this.currentMove];
      const total = move.startupFrames + move.activeFrames + move.recoveryFrames;
      this.x += this.vx * dt;
      this.vx *= 0.88;
      if (this.stateFrames >= total) {
        this.state = this.grounded ? 'idle' : 'jump';
        this.stateFrames = 0;
        this.currentMove = null;
      }
    } else if (this.state === 'down') {
      if (this.stateFrames > 50) {
        this.state = 'ko';
        this.stateFrames = 0;
      }
    } else if (this.state === 'ko' || this.state === 'win') {
      // Poses hold until the round flow moves on.
    } else {
      // Idle, walk, jump, block: free control. Horizontal movement works
      // on the ground and in the air (slightly weaker while airborne).
      this.blocking = Boolean(intent.block) && this.grounded;
      if (this.blocking) {
        this.state = 'block';
        this.vx = 0;
      } else {
        if (intent.jump && this.grounded) {
          this.vy = this.stats.jumpSpeed;
          this.grounded = false;
        }
        if (intent.move !== 0) {
          if (this.grounded) {
            this.state = 'walk';
            this.walkPhase += dt * 11;
          }
          this.x += intent.move * this.stats.walkSpeed * dt * (this.grounded ? 1 : 0.85);
        } else if (this.grounded) {
          this.state = 'idle';
        }
        if (!this.grounded) this.state = 'jump';
      }
      if (!this.blocking) {
        if (this.grounded) {
          if (intent.jab) this.startMove('jab');
          else if (intent.heavy) this.startMove('heavy');
          else if (intent.special) this.startMove('special');
        } else if (intent.jab || intent.heavy) {
          this.startMove('airKick');
        }
      }
    }

    this.x = clampArenaX(this.x);
    this.applyPose(dt);
  }

  /** Drive the procedural pose from the current state. */
  applyPose(dt) {
    const t = performance.now() / 1000;
    const body = this.body;
    const lean = this.state === 'attack' ? 0.22 : this.state === 'block' ? -0.12 : 0;
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, lean * this.facing, 0.35);
    body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, this.facing > 0 ? 0 : Math.PI, 0.4);

    const bob = this.state === 'idle' ? Math.sin(t * 2.4) * 0.03 : 0;
    body.position.y = bob;

    // Legs: walk swing, jump tuck, block crouch, down = flat.
    let legSwing = 0;
    let legBend = 0;
    let crouch = 0;
    if (this.state === 'walk') {
      legSwing = Math.sin(this.walkPhase) * 0.55;
    } else if (this.state === 'jump') {
      legBend = -0.9;
    } else if (this.state === 'block') {
      crouch = 0.22;
      legBend = -0.5;
    }
    this.legL.rotation.x = legSwing + legBend;
    this.legR.rotation.x = -legSwing + legBend;
    this.torso.position.y = 0.95 - crouch;

    // Arms: guard up, jab extends the lead arm, heavy swings both overhead.
    let leadX = -0.5;
    let rearX = -0.5;
    let leadZ = 0.15;
    if (this.state === 'attack' && this.currentMove === 'jab') {
      const active = this.attackIsActive ? 1 : 0.4;
      leadX = -1.5 * active;
      leadZ = 0;
    } else if (this.state === 'attack' && this.currentMove === 'heavy') {
      leadX = -2.4;
      rearX = -2.4;
    } else if (this.state === 'attack' && this.currentMove === 'special') {
      leadX = -1.9;
      rearX = -0.2;
    } else if (this.state === 'block') {
      leadX = -1.1;
      rearX = -1.1;
      leadZ = 0.5;
    } else if (this.state === 'hitstun') {
      leadX = 0.4;
      rearX = 0.4;
    } else if (this.state === 'win') {
      leadX = -2.8;
      rearX = -2.8;
    }
    this.armLead.rotation.x = THREE.MathUtils.lerp(this.armLead.rotation.x, leadX, 0.5);
    this.armRear.rotation.x = THREE.MathUtils.lerp(this.armRear.rotation.x, rearX, 0.5);
    this.armLead.rotation.z = THREE.MathUtils.lerp(this.armLead.rotation.z, leadZ, 0.5);

    // Hit flash: a white-hot tint for a few frames after taking a blow.
    const flash = this.flashFrames > 0;
    this.body.traverse((part) => {
      if (part.isMesh && part.material && part.material.emissive) {
        if (part.userData.baseEmissive === undefined) {
          part.userData.baseEmissive = part.material.emissive.getHex();
        }
        part.material.emissive.setHex(flash ? 0xaa2200 : part.userData.baseEmissive);
      }
    });

    // KO: fall flat on the back.
    const targetRotZ = this.state === 'down' || this.state === 'ko' ? -Math.PI / 2 : 0;
    this.group.rotation.z = THREE.MathUtils.lerp(this.group.rotation.z, targetRotZ, 0.12);
    this.group.position.set(this.x, this.y, 0);
    void dt;
  }
}
