// Ember Clash — hit feedback: sparks, dust, shockwaves, screen shake.
// Effects are pooled meshes with a short life; nothing is created per hit
// beyond a few small objects that are removed when they expire.
import * as THREE from 'three';

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.rings = [];
    this.shakeAmount = 0;
    this.hitStopSeconds = 0;
    this.sparkGeometry = new THREE.TetrahedronGeometry(0.2);
    this.sparkMaterial = new THREE.MeshBasicMaterial({ color: 0xffd23f });
    this.emberMaterial = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
    this.dustMaterial = new THREE.MeshBasicMaterial({
      color: 0x9a8f80,
      transparent: true,
      opacity: 0.55,
    });
  }

  spawnSparks(x, y, count, big) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeometry, big ? this.emberMaterial : this.sparkMaterial);
      mesh.position.set(x, y, (Math.random() - 0.5) * 0.4);
      const angle = Math.random() * Math.PI * 2;
      const speed = (big ? 5.5 : 3.5) * (0.5 + Math.random());
      const particle = {
        mesh,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 1.5,
        vz: (Math.random() - 0.5) * 2,
        life: 0.35 + Math.random() * 0.2,
        age: 0,
        spin: (Math.random() - 0.5) * 18,
        gravity: 12,
      };
      this.particles.push(particle);
      this.scene.add(mesh);
    }
  }

  spawnDust(x, y, count) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), this.dustMaterial);
      mesh.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.15, (Math.random() - 0.5) * 0.4);
      const particle = {
        mesh,
        vx: (Math.random() - 0.5) * 1.6,
        vy: 0.3 + Math.random() * 0.5,
        vz: 0,
        life: 0.5 + Math.random() * 0.25,
        age: 0,
        spin: 0,
        gravity: -0.4,
      };
      this.particles.push(particle);
      this.scene.add(mesh);
    }
  }

  /** An expanding ground ring, used by Boulder's Quake Slam. */
  spawnShockwave(x, y) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.09, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xffc233, transparent: true, opacity: 0.9 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y + 0.08, 0);
    this.scene.add(ring);
    this.rings.push({ mesh: ring, age: 0, life: 0.55, maxRadius: 3.4 });
  }

  addShake(amount) {
    this.shakeAmount = Math.min(0.5, this.shakeAmount + amount);
  }

  addHitStop(seconds) {
    this.hitStopSeconds = Math.max(this.hitStopSeconds, seconds);
  }

  /** Current camera shake offset; decays every frame. */
  shakeOffset() {
    if (this.shakeAmount <= 0.001) return [0, 0];
    const x = (Math.random() - 0.5) * this.shakeAmount;
    const y = (Math.random() - 0.5) * this.shakeAmount;
    this.shakeAmount *= 0.86;
    return [x, y];
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * dt;
      const fade = 1 - p.age / p.life;
      p.mesh.scale.setScalar(Math.max(0.05, fade));
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.life) {
        this.scene.remove(r.mesh);
        this.rings.splice(i, 1);
        continue;
      }
      const k = r.age / r.life;
      const radius = 0.4 + k * r.maxRadius;
      r.mesh.scale.setScalar(radius / 0.4);
      r.mesh.material.opacity = 0.9 * (1 - k);
    }
  }

  /** Freeze a burst in place for a staged screenshot. */
  freeze() {
    for (const p of this.particles) p.age = p.life * 0.4;
  }
}
