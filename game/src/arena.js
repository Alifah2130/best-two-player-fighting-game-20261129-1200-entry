// Ember Clash — the stage: a floating stone ring at dusk.
// One function builds the whole scene (platform, braziers, mountains,
// ember drift, lights, camera) and one update keeps it alive.
import * as THREE from 'three';

export class Arena {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b0f2e);
    this.scene.fog = new THREE.Fog(0x1b0f2e, 18, 46);

    this.camera = new THREE.PerspectiveCamera(50, 1280 / 800, 0.1, 120);
    this.camera.position.set(0, 2.9, 8.8);

    // Key light: a low amber sun. Fill: cool dusk hemisphere.
    const sun = new THREE.DirectionalLight(0xffb347, 2.8);
    sun.position.set(-6, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -4;
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0x8a7bd8, 0x241812, 1.15));

    this.buildPlatform();
    this.buildBraziers();
    this.buildBackdrop();
    this.buildEmbers();
  }

  buildPlatform() {
    const stone = new THREE.MeshStandardMaterial({ color: 0x4a4552, roughness: 0.95 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10.2, 0.6, 48), stone);
    ring.position.y = -0.3;
    ring.receiveShadow = true;
    this.scene.add(ring);

    // Inlaid fight circle and a glowing ember rim.
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(8.2, 48),
      new THREE.MeshStandardMaterial({ color: 0x5d5568, roughness: 0.9 }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.01;
    disc.receiveShadow = true;
    this.scene.add(disc);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(8.2, 0.09, 10, 64),
      new THREE.MeshStandardMaterial({
        color: 0xff5a1f,
        emissive: 0xff4400,
        emissiveIntensity: 1.4,
        roughness: 0.4,
      }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.05;
    this.scene.add(rim);

    // Centre emblem: two crossed blades etched in ember light.
    const emblemMat = new THREE.MeshStandardMaterial({
      color: 0xffc233,
      emissive: 0xcc6600,
      emissiveIntensity: 0.8,
      roughness: 0.5,
    });
    for (const angle of [Math.PI / 4, -Math.PI / 4]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.22), emblemMat);
      blade.rotation.y = angle;
      blade.position.y = 0.02;
      this.scene.add(blade);
    }
  }

  buildBraziers() {
    this.flames = [];
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0x2e2a33, roughness: 0.7, metalness: 0.5 });
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xffa030,
      emissive: 0xff6600,
      emissiveIntensity: 2.2,
      roughness: 0.4,
    });
    for (const x of [-8.6, -4.3, 4.3, 8.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.5, 8), bowlMat);
      post.position.set(x, 0.75, -2.6);
      post.castShadow = true;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.3, 12), bowlMat);
      bowl.position.set(x, 1.6, -2.6);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.85, 8), flameMat);
      flame.position.set(x, 2.1, -2.6);
      const light = new THREE.PointLight(0xff7722, 14, 9, 1.8);
      light.position.set(x, 2.2, -2.2);
      this.scene.add(post, bowl, flame, light);
      this.flames.push({ flame, light, seed: Math.random() * 10 });
    }
  }

  buildBackdrop() {
    // Distant mountain silhouettes.
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x241a38, roughness: 1 });
    const peaks = [
      [-16, 4.5, -26, 9, 7],
      [-8, 3.2, -30, 7, 5],
      [2, 5.2, -28, 10, 8],
      [12, 3.6, -30, 8, 6],
      [20, 4.8, -26, 9, 7],
    ];
    for (const [x, y, z, r, h] of peaks) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), rockMat);
      peak.position.set(x, y - h / 2 + 1.5, z);
      this.scene.add(peak);
    }
    // A low ember sun on the horizon, clear of the mountain peaks.
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 32),
      new THREE.MeshBasicMaterial({ color: 0xff7a2a, fog: false }),
    );
    sunDisc.position.set(-13, 6.5, -34);
    this.scene.add(sunDisc);
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 32),
      new THREE.MeshBasicMaterial({ color: 0x662200, transparent: true, opacity: 0.35, fog: false }),
    );
    halo.position.set(-13, 6.5, -34.5);
    this.scene.add(halo);
  }

  buildEmbers() {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 1] = Math.random() * 9;
      positions[i * 3 + 2] = -6 - Math.random() * 14;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.embers = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: 0xffa040,
        size: 0.12,
        transparent: true,
        opacity: 0.85,
        sizeAttenuation: true,
      }),
    );
    this.scene.add(this.embers);
  }

  /** Flicker the flames and drift the embers upward. */
  update(dt, time) {
    for (const { flame, light, seed } of this.flames) {
      const flicker = 0.85 + Math.sin(time * 9 + seed) * 0.12 + Math.sin(time * 23 + seed * 2) * 0.05;
      flame.scale.set(flicker, 0.9 + Math.sin(time * 7 + seed) * 0.15, flicker);
      light.intensity = 14 * flicker;
    }
    const positions = this.embers.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      let y = positions.getY(i) + dt * (0.25 + (i % 5) * 0.06);
      if (y > 9) y = 0;
      positions.setY(i, y);
      positions.setX(i, positions.getX(i) + Math.sin(time * 0.7 + i) * dt * 0.15);
    }
    positions.needsUpdate = true;
  }

  /** Frame both fighters: follow their midpoint, widen as they separate. */
  frameFighters(xA, xB, shakeX, shakeY) {
    const mid = (xA + xB) / 2;
    const spread = Math.abs(xA - xB);
    const distance = 8.8 + spread * 0.35;
    this.camera.position.set(mid * 0.55 + shakeX, 2.9 + shakeY, distance);
    this.camera.lookAt(mid * 0.55, 1.5, 0);
  }

  /** Slow orbit for the title screen. */
  frameTitle(time) {
    const angle = Math.sin(time * 0.12) * 0.35;
    this.camera.position.set(Math.sin(angle) * 4, 3.0, 9.5);
    this.camera.lookAt(0, 1.5, 0);
  }
}
