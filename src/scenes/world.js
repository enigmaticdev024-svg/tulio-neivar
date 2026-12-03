import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const STATION_GAP = 60;

/**
 * One continuous world: each station sits further down -Z.
 * The camera travels a Catmull-Rom path through every station's viewpoint,
 * driven by a single float `progress` (0 … stations-1).
 *
 * A station factory receives ctx and returns:
 *   { group, palette: { bg, fog }, camera?: { pos, target }, fogRange?: [near, far],
 *     update(t, dt, state) }   // state = { weight, progress, mouse, local }
 */
export function createWorld(ctx, factories) {
  const { scene, camera, mouse } = ctx;

  scene.fog = new THREE.Fog(0x07161a, 8, 40);
  scene.background = new THREE.Color(0x07161a);

  // Image-based lighting from a procedural studio room (no HDR file needed)
  const pmrem = new THREE.PMREMGenerator(ctx.renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();

  // Shared lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 8, 6);
  scene.add(key);

  const stations = factories.map((factory, i) => {
    const st = factory({ ...ctx, index: i });
    st.group.position.z = -i * STATION_GAP;
    scene.add(st.group);
    st.palette = {
      bg: new THREE.Color(st.palette?.bg ?? 0x07161a),
      fog: new THREE.Color(st.palette?.fog ?? st.palette?.bg ?? 0x07161a),
    };
    st.fogRange = st.fogRange ?? [8, 40];
    const camPos = (st.camera?.pos ?? new THREE.Vector3(0, 0, 9)).clone();
    const camTarget = (st.camera?.target ?? new THREE.Vector3(0, 0, 0)).clone();
    camPos.z += st.group.position.z;
    camTarget.z += st.group.position.z;
    st.camPos = camPos;
    st.camTarget = camTarget;
    return st;
  });

  const posCurve = new THREE.CatmullRomCurve3(stations.map((s) => s.camPos), false, 'centripetal');
  const tgtCurve = new THREE.CatmullRomCurve3(stations.map((s) => s.camTarget), false, 'centripetal');

  const state = { progress: 0 };
  const tmpPos = new THREE.Vector3();
  const tmpTgt = new THREE.Vector3();
  const tmpCol = new THREE.Color();
  const last = stations.length - 1;

  function update(t, dt) {
    const p = THREE.MathUtils.clamp(state.progress, 0, last);
    const u = last === 0 ? 0 : p / last;

    // Camera along path + pointer parallax
    posCurve.getPoint(u, tmpPos);
    tgtCurve.getPoint(u, tmpTgt);
    camera.position.set(tmpPos.x + mouse.sx * 0.35, tmpPos.y + mouse.sy * 0.25, tmpPos.z);
    camera.lookAt(tmpTgt);

    // Blend palette + fog between the two nearest stations
    const i0 = Math.floor(p);
    const i1 = Math.min(i0 + 1, last);
    const f = p - i0;
    const a = stations[i0];
    const b = stations[i1];
    tmpCol.copy(a.palette.bg).lerp(b.palette.bg, f);
    scene.background.copy(tmpCol);
    scene.fog.color.copy(a.palette.fog).lerp(b.palette.fog, f);
    scene.fog.near = THREE.MathUtils.lerp(a.fogRange[0], b.fogRange[0], f);
    scene.fog.far = THREE.MathUtils.lerp(a.fogRange[1], b.fogRange[1], f);

    // Update only stations near the camera
    stations.forEach((st, i) => {
      const weight = Math.max(0, 1 - Math.abs(p - i));
      const visible = Math.abs(p - i) < 0.999;
      st.group.visible = visible;
      if (visible) st.update?.(t, dt, { weight, progress: p, local: p - i, mouse });
    });
  }

  return { stations, state, update, count: stations.length };
}

/** Simple wireframe placeholder used until a real station exists. */
export function placeholderStation({ index }) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }),
  );
  group.add(mesh);
  return {
    group,
    palette: { bg: [0x07161a, 0x0a0f14, 0x050505, 0x120a0c, 0x000000, 0x07161a][index % 6] },
    update(t) {
      mesh.rotation.set(t * 0.2, t * 0.3, 0);
    },
  };
}
