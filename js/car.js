import * as THREE from 'three';

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const WHEELBASE = 3.45;
const GEAR_KMH = [0, 40, 76, 112, 150, 192, 238, 284, 340];

export const TEAMS = [
  { name: 'SCUDERIA ROSSA', color: 0xd81f2a, accent: 0xf5d6d6 },
  { name: 'AZURE GP', color: 0x1f7cff, accent: 0xd6e6ff },
  { name: 'PAPAYA RACING', color: 0xff7a00, accent: 0x2a1600 },
  { name: 'MINT MOTORSPORT', color: 0x18d6b4, accent: 0x04231d },
  { name: 'VIOLET VELOCITY', color: 0x9b5cff, accent: 0xf0e6ff },
  { name: 'SILVER ARROW', color: 0xdfe4ea, accent: 0x11151b }
];

function paintMaterial(color, metalness = 0.5, roughness = 0.3) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

function addBox(parent, w, h, d, x, y, z, mat, castShadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeWheel(radius, width, tireMat, rimMat, hubMat) {
  const group = new THREE.Group();

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  group.add(tire);

  const rimGeo = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 14);
  rimGeo.rotateZ(Math.PI / 2);
  group.add(new THREE.Mesh(rimGeo, rimMat));

  const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.07, radius * 1.65), hubMat);
  group.add(spoke);

  const hubGeo = new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width + 0.06, 8);
  hubGeo.rotateZ(Math.PI / 2);
  group.add(new THREE.Mesh(hubGeo, hubMat));

  return group;
}

export function createCarModel(teamColor) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const paint = paintMaterial(teamColor, 0.55, 0.26);
  const paintDark = paintMaterial(0x0b0d10, 0.4, 0.45);
  const carbon = paintMaterial(0x191c21, 0.25, 0.6);
  const white = paintMaterial(0xeceef2, 0.2, 0.42);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.95, metalness: 0.02 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb7bcc4, roughness: 0.24, metalness: 0.95 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.5, metalness: 0.7 });

  addBox(body, 1.86, 0.09, 5.0, 0, 0.13, 0, carbon);
  addBox(body, 0.8, 0.34, 2.45, 0, 0.43, 0.55, paintDark);
  addBox(body, 0.46, 0.26, 2.0, 0, 0.41, 2.15, paint);
  addBox(body, 0.12, 0.18, 0.7, 0, 0.28, 2.85, carbon);

  addBox(body, 1.98, 0.055, 0.58, 0, 0.17, 3.16, carbon);
  addBox(body, 1.76, 0.045, 0.34, 0, 0.27, 2.99, carbon);
  addBox(body, 0.06, 0.42, 0.66, 0.99, 0.33, 3.1, paint);
  addBox(body, 0.06, 0.42, 0.66, -0.99, 0.33, 3.1, paint);
  addBox(body, 0.04, 0.1, 0.5, 0, 0.36, 3.06, white);

  addBox(body, 0.56, 0.42, 2.15, 0.67, 0.37, -0.22, paint);
  addBox(body, 0.56, 0.42, 2.15, -0.67, 0.37, -0.22, paint);
  addBox(body, 0.42, 0.3, 0.09, 0.67, 0.39, 0.84, carbon);
  addBox(body, 0.42, 0.3, 0.09, -0.67, 0.39, 0.84, carbon);
  addBox(body, 0.16, 0.05, 1.8, 0.92, 0.55, -0.3, white);
  addBox(body, 0.16, 0.05, 1.8, -0.92, 0.55, -0.3, white);

  addBox(body, 0.68, 0.16, 0.95, 0, 0.62, 0.36, paintDark);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.042, 8, 22, Math.PI),
    paintDark
  );
  halo.position.set(0, 0.76, 0.32);
  halo.castShadow = true;
  body.add(halo);
  addBox(body, 0.05, 0.3, 0.06, 0, 0.79, 0.7, paintDark);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), white);
  helmet.position.set(0, 0.84, 0.34);
  helmet.castShadow = true;
  body.add(helmet);
  addBox(body, 0.24, 0.1, 0.09, 0, 0.85, 0.52, paintDark, false);

  addBox(body, 0.5, 0.46, 1.8, 0, 0.56, -0.95, paint);
  addBox(body, 0.35, 0.52, 0.5, 0, 0.96, -0.42, paint);
  addBox(body, 0.05, 0.44, 1.5, 0, 0.94, -1.15, paint);
  addBox(body, 1.5, 0.24, 0.55, 0, 0.24, -2.24, carbon);

  addBox(body, 1.56, 0.055, 0.52, 0, 1.19, -2.3, paint);
  const flap = addBox(body, 1.42, 0.045, 0.32, 0, 1.29, -2.52, white);
  flap.rotation.x = -0.28;
  addBox(body, 0.06, 0.62, 0.72, 0.77, 1.06, -2.34, paint);
  addBox(body, 0.06, 0.62, 0.72, -0.77, 1.06, -2.34, paint);
  addBox(body, 0.06, 0.36, 0.12, 0.32, 0.98, -2.2, carbon);
  addBox(body, 0.06, 0.36, 0.12, -0.32, 0.98, -2.2, carbon);
  addBox(body, 0.18, 0.1, 0.12, 0, 1.2, -2.12, carbon);

  const rainLightMat = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1111, emissiveIntensity: 1.8 });
  addBox(body, 0.12, 0.12, 0.08, 0, 0.58, -2.54, rainLightMat, false);

  addBox(body, 0.19, 0.1, 0.1, 0.5, 0.79, 0.72, paintDark);
  addBox(body, 0.19, 0.1, 0.1, -0.5, 0.79, 0.72, paintDark);
  addBox(body, 0.03, 0.14, 0.03, 0.5, 0.68, 0.74, carbon);
  addBox(body, 0.03, 0.14, 0.03, -0.5, 0.68, 0.74, carbon);

  const wheels = [];
  const steerPivots = [];
  const wheelSpecs = [
    { x: 0.94, z: 1.68, radius: 0.4, width: 0.34, front: true },
    { x: -0.94, z: 1.68, radius: 0.4, width: 0.34, front: true },
    { x: 0.97, z: -1.72, radius: 0.44, width: 0.42, front: false },
    { x: -0.97, z: -1.72, radius: 0.44, width: 0.42, front: false }
  ];

  for (const spec of wheelSpecs) {
    const pivot = new THREE.Group();
    pivot.position.set(spec.x, spec.radius, spec.z);
    const wheel = makeWheel(spec.radius, spec.width, tireMat, rimMat, hubMat);
    pivot.add(wheel);
    root.add(pivot);
    wheels.push({ group: wheel, radius: spec.radius, front: spec.front });
    if (spec.front) steerPivots.push(pivot);
  }

  return { root, body, wheels, steerPivots, brakeLight: rainLightMat };
}

