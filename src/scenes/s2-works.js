import * as THREE from 'three';
import gsap from 'gsap';
import { softPoints, shellPositions } from './lib.js';

/**
 * Works: a tilted orbital band of metal cubes circling a glowing core.
 * The core/light colour follows the active project's accent (setAccent).
 */
export function worksStation({ isMobile }) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  rig.rotation.set(0.35, 0, -0.18);
  rig.position.set(isMobile ? 0 : 2, isMobile ? 0.6 : 0.2, 0);
  group.add(rig);

  const accent = new THREE.Color(0x4f8cff);

  // Core
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 48, 48),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: accent.clone(), emissiveIntensity: 0.9, roughness: 0.4 }),
  );
  rig.add(core);
  const light = new THREE.PointLight(accent.clone(), 30, 14, 1.4);
  rig.add(light);

  // Orbiting cubes
  const count = isMobile ? 120 : 260;
  const cubes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x9aa4ad, metalness: 1, roughness: 0.28, envMapIntensity: 1 }),
    count,
  );
  const data = [];
  for (let i = 0; i < count; i++) {
    const band = Math.random();
    data.push({
      r: 2.6 + band * 3.4 + (Math.random() - 0.5) * 0.4,
      a: Math.random() * Math.PI * 2,
      y: (Math.random() - 0.5) * (0.3 + band * 0.9),
      speed: (0.05 + (1 - band) * 0.18) * (Math.random() < 0.08 ? -1 : 1),
      size: 0.05 + Math.pow(Math.random(), 3) * 0.32,
      spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()),
    });
  }
  rig.add(cubes);

  // Thin orbit lines
  for (const r of [2.4, 4.2, 6.2]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.004, 4, 180),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 }),
    );
    ring.rotation.x = Math.PI / 2;
    rig.add(ring);
  }

  const stars = softPoints({ positions: shellPositions(isMobile ? 400 : 900, 12, 30), color: 0xffffff, size: 2.5, opacity: 0.6, drift: 0.1 });
  group.add(stars);

  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();

  return {
    group,
    palette: { bg: 0x040506, fog: 0x040506 },
    fogRange: [8, 34],
    camera: { pos: new THREE.Vector3(0, 0.8, 11), target: new THREE.Vector3(0, 0, 0) },
    /** Tween the scene accent to a project colour. */
    setAccent(hex) {
      const c = new THREE.Color(hex);
      // Lift very dark accents so the light stays visible
      const hsl = {};
      c.getHSL(hsl);
      c.setHSL(hsl.h, Math.max(hsl.s, 0.5), Math.max(hsl.l, 0.45));
      for (const target of [core.material.emissive, light.color]) {
        gsap.to(target, { r: c.r, g: c.g, b: c.b, duration: 1.2, ease: 'power2.out' });
      }
    },
    update(t, dt, { weight }) {
      const open = 0.6 + 0.4 * THREE.MathUtils.smoothstep(weight, 0, 1);
      for (let i = 0; i < count; i++) {
        const d = data[i];
        const a = d.a + t * d.speed;
        p.set(Math.cos(a) * d.r * open, d.y, Math.sin(a) * d.r * open);
        q.setFromEuler(e.set(d.spin.x * t, d.spin.y * t, d.spin.z * t));
        s.setScalar(d.size);
        m.compose(p, q, s);
        cubes.setMatrixAt(i, m);
      }
      cubes.instanceMatrix.needsUpdate = true;
      rig.rotation.y = t * 0.03;
      core.scale.setScalar(1 + Math.sin(t * 1.5) * 0.04);
      stars.material.uniforms.uTime.value = t;
    },
  };
}
