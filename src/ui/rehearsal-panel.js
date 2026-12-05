// Painel de ensaio (issue #4): roda o relatório de estabilidade sobre a bancada salva
// e mostra a linha do tempo comprimida. Não altera a bancada nem as estrelas.
import { CATALOG } from '../data/equipment.js';
import { rehearsalReport, rehearsalTimeline, simulateRehearsal } from '../data/rehearsal.js';

const FAILURE_IDS = ['bateria', 'hdmi-longo', 'notebook-sem-ac', 'internet-oscila', 'phantom', 'camera-sem-foco'];

const safeStorage = (win) => { try { return win.localStorage; } catch { return null; } };
const readBench = (storage, phaseId) => {
  try {
    const raw = JSON.parse(storage?.getItem(`onair-bancada-${phaseId}`) || 'null');
    return raw?.state || null;
  } catch { return null; }
};

export function mountRehearsalPanel({ doc = document, win = window, storage = safeStorage(win) } = {}) {
  if (!doc || doc.getElementById('bRehearsal')) return null;
  const bar = doc.getElementById('boardBar') || doc.body;
  const phaseId = (() => { try { return storage?.getItem('onair-fase-atual') || 'f1-forum'; } catch { return 'f1-forum'; } })();
  const btn = doc.createElement('button');
  btn.id = 'bRehearsal';
  btn.type = 'button';
  btn.className = 'btool';
  btn.textContent = 'Ensaio';
  btn.setAttribute('aria-label', 'Rodar ensaio de estabilidade da bancada');
  btn.style.cssText = 'min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #47505c;background:#15181d;color:#f2cc60;font:700 15px "Barlow Condensed",sans-serif';
  bar.append(btn);

  const panel = doc.createElement('div');
  panel.id = 'rehearsalPanel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-label', 'Ensaio de estabilidade');
  panel.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:80;width:min(420px,calc(100vw - 24px));max-height:min(70vh,620px);overflow:auto;border:1px solid #47505c;border-radius:14px;background:#101318;color:#f2f4f8;box-shadow:0 18px 50px #000a;padding:14px';
  doc.body.append(panel);

  let timer = null;
  const failures = new Set();
  const close = () => {
    if (timer) { win.clearInterval(timer); timer = null; }
    panel.hidden = true;
    btn.focus?.();
  };
  const render = (report, pct = 100) => {
    panel.dataset.injected = (Array.isArray(report.injected) ? report.injected : []).join(',');
    panel.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font:700 20px 'Barlow Condensed',sans-serif;color:#f2cc60">Ensaio de estabilidade</b><button type="button" id="rhClose" aria-label="Fechar ensaio" style="min-width:40px;min-height:40px;border-radius:8px;border:1px solid #47505c;background:#15181d;color:#fff">×</button></div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin:7px 0" role="group" aria-label="Imprevistos para injetar no ensaio">
    ${FAILURE_IDS.map((id) => `<label style="font:600 11px Barlow,sans-serif;color:#c3cad4;border:1px solid #47505c;border-radius:99px;padding:3px 7px"><input type="checkbox" data-failure="${id}" ${failures.has(id) ? 'checked' : ''}> ${id}</label>`).join('')}
  </div>
  ${report.injected?.length ? `<p style="margin:0 0 6px;color:#f2cc60;font-size:12px">Imprevistos: ${report.injected.map((x) => esc(x.label || x.id || x)).join(', ')}${report.failures?.length ? ' · sem contingência' : ' · contingência conferida'}</p>` : ''}
  <div style="height:8px;border-radius:99px;background:#242a33;overflow:hidden;margin:8px 0"><i style="display:block;height:100%;width:${pct}%;background:#ffb21e;transition:width .25s"></i></div>
      <p style="margin:0 0 8px;color:#9aa4b2;font-size:12px">${pct < 100 ? `Verificando… ${pct}%` : esc(report.summary)}</p>
      <ul style="list-style:none;margin:0;padding:0;display:grid;gap:6px">${report.events.map((e) => `<li style="padding:8px;border:1px solid ${e.ok ? '#2c6b45' : '#6b2c2c'};border-radius:8px;background:${e.ok ? '#10251a' : '#251012'}"><b style="color:${e.ok ? '#7ee787' : '#ff8a80'}">${e.ok ? 'OK' : 'FALHA'} · ${esc(e.label)}</b><span style="display:block;color:#c3cad4;font-size:12px">${esc(e.detail)}</span>${e.ok ? '' : `<span style="display:block;color:#f2cc60;font-size:12px;margin-top:2px">${esc(e.fix)}</span>`}</li>`).join('')}</ul>
      <p style="margin:10px 0 0;color:#9aa4b2;font-size:12px">Ensaio informativo: não muda estrelas nem carreira.</p>`;
    panel.querySelector('#rhClose').onclick = close;
    panel.querySelectorAll('[data-failure]').forEach((box) => {
      box.onchange = () => {
        if (box.checked) failures.add(box.dataset.failure);
        else failures.delete(box.dataset.failure);
        btn.onclick();
      };
    });
  };

  btn.onclick = () => {
    if (timer) { win.clearInterval(timer); timer = null; }
    const state = readBench(storage, phaseId);
    if (!state?.devices?.length) {
      panel.hidden = false;
      panel.innerHTML = `<div style="display:flex;gap:8px"><b style="flex:1;color:#f2cc60">Ensaio</b><button type="button" id="rhClose" style="min-width:40px;min-height:40px">×</button></div><p>Monte a bancada primeiro. O ensaio usa os equipamentos e cabos salvos desta fase.</p>`;
      panel.querySelector('#rhClose').onclick = close;
      return;
    }
    const report = simulateRehearsal(CATALOG, state, { distanceM: 30, failures: [...failures] });
    panel.hidden = false;
    const line = rehearsalTimeline(20, 10);
    let i = 0;
    render(report, 0);
    timer = win.setInterval(() => {
      i += 1;
      render(report, line[Math.min(i, line.length - 1)].pct);
      if (i >= line.length - 1) { win.clearInterval(timer); timer = null; }
    }, 350);
  };
  return { button: btn, panel, close, destroy: () => { close(); btn.remove(); panel.remove(); } };
}

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export { readBench };
