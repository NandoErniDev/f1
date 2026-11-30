import * as THREE from 'three';

const TAU = Math.PI * 2;
const HALF_WIDTH = 8.4;
const CURB_WIDTH = 1.35;
const BARRIER_OFFSET = HALF_WIDTH + 7.2;
const SAMPLE_COUNT = 1100;

export const TRACK_LAPS = 3;

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

function angleDelta(a, b) {
  let d = (a - b) % TAU;
  if (d >
Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function baseRadius(theta) {
  const a = 345;
  const b = 232;
  const n = 2.6;
  const c = Math.abs(Math.cos(theta)) / a;
  const s = Math.abs(Math.sin(theta)) / b;
  return Math.pow(Math.pow(c, n) + Math.pow(s, n), -1 / n);
}

function trackRadius(theta) {
  let r = baseRadius(theta);
const hairpin = angleDelta(theta, 2.34);
  r -= 78 * Math.exp(-(hairpin * hairpin) / (2 * 0.18 * 0.18));
  const kink = angleDelta(theta, 5.52);
  r -= 26 * Math.exp(-(kink * kink) / (2 * 0.11 * 0.11));
  r += 7 * Math.sin(3 * theta + 0.9) + 5 * Math.cos(5 * theta + 0.4);
  return r;
}

function makeCanvas(width, height) {
const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function asphaltTexture() {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3a3d42';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
const tone = 42 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${tone},${tone + 1},${tone + 3},${0.1 + Math.random() * 0.28})`;
    const size = 0.4 + Math.random() * 2.4;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, size, size);
  }
  const band = ctx.createLinearGradient(0, 0, 512, 0);
band.addColorStop(0, 'rgba(0,0,0,0.04)');
  band.addColorStop(0.5, 'rgba(0,0,0,0.24)');
  band.addColorStop(1, 'rgba(0,0,0,0.04)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
tex.anisotropy = 8;
  return tex;
}

function grassTexture() {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3f6a35';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const tone = 55 + Math.floor(Math.random() * 45);
ctx.fillStyle = `rgba(${tone - 15},${tone + 20},${tone - 22},${0.14 + Math.random() * 0.3})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 5, 1 + Math.random() * 7);
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.03})`;
    ctx.fillRect(0, i * 42, 512, 21);
  }
const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(48, 48);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function crowdTexture() {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');
ctx.fillStyle = '#14171c';
  ctx.fillRect(0, 0, 512, 256);
  const palette = ['#e8e8e8', '#e10600', '#ffcc33', '#2a6cff', '#2dd4bf', '#ff7a00', '#8b5cf6', '#f472b6'];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 42; col++) {
      if (Math.random() < 0.18) continue;
      const x = 6 + col * 12 + Math.random() * 4;
const y = 16 + row * 28 + Math.random() * 6;
      ctx.fillStyle = palette[(Math.random() * palette.length) | 0];
      ctx.beginPath();
      ctx.arc(x, y, 2.4 + Math.random() * 2.6, 0, TAU);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
return tex;
}

function signTexture(label, accent, dark) {
  const canvas = makeCanvas(1024, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = dark ? '#0a0c10' : '#f2f3f5';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 26, 256);
  for (let i = -1; i < 8; i++) {
    ctx.save();
ctx.globalAlpha = 0.07;
    ctx.translate(i * 150, 0);
    ctx.rotate(-0.35);
    ctx.fillRect(0, -120, 46, 520);
    ctx.restore();
  }
  ctx.fillStyle = dark ? '#ffffff' : '#0a0c10';
  ctx.font = 'italic 900 108px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 540, 132);
const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createTrack(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const asphalt = asphaltTexture();
  const grass = grassTexture();
  const crowd = crowdTexture();

  const controlPoints = [];
const controlCount = 220;
  for (let i = 0; i < controlCount; i++) {
    const theta = (i / controlCount) * TAU;
    const r = trackRadius(theta);
    controlPoints.push(new THREE.Vector3(Math.cos(theta) * r, 0, Math.sin(theta) * r));
  }

  const curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', 0.5);
  const length =
curve.getLength();
  const samples = [];

  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const u = i / SAMPLE_COUNT;
    const pos = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const right = new THREE.Vector3(-tangent.z, 0, tangent.x);
    samples.push({
      pos,
      tangent,
      right,
      s: u * length,
curvature: 0,
      lineOffset: 0,
      speedLimit: 92
    });
  }

  const ds = length / SAMPLE_COUNT;
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const a = samples[i].tangent;
    const b = samples[(i + 1) % SAMPLE_COUNT].tangent;
    const signed = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z);
samples[i].curvature = signed / ds;
  }

  const smoothed = samples.map((sample, i) => {
    let sum = 0;
    let weight = 0;
    for (let k = -4; k <= 4; k++) {
      const w = 1 - Math.abs(k) / 5;
      sum += samples[(i + k + SAMPLE_COUNT) % SAMPLE_COUNT].curvature * w;
      weight += w;
    }
    sample.curvature = sum / weight;
    return sample;
  });
for (let i = 0; i < SAMPLE_COUNT; i++) {
    const k = Math.abs(smoothed[i].curvature);
    const v = Math.sqrt(26 / Math.max(k, 0.0016));
    smoothed[i].speedLimit = clamp(v, 17, 92);
    smoothed[i].lineOffset = clamp(smoothed[i].curvature * 300, -4.7, 4.7);
  }

  for (let pass = 0; pass < 3; pass++) {
for (let step = SAMPLE_COUNT - 1; step >= 0; step--) {
      const current = smoothed[step];
      const next = smoothed[(step + 1) % SAMPLE_COUNT];
      const brakeCap = Math.sqrt(next.speedLimit * next.speedLimit + 2 * 30 * ds);
      current.speedLimit = Math.min(current.speedLimit, brakeCap);
    }
  }

  const ground = new THREE.Mesh(
new THREE.PlaneGeometry(3000, 3000),
    new THREE.MeshStandardMaterial({ map: grass, roughness: 1, metalness: 0, color: 0xa8b39c })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  group.add(ground);

  function ribbon(offsetA, offsetB, y, vScale) {
const positions = new Float32Array((SAMPLE_COUNT + 1) * 6);
    const uvs = new Float32Array((SAMPLE_COUNT + 1) * 4);
    const indices = [];
    for (let i = 0; i <= SAMPLE_COUNT; i++) {
      const sample = samples[i % SAMPLE_COUNT];
      const a = i * 6;
      positions[a] = sample.pos.x + sample.right.x * offsetA;
positions[a + 1] = y;
      positions[a + 2] = sample.pos.z + sample.right.z * offsetA;
      positions[a + 3] = sample.pos.x + sample.right.x * offsetB;
      positions[a + 4] = y;
      positions[a + 5] = sample.pos.z + sample.right.z * offsetB;
      const u = i * 8;
      const v = (i / SAMPLE_COUNT) * (length / vScale);
uvs[u] = 0;
      uvs[u + 1] = v;
      uvs[u + 2] = 1;
      uvs[u + 3] = v;
      if (i < SAMPLE_COUNT) {
        const b = i * 2;
        indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  const road = new THREE.Mesh(
    ribbon(-HALF_WIDTH, HALF_WIDTH, 0.02, 16),
    new THREE.MeshStandardMaterial({
      map: asphalt,
      color: 0xe8e9ec,
      roughness: 0.92,
      metalness: 0.04,
side: THREE.DoubleSide
    })
  );
  road.receiveShadow = true;
  group.add(road);

  const runoffMat = new THREE.MeshStandardMaterial({ color: 0x6d6449, roughness: 1, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const runoff = new THREE.Mesh(ribbon(side * (HALF_WIDTH + CURB_WIDTH), side * (HALF_WIDTH + 5.6),
0.005, 20), runoffMat);
    runoff.receiveShadow = true;
    group.add(runoff);
  }

  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.7, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const line = new THREE.Mesh(ribbon(side * (HALF_WIDTH - 0.5), side * (HALF_WIDTH - 0.08), 0.035, 20), lineMat);
group.add(line);
  }

  function curbGeometry(side) {
    const positions = [];
    const colors = [];
    const colorA = new THREE.Color(0xd61820);
    const colorB = new THREE.Color(0xf5f6f7);
    const inner = HALF_WIDTH - 0.02;
    const outer = HALF_WIDTH + CURB_WIDTH;
    const pushTriangle = (a, b, c, color) => {
      const ux =
b.x - a.x;
      const uz = b.z - a.z;
      const vx = c.x - a.x;
      const vz = c.z - a.z;
      const crossY = uz * vx - ux * vz;
      const second = crossY < 0 ? b : c;
      const third = crossY < 0 ? c : b;
      positions.push(a.x, a.y, a.z, second.x, second.y, second.z, third.x, third.y, third.z);
      for (let i = 0; i < 3; i++)
colors.push(color.r, color.g, color.b);
    };
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const s0 = samples[i];
      const s1 = samples[(i + 1) % SAMPLE_COUNT];
      const color = Math.floor(s0.s / 3.4) % 2 === 0 ? colorA : colorB;
      const p1 = new THREE.Vector3().copy(s0.pos).addScaledVector(s0.right, side * inner);
const p2 = new THREE.Vector3().copy(s0.pos).addScaledVector(s0.right, side * outer);
      const p3 = new THREE.Vector3().copy(s1.pos).addScaledVector(s1.right, side * inner);
      const p4 = new THREE.Vector3().copy(s1.pos).addScaledVector(s1.right, side * outer);
      p1.y = p2.y = p3.y = p4.y = 0.05;
pushTriangle(p1, p2, p3, color);
      pushTriangle(p2, p4, p3, color);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }
const curbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeometry(side), curbMat);
    curb.receiveShadow = true;
    group.add(curb);
  }

  const barrierGeo = new THREE.BoxGeometry(0.24, 1.05, 5.4);
const redBarrierMat = new THREE.MeshStandardMaterial({ color: 0xc71820, roughness: 0.55, metalness: 0.15 });
  const whiteBarrierMat = new THREE.MeshStandardMaterial({ color: 0xe9ebee, roughness: 0.55, metalness: 0.1 });
  const dummy = new THREE.Object3D();
  const barrierData = { red: [], white: [] };

  for (const side of [-1, 1]) {
for (let s = 2; s < length - 4; s += 5.6) {
      const idx = Math.floor((s / length) * SAMPLE_COUNT) % SAMPLE_COUNT;
      const sample = samples[idx];
      dummy.position.set(
        sample.pos.x + sample.right.x * side * BARRIER_OFFSET,
        0.56,
        sample.pos.z + sample.right.z * side * BARRIER_OFFSET
      );
dummy.rotation.set(0, Math.atan2(sample.tangent.x, sample.tangent.z), 0);
      dummy.updateMatrix();
      const key = Math.floor(s / 5.6) % 2 === 0 ? 'red' : 'white';
      barrierData[key].push(dummy.matrix.clone());
    }
  }

  for (const key of ['red', 'white']) {
    const list = barrierData[key];
    const mesh = new
THREE.InstancedMesh(barrierGeo, key === 'red' ? redBarrierMat : whiteBarrierMat, list.length);
    list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const postGeo = new THREE.BoxGeometry(0.16, 1.5, 0.16);
const postMat = new THREE.MeshStandardMaterial({ color: 0x8d949d, roughness: 0.4, metalness: 0.7 });
  const postMatrices = [];
  for (const side of [-1, 1]) {
    for (let s = 1; s < length; s += 11.2) {
      const idx = Math.floor((s / length) * SAMPLE_COUNT) % SAMPLE_COUNT;
      const sample = samples[idx];
dummy.position.set(sample.pos.x + sample.right.x * side * BARRIER_OFFSET, 0.7, sample.pos.z + sample.right.z * side * BARRIER_OFFSET);
      dummy.rotation.set(0, Math.atan2(sample.tangent.x, sample.tangent.z), 0);
      dummy.updateMatrix();
      postMatrices.push(dummy.matrix.clone());
    }
  }
  const posts = new THREE.InstancedMesh(postGeo, postMat,
postMatrices.length);
  postMatrices.forEach((matrix, i) => posts.setMatrixAt(i, matrix));
  posts.instanceMatrix.needsUpdate = true;
  posts.castShadow = true;
  group.add(posts);

  function startLineTexture() {
    const canvas = makeCanvas(512, 64);
    const ctx = canvas.getContext('2d');
    const size = 32;
    for (let y = 0; y < 2; y++) {
for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f4f5f7' : '#0c0e12';
        ctx.fillRect(x * size, y * size, size, size);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  const startSample = samples[0];
const startPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_WIDTH * 2, 2.4),
    new THREE.MeshStandardMaterial({ map: startLineTexture(), roughness: 0.7 })
  );
  startPlane.rotation.x = -Math.PI / 2;
  startPlane.rotation.z = -Math.atan2(startSample.tangent.x, startSample.tangent.z);
  startPlane.position.set(startSample.pos.x,
0.055, startSample.pos.z);
  group.add(startPlane);

  const startLights = [];
  const gantry = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.35, metalness: 0.85 });
  const gantryHeading = Math.atan2(startSample.tangent.x, startSample.tangent.z);
  gantry.position.copy(startSample.pos);
gantry.rotation.y = gantryHeading;

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.6, 0.55), metalMat);
    pillar.position.set(side * (HALF_WIDTH + 1.5), 4.3, 0);
    pillar.castShadow = true;
    gantry.add(pillar);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), metalMat);
foot.position.set(side * (HALF_WIDTH + 1.5), 0.2, 0);
    gantry.add(foot);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(HALF_WIDTH * 2 + 4, 1.05, 1.5), metalMat);
  beam.position.y = 8.2;
  beam.castShadow = true;
  gantry.add(beam);

  const bannerTex = signTexture('APEX GP', '#e10600', true);
  const banner = new THREE.Mesh(
new THREE.PlaneGeometry(HALF_WIDTH * 2 + 2.4, 1.25),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.6, emissive: 0x1a0505, emissiveIntensity: 0.6 })
  );
  banner.position.set(0, 8.2, -0.78);
  banner.rotation.y = Math.PI;
  gantry.add(banner);

  const lightHousing = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85,
0.5), new THREE.MeshStandardMaterial({ color: 0x08090c, roughness: 0.5 }));
  lightHousing.position.set(0, 7.35, -0.4);
  gantry.add(lightHousing);

  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x2a0404, emissive: 0x140000, emissiveIntensity: 1.4, roughness: 0.35 });
    const lamp = new
THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat);
    lamp.position.set((i - 2) * 0.92, 7.35, -0.72);
    gantry.add(lamp);
    startLights.push(mat);
  }

  group.add(gantry);

  const standRoofMat = new THREE.MeshStandardMaterial({ color: 0xd8dadd, roughness: 0.8, metalness: 0.1 });
  const standBaseMat = new
THREE.MeshStandardMaterial({ color: 0x262b32, roughness: 0.85 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.9 });
  const crowdMat = new THREE.MeshStandardMaterial({ map: crowd, roughness: 0.95 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.6 });
function grandstand(width, rows) {
    const g = new THREE.Group();
    const depth = rows * 2.1 + 3;
    const base = new THREE.Mesh(new THREE.BoxGeometry(width, 1.4, depth), standBaseMat);
    base.position.set(0, 0.7, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    for (let r = 0; r < rows; r++) {
const step = new THREE.Mesh(new THREE.BoxGeometry(width - 1.5, 1.0, 2.1), seatMat);
      step.position.set(0, 1.4 + r * 1.0, depth / 2 - 2.2 - r * 2.1);
      step.castShadow = true;
      step.receiveShadow = true;
      g.add(step);
    }

    const crowdWall = new THREE.Mesh(new THREE.BoxGeometry(width - 2, rows * 1.0 + 1.6,
0.6), crowdMat);
    crowdWall.position.set(0, 2.3 + rows * 0.5, depth / 2 - 3.6);
    g.add(crowdWall);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 4, 0.45, depth + 2), standRoofMat);
    roof.position.set(0, 3.2 + rows * 1.0, -0.5);
    roof.castShadow = true;
    g.add(roof);

    const fascia = new THREE.Mesh(new
THREE.BoxGeometry(width + 4, 0.9, 0.3), fasciaMat);
    fascia.position.set(0, 2.75 + rows * 1.0, depth / 2 + 0.7);
    g.add(fascia);

    for (const side of [-1, 1]) {
      const support = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.2 + rows * 1.0, 0.5), metalMat);
      support.position.set(side * (width / 2 - 0.6), (3.2 + rows *
1.0) / 2, -depth / 2 + 0.6);
      g.add(support);
    }
    return g;
  }

  const structureAnchors = [];
  const standSpots = [
    { s: length * 0.085, side: 1, width: 54 },
    { s: length * 0.36, side: -1, width: 44 },
    { s: length * 0.68, side: 1, width: 48 },
    { s: length * 0.87, side: -1, width: 40 }
  ];

  for (const spot of standSpots) {
const sample = samples[Math.floor((spot.s / length) * SAMPLE_COUNT) % SAMPLE_COUNT];
    const stand = grandstand(spot.width, 7);
    stand.position.set(
      sample.pos.x + sample.right.x * spot.side * (HALF_WIDTH + 24),
      0,
      sample.pos.z + sample.right.z * spot.side * (HALF_WIDTH + 24)
    );
    stand.rotation.y =
Math.atan2(sample.tangent.x, sample.tangent.z) + (spot.side * Math.PI) / 2;
    structureAnchors.push(new THREE.Vector3(stand.position.x, 0, stand.position.z));
    group.add(stand);
  }

  const pitSample = samples[Math.floor((length * 0.018 / length) * SAMPLE_COUNT)];
  const pit = new THREE.Group();
  pit.position.set(pitSample.pos.x, 0, pitSample.pos.z);
  pit.position.addScaledVector(pitSample.right, HALF_WIDTH + 26);
pit.rotation.y = Math.atan2(pitSample.tangent.x, pitSample.tangent.z) + Math.PI;
  structureAnchors.push(new THREE.Vector3(pit.position.x, 0, pit.position.z));

  const pitBody = new THREE.Mesh(
    new THREE.BoxGeometry(15, 6.5, 70),
    new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.7, metalness: 0.12 })
  );
  pitBody.position.set(0, 3.25, 0);
  pitBody.castShadow = true;
  pitBody.receiveShadow = true;
pit.add(pitBody);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 2.2, 58),
    new THREE.MeshStandardMaterial({ color: 0x101a26, roughness: 0.12, metalness: 0.9 })
  );
  glass.position.set(-7.6, 4.5, 0);
  pit.add(glass);

  const pitRoof = new THREE.Mesh(new THREE.BoxGeometry(19, 0.5, 74), new
THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.55, metalness: 0.4 }));
  pitRoof.position.set(0, 6.8, 0);
  pitRoof.castShadow = true;
  pit.add(pitRoof);

  const pitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 3.2),
    new THREE.MeshStandardMaterial({ map: signTexture('NAERDEV RACING', '#e10600', false), roughness: 0.6 })
  );
pitSign.position.set(-7.75, 8.2, 0);
  pitSign.rotation.y = -Math.PI / 2;
  pit.add(pitSign);

  const pitStrip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 70), fasciaMat);
  pitStrip.position.set(-7.7, 2.9, 0);
  pit.add(pitStrip);
  group.add(pit);

  const adData = [
    { tex: signTexture('APEX', '#e10600', true), accent: 0xe10600 },
{ tex: signTexture('DRS ZONE', '#34e3ff', true), accent: 0x34e3ff },
    { tex: signTexture('NAERDEV', '#ffcc33', true), accent: 0xffcc33 }
  ];

  const boardGeo = new THREE.BoxGeometry(7.2, 1.5, 0.2);
  for (let i = 0; i < 18; i++) {
    const sPos = (i / 18) * length + 20;
    const sample =
samples[Math.floor((sPos / length) * SAMPLE_COUNT) % SAMPLE_COUNT];
    const side = i % 2 === 0 ? 1 : -1;
    const data = adData[i % adData.length];
    const faceMat = new THREE.MeshStandardMaterial({ map: data.tex, roughness: 0.62, emissive: 0x000000 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.6 });
const board = new THREE.Mesh(boardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, edgeMat]);
    board.position.set(
      sample.pos.x + sample.right.x * side * (HALF_WIDTH + 3.6),
      1.0,
      sample.pos.z + sample.right.z * side * (HALF_WIDTH + 3.6)
    );
    board.rotation.y = Math.atan2(sample.tangent.x,
sample.tangent.z) + (side === 1 ? Math.PI / 2 : -Math.PI / 2);
    board.castShadow = true;
    group.add(board);
  }

  const treeCone = new THREE.ConeGeometry(2.5, 8.5, 7);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x2f5232, roughness: 0.95, flatShading: true });
  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.55, 3.2, 6);
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 1 });
  const treeMatrices = [];
  const trunkMatrices = [];

  let attempts = 0;
  while (treeMatrices.length < 190 && attempts < 1200) {
    attempts++;
    const angle = Math.random() * TAU;
    const radius = 120 + Math.random() * 780;
    const x =
Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    let blocked = false;
    for (const anchor of structureAnchors) {
      const adx = x - anchor.x;
      const adz = z - anchor.z;
      if (adx * adx + adz * adz < 34 * 34) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    const probe = new THREE.Vector3(x, 0, z);
    const info = locate(probe, null);
    if (Math.abs(info.lateral) < 26) continue;
    const scale = 0.7 + Math.random() * 0.9;
    dummy.position.set(x, 8.5 * scale * 0.5 + 2.2, z);
    dummy.rotation.set(0, Math.random() * TAU, 0);
dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    treeMatrices.push(dummy.matrix.clone());
    dummy.position.y = 1.6 * scale;
    dummy.updateMatrix();
    trunkMatrices.push(dummy.matrix.clone());
  }

  const trees = new THREE.InstancedMesh(treeCone, treeMat, treeMatrices.length);
  treeMatrices.forEach((m, i) =>
trees.setMatrixAt(i, m));
  trees.instanceMatrix.needsUpdate = true;
  trees.castShadow = true;
  group.add(trees);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trunkMatrices.length);
  trunkMatrices.forEach((m, i) => trunks.setMatrixAt(i, m));
  trunks.instanceMatrix.needsUpdate = true;
  group.add(trunks);

  const hillMat = new
THREE.MeshStandardMaterial({ color: 0x748494, roughness: 1, flatShading: true });
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * TAU + 0.3;
    const radius = 1250 + Math.random() * 260;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(280 + Math.random() * 140, 130 + Math.random() * 110, 7), hillMat);
hill.position.set(Math.cos(angle) * radius, -12, Math.sin(angle) * radius);
    hill.rotation.y = Math.random() * TAU;
    group.add(hill);
  }

  function locate(point, hint) {
    let best = 0;
    let bestDist = Infinity;
    if (hint === null || hint === undefined) {
      for (let i = 0; i < SAMPLE_COUNT; i++) {
        const dx = point.x - samples[i].pos.x;
const dz = point.z - samples[i].pos.z;
        const dist = dx * dx + dz * dz;
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
    } else {
      for (let k = -80; k <= 80; k++) {
        const i = (hint + k + SAMPLE_COUNT) % SAMPLE_COUNT;
        const dx = point.x - samples[i].pos.x;
const dz = point.z - samples[i].pos.z;
        const dist = dx * dx + dz * dz;
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
    }
    const sample = samples[best];
    const dx = point.x - sample.pos.x;
    const dz = point.z - sample.pos.z;
    const lateral = dx *
sample.right.x + dz * sample.right.z;
    const along = dx * sample.tangent.x + dz * sample.tangent.z;
    const abs = Math.abs(lateral);
    let surface = 'asphalt';
    if (abs > HALF_WIDTH) surface = abs > HALF_WIDTH + CURB_WIDTH ? 'grass' : 'curb';
    const s = (((sample.s + along) % length) + length) % length;
return { index: best, sample, s, lateral, surface, right: sample.right, tangent: sample.tangent };
  }

  function sampleAt(s) {
    const wrapped = ((s % length) + length) % length;
    const f = (wrapped / length) * SAMPLE_COUNT;
    const i0 = Math.floor(f) % SAMPLE_COUNT;
    const i1 = (i0 + 1) % SAMPLE_COUNT;
    const t = f -
Math.floor(f);
    const a = samples[i0];
    const b = samples[i1];
    const pos = a.pos.clone().lerp(b.pos, t);
    const right = a.right.clone().lerp(b.right, t).normalize();
    const tangent = a.tangent.clone().lerp(b.tangent, t).normalize();
    return {
      pos,
      right,
      tangent,
      heading: Math.atan2(tangent.x, tangent.z),
lineOffset: a.lineOffset + (b.lineOffset - a.lineOffset) * t,
      speedLimit: a.speedLimit + (b.speedLimit - a.speedLimit) * t,
      s: wrapped
    };
  }

  return {
    group,
    curve,
    samples,
    length,
    halfWidth: HALF_WIDTH,
    curbWidth: CURB_WIDTH,
    barrierOffset: BARRIER_OFFSET,
    startLights,
    locate,
sampleAt
  };
}