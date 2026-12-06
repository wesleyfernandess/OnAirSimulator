// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/production/audio.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Áudio simulado e coerente com a partida. Não há arquivos de áudio: os níveis
// são derivados de eventos e do estado da produção (sem áudio real reproduzido).

export const CHANNELS = Object.freeze(['ambient', 'crowd', 'narration', 'replay']);

export class AudioMixer {
  constructor() {
    this.channels = Object.fromEntries(CHANNELS.map((id) => [id, { id, gain: 0.5, mute: false, meter: 0, peak: 0 }]));
    this.master = 0.8;
    this.crowdSpike = 0;
    this.narrationSpike = 0;
    this.clipCount = 0;
    this.actions = { gainsChanged: 0, mutes: 0, followVideo: 0 };
  }

  setGain(id, value) {
    if (!this.channels[id]) return false;
    this.channels[id].gain = Math.max(0, Math.min(1, value));
    this.actions.gainsChanged += 1;
    return true;
  }

  toggleMute(id) {
    if (!this.channels[id]) return false;
    this.channels[id].mute = !this.channels[id].mute;
    this.actions.mutes += 1;
    return this.channels[id].mute;
  }

  setMaster(value) {
    this.master = Math.max(0, Math.min(1, value));
    return this.master;
  }

  onEvent(event) {
    if (event.type === 'GOAL') this.crowdSpike = 1;
    if (event.type === 'SAVE' || event.type === 'SHOT') this.crowdSpike = Math.max(this.crowdSpike, 0.55);
  }

  onDirector() { this.narrationSpike = 1; }

  step(dtMs, { outputSource = 'live' } = {}) {
    this.crowdSpike = Math.max(0, this.crowdSpike - dtMs / 1800);
    this.narrationSpike = Math.max(0, this.narrationSpike - dtMs / 900);
    const targets = {
      ambient: 0.32,
      crowd: 0.18 + this.crowdSpike * 0.8,
      narration: 0.12 + this.narrationSpike * 0.7,
      replay: outputSource === 'live' ? 0.05 : 0.45
    };
    if (outputSource !== 'live') this.actions.followVideo += 1;
    for (const channel of Object.values(this.channels)) {
      const target = channel.mute ? 0 : targets[channel.id] * channel.gain * this.master;
      channel.meter += (target - channel.meter) * Math.min(1, dtMs / 140);
      channel.peak = Math.max(channel.peak * 0.985, channel.meter);
    }
    const sum = Object.values(this.channels).reduce((acc, c) => acc + c.meter, 0);
    if (sum > 1.05) this.clipCount += 1;
    return sum;
  }

  status() {
    return {
      master: this.master, clipCount: this.clipCount,
      channels: Object.fromEntries(Object.values(this.channels).map((c) => [c.id, {
        gain: Number(c.gain.toFixed(2)), mute: c.mute,
        meter: Number(c.meter.toFixed(3)), peak: Number(c.peak.toFixed(3))
      }])),
      actions: { ...this.actions }
    };
  }
}
