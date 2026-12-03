import * as THREE from 'three';
import gsap from 'gsap';
import { fogShader, boxPositions } from './lib.js';

/**
 * Manifesto: thousands of rose petals falling and tumbling through warm dark
 * air around a soft light. setStep(i, total) brightens the light as the
 * statements are revealed; at the gate the petals swirl faster.
 */
export function manifestoStation({ isMobile }) {
  const group = new THREE.Group();
  const count = isMobile ? 1400 : 3200;
  const H = 16;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(boxPositions(count, 26, H, 16), 3));
  const rand = new Float32Array(count * 3).map(() => Math.random());
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 3));

  const petals = new THREE.Points(
    geo,
    fogShader({
      uniforms: {
        uTime: { value: 0 },
        uHeight: { value: H },
        uSize: { value: 26 * Math.min(window.devicePixelRatio, 1.75) },
        uSwirl: { value: 0 },
        uColA: { value: new THREE.Color(0xff5a6e) },
        uColB: { value: new THREE.Color(0xffd2c4) },
      },
      vertexShader: /* glsl */ `
        #include <fog_pars_vertex>
        attribute vec3 aRand;
        uniform float uTime, uHeight, uSize, uSwirl;
        varying vec3 vRand;
        varying float vAngle;
        void main(){
          vec3 p = position;
          float fall = uTime * (0.25 + aRand.x * 0.35);
          p.y = mod(p.y - fall + uHeight*0.5, uHeight) - uHeight*0.5;
          float sway = uTime * (0.4 + aRand.y) + aRand.z * 6.28;
          p.x += sin(sway) * 0.6;
          p.z += cos(sway * 0.8) * 0.4;
          // Swirl around the vertical axis when the gate charges
          float ang = uSwirl * (1.5 + aRand.x) * (1.0 - clamp(length(p.xz) / 14.0, 0.0, 1.0));
          p.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xz;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = uSize * (0.35 + aRand.y * 0.65) * (6.0 / -mvPosition.z);
          vRand = aRand;
          vAngle = sway * 1.3;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <fog_pars_fragment>
        uniform vec3 uColA, uColB;
        varying vec3 vRand;
        varying float vAngle;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          float c = cos(vAngle), s = sin(vAngle);
          uv = mat2(c, -s, s, c) * uv;
          // Tumbling petal: ellipse squashed by a flip term + notch at one end
          float flip = 0.35 + 0.65 * abs(sin(vAngle * 0.7 + vRand.x * 6.0));
          vec2 q = vec2(uv.x / (0.22 * flip), uv.y / 0.42);
          float d = length(q);
          float notch = smoothstep(0.08, 0.0, length(uv - vec2(0.0, 0.42)));
          float a = smoothstep(1.0, 0.75, d) * (1.0 - notch);
          if (a < 0.01) discard;
          vec3 col = mix(uColA, uColB, vRand.z * 0.8 + uv.y);
          col *= 0.55 + 0.45 * flip;
          gl_FragColor = vec4(col, a * 0.9);
          #include <fog_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    }),
  );
  petals.frustumCulled = false;
  group.add(petals);

  // Warm light source
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uStrength: { value: 0.35 }, uColor: { value: new THREE.Color(0xff8a7a) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `uniform float uStrength; uniform vec3 uColor; varying vec2 vUv;
        void main(){ float d=distance(vUv,vec2(0.5)); float a=pow(smoothstep(0.5,0.0,d),2.5);
        gl_FragColor=vec4(uColor + vec3(1.0)*pow(a,4.0), a*uStrength);}`,
    }),
  );
  glow.position.set(0, 0.5, -5);
  group.add(glow);

  const state = { swirl: 0 };

  return {
    group,
    palette: { bg: 0x120708, fog: 0x14080a },
    fogRange: [4, 24],
    camera: { pos: new THREE.Vector3(0, 0, 9), target: new THREE.Vector3(0, 0.3, 0) },
    setStep(i, total) {
      gsap.to(glow.material.uniforms.uStrength, { value: 0.35 + (i / Math.max(1, total - 1)) * 0.65, duration: 1.2 });
    },
    setCharge(v) {
      state.swirl = v;
    },
    update(t, dt) {
      const u = petals.material.uniforms;
      u.uTime.value = t;
      u.uSwirl.value += (state.swirl * 2.2 - u.uSwirl.value) * Math.min(1, dt * 3);    },
  };
}
