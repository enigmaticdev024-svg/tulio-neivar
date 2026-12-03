import * as THREE from 'three';
import { fogShader, NOISE_GLSL, softPoints, boxPositions } from './lib.js';

/**
 * About: a dark shader-water floor with flowing specular streaks and ripples
 * that follow the cursor, an arc of reflective monoliths, and a low "moon" glow.
 */
export function aboutStation({ camera, isMobile }) {
  const group = new THREE.Group();
  const WATER_Y = -1.6;

  // Water
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60, 1, 1),
    fogShader({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uMouseStrength: { value: 0 },
        uDeep: { value: new THREE.Color(0x03080b) },
        uShallow: { value: new THREE.Color(0x1d3b44) },
        uGlow: { value: new THREE.Color(0xd8f6ff) },
        uMoon: { value: new THREE.Vector2(0, 16) }, // water-local (world z = -16)
      },
      vertexShader: /* glsl */ `
        #include <fog_pars_vertex>
        varying vec2 vPos;
        void main(){
          vPos = position.xy;
          vec4 mvPosition = modelViewMatrix * vec4(position,1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <fog_pars_fragment>
        ${NOISE_GLSL}
        uniform float uTime, uMouseStrength;
        uniform vec2 uMouse, uMoon;
        uniform vec3 uDeep, uShallow, uGlow;
        varying vec2 vPos;
        void main(){
          vec2 p = vPos;
          // Ripples around the cursor
          float d = distance(p, uMouse);
          float ripple = sin(d*6.0 - uTime*5.0) * exp(-d*0.55) * uMouseStrength;
          // Flowing noise surface
          float n = snoise(vec3(p*0.35 + vec2(0.0, uTime*0.12), uTime*0.15));
          float n2 = snoise(vec3(p*1.4, uTime*0.3));
          float h = n*0.6 + n2*0.25 + ripple*0.9;
          // Moon reflection streak: column toward the light, broken up by waves
          float column = exp(-pow((p.x - uMoon.x) * 0.9, 2.0)) * smoothstep(-10.0, uMoon.y, p.y);
          float glints = smoothstep(0.15, 0.8, h) * column * 1.6;
          vec3 col = mix(uDeep, uShallow, smoothstep(-0.8, 0.9, h) * 0.6);
          col += uGlow * glints * 1.6;
          col += uGlow * smoothstep(0.55, 1.0, n2) * 0.05;
          col += uGlow * max(ripple, 0.0) * 0.25;
          gl_FragColor = vec4(col, 1.0);
          #include <fog_fragment>
        }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_Y;
  group.add(water);

  // Monoliths
  const count = isMobile ? 9 : 15;
  const monoGeo = new THREE.BoxGeometry(0.7, 1, 0.7);
  monoGeo.translate(0, 0.5, 0);
  const monos = new THREE.InstancedMesh(
    monoGeo,
    new THREE.MeshStandardMaterial({ color: 0x0c1418, metalness: 0.9, roughness: 0.25, envMapIntensity: 1.2 }),
    count,
  );
  const base = [];
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    let a = (i / (count - 1) - 0.5) * Math.PI * 1.1;
    if (Math.abs(a) < 0.22) a = (a < 0 ? -1 : 1) * 0.3; // keep the moon's sight-line clear
    const r = 9 + Math.random() * 3;
    const x = Math.sin(a) * r;
    const z = -Math.cos(a) * r + 1;
    const h = 2 + Math.random() * 6 + (1 - Math.abs(a)) * 3;
    base.push({ x, z, h, rot: Math.random() * Math.PI, phase: Math.random() * 6 });
  }
  group.add(monos);

  // Moon glow
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 48),
    new THREE.MeshBasicMaterial({ color: 0xe8fbff, fog: false }),
  );
  moon.position.set(0, 2.4, -16);
  group.add(moon);
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(4.5, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(0x8fdcff) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `uniform vec3 uColor; varying vec2 vUv; void main(){ float d=distance(vUv,vec2(0.5)); gl_FragColor=vec4(uColor, pow(smoothstep(0.5,0.0,d),3.0)*0.55);}`,
    }),
  );
  halo.position.set(0, 2.4, -16.1);
  group.add(halo);

  const mist = softPoints({
    positions: boxPositions(isMobile ? 300 : 700, 30, 4, 20),
    color: 0x9fd8e8,
    size: 4,
    opacity: 0.35,
    drift: 0.6,
  });
  mist.position.y = WATER_Y + 1.2;
  group.add(mist);

  // Cursor → water-plane intersection
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  const target = new THREE.Vector2();
  let lastX = 0;
  let lastY = 0;
  let strength = 0;

  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const e = new THREE.Euler();

  return {
    group,
    palette: { bg: 0x05090c, fog: 0x070e12 },
    fogRange: [6, 32],
    camera: { pos: new THREE.Vector3(0, 0.6, 9), target: new THREE.Vector3(0, 0.2, -4) },
    update(t, dt, { mouse, weight }) {
      const u = water.material.uniforms;
      u.uTime.value = t;

      // Ripple source follows the pointer (in water-local coordinates)
      plane.constant = -(WATER_Y + group.position.y);
      ndc.set(mouse.x, mouse.y);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        target.set(hit.x - group.position.x, -(hit.z - group.position.z));
        u.uMouse.value.lerp(target, Math.min(1, dt * 6));
      }
      const moved = Math.hypot(mouse.x - lastX, mouse.y - lastY);
      lastX = mouse.x;
      lastY = mouse.y;
      strength = Math.min(1, strength * 0.97 + moved * 4);
      u.uMouseStrength.value = 0.15 + strength * 0.85;

      // Monoliths rise from the water as the scene becomes active
      const rise = THREE.MathUtils.smoothstep(weight, 0.2, 1);
      for (let i = 0; i < count; i++) {
        const b = base[i];
        p.set(b.x, WATER_Y - b.h * (1 - rise) + Math.sin(t * 0.5 + b.phase) * 0.08, b.z);
        q.setFromEuler(e.set(0, b.rot + t * 0.02, 0));
        s.set(1, b.h, 1);
        m.compose(p, q, s);
        monos.setMatrixAt(i, m);
      }
      monos.instanceMatrix.needsUpdate = true;
      mist.material.uniforms.uTime.value = t;
    },
  };
}
