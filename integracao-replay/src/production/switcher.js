// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/production/switcher.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Switcher da produção virtual. Fontes vêm da SESSÃO compartilhada:
// quatro câmeras, replay A/B, GC, slides e preto. Nenhuma fonte inicia partida própria.

export function buildSources() {
  return [
    { id: 'cam-1', label: 'CAM 1', kind: 'camera', cameraId: 'cam-1' },
    { id: 'cam-2', label: 'CAM 2', kind: 'camera', cameraId: 'cam-2' },
    { id: 'cam-3', label: 'CAM 3', kind: 'camera', cameraId: 'cam-3' },
    { id: 'cam-4', label: 'CAM 4', kind: 'camera', cameraId: 'cam-4' },
    { id: 'replay-a', label: 'REPLAY A', kind: 'replay', playerId: 'A' },
    { id: 'replay-b', label: 'REPLAY B', kind: 'replay', playerId: 'B' },
    { id: 'graphics', label: 'GC', kind: 'graphics' },
    { id: 'slides', label: 'SLIDES', kind: 'media' },
    { id: 'black', label: 'PRETO', kind: 'black' }
  ];
}

export class Switcher {
  constructor(sources = buildSources()) {
    this.sources = sources;
    this.preview = 'cam-1';
    this.program = 'cam-1';
    this.transition = 'CUT';
    this.mixProgress = 1;
    this.mixDuration = 500;
    this.dsk = false;
    this.ftb = false;
    this.log = [];
    this.actions = { cuts: 0, mixes: 0, dskToggles: 0, ftbToggles: 0, sourceSelections: 0 };
    this.sourcesUsed = new Set(['cam-1']);
  }

  has(id) { return this.sources.some((source) => source.id === id); }
  source(id) { return this.sources.find((source) => source.id === id) || this.sources[0]; }

  select(id) {
    if (!this.has(id)) return false;
    this.preview = id;
    this.actions.sourceSelections += 1;
    return true;
  }

  cut() {
    if (this.ftb) return false;
    this.program = this.preview;
    this.transition = 'CUT';
    this.mixProgress = 1;
    this.actions.cuts += 1;
    this.sourcesUsed.add(this.program);
    this.log.push({ kind: 'CUT', to: this.program });
    return true;
  }

  mix(ms = 500) {
    if (this.ftb) return false;
    this.program = this.preview;
    this.transition = 'MIX';
    this.mixProgress = 0;
    this.mixDuration = Math.max(1, ms);
    this.actions.mixes += 1;
    this.sourcesUsed.add(this.program);
    this.log.push({ kind: 'MIX', to: this.program, ms });
    return true;
  }

  toggleDsk() {
    this.dsk = !this.dsk;
    this.actions.dskToggles += 1;
    this.log.push({ kind: 'DSK', on: this.dsk });
    return this.dsk;
  }

  toggleFtb() {
    this.ftb = !this.ftb;
    this.actions.ftbToggles += 1;
    this.log.push({ kind: 'FTB', on: this.ftb });
    return this.ftb;
  }

  step(dtMs) {
    if (this.transition === 'MIX' && this.mixProgress < 1) {
      this.mixProgress = Math.min(1, this.mixProgress + dtMs / this.mixDuration);
      if (this.mixProgress === 1) this.transition = 'CUT';
    }
  }

  status() {
    return {
      preview: this.preview, program: this.program, transition: this.transition,
      mixProgress: Number(this.mixProgress.toFixed(3)), dsk: this.dsk, ftb: this.ftb,
      actions: { ...this.actions }, sourcesUsed: [...this.sourcesUsed],
      log: this.log.slice(-8)
    };
  }
}
