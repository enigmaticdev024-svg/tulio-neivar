import * as THREE from 'three';

/**
 * Rings: nested gyroscope rings. Far from the scene they tumble chaotically;
 * as the camera arrives (local → 0) they settle into near-alignment.
 */
export function ringsStation({ isMobile }) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  rig.position.set(isMobile ? 0 : -2.4, isMobile ? 0.9 : 0.4, 0);
  rig.scale.setScalar(isMobile ? 0.6 : 0.72);
  group.add(rig);

  const rings = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const r = 1.1 + i * 0.55;
    const thick = i % 3 === 0;
    const mat = thick
      ? new THREE.MeshStandardMaterial({ color: 0x1a1d20, metalness: 1, roughness: 0.18, envMapIntensity: 1.4 })
      : new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 - i * 0.07 });
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, thick ? 0.07 : 0.012, thick ? 24 : 6, 220), mat);
    const chaos = new THREE.Euler(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2);
    // Settled state: concentric rings facing the viewer, slightly fanned in depth
    const order = new THREE.Euler((i - n / 2) * 0.09 - 0.25, (i - n / 2) * 0.12 + 0.35, 0);
    rings.push({ mesh, chaos, order, speed: 0.15 + i * 0.05, dir: i % 2 ? 1 : -1 });
    rig.add(mesh);
  }

  // Small orbiting markers on alternating rings
  const markers = [];
  rings.forEach((r, i) => {
    if (i % 2) return;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    r.mesh.add(dot);
    markers.push({ dot, radius: r.mesh.geometry.parameters.radius, speed: 0.6 + i * 0.1 });
  });

  const fill = new THREE.PointLight(0xffffff, 8, 12);
  fill.position.set(2, 2, 4);
  rig.add(fill);

  const qA = new THREE.Quaternion();
  const qB = new THREE.Quaternion();
  const e = new THREE.Euler();

  return {
    group,
    palette: { bg: 0x000000, fog: 0x000000 },
    fogRange: [6, 30],
    camera: { pos: new THREE.Vector3(0, 0.4, 10), target: new THREE.Vector3(0, 0, 0) },
    update(t, dt, { local, mouse }) {
      // 0 = aligned (scene centred), 1 = chaos (far away)
      const chaos = THREE.MathUtils.smoothstep(Math.min(1, Math.abs(local) * 1.4), 0, 1);
      rings.forEach((r) => {
        const spin = t * r.speed * r.dir;
        qA.setFromEuler(e.set(r.chaos.x + spin, r.chaos.y + spin * 0.7, r.chaos.z));
        qB.setFromEuler(e.set(r.order.x + mouse.sy * 0.15, r.order.y + mouse.sx * 0.2, r.order.z + spin * 0.4));
        r.mesh.quaternion.slerpQuaternions(qB, qA, chaos);
      });
      markers.forEach((m) => {
        const a = t * m.speed;
        m.dot.position.set(Math.cos(a) * m.radius, Math.sin(a) * m.radius, 0);
      });
      rig.rotation.y = Math.sin(t * 0.2) * 0.2;
    },
  };
}
