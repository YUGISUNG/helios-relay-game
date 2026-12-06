import * as THREE from "three";
import { OrbitControls } from "../vendor/three/OrbitControls.js";

// Illustrative asset geometry. Units are display units, never hardware dimensions.
export async function createSpacecraftView(host, getState) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#03070c");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  host.append(renderer.domElement);
  renderer.domElement.setAttribute(
    "aria-label",
    "Interactive illustrative spacecraft above Earth",
  );
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  camera.position.set(6, 4, 17);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 12;
  controls.maxDistance = 32;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 1.9;
  controls.minAzimuthAngle = -0.8;
  controls.maxAzimuthAngle = 1.1;
  controls.target.set(0, 0, 0);
  controls.update();
  controls.saveState();
  const craft = new THREE.Group();
  craft.rotation.set(0.12, -0.36, -0.12);
  scene.add(craft);
  const sunDirection = new THREE.Vector3(0, 0, 1).applyEuler(craft.rotation);
  const sun = new THREE.DirectionalLight(0xfff3df, 4);
  sun.position.copy(sunDirection).multiplyScalar(80);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0x749dc0, 0x090c18, 0.55));
  const metal = new THREE.MeshStandardMaterial({
    color: 0xb6bec6,
    metalness: 0.85,
    roughness: 0.3,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x24303a,
    metalness: 0.7,
    roughness: 0.4,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xc89a49,
    metalness: 0.78,
    roughness: 0.34,
  });
  const white = new THREE.MeshStandardMaterial({
    color: 0xdce1e2,
    metalness: 0.12,
    roughness: 0.65,
  });
  const black = new THREE.MeshStandardMaterial({
    color: 0x101920,
    metalness: 0.4,
    roughness: 0.55,
  });
  function box(parent, x, y, z, w, h, d, mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function rod(parent, a, b, r = 0.035, mat = metal) {
    const av = new THREE.Vector3(...a),
      bv = new THREE.Vector3(...b),
      v = bv.clone().sub(av);
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, v.length(), 8),
      mat,
    );
    m.position.copy(av.add(bv).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    parent.add(m);
    return m;
  }
  box(craft, 0, 0, 0, 1.8, 1.6, 1.35, dark);
  box(craft, 0, 0, 0.7, 1.64, 1.45, 0.08, gold);
  box(craft, 0, 0, -0.7, 1.64, 1.45, 0.08, gold);
  for (const x of [-0.92, 0.92]) box(craft, x, 0, 0, 0.08, 1.5, 1.25, white);
  for (const y of [-0.81, 0.81]) box(craft, 0, y, 0, 1.9, 0.08, 1.45, metal);
  for (const x of [-0.79, 0.79])
    for (const y of [-0.65, 0.65]) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12),
        metal,
      );
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(x, y, 0.77);
      craft.add(bolt);
    }
  // Blanket seams and exposed mounting rails add structure without dense geometry.
  for (const x of [-0.5, 0, 0.5])
    box(craft, x, 0, 0.75, 0.018, 1.4, 0.012, dark);
  for (const y of [-0.45, 0, 0.45])
    box(craft, 0, y, 0.75, 1.6, 0.018, 0.012, dark);
  box(craft, 0, -0.12, 0.81, 0.65, 0.42, 0.14, white);
  box(craft, 0, -0.12, 0.89, 0.4, 0.2, 0.02, dark);
  const radiator = box(craft, 0, -1.15, -0.1, 1.5, 0.6, 0.12, white);
  for (let x = -0.65; x < 0.7; x += 0.13)
    box(radiator, x, 0, 0.08, 0.025, 0.5, 0.02, metal);
  // Antenna dish: a shallow concave lathed surface, feed and three support struts.
  const dishProfile = [];
  for (let i = 0; i <= 18; i++) {
    const r = (i / 18) * 0.74;
    dishProfile.push(new THREE.Vector2(r, 0.32 * r * r));
  }
  const dish = new THREE.Mesh(
    new THREE.LatheGeometry(dishProfile, 48),
    new THREE.MeshStandardMaterial({
      color: 0xd1d7dd,
      metalness: 0.75,
      roughness: 0.28,
      side: THREE.DoubleSide,
    }),
  );
  dish.position.set(0, 1.05, 0.18);
  dish.rotation.x = Math.PI / 2 - 0.35;
  craft.add(dish);
  rod(craft, [0, 0.8, 0], [0, 1.1, 0.2], 0.11, dark);
  for (const a of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3])
    rod(
      dish,
      [Math.cos(a) * 0.68, 0.16, Math.sin(a) * 0.68],
      [0, 0.72, 0],
      0.018,
    );
  const feed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.1, 0.16, 16),
    gold,
  );
  feed.position.y = 0.72;
  dish.add(feed);
  rod(craft, [0.7, 0.6, -0.1], [1, 2.1, -0.2], 0.02);
  rod(craft, [-0.7, 0.6, -0.1], [-1, 1.8, -0.2], 0.018);
  // Panel cells are a locally generated texture; no remote asset dependency.
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 768;
  const cx = cv.getContext("2d");
  cx.fillStyle = "#16232f";
  cx.fillRect(0, 0, 512, 768);
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 8; x++) {
      const gradient = cx.createLinearGradient(
        x * 64,
        y * 64,
        x * 64 + 60,
        y * 64 + 60,
      );
      gradient.addColorStop(0, "#234a78");
      gradient.addColorStop(0.5, "#112d55");
      gradient.addColorStop(1, "#243968");
      cx.fillStyle = gradient;
      cx.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
      cx.fillStyle = "#8b9eae";
      cx.fillRect(x * 64 + 21, y * 64 + 4, 1, 56);
      cx.fillRect(x * 64 + 43, y * 64 + 4, 1, 56);
      cx.fillStyle = "#45658b";
      for (let n = 0; n < 6; n++)
        cx.fillRect(x * 64 + 4, y * 64 + 9 + n * 9, 56, 0.7);
    }
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const cells = new THREE.MeshStandardMaterial({
    map: texture,
    metalness: 0.55,
    roughness: 0.27,
  });
  const pivots = [];
  for (const sign of [-1, 1]) {
    rod(craft, [sign * 0.9, 0, 0], [sign * 1.65, 0, 0], 0.075);
    const pivot = new THREE.Group();
    pivot.position.set(sign * 1.5, 0, 0);
    craft.add(pivot);
    pivots.push(pivot);
    for (let j = 0; j < 3; j++) {
      const x = sign * (0.85 + j * 1.72);
      box(pivot, x, 0, 0, 1.65, 3.25, 0.085, metal);
      box(pivot, x, 0, 0.052, 1.52, 3.1, 0.025, cells);
      box(pivot, x, 0, -0.055, 1.52, 3.1, 0.025, black);
      box(pivot, x, 0, 0.075, 0.025, 3.1, 0.02, metal);
      rod(
        pivot,
        [sign * (j * 1.72), -1.5, -0.07],
        [sign * ((j + 1) * 1.72), 1.5, -0.07],
        0.024,
        dark,
      );
    }
    const hinge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.4, 20),
      metal,
    );
    hinge.rotation.z = Math.PI / 2;
    pivot.add(hinge);
  }
  const earthMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    metalness: 0,
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(16, 96, 64), earthMat);
  earth.position.set(1, -16, -20);
  earth.rotation.y = 2.2;
  earth.rotation.z = 0.12;
  scene.add(earth);
  let textureStatus = "loading";
  const loader = new THREE.TextureLoader();
  loader.load(
    "assets/textures/earth-day.jpg",
    (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      earthMat.map = t;
      earthMat.needsUpdate = true;
      textureStatus = "ready";
    },
    undefined,
    () => {
      earthMat.color.set(0x235789);
      textureStatus = "unavailable";
      if (!host.hidden)
        document.querySelector("#scene-status").textContent =
          "Earth texture unavailable; basic globe shown";
    },
  );
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(16.13, 64, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      uniforms: { sun: { value: sunDirection } },
      vertexShader:
        "varying vec3 n; varying vec3 v; varying vec3 wn; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);wn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*p;}",
      fragmentShader:
        "varying vec3 n;varying vec3 v;varying vec3 wn;uniform vec3 sun;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),3.);float day=smoothstep(-.2,.6,dot(normalize(wn),sun));gl_FragColor=vec4(.18,.5,.85,rim*.45*day);}",
    }),
  );
  atmo.position.copy(earth.position);
  scene.add(atmo);
  const stars = new Float32Array(450 * 3);
  let seed = 173;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 450; i++) {
    const a = random() * Math.PI * 2,
      z = random() * 2 - 1,
      r = Math.sqrt(1 - z * z);
    stars.set([Math.cos(a) * r * 100, z * 100, Math.sin(a) * r * 100], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(stars, 3));
  scene.add(
    new THREE.Points(
      sg,
      new THREE.PointsMaterial({
        color: 0xabc2d5,
        size: 0.08,
        transparent: true,
        opacity: 0.6,
      }),
    ),
  );
  const observer = new ResizeObserver(() => {
    const { width, height } = host.getBoundingClientRect();
    if (width && height) {
      camera.aspect = width / height;
      camera.fov = THREE.MathUtils.radToDeg(
        2 *
          Math.atan(
            Math.tan(THREE.MathUtils.degToRad(42) / 2) *
              Math.max(1, 1.5 / camera.aspect),
          ),
      );
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
  });
  observer.observe(host);
  let previous = 0,
    frames = [],
    stopped = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  renderer.setAnimationLoop((now) => {
    if (stopped || document.hidden || host.closest("[hidden]")) return;
    const s = getState();
    const angle = (s.controls.angle * Math.PI) / 180;
    pivots.forEach((p) => (p.rotation.x = angle));
    radiator.position.y = -0.9 - (0.35 * s.controls.radiator) / 100;
    controls.autoRotate =
      !reduced && Boolean(document.querySelector("#cinematic")?.checked);
    controls.autoRotateSpeed = 0.4;
    controls.update();
    renderer.render(scene, camera);
    if (previous && now - previous < 250) {
      frames.push(now - previous);
      if (frames.length > 180) frames.shift();
    }
    previous = now;
  });
  const reset = () => {
    if (host.hidden) return;
    document.querySelector("#cinematic").checked = false;
    controls.autoRotate = false;
    controls.enableDamping = false;
    controls.update();
    controls.reset();
    controls.enableDamping = true;
  };
  document.querySelector("#reset-view").addEventListener("click", reset);
  const quality = document.querySelector("#visual-quality");
  const changeQuality = () => {
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, quality.value === "low" ? 1 : 1.5),
    );
  };
  quality.addEventListener("change", changeQuality);
  const diagnostics = () => ({
    textureStatus,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    meanFrameMs: frames.length
      ? frames.reduce((a, b) => a + b, 0) / frames.length
      : null,
    panelAngle: (pivots[0].rotation.x * 180) / Math.PI,
    camera: camera.position.toArray(),
    sunDirection: sunDirection.toArray(),
    panelSunCosine: new THREE.Vector3(0, 0, 1)
      .applyQuaternion(pivots[0].getWorldQuaternion(new THREE.Quaternion()))
      .dot(sunDirection),
  });
  function dispose() {
    stopped = true;
    renderer.setAnimationLoop(null);
    observer.disconnect();
    controls.dispose();
    document.querySelector("#reset-view").removeEventListener("click", reset);
    quality.removeEventListener("change", changeQuality);
    const materials = new Set(),
      geometries = new Set(),
      textures = new Set();
    scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material)
        for (const m of [].concat(o.material)) {
          materials.add(m);
          for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
        }
    });
    geometries.forEach((g) => g.dispose());
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
  }
  window.addEventListener("pagehide", dispose, { once: true });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
  return { diagnostics, dispose };
}
