import * as THREE from 'three';
import { softPoints, boxPositions } from './lib.js';

/**
 * Hero: a faceted glass crystal floating in deep-teal fog, a glowing wireframe
 * core inside, vertical light rods behind it (gives the transmission something
 * to refract) and drifting dust.
 */
export function heroStation({ isMobile }) {
  const group = new THREE.Group();
  const holder = new THREE.Group();
  holder.position.x = isMobile ? 0 : 1.6;
  holder.position.y = isMobile ? -0.6 : -0.2;
  group.add(holder);

  // Glass crystal
  const glass = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.9, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.04,
      transmission: 1,
      thickness: 2.2,
      ior: 1.45,
      iridescence: 0.6,
      iridescenceIOR: 1.3,
      envMapIntensity: 1.4,
      flatShading: true,
      transparent: true,
    }),
  );
  holder.add(glass);

  // Glowing core
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.75, 1),
    new THREE.MeshBasicMaterial({ color: 0x9fe8ff, wireframe: true, transparent: true, opacity: 0.85 }),
  );
  holder.add(core);
  const coreLight = new THREE.PointLight(0x6fd6ff, 6, 8, 1.6);
  holder.add(coreLight);

  // Light rods behind
  const rodCount = isMobile ? 14 : 26;
  const rods = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.025, 1, 0.025),
    new THREE.MeshBasicMaterial({ color: 0xbff4ff }),
    rodCount,
  );
  const m = new THREE.Matrix4();
  const rodData = [];
  for (let i = 0; i < rodCount; i++) {
    const x = (i / (rodCount - 1) - 0.5) * 22;
    const h = 3 + Math.random() * 9;
    const z = -6 - Math.random() * 6;
    rodData.push({ x, h, z, speed: 0.2 + Math.random() * 0.6, phase: Math.random() * 10 });
    m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1));
    rods.setMatrixAt(i, m);
  }
  group.add(rods);

  // Dust
  const dust = softPoints({
    positions: boxPositions(isMobile ? 500 : 1200, 26, 14, 18),
    color: 0xcfefff,
    size: 3,
    opacity: 0.7,
    drift: 0.4,
  });
  group.add(dust);

  const tmpPos = new THREE.Vector3();
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const q = new THREE.Quaternion();

  return {
    group,
    palette: { bg: 0x07161a, fog: 0x07161a },
    fogRange: [6, 26],
    camera: { pos: new THREE.Vector3(0, 0, 9), target: new THREE.Vector3(0, 0, 0) },
    update(t, dt, { local, mouse }) {
      glass.rotation.x = t * 0.12 + mouse.sy * 0.3;
      glass.rotation.y = t * 0.18 + mouse.sx * 0.5;
      core.rotation.x = -t * 0.4;
      core.rotation.y = -t * 0.25;
      core.scale.setScalar(1 + Math.sin(t * 2) * 0.05);
      holder.position.y = (isMobile ? -0.6 : -0.2) + Math.sin(t * 0.8) * 0.15;
      // Crystal drifts up and away as we leave the scene
      holder.position.z = Math.max(0, local) * 4;
      coreLight.intensity = 5 + Math.sin(t * 2) * 1.5;

      for (let i = 0; i < rodCount; i++) {
        const r = rodData[i];
        tmpPos.set(r.x, Math.sin(t * r.speed + r.phase) * 1.2, r.z);
        tmpScale.set(1, r.h * (0.7 + 0.3 * Math.sin(t * r.speed * 1.7 + r.phase)), 1);
        m.compose(tmpPos, q, tmpScale);
        rods.setMatrixAt(i, m);
      }
      rods.instanceMatrix.needsUpdate = true;
      dust.material.uniforms.uTime.value = t;
    },
  };
}