export class Car {
  constructor(scene, { teamColor, name, isPlayer = false }) {
    this.name = name;
    this.isPlayer = isPlayer;
    this.model = createCarModel(teamColor);
    this.object = this.model.root;
    scene.add(this.object);

    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.heading = 0;
    this.steerAngle = 0;
    this.speed = 0;
    this.lateralSpeed = 0;
    this.longAccel = 0;
    this.drs = 1;
    this.wheelSpin = 0;
    this.trackIndex = 0;
    this.currentS = 0;
    this.prevS = 0;
    this.lateral = 0;
    this.surface = 'asphalt';
    this.onCurb = false;
    this.impact = 0;
    this.lap = 1;
    this.lapStart = 0;
    this.lapTimes = [];
    this.bestLap = null;
    this.finished = false;
    this.finishTime = 0;
    this.gear = 1;
    this.rpm = 4200;
    this.stuckTimer = 0;
  }

  reset(pos, heading, track) {
    this.pos.copy(pos);
    this.heading = heading;
    this.vel.set(0, 0, 0);
    this.speed = 0;
    this.lateralSpeed = 0;
    this.steerAngle = 0;
    this.steerInput = 0;
    this.wheelSpin = 0;
    this.drs = 1;
    this.lap = 1;
    this.lapStart = 0;
    this.lapTimes = [];
    this.bestLap = null;
    this.finished = false;
    this.finishTime = 0;
    this.impact = 0;
    this.stuckTimer = 0;
    const info = track.locate(this.pos, null);
    this.trackIndex = info.index;
    this.currentS = info.s;
    this.prevS = info.s;
    this.lateral = info.lateral;
    this.surface = info.surface;
    this.object.position.set(this.pos.x, 0, this.pos.z);
    this.object.rotation.y = heading;
    this.model.body.rotation.set(0, 0, 0);
    for (const wheel of this.model.wheels) wheel.group.rotation.x = 0;
    for (const pivot of this.model.steerPivots) pivot.rotation.y = 0;
  }

  get speedKmh() {
    return Math.abs(this.speed) * 3.6;
  }

