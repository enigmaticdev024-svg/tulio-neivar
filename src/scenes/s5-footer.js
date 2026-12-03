import * as THREE from 'three';
import { NOISE_GLSL, fogShader, softPoints, shellPositions } from './lib.js';

/**
 * Footer: a slowly breathing noise-displaced planet with a fresnel rim,
 * a thin ring around it and a deep starfield.
 */
export function footerStation({ isMobile }) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  rig.position.set(isMobile ? 0 : 2.4, isMobile ? 1.4 : 0.4, -1);
  group.add(rig);

  const planet = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.4, isMobile ? 40 : 80),
    fogShader({
      uniforms: {
        uTime: { value: 0 },
        uBase: { value: new THREE.Color(0x041014) },
        uRim: { value: new THREE.Color(0x7ce7ff) },
        uHot: { value: new THREE.Color(0xffffff) },
      },
      vertexShader: /* glsl */ `
        #include <fog_pars_vertex>
        ${NOISE_GLSL}
        uniform float uTime;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        varying float vN;
        void main(){
          float n = snoise(normal * 1.6 + vec3(0.0, 0.0, uTime*0.15));
          float n2 = snoise(normal * 4.0 - vec3(uTime*0.1));
          vN = n*0.7 + n2*0.3;
          vec3 p = position + normal * vN * 0.22;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPosition.xyz);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <fog_pars_fragment>
        uniform vec3 uBase, uRim, uHot;
        varying vec3 vNormalV, vViewDir;
        varying float vN;
        void main(){
          float fres = pow(1.0 - max(dot(vNormalV, vViewDir), 0.0), 2.5);
          vec3 col = uBase + uRim * fres * 1.3;
          // Thin contour bands across the noise field
          float bands = smoothstep(0.92, 1.0, abs(sin(vN * 18.0)));
          col += uRim * bands * 0.25;
          col += uHot * smoothstep(0.55, 0.8, vN) * 0.15;
          gl_FragColor = vec4(col, 1.0);
          #include <fog_fragment>
        }`,
    }),
  );
  rig.add(planet);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 3.42, 256),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.4 }),
  );
  ring.rotation.set(Math.PI / 2.3, 0.2, 0);
  rig.add(ring);

  const stars = softPoints({ positions: shellPositions(isMobile ? 900 : 2200, 14, 40), color: 0xe8fbff, size: 2.2, opacity: 0.9, drift: 0.05 });
  group.add(stars);

  return {
    group,
    palette: { bg: 0x061317, fog: 0x061317 },
    fogRange: [10, 50],
    camera: { pos: new THREE.Vector3(0, 0, 10), target: new THREE.Vector3(0, 0, -1) },
    update(t, dt, { mouse }) {
      planet.material.uniforms.uTime.value = t;
      planet.rotation.y = t * 0.05 + mouse.sx * 0.2;
      planet.rotation.x = mouse.sy * 0.1;
      ring.rotation.z = t * 0.02;      stars.material.uniforms.uTime.value = t;
      stars.rotation.y = t * 0.005;
    },
  };
}
