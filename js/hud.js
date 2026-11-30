export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.---';
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const millis = Math.floor((safe % 1) * 1000);
  return `${minutes}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

export class HUD {
  constructor() {
    this.root = document.getElementById('hud');
    this.posValue = document.getElementById('posValue');
    this.lapValue = document.getElementById('lapValue');
    this.curTime = document.getElementById('curTime');
    this.bestTime = document.getElementById('bestTime');
    this.speedValue = document.getElementById('speedValue');
    this.gearValue = document.getElementById('gearValue');
    this.drsFill = document.getElementById('drsFill');
    this.lightsHud = document.getElementById('lightsHud');
    this.msg = document.getElementById('raceMsg');
    this.overlay = document.getElementById('overlay');
    this.startPanel = document.getElementById('startPanel');
    this.results = document.getElementById('results');
    this.resultPos = document.getElementById('resultPos');
    this.resultLine = document.getElementById('resultLine');
    this.resultBest = document.getElementById('resultBest');
    this.resultTotal = document.getElementById('resultTotal');

    this.shiftLights = [];
    const container = document.getElementById('shiftLights');
    for (let i = 0; i < 10; i++) {
      const light = document.createElement('i');
      if (i >= 8) light.classList.add('max');
      else if (i >= 6) light.classList.add('warn');
      container.appendChild(light);
      this.shiftLights.push(light);
    }
    this.msgTimer = null;
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
  }

  showOverlay() {
    this.overlay.classList.remove('hidden');
  }

  hideOverlay() {
    this.overlay.classList.add('hidden');
  }

  showStart() {
    this.startPanel.classList.remove('hidden');
    this.results.classList.add('hidden');
    this.showOverlay();
  }

  setStartLights(count) {
    this.lightsHud.classList.add('show');
    const lamps = this.lightsHud.children;
    for (let i = 0; i < lamps.length; i++) lamps[i].classList.toggle('on', i < count);
  }

  hideStartLights() {
    this.lightsHud.classList.remove('show');
    const lamps = this.lightsHud.children;
    for (let i = 0; i < lamps.length; i++) lamps[i].classList.remove('on');
  }

  message(text, duration = 1.4, final = false) {
    this.msg.textContent = text;
    this.msg.classList.toggle('final', final);
    this.msg.classList.add('show');
    if (this.msgTimer) clearTimeout(this.msgTimer);
    this.msgTimer = setTimeout(() => this.msg.classList.remove('show'), duration * 1000);
  }

  update(state) {
    this.posValue.textContent = String(state.position);
    this.lapValue.textContent = String(Math.min(state.lap, 3));
    this.speedValue.textContent = String(Math.round(state.speed));
    this.gearValue.textContent = state.gear ? String(state.gear) : 'N';

    this.curTime.textContent = formatTime(state.lapTime);
    this.bestTime.textContent = formatTime(state.bestLap);

    const drs = Math.max(0, Math.min(1, state.drs));
    this.drsFill.style.width = `${drs * 100}%`;
    this.drsFill.classList.toggle('hot', drs < 0.28);

    const lit = Math.max(0, Math.min(10, Math.round((state.rpm - 9300) / 280)));
    for (let i = 0; i < this.shiftLights.length; i++) {
      this.shiftLights[i].classList.toggle('on', i < lit);
    }
  }

  showResults({ position, bestLap, totalTime, lapCount }) {
    this.startPanel.classList.add('hidden');
    this.results.classList.remove('hidden');
    this.showOverlay();
    this.hideStartLights();
    this.resultPos.textContent = `P${position}`;
    this.resultLine.textContent = position === 1
      ? 'Sieg — perfekte Linie, perfekte Runden'
      : position <= 3
        ? `Podium! Du finisht auf Platz ${position} von 6`
        : `Rennen beendet — Platz ${position} von 6 nach ${lapCount} Runden`;
    this.resultBest.textContent = formatTime(bestLap);
    this.resultTotal.textContent = formatTime(totalTime);
  }

  hideResults() {
    this.results.classList.add('hidden');
  }
}
