const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

export class EngineAudio {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.muted = false;
    this.lastCrash = 0;
    this.lastGear = 1;
  }

  start() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(ctx.destination);
    this.master.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 1.2);

    this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engineGain.connect(this.master);

    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 2.4);
    }
    shaper.curve = curve;
    shaper.oversample = '2x';
    shaper.connect(this.engineGain);

    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 900;
    this.engineFilter.Q.value = 4.5;
    this.engineFilter.connect(shaper);

    this.osc1 = ctx.createOscillator();
    this.osc1.type = 'sawtooth';
    this.osc1.frequency.value = 70;
    this.osc2 = ctx.createOscillator();
    this.osc2.type = 'sawtooth';
    this.osc2.frequency.value = 140;
    this.osc2.detune.value = 8;
    this.osc3 = ctx.createOscillator();
    this.osc3.type = 'square';
    this.osc3.frequency.value = 35;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.35;
    this.osc3.connect(subGain);
    subGain.connect(this.engineFilter);

    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 0.55;
    this.osc1.connect(voiceGain);
    this.osc2.connect(voiceGain);
    voiceGain.connect(this.engineFilter);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 17;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 5;
    lfo.connect(lfoGain);
    lfoGain.connect(this.osc1.detune);
    lfoGain.connect(this.osc2.detune);
    lfo.start();

    this.osc1.start();
    this.osc2.start();
    this.osc3.start();

    const tireSource = ctx.createBufferSource();
    tireSource.buffer = this.noiseBuffer;
    tireSource.loop = true;
    this.tireFilter = ctx.createBiquadFilter();
    this.tireFilter.type = 'bandpass';
    this.tireFilter.frequency.value = 1750;
    this.tireFilter.Q.value = 4;
    this.tireGain = ctx.createGain();
    this.tireGain.gain.value = 0;
    tireSource.connect(this.tireFilter);
    this.tireFilter.connect(this.tireGain);
    this.tireGain.connect(this.master);
    tireSource.start();

    const windSource = ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 620;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    windSource.start();

    this.started = true;
  }

  update(state) {
    if (!this.started) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const rpm = state.rpm || 4200;
    const throttle = clamp(state.throttle || 0, 0, 1);
    const speedRatio = clamp(state.speedRatio || 0, 0, 1);
    const slip = clamp(state.slip || 0, 0, 20);
    const running = Boolean(state.running);

    const base = 42 + (rpm / 12000) * 152;
    this.osc1.frequency.setTargetAtTime(base, t, 0.035);
    this.osc2.frequency.setTargetAtTime(base * 1.995, t, 0.035);
    this.osc3.frequency.setTargetAtTime(base * 0.5, t, 0.05);
    this.engineFilter.frequency.setTargetAtTime(380 + (rpm / 12000) * 3600 + throttle * 600, t, 0.06);

    const volume = running ? 0.085 + throttle * 0.085 : 0.015;
    this.engineGain.gain.setTargetAtTime(volume, t, 0.09);
    this.tireGain.gain.setTargetAtTime(clamp(slip / 6, 0, 1) * 0.12, t, 0.06);
    this.windGain.gain.setTargetAtTime(speedRatio * 0.11, t, 0.16);
    this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.85, t, 0.06);
  }

  crash(intensity) {
    if (!this.started) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastCrash < 0.18) return;
    this.lastCrash = now;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 780;
    const gain = ctx.createGain();
    const level = clamp(intensity * 0.018, 0.05, 0.4);
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.0015, now + 0.32);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.34);
  }

  toggleMute() {
    this.muted = !this.muted;
  }
}
