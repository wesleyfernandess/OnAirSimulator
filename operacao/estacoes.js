// Página das estações de operação. O estado mora em src/ui/operation-stations.js;
// aqui só há ligação com o DOM, navegação por abas e o Web Audio efetivo.
import { ALL_PHASES } from '../src/data/briefings.js';
import { parseBench } from './operacao-core.js';
import {
  LEVELS,
  STATIONS,
  STREAM_FAULTS,
  STREAM_RECOVERIES,
  GC_TEMPLATES,
  GC_FIELD_LABEL,
  createStationSession,
  levelConfig,
  stationUnlocked,
  gcCanUseTemplate,
  gcTemplate,
  gcAudit,
  audioState,
  streamHealth,
  ptzState,
  ptzFraming,
  directorContinuity,
  sessionResult,
  dispatch,
  tick,
  startClock,
  attachWebAudio,
  setAudioEnabled
} from '../src/ui/operation-stations.js';

const $ = (id) => document.getElementById(id);
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const setText = (id, text) => { const el = $(id); if (el) el.textContent = String(text); };

let session = null;
let clockTimer = null;
let toastTimer = null;
let renderedGcTemplate = null;

function readSave(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function phaseId() {
  const saved = readSave('onair-fase-atual');
  return ALL_PHASES.find((item) => item.id === saved)?.id || ALL_PHASES[0].id;
}

function populate() {
  $('phase').innerHTML = ALL_PHASES
    .map((item) => `<option value="${esc(item.id)}">${esc(item.title)}</option>`).join('');
  $('levelSelect').innerHTML = LEVELS
    .map((item) => `<option value="${item.level}">${item.level} · ${esc(item.name)}</option>`).join('');
  $('phase').value = phaseId();
  const savedLevel = Number(readSave('onair-estacoes-nivel')) || 1;
  $('levelSelect').value = String(Math.min(6, Math.max(1, savedLevel)));

  $('stationTabs').innerHTML = STATIONS.map((station) => `
    <button type="button" role="tab" data-station="${station.id}" title="${esc(station.hint)}"
      aria-selected="false">${esc(station.label)}</button>`).join('');
  for (const button of $('stationTabs').querySelectorAll('button')) {
    button.addEventListener('click', () => switchStation(button.dataset.station));
  }

  $('streamFaults').innerHTML = STREAM_FAULTS.map((fault) =>
    `<button class="btn slim" type="button" data-fault="${fault.id}" title="Correção: ${esc(fault.fix)}">${esc(fault.label)}</button>`).join('');
  for (const button of $('streamFaults').querySelectorAll('button')) {
    button.addEventListener('click', () => act({ type: 'stream:fault', fault: button.dataset.fault }));
  }
  $('streamRecover').innerHTML = STREAM_RECOVERIES.map((repair) =>
    `<button class="btn slim" type="button" data-action="${repair.id}">${esc(repair.label)}</button>`).join('');
  for (const button of $('streamRecover').querySelectorAll('button')) {
    button.addEventListener('click', () => act({ type: 'stream:recover', action: button.dataset.action }));
  }
  $('directorFaults').innerHTML = [
    ['wrong-cue', 'Comando errado'], ['missed-cue', 'Comando perdido'], ['continuity', 'Quebra de continuidade']
  ].map(([id, label]) => `<button class="btn slim" type="button" data-fault="${id}">${esc(label)}</button>`).join('');
  for (const button of $('directorFaults').querySelectorAll('button')) {
    button.addEventListener('click', () => act({ type: 'director:fault', fault: button.dataset.fault }));
  }
  bindControls();
}

function toast(message) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function act(event) {
  if (!session) { toast('Carregue uma sessão primeiro.'); return null; }
  const result = dispatch(session, event);
  if (result && result.ok === false && result.reason) toast(result.reason);
  render();
  return result;
}

function loadSession() {
  if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
  const id = $('phase').value || ALL_PHASES[0].id;
  const level = Number($('levelSelect').value) || 1;
  const phase = ALL_PHASES.find((item) => item.id === id) || ALL_PHASES[0];
  const bench = parseBench(readSave(`onair-bancada-${id}`));
  session = createStationSession({ bench, phase, phaseId: id, level, station: hashStation() });
  const first = session.sources.find((source) => source.available);
  if (first) session.stream.config.sourceId = first.id;
  startClock(session);
  tick(session, 0);
  try { localStorage.setItem('onair-estacoes-nivel', String(level)); } catch { /* armazenamento bloqueado */ }
  if (clockTimer) clearInterval(clockTimer);
  clockTimer = setInterval(() => {
    if (!session) return;
    tick(session, 100);
    setText('clock', formatClock(session.clock.elapsed));
    const health = streamHealth(session);
    if (health) {
      setText('streamDropped', health.droppedFrames);
      setText('streamBitrateNow', `${health.bitrate} kbps`);
    }
  }, 100);
  renderedGcTemplate = null;
  render();
}

function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 100) / 10);
  const minutes = Math.floor(total / 60).toString().padStart(2, '0');
  const seconds = (total % 60).toFixed(1).padStart(4, '0');
  return `${minutes}:${seconds}`;
}

