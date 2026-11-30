import * as THREE from 'three';
import { createTrack } from './track.js';
import { Race } from './race.js';
import { EngineAudio } from './audio.js';
import { FX } from './fx.js';
import { HUD } from './hud.js';

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

function boot() {
  const canvas = document.getElementById('scene');
  const loading = document.getElementById('loading');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc4d6e6, 420, 1750);

  const camera = new THREE.PerspectiveCamera(57, window.innerWidth / window.innerHeight, 0.1, 3200);
  camera.position.set(0, 6, -20);

  const sunDirection = new THREE.Vector3(0.5, 0.62, 0.33).normalize();

  const skyUniforms = {
    topColor: { value: new THREE.Color(0x1a5cb0) },
    horizonColor: { value: new THREE.Color(0xdcecf8) },
    sunColor: { value: new THREE.Color(0xfff0cf) },
    sunDirection: { value: sunDirection.clone() }
  };

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2000, 32, 20),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vSkyDir;
        void main() {
          vSkyDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 sunColor;
        uniform vec3 sunDirection;
        varying vec3 vSkyDir;
        void main() {
          vec3 dir = normalize(vSkyDir);
          float height = clamp(dir.y, 0.0, 1.0);
          vec3 color = mix(horizonColor, topColor, pow(height, 0.5));
          float facing = max(dot(dir, normalize(sunDirection)), 0.0);
          float disc = pow(facing, 320.0);
          float glow = pow(facing, 7.0);
          color += sunColor * (disc * 1.6 + glow * 0.16);
          gl_FragColor = vec4(color, 1.0);
        }
      `
    })
  );
  scene.add(sky);

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const glowCtx = glowCanvas.getContext('2d');
  const gradient = glowCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,244,214,0.95)');
  gradient.addColorStop(0.55, 'rgba(255,224,160,0.35)');
  gradient.addColorStop(1, 'rgba(255,220,150,0)');
  glowCtx.fillStyle = gradient;
  glowCtx.fillRect(0, 0, 128, 128);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  const sunSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    })
  );
  sunSprite.scale.set(300, 300, 1);
  scene.add(sunSprite);

  const hemisphere = new THREE.HemisphereLight(0xbed9f5, 0x3d4a33, 0.55);
  scene.add(hemisphere);

  const ambient = new THREE.AmbientLight(0xffffff, 0.16);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xfff3dd, 2.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -95;
  sun.shadow.camera.right = 95;
  sun.shadow.camera.top = 95;
  sun.shadow.camera.bottom = -95;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 480;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);

  const track = createTrack(scene);
  const fx = new FX(scene);
  const audio = new EngineAudio();
  const hud = new HUD();
  const race = new Race(scene, track, fx, hud, audio);

  const keys = new Set();

  function snapCamera() {
    const player = race.player;
    const forwardX = Math.sin(player.heading);
    const forwardZ = Math.cos(player.heading);
    camera.position.set(player.pos.x - forwardX * 9, 3.4, player.pos.z - forwardZ * 9);
    camera.lookAt(player.pos.x + forwardX * 9, 1.3, player.pos.z + forwardZ * 9);
    camera.fov = 57;
    camera.updateProjectionMatrix();
  }

  function startSession() {
    audio.start();
    race.startRace();
    snapCamera();
  }

  document.getElementById('startBtn').addEventListener('click', startSession);
  document.getElementById('restartBtn').addEventListener('click', startSession);

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    keys.add(event.code);
    if (event.code === 'KeyR' && race.state !== 'idle') startSession();
    if (event.code === 'KeyM') audio.toggleMute();
  });

  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function readInput() {
    const throttle = keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0;
    const brake = keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
    const left = keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0;
    const right = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0;
    return { throttle, brake, steer: right - left, drs: keys.has('Space') };
  }

  const cameraTarget = new THREE.Vector3();
  const desiredPosition = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();

  function updateCamera(dt) {
    const player = race.player;
    const forwardX = Math.sin(player.heading);
    const forwardZ = Math.cos(player.heading);
    const speedRatio = clamp(Math.abs(player.speed) / 100, 0, 1);

    if (race.state === 'idle') {
      const t = performance.now() * 0.00018;
      camera.position.set(
        player.pos.x + Math.cos(t) * 12.5,
        4.4 + Math.sin(t * 0.8) * 1.5,
        player.pos.z + Math.sin(t) * 12.5
      );
      camera.lookAt(player.pos.x, 1.05, player.pos.z);
      if (Math.abs(camera.fov - 46) > 0.2) {
        camera.fov = 46;
        camera.updateProjectionMatrix();
      }
      return;
    }

    const back = 8.7 + speedRatio * 2.8;
    const height = 3.15 + speedRatio * 0.9;
    desiredPosition.set(player.pos.x - forwardX * back, height, player.pos.z - forwardZ * back);
    camera.position.lerp(desiredPosition, 1 - Math.exp(-6.5 * dt));

    if (player.onCurb) {
      const amount = 0.02 + speedRatio * 0.055;
      camera.position.x += (Math.random() - 0.5) * amount;
      camera.position.y += (Math.random() - 0.5) * amount * 0.7;
      camera.position.z += (Math.random() - 0.5) * amount;
    }

    const impact = Math.min(0.3, player.impact * 0.014);
    if (impact > 0.001) {
      camera.position.x += (Math.random() - 0.5) * impact;
      camera.position.y += (Math.random() - 0.5) * impact;
      camera.position.z += (Math.random() - 0.5) * impact;
    }

    desiredLook.set(
      player.pos.x + forwardX * (9 + speedRatio * 7),
      1.35 + speedRatio * 0.3,
      player.pos.z + forwardZ * (9 + speedRatio * 7)
    );
    cameraTarget.lerp(desiredLook, 1 - Math.exp(-8 * dt));
    camera.lookAt(cameraTarget);

    const targetFov = 57 + speedRatio * 16;
    camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-4 * dt));
    camera.updateProjectionMatrix();
  }

  function syncSun() {
    const player = race.player;
    sun.position.set(player.pos.x + 110, 150, player.pos.z + 68);
    sun.target.position.set(player.pos.x, 0, player.pos.z);
    sun.target.updateMatrixWorld();
    sky.position.copy(camera.position);
    sunSprite.position.set(
      camera.position.x + sunDirection.x * 1500,
      camera.position.y + sunDirection.y * 1500,
      camera.position.z + sunDirection.z * 1500
    );
  }

  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    race.update(dt, readInput());

    if (race.state === 'countdown') {
      audio.update({
        rpm: 5600 + Math.sin(race.countdown * 7) * 1400,
        throttle: 0.45 + Math.sin(race.countdown * 5) * 0.25,
        speedRatio: 0,
        slip: 0,
        running: false
      });
    }

    updateCamera(dt);
    syncSun();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  snapCamera();
  cameraTarget.set(race.player.pos.x, 1.3, race.player.pos.z);
  syncSun();
  loading.style.display = 'none';
  requestAnimationFrame(frame);
}

window.addEventListener('error', (event) => {
  if (!event.message) return;
  const loading = document.getElementById('loading');
  if (!loading) return;
  loading.style.display = 'block';
  loading.textContent = 'Fehler: ' + event.message;
});

try {
  boot();
} catch (error) {
  const loading = document.getElementById('loading');
  if (loading) {
    loading.textContent = '3D-Start fehlgeschlagen: ' + (error && error.message ? error.message : 'unbekannter Fehler');
  }
  console.error(error);
}
