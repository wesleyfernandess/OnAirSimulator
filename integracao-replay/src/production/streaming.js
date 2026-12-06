// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/production/streaming.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Estação de streaming SIMULADA. Nenhum destino real é contactado.
// Falhas injetadas alteram o estado do destino e aparecem na composição.

export const FAULTS = Object.freeze(['frame-drop', 'encoder', 'internet', 'source']);

export class StreamingStation {
  constructor() {
    this.config = {
      source: 'program', resolution: '1920x1080', fps: 30,
      bitrate: 6000, destination: 'destino-simulado'
    };
    this.state = 'offline'; // offline | live | error
    this.faults = Object.fromEntries(FAULTS.map((fault) => [fault, false]));
    this.stats = { framesSent: 0, droppedFrames: 0, secondsLive: 0 };
    this.history = [];
    this.actions = { starts: 0, stops: 0, faultsInjected: 0, faultsRecovered: 0 };
    this.lastError = null;
  }

  setConfig(key, value) {
    if (!(key in this.config)) return false;
    this.config[key] = value;
    return true;
  }

  start() {
    this.state = 'live';
    this.lastError = null;
    this.actions.starts += 1;
    this.history.push({ kind: 'start', at: this.stats.secondsLive });
    return true;
  }

  stop() {
    this.state = 'offline';
    this.actions.stops += 1;
    this.history.push({ kind: 'stop', at: this.stats.secondsLive });
    return true;
  }

  injectFault(type) {
    if (!FAULTS.includes(type)) return false;
    this.faults[type] = true;
    // Perda de frames degrada a entrega sem derrubar a conexão;
    // encoder/internet/fonte derrubam o estado para error.
    if (type !== 'frame-drop') this.state = 'error';
    this.lastError = type;
    this.actions.faultsInjected += 1;
    this.history.push({ kind: 'fault', type, at: this.stats.secondsLive });
    return true;
  }

  recover() {
    for (const key of FAULTS) this.faults[key] = false;
    this.lastError = null;
    this.state = 'live';
    this.actions.faultsRecovered += 1;
    this.history.push({ kind: 'recover', at: this.stats.secondsLive });
    return true;
  }

  get isDelivering() {
    return this.state === 'live' && !Object.values(this.faults).some(Boolean);
  }

  step(dtMs) {
    if (this.state !== 'live') return;
    this.stats.secondsLive += dtMs / 1000;
    const frames = Math.round(dtMs / 1000 * this.config.fps);
    if (this.faults['frame-drop']) {
      this.stats.droppedFrames += Math.ceil(frames * 0.6);
      this.stats.framesSent += Math.floor(frames * 0.4);
    } else if (this.faults.encoder || this.faults.internet || this.faults.source) {
      this.stats.droppedFrames += frames;
    } else {
      this.stats.framesSent += frames;
    }
  }

  status() {
    return {
      config: { ...this.config }, state: this.state, faults: { ...this.faults },
      isDelivering: this.isDelivering, lastError: this.lastError,
      stats: { ...this.stats }, actions: { ...this.actions },
      history: this.history.slice(-8)
    };
  }
}