function hashStation() {
  const candidate = (location.hash || '').replace(/^#/, '');
  return STATIONS.some((station) => station.id === candidate) ? candidate : null;
}

function switchStation(id) {
  if (!session || !stationUnlocked(session.level, id)) {
    toast(`Estação ${id} não liberada neste nível.`);
    return;
  }
  act({ type: 'station:switch', station: id });
  if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`);
}

/* ---------- render ---------- */
function render() {
  if (!session) return;
  const cfg = levelConfig(session.level);
  setText('levelBadge', `Nível ${session.level} · ${cfg.name}`);
  setText('clock', formatClock(session.clock.elapsed));
  setText('tallyShare', session.tally.mode === 'oficial'
    ? `Tally oficial · ${session.tally.deviceName}` : 'Tally local · sem central');
  setText('sessionId', `Sessão ${session.id} · ${session.sources.length} fonte(s)`);

  for (const button of $('stationTabs').querySelectorAll('button')) {
    const id = button.dataset.station;
    const unlocked = stationUnlocked(session.level, id);
    button.disabled = !unlocked;
    button.title = unlocked
      ? (STATIONS.find((item) => item.id === id)?.hint || '')
      : `Liberada no nível ${LEVELS.find((item) => item.stations.includes(id))?.level || 'superior'}`;
    const active = session.station === id;
    button.classList.toggle('on', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  }
  for (const panel of document.querySelectorAll('[data-panel]')) {
    panel.hidden = panel.dataset.panel !== session.station;
  }
  setText('stationNow', session.station);

  renderCut();
  renderReplay();
  renderGc();
  renderAudio();
  renderStream();
  renderPtz();
  renderDirector();
  renderEvents();
}

function renderCut() {
  const op = session.operation;
  setText('cutPreview', op.sources.find((item) => item.id === op.preview)?.label || 'PRETO');
  setText('cutProgram', op.sources.find((item) => item.id === op.program)?.label || 'PRETO');
  const available = op.sources.filter((item) => item.available);
  $('cutSources').innerHTML = op.sources.map((source, index) => `
    <button type="button" class="tile${source.available ? '' : ' off'}${op.preview === source.id ? ' pvw' : ''}${op.program === source.id ? ' pgm' : ''}"
      data-id="${esc(source.id)}" ${source.available ? '' : 'disabled'}>
      <b>${esc(source.label)}</b><small>${source.available ? `Fonte ${index + 1}` : esc(source.reason || 'sem sinal')}</small>
      <span class="tally">${op.program === source.id ? 'NO AR' : (op.preview === source.id ? 'PVW' : '')}</span>
    </button>`).join('') || '<p class="empty">Sem fontes na bancada desta fase.</p>';
  for (const tile of $('cutSources').querySelectorAll('button[data-id]')) {
    tile.addEventListener('click', () => act({ type: 'preview:set', sourceId: tile.dataset.id }));
  }
  const result = sessionResult(session);
  setText('cutScore', `${result.hits} acertos · ${result.errors} erros · ${result.accuracy}%`);
  setText('cutterHint', available.length
    ? 'Clique numa fonte para o preview e use CUT/TAKE. O tally segue o programa da sessão.'
    : 'As fontes existem, mas estão sem sinal: ligue os equipamentos na bancada do jogo.');
}

function renderReplay() {
  const replay = session.operation.replay;
  setText('replayClip', replay?.clip?.label || 'Sem clipe marcado');
  $('replayMark').disabled = !replay?.available || !replay?.lastCut;
  $('replayTake').disabled = !replay?.clip;
  $('replayReturn').disabled = !replay?.returnTo;
}

function renderGc() {
  const gc = session.gc;
  const template = gcTemplate(gc.template);
  const select = $('gcTemplate');
  select.innerHTML = GC_TEMPLATES
    .filter((item) => gcCanUseTemplate(session.level, item.id))
    .map((item) => `<option value="${item.id}"${item.id === gc.template ? ' selected' : ''}>${esc(item.label)}</option>`).join('');
  if (renderedGcTemplate !== gc.template) {
    $('gcFields').innerHTML = (template?.fields || []).map((field) => `
      <label>${esc(GC_FIELD_LABEL[field] || field)}
        <input id="gcField-${field}" data-field="${field}" type="text" maxlength="80"
          value="${esc(gc.fields[field] || '')}" autocomplete="off">
      </label>`).join('');
    for (const input of $('gcFields').querySelectorAll('input')) {
      input.addEventListener('input', () => act({ type: 'gc:field', field: input.dataset.field, value: input.value }));
    }
    renderedGcTemplate = gc.template;
  }
  $('gcTakeIn').disabled = !gc.available;
  $('gcTakeOut').disabled = !gc.onAir;
  const preview = gc.preview || { template: gc.template, fields: gc.fields };
  const program = gc.program;
  $('gcPreview').innerHTML = gcText(preview);
  $('gcProgram').innerHTML = program ? gcText(program) : 'Fora do ar';
  $('gcOnAir').hidden = !gc.onAir;
  const expected = gc.expected || {};
  setText('gcExpected', expected.template
    ? `Briefing do nível: ${gcTemplate(expected.template)?.label || expected.template} · ${
      Object.entries(expected.fields || {}).map(([key, value]) => `${GC_FIELD_LABEL[key] || key}: ${value}`).join(' · ')}`
    : 'Briefing do nível: sem informação obrigatória.');
  const audit = gcAudit(session);
  setText('gcAuditResult', audit.ok
    ? 'Auditoria: informação correta no ar.'
    : (audit.issues.length
      ? `Auditoria: ${audit.issues.length} problema(s) — ${audit.issues.map((issue) =>
        `${GC_FIELD_LABEL[issue.field] || issue.field}: esperado “${issue.expected ?? 'no ar'}”, no ar “${issue.actual ?? '—'}”`).join('; ')}`
      : 'Auditoria: execute com o GC no ar.'));
}

function gcText(view) {
  if (!view) return '—';
  const fields = view.fields || {};
  const template = gcTemplate(view.template);
  if (view.template === 'lowerThird') {
    return `<b>${esc(fields.name || '—')}</b><span>${esc(fields.role || '')}</span>`;
  }
  if (view.template === 'placar') {
    return `<b>${esc(fields.home || '—')} ${esc(fields.score || '0 x 0')} ${esc(fields.away || '')}</b>`;
  }
  if (view.template === 'cronometro') {
    return `<b>${esc(fields.label || 'Cronômetro')}</b><span>${esc(fields.seconds ?? '0')}s</span>`;
  }
  return `<b>${esc(fields[template?.fields?.[0]] || template?.label || 'GC')}</b><span>${
    esc(template?.fields?.slice(1).map((key) => fields[key]).filter(Boolean).join(' · ') || '')}</span>`;
}

function renderAudio() {
  const state = audioState(session);
  $('audioChannels').innerHTML = state.channels.length
    ? state.channels.map((channel) => `
      <div class="ch${channel.mute ? ' mute' : ''}" data-id="${esc(channel.id)}">
        <div class="ch-top"><b>${esc(channel.label)}</b><span>${channel.meter}</span></div>
        <div class="ch-controls">
          <input class="ch-fader" type="range" min="0" max="100" value="${channel.level}" aria-label="Fader de ${esc(channel.label)}">
          <input class="ch-gain" type="range" min="0" max="200" value="${Math.round(channel.gain * 100)}" aria-label="Ganho de ${esc(channel.label)}">
          <button class="ch-mute${channel.mute ? ' on' : ''}" type="button" aria-pressed="${channel.mute ? 'true' : 'false'}">MUTE</button>
          <button class="ch-solo${channel.solo ? ' on' : ''}" type="button" aria-pressed="${channel.solo ? 'true' : 'false'}">SOLO</button>
          <input class="ch-aux" type="range" min="0" max="100" value="${channel.aux}" aria-label="Aux de ${esc(channel.label)}">
          <i class="meter"><em style="width:${channel.meter}%"></em></i>
        </div>
      </div>`).join('')
    : `<p class="empty">${esc(state.reason || 'Sem canais derivados da bancada.')}</p>`;
  for (const row of $('audioChannels').querySelectorAll('.ch')) {
    const id = row.dataset.id;
    row.querySelector('.ch-fader').addEventListener('input', (event) =>
      act({ type: 'audio:fader', channelId: id, value: Number(event.target.value) }));
    row.querySelector('.ch-gain').addEventListener('input', (event) =>
      act({ type: 'audio:gain', channelId: id, value: Number(event.target.value) / 100 }));
    row.querySelector('.ch-mute').addEventListener('click', () => act({ type: 'audio:mute', channelId: id }));
    row.querySelector('.ch-solo').addEventListener('click', () => act({ type: 'audio:solo', channelId: id }));
    row.querySelector('.ch-aux').addEventListener('input', (event) =>
      act({ type: 'audio:aux', channelId: id, value: Number(event.target.value) }));
  }
  const master = $('audioMaster');
  if (document.activeElement !== master) master.value = String(state.master);
  setText('audioMasterVal', state.master);
  setText('audioEngine', state.effectiveAudio
    ? 'Web Audio ativo · áudio efetivo (fonte gerada) · ganho real por canal'
    : (state.engine === 'webaudio'
      ? 'Web Audio iniciado, mas sem áudio efetivo no ar'
      : 'Web Audio: desligado · sem áudio efetivo'));
  setText('audioNote', state.onAir
    ? `Mixagem no ar em ${state.level}% · ${state.channels.length} canal(is). Ganho/fader/mute/solo/master e aux atuam também nos nós do Web Audio.`
    : (state.reason || 'Sem caminho de microfone e mesa na bancada.'));
}

function renderStream() {
  const cfg = session.stream.config;
  const sources = session.sources.filter((item) => item.available);
  const select = $('streamSource');
  const current = cfg.sourceId || session.operation.program || '';
  select.innerHTML = sources.map((source) =>
    `<option value="${esc(source.id)}"${source.id === current ? ' selected' : ''}>${esc(source.label)}</option>`).join('')
    || '<option value="">Sem fonte disponível</option>';
  if (current && sources.some((source) => source.id === current)) select.value = current;
  $('streamResolution').value = cfg.resolution;
  $('streamFps').value = String(cfg.fps);
  if (document.activeElement !== $('streamBitrate')) $('streamBitrate').value = String(cfg.bitrate);
  $('streamCodec').value = cfg.codec;
  if (document.activeElement !== $('streamDest')) $('streamDest').value = cfg.destination;
  $('streamRecording').checked = cfg.recording;
  $('streamBackup').checked = cfg.backup;
  const health = streamHealth(session);
  setText('streamStatus', labelStatus(health.status));
  $('streamStatus').className = `status ${health.status}`;
  setText('streamBitrateNow', `${health.bitrate} kbps / alvo ${health.targetBitrate}`);
  setText('streamDropped', health.droppedFrames);
  setText('streamLatency', `${health.latencyMs} ms`);
  setText('streamAudio', health.audioPresent ? `${health.audioLevel}%` : 'ausente');
  setText('streamRecorder', health.recording ? 'gravando' : 'parada');
  setText('streamBackupState', health.backupActive ? 'ativo' : (health.backup ? 'disponível' : 'sem backup'));
  setText('streamCpu', `${health.cpu}%`);
  setText('streamIssues', health.issues.length ? health.issues.join(' · ') : 'Sem falhas ativas. Transmissão coerente.');
}

function labelStatus(status) {
  return ({ ready: 'NO AR', degraded: 'DEGRADADO', fail: 'FORA DO AR', 'no-signal': 'SEM SINAL' })[status] || status;
}

function renderPtz() {
  const candidates = session.sources.filter((item) => item.ptz && item.available);
  const select = $('ptzSource');
  const selected = select.value && candidates.some((item) => item.id === select.value)
    ? select.value : candidates[0]?.id || '';
  select.innerHTML = candidates.map((source) =>
    `<option value="${esc(source.id)}">${esc(source.label)}</option>`).join('')
    || '<option value="">Sem câmera PTZ ativa</option>';
  if (selected) select.value = selected;
  const view = selected ? {
    ...ptzForSource(selected),
    focus: ptzState(session, selected)?.focus ?? 50
  } : null;
  const outputs = [['ptzPan', 'ptzPanVal', view?.pan ?? 0, (v) => v],
    ['ptzTilt', 'ptzTiltVal', view?.tilt ?? 0, (v) => v],
    ['ptzZoom', 'ptzZoomVal', view?.zoom ?? 1, (v) => `${Number(v).toFixed(1)}x`],
    ['ptzFocus', 'ptzFocusVal', view?.focus ?? 50, (v) => v]];
  for (const [id, out, value, format] of outputs) {
    if (document.activeElement !== $(id)) $(id).value = String(value);
    setText(out, format(value));
  }
  const disabled = !selected || !stationUnlocked(session.level, 'ptz');
  for (const id of ['ptzPan', 'ptzTilt', 'ptzZoom', 'ptzFocus', 'ptzCommand', 'ptzPresetSave', 'ptzPresetRecall', 'ptzAudit']) {
    $(id).disabled = disabled;
  }
  setText('ptzTally', selected
    ? `Tally: ${session.operation.program === selected ? 'NO AR (PGM)' : 'fora do ar'}`
    : 'Tally: —');
  if (selected) {
    const frame = ptzFraming(session, selected);
    setText('ptzFrameScore', `Enquadramento: ${frame.score}/100 · ${frame.ok ? 'no ponto' : 'ajuste necessário'}`);
    setText('ptzHints', `Alvo: pan ${frame.target.pan}, tilt ${frame.target.tilt}, zoom ${frame.target.zoom}x. ${
      frame.hints.length ? `Dicas: ${frame.hints.join(' · ')}.` : 'Enquadramento correto.'}`);
  } else {
    setText('ptzFrameScore', 'Enquadramento: —');
    setText('ptzHints', 'Sem câmera PTZ ativa na bancada.');
  }
}

function ptzForSource(sourceId) {
  const current = session.ptz.state[sourceId]?.view;
  const stored = session.operation.ptz?.[sourceId] || current || {};
  return {
    pan: stored.pan ?? 0,
    tilt: stored.tilt ?? 0,
    zoom: stored.zoom ?? 1
  };
}

function renderDirector() {
  const command = session.director.cue;
  setText('directorCue', command ? `${command.time} · ${command.label}` : 'Sem comando chamado');
  $('directorCommands').innerHTML = session.commands.map((item, index) => `
    <li class="${item.status === 'hit' ? 'ok' : (item.status === 'error' ? 'x' : '')}">
      <span>${item.time}</span><b>${esc(item.label)}</b><small>${esc(item.title || '')}</small>
      <em>${index < session.operation.index ? (item.status === 'hit' ? '✓' : '✗') : '·'}</em>
    </li>`).join('') || '<li class="empty">Rundown sem comandos para estas fontes.</li>';
  const continuity = directorContinuity(session);
  setText('continuityScore', `Continuidade: ${continuity.score}% · ${continuity.breaks} quebra(s)`);
  const result = sessionResult(session);
  setText('directorHits', `${result.hits} acertos · ${result.errors} erros`);
  setText('sessionResult', result.finished
    ? `Resultado: ${result.accuracy}% · GC ${result.gcCorrect ? 'correto' : 'incorreto'} · stream ${result.streamStatus} · áudio efetivo ${result.audioEffective ? 'sim' : 'não'} · continuidade ${result.continuityScore}%`
    : 'Resultado: — (a sessão termina quando o rundown acaba)');
}

function renderEvents() {
  const events = session.events.slice(-12).reverse();
  setText('eventCount', session.events.length);
  $('eventLog').innerHTML = events.length
    ? events.map((event) => `<li><span>${formatClock(event.at)}</span><b>${esc(event.type)}</b><small>${esc(event.station || '')}${event.reason ? ` · ${esc(event.reason)}` : ''}</small></li>`).join('')
    : '<li class="empty">Sem eventos.</li>';
}

/* ---------- controles ---------- */
function bindControls() {
  $('load').addEventListener('click', loadSession);
  $('phase').addEventListener('change', loadSession);
  $('levelSelect').addEventListener('change', loadSession);

  $('cutBtn').addEventListener('click', () => act({ type: 'cut' }));
  $('takeBtn').addEventListener('click', () => act({ type: 'take' }));
  $('replayMark').addEventListener('click', () => act({ type: 'replay:mark' }));
  $('replayTake').addEventListener('click', () => {
    if (!session.operation.replay?.clip) { toast('Marque um clipe antes de ir ao ar.'); return; }
    act({ type: 'preview:set', sourceId: 'replay:clip' });
    act({ type: 'cut' });
  });
  $('replayReturn').addEventListener('click', () => act({ type: 'replay:return' }));

  $('gcTemplate').addEventListener('change', (event) => {
    renderedGcTemplate = null;
    act({ type: 'gc:template', template: event.target.value });
  });
  $('gcTakeIn').addEventListener('click', () => act({ type: 'gc:in' }));
  $('gcTakeOut').addEventListener('click', () => act({ type: 'gc:out' }));
  $('gcAudit').addEventListener('click', () => act({ type: 'gc:audit' }));

  $('audioMaster').addEventListener('input', (event) => act({ type: 'audio:master', value: Number(event.target.value) }));
  $('btnEffectiveAudio').addEventListener('click', () => {
    if (!session) return;
    if (session.audio.engine !== 'webaudio') {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      const attached = attachWebAudio(session, Ctor);
      if (!attached.ok) { toast(attached.reason || 'Web Audio indisponível neste navegador.'); return; }
    }
    act({ type: 'audio:engine', enabled: !session.audio.enabled });
    toast(session.audio.enabled
      ? 'Áudio efetivo ativado: osciladores com ganho real por canal.'
      : 'Áudio efetivo desativado.');
  });

  const streamConfig = [
    ['streamSource', 'sourceId', (el) => el.value],
    ['streamResolution', 'resolution', (el) => el.value],
    ['streamFps', 'fps', (el) => Number(el.value)],
    ['streamBitrate', 'bitrate', (el) => Number(el.value)],
    ['streamCodec', 'codec', (el) => el.value],
    ['streamDest', 'destination', (el) => el.value],
    ['streamRecording', 'recording', (el) => el.checked],
    ['streamBackup', 'backup', (el) => el.checked]
  ];
  for (const [id, key, read] of streamConfig) {
    const el = $(id);
    const handler = () => act({ type: 'stream:config', patch: { [key]: read(el) } });
    el.addEventListener('change', handler);
    if (el.type === 'text' || el.type === 'number') el.addEventListener('input', handler);
  }

  $('ptzSource').addEventListener('change', (event) => {
    if (session) session.ptz.lastCommand = event.target.value;
    renderPtz();
  });
  const sendPtz = () => {
    const id = $('ptzSource').value;
    if (!id) return;
    act({
      type: 'ptz:command', sourceId: id,
      patch: {
        pan: Number($('ptzPan').value), tilt: Number($('ptzTilt').value),
        zoom: Number($('ptzZoom').value), focus: Number($('ptzFocus').value)
      }
    });
  };
  for (const id of ['ptzPan', 'ptzTilt', 'ptzZoom', 'ptzFocus']) $(id).addEventListener('input', sendPtz);
  $('ptzCommand').addEventListener('click', sendPtz);
  $('ptzPresetSave').addEventListener('click', () => act({
    type: 'ptz:preset', sourceId: $('ptzSource').value, preset: $('ptzPresetSlot').value, action: 'save'
  }));
  $('ptzPresetRecall').addEventListener('click', () => act({
    type: 'ptz:preset', sourceId: $('ptzSource').value, preset: $('ptzPresetSlot').value, action: 'recall'
  }));
  $('ptzAudit').addEventListener('click', () => act({ type: 'ptz:audit', sourceId: $('ptzSource').value }));

  $('directorNext').addEventListener('click', () => act({ type: 'director:cue' }));
  $('sessionResultBtn').addEventListener('click', () => {
    const result = sessionResult(session);
    setText('sessionResult', `Resultado: ${result.accuracy}% · ${result.hits}/${result.resolved} · GC ${result.gcCorrect ? 'correto' : 'incorreto'} · stream ${result.streamStatus} · continuidade ${result.continuityScore}%`);
  });

  window.addEventListener('hashchange', () => {
    const id = hashStation();
    if (id && session && stationUnlocked(session.level, id) && session.station !== id) {
      act({ type: 'station:switch', station: id });
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !session) return;
    switchStation(session.stations[0]);
  });
}

populate();
loadSession();

// Superfície estável para QA e para outras páginas: o estado é o da sessão compartilhada.
window.OnAirStations = {
  get session() { return session; },
  dispatch: (event) => act(event),
  load: loadSession,
  levels: LEVELS,
  stations: STATIONS,
  attachWebAudio: () => {
    if (!session) return { ok: false, reason: 'Sem sessão' };
    const attached = attachWebAudio(session, window.AudioContext || window.webkitAudioContext);
    renderAudio();
    return attached;
  },
  enableAudio: (enabled) => {
    if (!session) return { ok: false, reason: 'Sem sessão' };
    const result = setAudioEnabled(session, enabled);
    renderAudio();
    return result;
  }
};
