/**
 * Automatic mask making machine: built from scratch as the visitor scrolls.
 * ----------------------------------------------------------------------------
 * Plain three.js (loaded lazily, after the first paint). The scene reads the
 * hero's scroll progress (0 → 1) every frame through getProgress():
 *
 *   0.00–0.10  cyan blueprint outline of the whole machine on a grid
 *   0.06–0.68  parts drop in one by one (frame → cabinet → stations → panel),
 *              each landing throws a small burst of weld sparks
 *   0.60–0.72  raw steel turns into a white + blue powder-coated finish
 *   0.72–1.00  the machine runs: fabric feeds, welding head pumps,
 *              cutter spins, finished masks ride off the conveyor
 *
 * Units are roughly metres. x = along the line, y = up, z = depth.
 * Retime the build by editing the [start, end] pairs passed to part().
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (p, a, b) => clamp01((p - a) / (b - a));
const easeOut = (t) => 1 - (1 - t) ** 3;
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

// Brand palette (src/styles/tokens.css)
const COLORS = {
  raw: '#8f9ba7',        // raw steel before coating
  panel: '#e6ebf0',      // white powder coat
  blue: '#0056b3',       // logo blue
  accent: '#00aeef',     // logo cyan
  blueprint: '#007bbd',  // darker cyan: readable on the light studio panel
  stainless: '#c9d1d9',
  rubber: '#1f2933',
  fabric: '#f4f6f8',
  mask: '#9fd8f2',       // pale blue surgical-mask fabric (product colour)
};

// Setup is split across animation frames so no single task blocks the page.
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

export async function createMaskMachine(canvas, getProgress, { reduced = false, onReady, isCancelled = () => false } = {}) {
  /* ── Renderer, scene, camera ───────────────────────────────────────── */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  await nextFrame();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; // soft studio reflections on metal
  await nextFrame();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const target = new THREE.Vector3(0.35, 0.9, 0);

  /* ── Lights ────────────────────────────────────────────────────────── */
  scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x94a3b8, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(-4, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 25 });
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight(COLORS.accent, 0.9); // soft cyan rim light
  rim.position.set(6, 3, -6);
  scene.add(rim);

  /* ── Floor: shadow catcher + blueprint grid ─────────────────────────── */
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.ShadowMaterial({ opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(16, 40, COLORS.blueprint, COLORS.blueprint);
  grid.material.transparent = true;
  grid.material.depthWrite = false;
  grid.position.y = 0.002;
  scene.add(grid);

  await nextFrame();

  /* ── Procedural surface textures (no image downloads) ──────────────── */
  const canvasTex = (w, h, draw, repeat = [1, 1]) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    return t;
  };
  // Brushed stainless: fine horizontal streaks
  const brushed = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e4e8ec'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const v = 200 + Math.random() * 55;
      g.fillStyle = `rgba(${v},${v},${v + 4},${0.08 + Math.random() * 0.12})`;
      g.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 120, 1);
    }
  }, [2, 2]);
  brushed.colorSpace = THREE.SRGBColorSpace;
  // Powder-coat "orange peel": soft speckle used for roughness and bump
  const peel = canvasTex(128, 128, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 190 + Math.random() * 65;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, [6, 6]);
  // Non-woven fabric: faint fibre texture
  const fibre = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f6f8fa'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      g.strokeStyle = `rgba(148,163,184,${Math.random() * 0.12})`;
      g.beginPath();
      const x = Math.random() * w; const y = Math.random() * h;
      g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18);
      g.stroke();
    }
  }, [3, 3]);
  fibre.colorSpace = THREE.SRGBColorSpace;

  /* ── Materials ─────────────────────────────────────────────────────── */
  const rawColor = new THREE.Color(COLORS.raw);
  const coated = [];
  const coat = (hex, metalness, roughness) => {
    const m = new THREE.MeshStandardMaterial({
      color: rawColor.clone(), metalness: 0.85, roughness: 0.38,
      roughnessMap: peel, bumpMap: peel, bumpScale: 0.0015,
    });
    m.userData.final = { color: new THREE.Color(hex), metalness, roughness };
    coated.push(m);
    return m;
  };
  const M = {
    panel: coat(COLORS.panel, 0.1, 0.42),
    blue: coat(COLORS.blue, 0.3, 0.36),
    steel: new THREE.MeshStandardMaterial({ color: '#dfe5ea', map: brushed, roughnessMap: brushed, metalness: 1, roughness: 0.32 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: '#5b6773', metalness: 0.9, roughness: 0.35 }),
    rubber: new THREE.MeshStandardMaterial({ color: COLORS.rubber, metalness: 0.05, roughness: 0.8 }),
    fabric: new THREE.MeshStandardMaterial({ color: '#ffffff', map: fibre, metalness: 0, roughness: 0.95 }),
    core: new THREE.MeshStandardMaterial({ color: '#3a4750', metalness: 0.5, roughness: 0.45 }),
    mask: new THREE.MeshStandardMaterial({ color: COLORS.mask, metalness: 0, roughness: 0.85 }),
    loop: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }),
    screen: new THREE.MeshStandardMaterial({ color: '#0b1220', emissive: COLORS.accent, emissiveIntensity: 0, roughness: 0.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#cfe8f7', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, depthWrite: false }),
    // Stack light lenses (machine status)
    lampGreen: new THREE.MeshStandardMaterial({ color: '#0b3d24', emissive: '#00A651', emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.95 }),
    lampAmber: new THREE.MeshStandardMaterial({ color: '#4a2c08', emissive: '#F7941D', emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.95 }),
    lampBlue: new THREE.MeshStandardMaterial({ color: '#06223d', emissive: COLORS.accent, emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.95 }),
    arc: new THREE.MeshBasicMaterial({ color: '#d9f6ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  };

  /* ── Geometry helpers ──────────────────────────────────────────────── */
  const mesh = (geo, mat, x, y, z, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    return m;
  };
  const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  // Rounded-edge box: real sheet-metal parts never have razor-sharp corners
  const rbox = (w, h, d, r, mat, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
  // Cylinder lying along z (rollers, rolls, shafts)
  const cylZ = (r, len, mat, x, y, z, seg = 32) => {
    const m = mesh(new THREE.CylinderGeometry(r, r, len, seg), mat, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  const cylY = (r, h, mat, x, y, z, seg = 24) => mesh(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z);
  // Bolt heads facing +z or -z, as one instanced mesh per group (cheap)
  const boltGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.012, 6);
  boltGeo.rotateX(Math.PI / 2);
  const bolts = (points) => {
    const im = new THREE.InstancedMesh(boltGeo, M.steel, points.length);
    const o = new THREE.Object3D();
    points.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = false;
    return im;
  };

  /* ── Parts (each drops in during its [start, end] window) ──────────── */
  const parts = [];
  const part = (start, end, build, drop = 2.4) => {
    const g = new THREE.Group();
    build(g);
    scene.add(g);
    parts.push({ g, start, end, drop });
    return g;
  };
  const spinners = { rolls: [], wheels: [] }; // parts that rotate while running

  // Base frame + levelling feet
  part(0.06, 0.13, (g) => {
    [-0.62, 0.62].forEach((z) => g.add(box(7.0, 0.09, 0.09, M.steel, 0, 0.16, z)));
    [-3.4, -1.7, 0, 1.7, 3.4].forEach((x) => {
      g.add(box(0.09, 0.09, 1.24, M.steel, x, 0.16, 0));
      [-0.62, 0.62].forEach((z) => {
        g.add(cylY(0.055, 0.04, M.rubber, x, 0.02, z));       // rubber pad
        g.add(cylY(0.016, 0.1, M.darkSteel, x, 0.09, z, 8)); // threaded stud
      });
    });
  });
  // Cabinet: rounded panels, blue band, door seams, handles and bolts
  part(0.11, 0.2, (g) => {
    g.add(rbox(7.0, 0.72, 1.32, 0.025, M.panel, 0, 0.56, 0));
    g.add(rbox(7.03, 0.07, 1.35, 0.012, M.blue, 0, 0.88, 0));
    [-2.6, -0.9, 0.9, 2.6].forEach((x) => g.add(box(0.012, 0.56, 0.01, M.core, x, 0.55, 0.665)));
    [-3.3, -1.75, 0, 1.75, 3.3].forEach((x) => g.add(rbox(0.14, 0.03, 0.03, 0.01, M.steel, x + 0.35, 0.72, 0.68))); // handles
    const pts = [];
    for (let x = -3.4; x <= 3.41; x += 0.4) [0.672, -0.672].forEach((z) => pts.push([x, 0.88, z * 1.012]));
    g.add(bolts(pts));
  });
  // Stainless top plate
  part(0.17, 0.24, (g) => g.add(rbox(7.2, 0.05, 1.46, 0.012, M.steel, 0, 0.945, 0)));

  // Unwind stand (left end)
  part(0.22, 0.3, (g) => {
    [-0.74, 0.74].forEach((z) => g.add(rbox(0.12, 1.85, 0.08, 0.02, M.blue, -4.2, 0.93, z)));
    g.add(rbox(0.12, 0.08, 1.56, 0.02, M.blue, -4.2, 1.82, 0));
    g.add(bolts([0.48, 1.0, 1.52].flatMap((y) => [[-4.2, y, 0.785], [-4.2, y, -0.785]])));
  });
  // Three non-woven fabric rolls (each spins while running)
  const rollYs = [0.48, 1.0, 1.52];
  rollYs.forEach((y, i) => part(0.27 + i * 0.03, 0.33 + i * 0.03, (g) => {
    const roll = new THREE.Group();
    roll.position.set(-4.2, y, 0);
    roll.add(cylZ(0.27, 1.25, M.fabric, 0, 0, 0, 48));
    roll.add(cylZ(0.07, 1.44, M.core, 0, 0, 0));
    [0.725, -0.725].forEach((z) => {             // hub spokes make the spin visible
      roll.add(box(0.26, 0.03, 0.012, M.darkSteel, 0, 0, z));
      roll.add(box(0.03, 0.26, 0.012, M.darkSteel, 0, 0, z));
    });
    g.add(roll);
    spinners.rolls.push(roll);
  }, 3));
  // Fabric guide roller where the three layers meet
  part(0.33, 0.39, (g) => g.add(cylZ(0.06, 1.2, M.steel, -3.72, 1.06, 0)));
  // Nose-wire spool
  part(0.35, 0.41, (g) => {
    g.add(cylY(0.03, 0.4, M.steel, -3.35, 1.17, 0.45));
    g.add(cylZ(0.12, 0.08, M.blue, -3.35, 1.42, 0.45));
  });
  // Pleating station: side plates + three rollers
  part(0.38, 0.45, (g) => {
    [-0.62, 0.62].forEach((z) => g.add(rbox(0.62, 0.5, 0.06, 0.015, M.blue, -2.4, 1.2, z)));
    [[-2.58, 1.06], [-2.4, 1.22], [-2.22, 1.06]].forEach(([x, y]) => g.add(cylZ(0.07, 1.2, M.steel, x, y, 0)));
    g.add(bolts([[-2.58, 1.06], [-2.4, 1.22], [-2.22, 1.06]].flatMap(([x, y]) => [[x, y, 0.655], [x, y, -0.655]])));
  });
  // Ultrasonic welding: columns + bridge
  part(0.42, 0.49, (g) => {
    [-0.56, 0.56].forEach((z) => g.add(cylY(0.06, 1.3, M.steel, -0.8, 1.6, z)));
    g.add(rbox(0.5, 0.2, 1.36, 0.03, M.blue, -0.8, 2.3, 0));
    g.add(bolts([[-0.95, 2.3, 0.685], [-0.65, 2.3, 0.685], [-0.95, 2.3, -0.685], [-0.65, 2.3, -0.685]]));
  });
  // Welding head (moves when the machine runs)
  const head = part(0.47, 0.53, (g) => {
    g.add(rbox(0.44, 0.4, 0.44, 0.04, M.steel, -0.8, 1.86, 0));
    g.add(rbox(0.46, 0.08, 0.46, 0.02, M.blue, -0.8, 2.08, 0));
    g.add(cylY(0.1, 0.36, M.steel, -0.8, 1.48, 0));
    g.add(cylY(0.13, 0.05, M.darkSteel, -0.8, 1.29, 0)); // horn tip
  });
  // Arc glow under the welding horn (flickers while welding)
  const arcGlow = mesh(new THREE.SphereGeometry(0.09, 16, 12), M.arc, -0.8, 1.02, 0, false);
  scene.add(arcGlow);
  const arcLight = new THREE.PointLight(0xbfefff, 0, 2.6, 2);
  arcLight.position.set(-0.8, 1.1, 0);
  scene.add(arcLight);
  // Rotary cutter
  let cutterRoll;
  part(0.5, 0.56, (g) => {
    g.add(rbox(0.6, 0.52, 1.24, 0.04, M.blue, 0.6, 1.4, 0));
    cutterRoll = cylZ(0.12, 1.1, M.steel, 0.6, 1.11, 0, 12);
    g.add(cutterRoll);
  });
  // Ear-loop welding units, both sides, each with a rotating loop wheel
  [1.7, 2.5].forEach((x, i) => part(0.53 + i * 0.025, 0.59 + i * 0.025, (g) => {
    [-0.86, 0.86].forEach((z) => {
      const s = Math.sign(z);
      g.add(rbox(0.42, 0.34, 0.3, 0.03, M.blue, x, 1.14, z));
      g.add(box(0.06, 0.06, 0.34, M.steel, x, 1.04, z * 0.72));
      const wheel = new THREE.Group();
      wheel.position.set(x, 1.18, z + s * 0.17);
      wheel.add(mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 32), M.steel, 0, 0, 0));
      [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((a) => {
        const spoke = box(0.2, 0.012, 0.01, M.steel, 0, 0, 0);
        spoke.rotation.z = a;
        wheel.add(spoke);
      });
      wheel.add(cylZ(0.025, 0.04, M.darkSteel, 0, 0, 0, 12));
      g.add(wheel);
      spinners.wheels.push(wheel);
      g.add(cylZ(0.07, 0.06, M.fabric, x, 1.38, z));   // elastic loop spool
    });
  }));
  // Outfeed conveyor + collection tray
  part(0.58, 0.64, (g) => {
    g.add(rbox(1.7, 0.06, 0.72, 0.02, M.rubber, 4.45, 0.86, 0));
    [-0.38, 0.38].forEach((z) => g.add(box(1.7, 0.09, 0.04, M.steel, 4.45, 0.9, z)));
    [3.62, 5.28].forEach((x) => g.add(cylZ(0.04, 0.74, M.steel, x, 0.86, 0, 16))); // end drums
    [[3.75, -0.32], [3.75, 0.32], [5.15, -0.32], [5.15, 0.32]].forEach(([x, z]) => g.add(box(0.07, 0.83, 0.07, M.blue, x, 0.42, z)));
    // tray that collects the finished masks
    g.add(box(0.5, 0.03, 0.4, M.steel, 5.6, 0.58, 0));
    [[5.6, 0.2], [5.6, -0.2]].forEach(([x, z]) => g.add(box(0.5, 0.1, 0.02, M.steel, x, 0.63, z)));
    g.add(box(0.02, 0.1, 0.4, M.steel, 5.85, 0.63, 0));
    g.add(box(0.05, 0.56, 0.05, M.blue, 5.6, 0.29, 0));
  });
  // Control panel with HMI screen + stack light tower
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), M.screen);
  part(0.61, 0.67, (g) => {
    g.add(cylY(0.035, 1.05, M.steel, 2.05, 1.45, 0.95));
    const hmi = new THREE.Group();
    hmi.position.set(2.05, 2.05, 0.95);
    hmi.rotation.x = -0.35;
    hmi.add(rbox(0.62, 0.44, 0.07, 0.02, M.panel, 0, 0, 0));
    screen.position.set(0, 0, 0.037);
    hmi.add(screen);
    g.add(hmi);
    // stack light: blue / amber / green segments on a pole
    g.add(cylY(0.02, 0.5, M.steel, 3.25, 1.22, -0.6));
    [[M.lampGreen, 1.5], [M.lampAmber, 1.6], [M.lampBlue, 1.7]].forEach(([mat, y]) => g.add(cylY(0.05, 0.09, mat, 3.25, y, -0.6)));
    g.add(cylY(0.052, 0.02, M.darkSteel, 3.25, 1.755, -0.6));
  });
  // Clear safety guards
  part(0.63, 0.69, (g) => {
    const guard = (w, h, d, x, y) => mesh(new THREE.BoxGeometry(w, h, d), M.glass, x, y, 0, false);
    g.add(guard(1.0, 0.62, 1.34, -2.4, 1.28));
    g.add(guard(0.9, 0.55, 1.34, 1.15, 1.25));
  }, 1.6);

  await nextFrame();

  /* ── Fabric web (threads through after assembly) ───────────────────── */
  const webTexCanvas = document.createElement('canvas');
  webTexCanvas.width = 256; webTexCanvas.height = 64;
  const ctx = webTexCanvas.getContext('2d');
  ctx.fillStyle = '#f4f6f8'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(15,23,42,0.08)';
  for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 3, 64); // pleat/weld lines
  const webTex = new THREE.CanvasTexture(webTexCanvas);
  webTex.wrapS = THREE.RepeatWrapping;
  webTex.repeat.set(10, 1);
  webTex.colorSpace = THREE.SRGBColorSpace;
  const webMat = new THREE.MeshStandardMaterial({ map: webTex, roughness: 0.95, side: THREE.DoubleSide });
  const webGeo = new THREE.PlaneGeometry(7.37, 0.95);
  webGeo.translate(3.685, 0, 0); // grow from the left edge
  const web = new THREE.Mesh(webGeo, webMat);
  web.rotation.x = -Math.PI / 2;
  web.position.set(-3.72, 0.976, 0);
  web.receiveShadow = true;
  scene.add(web);
  // Three fabric layers running from each roll to the guide roller
  const feeds = rollYs.map((y) => {
    const ax = -4.2 + 0.2; const ay = y + 0.18;   // leaves the roll
    const bx = -3.72; const by = 1.06;            // meets the guide roller
    const len = Math.hypot(bx - ax, by - ay);
    const geo = new THREE.PlaneGeometry(len, 0.95);
    geo.translate(len / 2, 0, 0);
    const f = new THREE.Mesh(geo, webMat);
    f.position.set(ax, ay, 0);
    // lay flat across the width, then tilt along the feed direction
    f.rotation.set(-Math.PI / 2, 0, Math.atan2(by - ay, bx - ax), 'ZYX');
    scene.add(f);
    return f;
  });

  /* ── Finished masks: riding the outfeed, then stacking in the tray ─── */
  const maskBodyGeo = new THREE.BoxGeometry(0.34, 0.025, 0.19);
  const pleatGeo = new THREE.BoxGeometry(0.34, 0.012, 0.012);
  const loopGeo = new THREE.TorusGeometry(0.06, 0.005, 6, 20, Math.PI);
  const MASKS = 7;
  const masks = Array.from({ length: MASKS }, () => {
    const g = new THREE.Group();
    g.add(mesh(maskBodyGeo, M.mask, 0, 0, 0));
    [-0.05, 0, 0.05].forEach((z) => g.add(mesh(pleatGeo, M.mask, 0, 0.018, z, false)));
    [-0.19, 0.19].forEach((x) => {
      const loop = new THREE.Mesh(loopGeo, M.loop);
      loop.rotation.set(-Math.PI / 2, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2);
      loop.position.set(x, 0.01, 0);
      g.add(loop);
    });
    scene.add(g);
    return g;
  });
  const STACK_MAX = 28;
  const stack = new THREE.InstancedMesh(maskBodyGeo, M.mask, STACK_MAX);
  {
    const o = new THREE.Object3D();
    for (let i = 0; i < STACK_MAX; i++) {
      o.position.set(5.6 + (Math.random() - 0.5) * 0.03, 0.61 + i * 0.016, (Math.random() - 0.5) * 0.03);
      o.rotation.y = (Math.random() - 0.5) * 0.12;
      o.updateMatrix();
      stack.setMatrixAt(i, o.matrix);
    }
  }
  stack.count = 0;
  stack.castShadow = true;
  scene.add(stack);

  await nextFrame();

  /* ── Blueprint outline (edges of every part at its final position) ─── */
  const blueprint = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({ color: COLORS.blueprint, transparent: true, depthWrite: false });
  scene.updateMatrixWorld(true);
  parts.forEach(({ g }) => g.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material === M.glass) return;
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 25), lineMat);
    o.matrixWorld.decompose(lines.position, lines.quaternion, lines.scale);
    blueprint.add(lines);
  }));
  scene.add(blueprint);

  /* ── Weld sparks: a small burst where each part lands ──────────────── */
  const sparks = parts.map(({ g }) => {
    const bb = new THREE.Box3().setFromObject(g);
    const n = 26;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.15 + Math.random() * 0.45;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.random() * 0.5;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: '#00aeef', size: 0.06, transparent: true, opacity: 0, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    pts.position.set((bb.min.x + bb.max.x) / 2, bb.min.y + 0.02, (bb.min.z + bb.max.z) / 2);
    scene.add(pts);
    return pts;
  });

  await nextFrame();

  /* ── Per-frame update ──────────────────────────────────────────────── */
  let radius = 13;
  let time = 0;

  function update(p, dt) {
    // Parts drop in; hidden until their window starts
    parts.forEach(({ g, start, end, drop }, i) => {
      const t = range(p, start, end);
      g.visible = p >= start;
      g.position.y = drop * (1 - easeOut(t));
      // sparks right after landing
      const s = range(p, end, end + 0.035);
      const sp = sparks[i];
      sp.material.opacity = s > 0 && s < 1 ? 1 - s : 0;
      sp.scale.setScalar(0.4 + s * 1.4);
    });

    // Blueprint + grid fade as the real machine takes shape
    const fade = 1 - range(p, 0.12, 0.62);
    lineMat.opacity = 0.85 * fade;
    blueprint.visible = fade > 0.01;
    grid.material.opacity = 0.06 + 0.22 * fade;

    // Powder coat: raw steel → white + blue
    const c = smooth(range(p, 0.6, 0.72));
    coated.forEach((m) => {
      const f = m.userData.final;
      m.color.lerpColors(rawColor, f.color, c);
      m.metalness = lerp(0.85, f.metalness, c);
      m.roughness = lerp(0.38, f.roughness, c);
    });

    // Fabric threads through (rolls → guide roller → along the line), then the line runs
    const thread = easeOut(range(p, 0.66, 0.74));
    web.visible = thread > 0.001;
    web.scale.x = Math.max(thread, 0.001);
    feeds.forEach((f) => { f.visible = thread > 0.001; f.scale.x = Math.max(Math.min(1, thread * 4), 0.001); });
    const run = smooth(range(p, 0.72, 0.8));
    time += dt * run;
    webTex.offset.x -= dt * 0.9 * run;

    // Welding head pumps; an arc flickers each time the horn touches down
    const press = Math.max(0, Math.sin(time * 9));
    head.position.y = -press * 0.1 * run;
    const contact = press > 0.85 ? (press - 0.85) / 0.15 : 0;
    const flicker = 0.75 + Math.random() * 0.5;
    M.arc.opacity = contact * run * 0.9 * flicker;
    arcGlow.scale.setScalar(0.6 + contact * 0.8);
    arcLight.intensity = contact * run * 6 * flicker;

    if (cutterRoll) cutterRoll.rotation.y += dt * 8 * run;
    spinners.rolls.forEach((r) => { r.rotation.z += dt * 1.6 * run; });
    spinners.wheels.forEach((w, i) => { w.rotation.z += dt * (i % 2 ? -5 : 5) * run; });

    // Status: screen on, stack light goes from amber (setting up) to green (running)
    M.screen.emissiveIntensity = 0.15 + 0.85 * run;
    const powered = range(p, 0.64, 0.7);
    M.lampAmber.emissiveIntensity = 2.2 * powered * (1 - run);
    M.lampGreen.emissiveIntensity = 2.4 * run;
    M.lampBlue.emissiveIntensity = 0.6 * powered;

    // Masks ride the outfeed, then pile up in the tray
    masks.forEach((g, i) => {
      const u = (time * 0.35 + i / MASKS) % 1;
      g.visible = run > 0.05;
      g.position.set(3.65 + u * 1.6, 0.9, (i % 2 ? 0.08 : -0.08));
      g.scale.setScalar(Math.min(1, run * 1.5) * smooth(Math.min(1, Math.min(u, 1 - u) * 8)));
    });
    stack.count = run > 0.05 ? Math.min(STACK_MAX, Math.floor(time * 2.2)) : 0;

    // Camera: slow orbit from front-left to front, then a gentle push-in for the finale
    const theta = lerp(-1.0, -0.42, smooth(p));
    const el = lerp(0.55, 0.34, p);
    const r = radius * lerp(1, 0.93, smooth(range(p, 0.8, 1)));
    camera.position.set(
      target.x + r * Math.cos(el) * Math.sin(theta),
      target.y + r * Math.sin(el),
      target.z + r * Math.cos(el) * Math.cos(theta),
    );
    camera.lookAt(target);
  }

  /* ── Sizing ────────────────────────────────────────────────────────── */
  const resize = () => {
    const parent = canvas.parentElement;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Pull the camera back on narrow screens so the whole line fits
    // Wider canvases can come closer; narrow ones pull back so the whole line fits
    radius = 15.5 / Math.min(1.7, camera.aspect / 1.3);
    camera.updateProjectionMatrix();
    if (reduced) { update(1, 0); renderer.render(scene, camera); }
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);
  resize();

  /* ── Loop (paused when off-screen or the tab is hidden) ────────────── */
  let raf = 0;
  let last = performance.now();
  let onScreen = true;
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { threshold: 0 });
  io.observe(canvas);

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!onScreen || document.hidden) return;
    update(getProgress(), dt);
    renderer.render(scene, camera);
  };

  // Compile shaders in the background before the first frame
  update(reduced ? 1 : getProgress(), 0);
  try { await renderer.compileAsync(scene, camera); } catch { /* older browsers: compile on first render */ }
  await nextFrame();

  const api = {
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => m?.dispose?.());
      });
      webTex.dispose();
      brushed.dispose(); peel.dispose(); fibre.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
  if (isCancelled()) { api.dispose(); return api; }

  if (reduced) {
    // Reduced motion: one still frame of the finished, running machine
    time = 1.2;
    update(1, 0);
    renderer.render(scene, camera);
  } else {
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  onReady?.();

  return api;
}
