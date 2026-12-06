// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/audio/synth.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Áudio original e sintético: nenhum arquivo de som é carregado.
// A ativação exige gesto do usuário (política de autoplay dos navegadores).

export class AudioSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.crowdGain = null;
  }

  enable() {
    if (this.ctx) {
      this.ctx.resume();
      this.enabled = true;
      return true;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    this.ctx = new AudioContextClass();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ctx.destination);
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0;
    const hum = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    hum.type = 'sawtooth';
    hum.frequency.value = 82;
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    hum.connect(filter).connect(this.crowdGain).connect(this.master);
    hum.start();
    this.enabled = true;
    this.ctx.resume();
    return true;
  }

  disable() {
    this.enabled = false;
    if (this.crowdGain) this.crowdGain.gain.value = 0;
    if (this.ctx) this.ctx.suspend();
  }

  setCrowd(level) {
    if (!this.enabled || !this.crowdGain) return;
    this.crowdGain.gain.setTargetAtTime(Math.max(0, Math.min(0.25, level * 0.16)), this.ctx.currentTime, 0.25);
  }

  tone(freq, duration, type = 'sine', gain = 0.18, endFreq = null) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration, gain = 0.1, cutoff = 1200) {
    if (!this.enabled || !this.ctx) return;
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * duration), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Ruído determinístico, sem Math.random: padrão senoidal modificado.
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.sin(i * 1.7) * Math.sin(i * 0.311)) * 0.6;
    }
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    env.gain.value = gain;
    source.connect(filter).connect(env).connect(this.master);
    source.start();
  }

  onEvent(event) {
    switch (event.type) {
      case 'GOAL':
        this.tone(523, 0.35, 'triangle', 0.22, 784);
        this.tone(659, 0.45, 'sine', 0.16, 988);
        this.noise(0.9, 0.22, 1800);
        break;
      case 'SAVE': this.noise(0.22, 0.16, 500); this.tone(180, 0.14, 'sine', 0.16, 90); break;
      case 'SHOT': this.tone(320, 0.09, 'triangle', 0.2, 120); break;
      case 'PASS': this.tone(260, 0.05, 'sine', 0.1, 180); break;
      case 'FOUL':
      case 'KICKOFF': this.tone(1650, 0.18, 'sine', 0.12, 1900); break;
      case 'OUT': this.tone(220, 0.07, 'sine', 0.08); break;
      default: break;
    }
  }
}
