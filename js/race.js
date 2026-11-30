import * as THREE from 'three';
import { Car, TEAMS } from './car.js';

const TOTAL_LAPS = 3;
const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

function wrapAngle(value) {
  let angle = value % (Math.PI * 2);
  if (angle > Math.PI) angle -= Math.PI * 2;
  if (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export class Race {
  constructor(scene, track, fx, hud, audio) {
    this.scene = scene;
    this.track = track;
    this.fx = fx;
    this.hud = hud;
    this.audio = audio;
    this.cars = [];
    this.state = 'idle';
    this.countdown = 0;
    this.raceTime = 0;
    this.lightCount = -1;
    this.playerPosition = 6;
    this.finishTimer = 0;
    this.resultsShown = false;
    this.playerThrottle = 0;
    this.playerInput = { throttle: 0, brake: 0, steer: 0, drs: false };
    this.skills = [0.885, 0.915, 0.945, 0.975, 1.005];
    this.aiNames = ['VOSS', 'KANE', 'MIRAI', 'ROSSI', 'BAUER'];
    this.temp = new THREE.Vector3();

    this.player = new Car(scene, { teamColor: TEAMS[0].color, name: 'YOU', isPlayer: true });
    this.cars.push(this.player);
    for (let i = 0; i < 5; i++) {
      const car = new Car(scene, { teamColor: TEAMS[i + 1].color, name: this.aiNames[i], isPlayer: false });
      car.skill = this.skills[i];
      this.cars.push(car);
    }

    this.resetGrid();
  }

  resetGrid() {
    const lineOrder = [this.cars[1], this.cars[2], this.cars[3], this.cars[4], this.cars[5], this.player];
    lineOrder.forEach((car, index) => {
      const row = Math.floor(index / 2);
      const side = index % 2 === 0 ? -3.2 : 3.2;
      const s = this.track.length - 20 - row * 9;
      const sample = this.track.sampleAt(s);
      const pos = sample.pos.clone().addScaledVector(sample.right, side);
      car.reset(pos, sample.heading, this.track);
      car.lap = 0;
      car.lapStart = 0;
      car.prevS = car.currentS;
      car.lastSkidAt = -1;
      car.braking = false;
    });
  }

  startRace() {
    this.resetGrid();
    this.fx.reset();
    this.hud.hideResults();
    this.hud.hideOverlay();
    this.hud.show();
    this.state = 'countdown';
    this.countdown = 0;
    this.raceTime = 0;
    this.lightCount = -1;
    this.finishTimer = 0;
    this.resultsShown = false;
    this.playerPosition = 6;
    this.playerThrottle = 0;
    this.playerInput = { throttle: 0, brake: 0, steer: 0, drs: false };
    this.applyLights(0);
    this.hud.message('STARTAMPEL', 1.2);
  }

  applyLights(count) {
    this.track.startLights.forEach((material, index) => {
      const on = index < count;
      material.emissive.setHex(on ? 0xff1508 : 0x140000);
      material.emissiveIntensity = on ? 2.6 : 0.5;
    });
    this.hud.setStartLights(count);
  }

  beginRace() {
    this.state = 'racing';
    this.raceTime = 0;
    this.applyLights(0);
    this.hud.hideStartLights();
    this.hud.message('GO!', 1.0);
    for (const car of this.cars) {
      car.lapStart = 0;
      car.lap = 0;
      car.prevS = car.currentS;
    }
  }

  update(dt, input) {
    if (this.state === 'idle') return;
    const step = Math.min(dt, 0.05);

    if (this.state === 'countdown') {
      this.countdown += step;
      const count = Math.max(0, Math.min(5, Math.floor((this.countdown - 0.8) / 0.7) + 1));
      if (count !== this.lightCount) {
        this.lightCount = count;
        this.applyLights(count);
      }
      if (this.countdown > 4.9) this.beginRace();
      this.updateHud();
      return;
    }

    this.raceTime += step;
    this.playerInput = input;
    this.playerThrottle = input.throttle;

    for (const car of this.cars) {
      let carInput;
      if (car.isPlayer) {
        carInput = this.state === 'finished'
          ? { throttle: 0, brake: 0.35, steer: 0, drs: false }
          : input;
      } else {
        carInput = this.aiInput(car);
      }
      car.braking = carInput.brake > 0.35;
      car.update(step, carInput, this.track, this.fx, this.audio);
      if (!car.finished) this.updateLaps(car);
      this.emitSkids(car);
    }

    this.resolveCollisions();
    this.updatePositions();
    this.fx.update(step);
    this.player.impact *= Math.pow(0.02, step);

    const player = this.player;
    this.audio.update({
      rpm: player.rpm,
      throttle: this.playerThrottle,
      speedRatio: Math.min(1, player.speedKmh / 330),
      slip: Math.abs(player.lateralSpeed),
      running: true
    });

    this.updateHud();

    if (this.state === 'finished') {
      this.finishTimer += step;
      if (this.finishTimer > 1.7 && !this.resultsShown) {
        this.resultsShown = true;
        this.updatePositions();
        this.hud.showResults({
          position: this.playerPosition,
          bestLap: this.player.bestLap,
          totalTime: this.player.finishTime,
          lapCount: TOTAL_LAPS
        });
      }
    }
  }

  aiInput(car) {
    const s = car.currentS;
    const speed = Math.max(0, car.speed);
    const lookahead = 11 + speed * 0.62;
    const target = this.track.sampleAt(s + lookahead);

    let offset = target.lineOffset;
    if (Math.abs(car.lateral) > this.track.halfWidth + 2.2) {
      offset = car.lateral > 0 ? -5 : 5;
    }

    let targetSpeed = 95;
    for (let d = 0; d <= 135; d += 7) {
      const probe = this.track.sampleAt(s + d + 4);
      targetSpeed = Math.min(targetSpeed, probe.speedLimit);
    }

    for (const other of this.cars) {
      if (other === car) continue;
      let gap = other.currentS - car.currentS;
      if (gap < -this.track.length / 2) gap += this.track.length;
      if (gap > this.track.length / 2) gap -= this.track.length;
      if (gap > 0 && gap < 19 && Math.abs(other.lateral - car.lateral) < 3.3) {
        targetSpeed = Math.min(targetSpeed, Math.max(16, other.speed - 1.5));
        offset = clamp(offset + (other.lateral > car.lateral ? -5.4 : 5.4), -5.6, 5.6);
      }
    }

    targetSpeed *= car.skill || 0.95;

    const tx = target.pos.x + target.right.x * offset;
    const tz = target.pos.z + target.right.z * offset;
    const desired = Math.atan2(tx - car.pos.x, tz - car.pos.z);
    const diff = wrapAngle(desired - car.heading);

    const result = { throttle: 0, brake: 0, steer: clamp(diff * 2.3, -1, 1), drs: false };
    if (car.speed < targetSpeed - 1) result.throttle = 1;
    else if (car.speed > targetSpeed + 2.5) result.brake = 1;
    else result.throttle = 0.5;

    if (car.surface === 'grass') {
      result.throttle = 0.75;
      result.brake = 0;
    }
    if (car.stuckTimer > 2) result.throttle = 1;
    result.drs = targetSpeed > 78 && Math.abs(diff) < 0.14 && car.drs > 0.3;
    return result;
  }

  updateLaps(car) {
    const length = this.track.length;
    const prev = car.prevS;
    const current = car.currentS;
    if (prev > length * 0.7 && current < length * 0.3) {
      if (car.lap === 0) {
        car.lap = 1;
        car.lapStart = this.raceTime;
      } else {
        const lapTime = this.raceTime - car.lapStart;
        car.lapTimes.push(lapTime);
        if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
        car.lap += 1;
        car.lapStart = this.raceTime;

        if (car.isPlayer) {
          if (car.lap > TOTAL_LAPS) {
            this.finishRace();
          } else if (car.lap === TOTAL_LAPS) {
            this.hud.message('LETZTE RUNDE', 1.5);
          } else {
            this.hud.message(`RUNDE ${car.lap}`, 1.2);
          }
        } else if (car.lap > TOTAL_LAPS) {
          car.finished = true;
          car.finishTime = this.raceTime;
        }
      }
    } else if (prev < length * 0.3 && current > length * 0.7) {
      car.lap = Math.max(0, car.lap - 1);
    }
  }

  finishRace() {
    if (this.state === 'finished') return;
    this.player.lap = TOTAL_LAPS + 1;
    this.player.finished = true;
    this.player.finishTime = this.raceTime;
    this.state = 'finished';
    this.finishTimer = 0;
    this.resultsShown = false;
    this.updatePositions();
    this.hud.message(this.playerPosition === 1 ? 'SIEG!' : 'FINISH', 2.2, true);
  }

  updatePositions() {
    const length = this.track.length;
    const ranked = this.cars.slice().sort((a, b) => {
      const keyA = a.finished ? 1e9 - a.finishTime : a.lap * length + a.currentS;
      const keyB = b.finished ? 1e9 - b.finishTime : b.lap * length + b.currentS;
      return keyB - keyA;
    });
    this.playerPosition = ranked.indexOf(this.player) + 1;
    return ranked;
  }

  resolveCollisions() {
    const minDist = 2.95;
    for (let i = 0; i < this.cars.length; i++) {
      for (let j = i + 1; j < this.cars.length; j++) {
        const a = this.cars[i];
        const b = this.cars[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const distSq = dx * dx + dz * dz;
        if (distSq > minDist * minDist || distSq < 0.0001) continue;
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (minDist - dist) * 0.5;
        a.pos.x -= nx * overlap;
        a.pos.z -= nz * overlap;
        b.pos.x += nx * overlap;
        b.pos.z += nz * overlap;

        const relative = (b.vel.x - a.vel.x) * nx + (b.vel.z - a.vel.z) * nz;
        if (relative < 0) {
          const impulse = -relative * 0.55;
          a.vel.x -= nx * impulse;
          a.vel.z -= nz * impulse;
          b.vel.x += nx * impulse;
          b.vel.z += nz * impulse;
          if (-relative > 7) {
            const midX = (a.pos.x + b.pos.x) * 0.5;
            const midZ = (a.pos.z + b.pos.z) * 0.5;
            this.fx.sparks({ x: midX, z: midZ }, 10);
            this.audio.crash(-relative * 0.55);
          }
        }
        a.vel.multiplyScalar(0.988);
        b.vel.multiplyScalar(0.988);
        a.object.position.set(a.pos.x, 0.02, a.pos.z);
        b.object.position.set(b.pos.x, 0.02, b.pos.z);
      }
    }
  }

  emitSkids(car) {
    const now = this.raceTime;
    if (now - car.lastSkidAt < 0.045) return;
    const speed = Math.abs(car.speed);
    if (speed < 9 || car.surface === 'grass') return;
    const slip = Math.abs(car.lateralSpeed);
    const brakeLock = car.braking && speed > 28;
    if (slip < 2.7 && !brakeLock) return;
    car.lastSkidAt = now;
    const forwardX = Math.sin(car.heading);
    const forwardZ = Math.cos(car.heading);
    const rightX = Math.cos(car.heading);
    const rightZ = -Math.sin(car.heading);
    const slipAngle = slip > 3.5 ? Math.atan2(car.lateralSpeed, Math.max(4, speed)) * 0.7 : 0;
    for (const side of [-0.95, 0.95]) {
      this.fx.addSkid({
        x: car.pos.x + rightX * side - forwardX * 1.68,
        z: car.pos.z + rightZ * side - forwardZ * 1.68
      }, car.heading + slipAngle);
    }
  }

  updateHud() {
    const player = this.player;
    let lapTime = this.raceTime - player.lapStart;
    if (player.finished && player.lapTimes.length > 0) {
      lapTime = player.lapTimes[player.lapTimes.length - 1];
    }
    this.hud.update({
      position: this.playerPosition,
      lap: clamp(player.lap, 1, TOTAL_LAPS),
      speed: player.speedKmh,
      gear: player.gear,
      lapTime,
      bestLap: player.bestLap,
      drs: player.drs,
      rpm: player.rpm
    });
  }
}
