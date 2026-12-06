// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/production/graphics.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Grafismo esportivo: estado separado da partida. No modo manual, o operador
// atualiza placar/lower third; no modo automático, os eventos alimentam o GC.

import { readMeta } from '../world/match.js';

export class GraphicsEngine {
  constructor() {
    this.mode = 'manual'; // manual | auto
    this.score = { blue: 0, orange: 0 };
    this.period = 1;
    this.lowerThird = { title: '', subtitle: '', visible: false };
    this.flashMs = 0;
    this.lastEventId = null;
    this.actions = { autoUpdates: 0, manualUpdates: 0, shown: 0, hidden: 0, replaysMarked: 0 };
  }

  setMode(mode) {
    if (mode !== 'manual' && mode !== 'auto') return false;
    this.mode = mode;
    if (mode === 'auto') this.actions.autoUpdates += 1;
    return true;
  }

  updateScore(team, delta) {
    if (team !== 'blue' && team !== 'orange') return false;
    this.score[team] = Math.max(0, this.score[team] + delta);
    this.actions.manualUpdates += 1;
    return true;
  }

  setLowerThird(title, subtitle = '') {
    this.lowerThird = { title, subtitle, visible: true };
    this.actions.shown += 1;
    return true;
  }

  hideLowerThird() {
    this.lowerThird.visible = false;
    this.actions.hidden += 1;
    return true;
  }

  syncFromMatch(match) {
    if (this.mode !== 'auto') return;
    if (this.score.blue !== match.score.blue || this.score.orange !== match.score.orange) {
      this.score = { ...match.score };
      this.period = match.period;
      this.actions.autoUpdates += 1;
    }
  }

  onEvent(event) {
    if (this.mode !== 'auto') return;
    if (event.id === this.lastEventId) return;
    this.lastEventId = event.id;
    if (event.type === 'GOAL') {
      this.score = { ...(event.score || this.score) };
      this.flashMs = 2400;
      this.setLowerThird(
        `GOL · ${event.teamId === 'blue' ? 'AZUL' : 'LARANJA'}`,
        event.playerId || ''
      );
    }
    if (event.type === 'MANUAL') this.actions.replaysMarked += 1;
  }

  step(dtMs) {
    if (this.flashMs > 0) this.flashMs = Math.max(0, this.flashMs - dtMs);
  }

  render(ctx, snapshot, width, height, options = {}) {
    if (!snapshot) return;
    const meta = readMeta(snapshot);
    const clock = meta.clockMs / 1000;
    const mm = String(Math.floor(clock / 60)).padStart(2, '0');
    const ss = String(Math.floor(clock % 60)).padStart(2, '0');
    const boxW = Math.min(230, width * 0.55);
    const boxH = 38;
    ctx.save();
    ctx.fillStyle = '#171a1fe6';
    ctx.fillRect(8, 8, boxW, boxH);
    ctx.fillStyle = '#ffb21e';
    ctx.fillRect(8, 8, 4, boxH);
    ctx.font = 'bold 13px "Barlow Condensed", Barlow, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e9ecf1';
    ctx.fillText('AZUL', 20, 20);
    ctx.fillText('LARANJA', boxW - 78, 20);
    ctx.font = 'bold 19px "Barlow Condensed", Barlow, sans-serif';
    ctx.fillStyle = '#ffb21e';
    ctx.fillText(String(this.score.blue), 68, 21);
    ctx.fillText(String(this.score.orange), boxW - 18, 21);
    ctx.font = '11px "Barlow Condensed", Barlow, sans-serif';
    ctx.fillStyle = '#8d96a3';
    ctx.fillText(`${mm}:${ss} · ${this.period}º`, 68, 37);

    if (this.lowerThird.visible) {
      const h = 34;
      ctx.fillStyle = '#171a1ff0';
      ctx.fillRect(8, height - h - 8, Math.min(360, width - 16), h);
      ctx.fillStyle = '#ffb21e';
      ctx.fillRect(8, height - h - 8, 4, h);
      ctx.font = 'bold 13px Barlow, sans-serif';
      ctx.fillStyle = '#e9ecf1';
      ctx.fillText(this.lowerThird.title, 20, height - h + 2);
      if (this.lowerThird.subtitle) {
        ctx.font = '10px "Barlow Condensed", Barlow, sans-serif';
        ctx.fillStyle = '#8d96a3';
        ctx.fillText(this.lowerThird.subtitle, 20, height - 14);
      }
    }
    if (this.flashMs > 0) {
      ctx.font = `bold ${Math.min(42, width * 0.09)}px "Barlow Condensed", Barlow, sans-serif`;
      ctx.fillStyle = `rgba(255,178,30,${Math.min(1, this.flashMs / 600)})`;
      ctx.textAlign = 'center';
      ctx.fillText('GOL!', width / 2, height * 0.3);
    }
    if (options.replayLabel) {
      ctx.font = 'bold 11px "Barlow Condensed", Barlow, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffb21e';
      ctx.fillText(options.replayLabel, 8, boxH + 20);
    }
    ctx.restore();
  }

  status() {
    return { mode: this.mode, score: { ...this.score }, period: this.period, lowerThird: { ...this.lowerThird }, actions: { ...this.actions } };
  }
}