  update(dt, input, track, fx, audio) {
    const throttle = clamp(input.throttle, 0, 1);
    const brake = clamp(input.brake, 0, 1);
    const steerInput = clamp(input.steer, -1, 1);
    const loc = track.locate(this.pos, this.trackIndex);
    this.trackIndex = loc.index;
    this.prevS = this.currentS;
    this.currentS = loc.s;
    this.lateral = loc.lateral;
    this.surface = loc.surface;
    this.onCurb = loc.surface === 'curb';

    const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    const right = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));
    let vf = this.vel.dot(forward);
    let vr = this.vel.dot(right);
    const absSpeed = Math.abs(vf);

    const onGrass = loc.surface === 'grass';
    const drsActive = Boolean(input.drs) && this.drs > 0.02 && !onGrass;
    if (drsActive) this.drs = Math.max(0, this.drs - dt * 0.3);
    else this.drs = Math.min(1, this.drs + dt * 0.13);

    const topSpeed = onGrass ? 42 : drsActive ? 104 : 96;
    let accel = 0;
    if (throttle > 0) {
      accel += throttle * 13.6 * (1 - 0.53 * Math.pow(clamp(vf / topSpeed, 0, 1), 1.2));
      if (drsActive) accel += 4.4 * throttle;
    }
    if (brake > 0) {
      if (vf > 0.4) accel -= 34 * brake * (onGrass ? 0.72 : 1);
      else accel -= 7.5 * brake;
    }
    accel -= 0.00072 * vf * Math.abs(vf);
    if (absSpeed > 0.5) accel -= Math.sign(vf) * (onGrass ? 6.4 : 0.85);
    if (onGrass) accel -= Math.sign(vf) * 3.2;

    const prevSpeed = vf;
    vf += accel * dt;
    if (brake > 0 && vf < 0) vf = Math.max(vf, -11);
    if (vf > topSpeed) vf += (topSpeed - vf) * Math.min(1, dt * 3.6);
    if (Math.abs(vf) < 0.04 && throttle === 0 && brake === 0) vf = 0;

    const steerLimit = THREE.MathUtils.lerp(0.6, 0.17, clamp(Math.abs(vf) / 82, 0, 1));
    this.steerInput += (steerInput - this.steerInput) * Math.min(1, dt * 9);
    const targetSteer = this.steerInput * steerLimit;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 12);

    let yawRate = (vf / WHEELBASE) * Math.tan(this.steerAngle);
    const maxLat = (onGrass ? 12 : loc.surface === 'curb' ? 24 : 29.5);
    const yawCap = maxLat / Math.max(8.5, Math.abs(vf));
    yawRate = clamp(yawRate, -yawCap, yawCap);

    const baseGrip = onGrass ? 2.1 : loc.surface === 'curb' ? 5.4 : 8.4;
    let gripMod = 1;
    if (brake > 0.4 && Math.abs(vf) > 26) gripMod *= 0.58;
    if (Math.abs(this.steerAngle) > 0.075 && Math.abs(vf) > 34) gripMod *= 0.8;
    if (throttle > 0.85 && Math.abs(vf) < 32 && Math.abs(this.steerAngle) > 0.2) gripMod *= 0.72;
    vr *= Math.exp(-baseGrip * gripMod * dt);
    vr = clamp(vr, -26, 26);

    this.heading += yawRate * dt;
    this.vel.copy(forward).multiplyScalar(vf).addScaledVector(right, vr);
    this.pos.addScaledVector(this.vel, dt);

    const limit = track.barrierOffset - 1.35;
    const wallInfo = track.locate(this.pos, this.trackIndex);
    if (Math.abs(wallInfo.lateral) > limit) {
      const sign = Math.sign(wallInfo.lateral);
      const overshoot = Math.abs(wallInfo.lateral) - limit;
      this.pos.addScaledVector(wallInfo.right, -sign * overshoot);
      const outward = this.vel.dot(wallInfo.right) * sign;
      if (outward > 0.2) {
        this.vel.addScaledVector(wallInfo.right, -sign * outward * 1.5);
        this.vel.multiplyScalar(0.82);
        this.impact = Math.max(this.impact, outward);
        if (fx && outward > 2.5) fx.sparks(this.pos, Math.min(34, 6 + outward * 2));
        if (audio && outward > 3) audio.crash(outward);
      }
      const refreshed = track.locate(this.pos, wallInfo.index);
      this.trackIndex = refreshed.index;
      this.currentS = refreshed.s;
      this.lateral = refreshed.lateral;
    }

    this.speed = vf;
    this.lateralSpeed = vr;
    this.longAccel += ((vf - prevSpeed) / Math.max(dt, 0.0001) - this.longAccel) * Math.min(1, dt * 8);

    const kmh = this.speedKmh;
    let gear = 1;
    for (let i = 1; i <= 8; i++) {
      if (kmh >= GEAR_KMH[i]) gear = i;
    }
    this.gear = gear;
    const bandLow = GEAR_KMH[gear];
    const bandHigh = GEAR_KMH[Math.min(8, gear + 1)];
    const band = clamp((kmh - bandLow) / Math.max(1, bandHigh - bandLow), 0, 1);
    this.rpm = 4200 + band * 7700 + (throttle > 0.1 ? 420 : 0);

    this.wheelSpin += (vf / 0.42) * dt;
    this.object.position.set(this.pos.x, 0.02, this.pos.z);
    this.object.rotation.y = this.heading;

    const targetRoll = clamp(yawRate * Math.abs(vf) * 0.011, -0.075, 0.075);
    const targetPitch = clamp(-this.longAccel * 0.0032, -0.045, 0.06);
    this.model.body.rotation.z += (targetRoll - this.model.body.rotation.z) * Math.min(1, dt * 7);
    this.model.body.rotation.x += (targetPitch - this.model.body.rotation.x) * Math.min(1, dt * 7);

    for (const wheel of this.model.wheels) {
      wheel.group.rotation.x = this.wheelSpin * (wheel.front ? 1 : 1.08);
    }
    for (const pivot of this.model.steerPivots) {
      pivot.rotation.y = this.steerAngle * 0.92;
    }

    if (Math.abs(vf) < 1.2 && throttle > 0.4) this.stuckTimer += dt;
    else this.stuckTimer = 0;

    return loc;
  }
}
