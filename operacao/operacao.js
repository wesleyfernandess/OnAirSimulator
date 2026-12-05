// Interface da página de Operação.
// A lógica pura (fontes, comandos e placar) fica em operacao-core.js; este arquivo só liga o DOM.
// O import no Node não toca no DOM: os testes importam daqui sem navegador.
import { ALL_PHASES } from '../src/data/briefings.js';
import {
  SOURCE_KIND_LABEL,
  sourcesFromBench,
  commandsFromRundown,
  createOperation,
  currentCommand,
  setPreview,
  cut,
  applyCommand,
  operationResult,
  parseBench,
  benchSetup,
  audioStatus,
  setFader,
  setMaster,
  toggleMute,
  setGc,
  toggleGc,
  markReplay,
  returnFromReplay,
  ptzFor,
  setPtz
} from './operacao-core.js';

export {
  SOURCE_KINDS,
  SOURCE_KIND_LABEL,
  sourcesFromBench,
  commandsFromRundown,
  createOperation,
  currentCommand,
  setPreview,
  cut,
  take,
  applyCommand,
  operationResult,
  parseBench,
  rundownSeconds,
  benchSetup,
  audioFromBench,
  audioSourcesFromBench,
  audioStatus,
  setFader,
  setMaster,
  toggleMute,
  gcFromBench,
  setGc,
  toggleGc,
  replayFromBench,
  markReplay,
  returnFromReplay,
  tallyFromBench,
  ptzFor,
  setPtz
} from './operacao-core.js';

const HAS_DOM = typeof window !== 'undefined' && typeof document !== 'undefined';
if (HAS_DOM) init();

function init() {
  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  const el = {
    phase: $('phase'),
    load: $('load'),
    phaseChapter: $('phaseChapter'),
    phaseClient: $('phaseClient'),
    benchMeta: $('benchMeta'),
    assemblyMeta: $('assemblyMeta'),
    main: $('opMain'),
    empty: $('emptyPanel'),
    emptyTitle: $('emptyTitle'),
    emptyText: $('emptyText'),
    emptyNote: $('emptyNote'),
    emptyPhase: $('emptyPhase'),
    emptyReload: $('emptyReload'),
    mv: $('sources'),
    mvCount: $('mvCount'),
    mvHint: $('mvHint'),
    pvwBox: $('pvwBox'),
    pgmBox: $('pgmBox'),
    pvw: $('pvw'),
    pgm: $('pgm'),
    pvwName: $('pvwName'),
    pgmName: $('pgmName'),
    pgmAudio: $('pgmAudio'),
    pgmGcOverlay: $('pgmGcOverlay'),
    pgmGcName: $('pgmGcName'),
    pgmGcRole: $('pgmGcRole'),
    cut: $('cut'),
    take: $('take'),
    gcBtn: $('gcBtn'),
    replayBtn: $('replayBtn'),
    gcPanel: $('gcPanel'),
    gcName: $('gcName'),
    gcRole: $('gcRole'),
    gcApply: $('gcApply'),
    gcClose: $('gcClose'),
    gcHint: $('gcHint'),
    ptzPanel: $('ptzPanel'),
    ptzTarget: $('ptzTarget'),
    ptzPan: $('ptzPan'),
    ptzPanVal: $('ptzPanVal'),
    ptzTilt: $('ptzTilt'),
    ptzTiltVal: $('ptzTiltVal'),
    ptzZoom: $('ptzZoom'),
    ptzZoomVal: $('ptzZoomVal'),
    ptzReset: $('ptzReset'),
    tallyMode: $('tallyMode'),
    tallyNote: $('tallyNote'),
    audioStatus: $('audioStatus'),
    audioChannels: $('audioChannels'),
    masterFader: $('masterFader'),
    masterVal: $('masterVal'),
    audioNote: $('audioNote'),
    cue: $('cue'),
    bar: $('bar'),
    start: $('start'),
    stop: $('stop'),
    hits: $('hits'),
    errors: $('errors'),
    acc: $('acc'),
    log: $('log'),
    result: $('result'),
    resPct: $('resPct'),
    resTxt: $('resTxt'),
    resHits: $('resHits'),
    resErrors: $('resErrors'),
    resTotal: $('resTotal'),
    resMissed: $('resMissed'),
    resGc: $('resGc'),
    resReplay: $('resReplay'),
    resAudio: $('resAudio'),
    resAssembly: $('resAssembly'),
    resTally: $('resTally'),
    resNote: $('resNote'),
    resAgain: $('resAgain'),
    toast: $('toast')
  };

  const READY_MS = 1300;
  const AFTER_MS = 1400;
  const CUE_MIN_MS = 8000;
  const CUE_MAX_MS = 12000;

  let phase = ALL_PHASES[0];
  let sources = [];
  let commands = [];
  let setup = { audio: null, gc: null, replay: null, tally: null };
  let operation = null;
  let running = false;
  let activeCue = null;
  let cueTimer = null;
  let nextTimer = null;
  let replayTimer = null;
  let barFrame = null;
  let toastTimer = null;
  let logEntries = [];
  let resultShown = false;

  /* ---------- armazenamento (localStorage pode estar bloqueado) ---------- */
  function readSave(key) {
    try {
      if (typeof localStorage === 'undefined') return { ok: false, blocked: true, value: null };
      return { ok: true, blocked: false, value: localStorage.getItem(key) };
    } catch {
      return { ok: false, blocked: true, value: null };
    }
  }

  function careerStars() {
    try {
      const raw = JSON.parse(localStorage.getItem('onair-carreira-v1') || 'null');
      const saved = raw && raw.phases && raw.phases[phase.id];
      return saved && Number.isFinite(saved.bestStars) ? clamp(saved.bestStars, 0, 3) : null;
    } catch {
      return null;
    }
  }

  /* ---------- fases ---------- */
  function populatePhases() {
    el.phase.innerHTML = ALL_PHASES
      .map((item) => `<option value="${esc(item.id)}">${esc(item.title)}</option>`)
      .join('');
    const saved = readSave('onair-fase-atual');
    const current = saved.ok && ALL_PHASES.find((item) => item.id === saved.value);
    el.phase.value = (current || ALL_PHASES[0]).id;
  }

  function phaseHeader() {
    el.phaseChapter.textContent = phase.chapter || 'Operação';
    el.phaseClient.textContent = phase.client || '';
    const stars = careerStars();
    el.assemblyMeta.textContent = stars == null
      ? 'Montagem ainda sem resultado na carreira'
      : `Montagem na carreira: ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
  }

  /* ---------- estados da página ---------- */
  function showEmpty(kind) {
    operation = null;
    sources = [];
    commands = [];
    setup = { audio: null, gc: null, replay: null, tally: null };
    clearReplayTimer();
    logEntries = [];
    resultShown = false;
    el.gcPanel.hidden = true;
    el.ptzPanel.hidden = true;
    el.pgmAudio.hidden = true;
    el.pgmGcOverlay.hidden = true;
    el.main.hidden = true;
    el.empty.hidden = false;
    el.result.hidden = true;
    el.benchMeta.textContent = 'Sem bancada';
    el.mv.innerHTML = '';
    el.mvCount.textContent = '0 fontes';
    el.emptyPhase.textContent = `${phase.title}${phase.chapter ? ' · ' + phase.chapter : ''}`;

    const copy = {
      blocked: {
        title: 'O navegador bloqueou o save',
        text: 'A Operação lê a bancada salva em localStorage. Ative o armazenamento do site ou abra o jogo numa janela normal para carregar a montagem.',
        note: 'Nada é inventado: sem o save, a mesa fica vazia.'
      },
      missing: {
        title: 'Nenhuma montagem salva nesta fase',
        text: 'A Operação usa exatamente a bancada que você montou no jogo. Volte, monte os equipamentos, ligue os cabos e teste a transmissão desta fase.',
        note: 'Depois de montar, volte aqui e aperte "Carregar montagem".'
      },
      invalid: {
        title: 'O save desta fase não pôde ser lido',
        text: 'O dado salvo não tem o formato de uma bancada. Abra a fase no jogo, confira a montagem e salve novamente.',
        note: 'A mesa não cria fontes a partir de um save inválido.'
      },
      empty: {
        title: 'A bancada desta fase está vazia',
        text: 'Ainda não há equipamentos na bancada. Monte pelo menos uma câmera ou uma fonte de computador para operar.',
        note: 'Câmera, notebook/playback e gerador de caracteres viram fontes reais da mesa.'
      },
      nosources: {
        title: 'A montagem não tem fontes de operação',
        text: 'Nenhuma câmera, fonte de slides/playback ou gerador de caracteres foi encontrado nesta bancada. A Operação não inventa fontes: adicione uma no jogo e recarregue.',
        note: 'Depois de adicionar, ligue a energia e os cabos de sinal para a fonte ficar disponível.'
      }
    }[kind] || {
      title: 'Sem montagem',
      text: 'Carregue uma bancada salva para operar.',
      note: ''
    };

    el.emptyTitle.textContent = copy.title;
    el.emptyText.textContent = copy.text;
    el.emptyNote.textContent = copy.note;
    el.emptyReload.textContent = kind === 'blocked' ? 'Tentar de novo' : 'Recarregar montagem';
    el.emptyReload.onclick = () => loadSelected();
  }

  function showMain() {
    el.empty.hidden = true;
    el.main.hidden = false;
    el.mvHint.textContent = 'Clique numa fonte para o preview. CUT leva o preview ao program.';
  }

  /* ---------- carga da bancada ---------- */
  function loadSelected() {
    const selected = ALL_PHASES.find((item) => item.id === el.phase.value) || ALL_PHASES[0];
    phase = selected;
    stopProgram({ silent: true });

    const saved = readSave(`onair-bancada-${phase.id}`);
    if (!saved.ok) { showEmpty('blocked'); phaseHeader(); return; }
    if (saved.value == null) { showEmpty('missing'); phaseHeader(); return; }

    const bench = parseBench(saved.value);
    if (!bench) { showEmpty('invalid'); phaseHeader(); return; }
    if (!bench.devices.length) { showEmpty('empty'); phaseHeader(); return; }

    const derived = benchSetup(bench);
    if (!derived.sources.length) { showEmpty('nosources'); phaseHeader(); return; }

    sources = derived.sources;
    setup = { audio: derived.audio, gc: derived.gc, replay: derived.replay, tally: derived.tally };
    commands = commandsFromRundown(phase, sources);
    operation = createOperation({ sources, commands, ...setup });
    logEntries = [{
      cls: 'cue',
      text: `Montagem carregada: ${sources.length} fonte${sources.length === 1 ? '' : 's'}`,
      right: `${sources.filter((s) => s.available).length} disponível${sources.filter((s) => s.available).length === 1 ? '' : 'is'}`
    }];
    if (setup.audio?.channels?.length) {
      logEntries.unshift({
        cls: 'cue',
        text: `Áudio da montagem: ${setup.audio.channels.length} canal${setup.audio.channels.length === 1 ? '' : 'is'}`,
        right: setup.audio.console?.label || ''
      });
    }
    resultShown = false;
    el.result.hidden = true;
    el.gcPanel.hidden = true;
    el.gcName.value = '';
    el.gcRole.value = '';
    showMain();
    phaseHeader();
    renderSources();
    resetCue();
    renderAll();
  }

  function resetCue() {
    const available = sources.filter((s) => s.available).length;
    if (!sources.length) return;
    if (!commands.length) {
      el.cue.innerHTML = available
        ? '<span class="cue-kind">Sem comandos</span><b>O rundown não pede estas fontes</b><small>Esta fase não gerou comandos para a montagem atual.</small>'
        : '<span class="cue-kind">Sem sinal</span><b>Ligue as fontes na bancada</b><small>As fontes existem, mas nenhuma está disponível.</small>';
      return;
    }
    el.cue.innerHTML = `<span class="cue-kind">Roteiro</span><b>${commands.length} comando${commands.length === 1 ? '' : 's'}</b><small>Aperte Iniciar programa quando estiver pronto.</small>`;
    el.cue.classList.remove('alarm');
  }

  /* ---------- placar, log e controles ---------- */
  function renderScore() {
    const result = operationResult(operation);
    el.hits.textContent = result.hits;
    el.errors.textContent = result.errors;
    el.acc.textContent = result.resolved ? `${result.accuracy}%` : '—';
  }

  function pushLog(text, cls = 'cue', right = '') {
    logEntries.unshift({ text, cls, right });
    if (logEntries.length > 60) logEntries.length = 60;
    renderLog();
  }

  function renderLog() {
    if (!logEntries.length) {
      el.log.innerHTML = '<li class="empty">Aguardando o início do programa.</li>';
      return;
    }
    el.log.innerHTML = logEntries.map((entry) =>
      `<li class="${esc(entry.cls)}"><span>${esc(entry.text)}</span><b>${esc(entry.right || '')}</b></li>`
    ).join('');
  }

  function renderControls() {
    const preview = operation && operation.sources.find((s) => s.id === operation.preview);
    const hasPreview = Boolean(preview && preview.available);
    el.cut.disabled = !hasPreview;
    el.take.disabled = !hasPreview;
    el.start.disabled = running || !operation || !operation.commands.length ||
      !operation.sources.some((s) => s.available);
    el.start.textContent = running ? 'No ar' : (resultShown ? 'Operar de novo' : 'Iniciar programa');
    el.stop.hidden = !running;
  }

  function renderAll() {
    renderTiles();
    paintTiles();
    renderMonitors();
    renderScore();
    renderLog();
    renderControls();
    renderTools();
    renderPtz();
    renderGc();
    renderAudio();
    const available = sources.filter((s) => s.available).length;
    el.mvCount.textContent = `${sources.length} fonte${sources.length === 1 ? '' : 's'} · ${available} disponível${available === 1 ? '' : 'is'}`;
    el.benchMeta.textContent = `${sources.length} fonte${sources.length === 1 ? '' : 's'} na montagem`;
    el.mvHint.textContent = available
      ? 'Clique numa fonte para o preview. CUT leva o preview ao program.'
      : 'As fontes existem, mas estão sem sinal. Ligue os equipamentos na bancada do jogo e recarregue.';
  }

  /* ---------- multiview ---------- */
  function renderSources() {
    el.mv.innerHTML = '';
    sources.forEach((source, index) => {
      const tile = document.createElement('button');
      // O nome do equipamento só entra quando ajuda a diferenciar fontes do mesmo tipo.
      const sameKind = new Set(sources.filter((s) => s.kind === source.kind).map((s) => s.deviceName));
      const showDevice = sameKind.size > 1;
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.id = source.id;
      tile.dataset.kind = source.kind;
      if (!source.available) tile.classList.add('off');
      if (source.live) tile.classList.add('live');
      tile.setAttribute('aria-pressed', 'false');
      tile.setAttribute('aria-label', `${source.label} — ${source.deviceName} (${SOURCE_KIND_LABEL[source.kind] || source.kind})${source.available ? '' : ', sem sinal'}`);
      if (!source.available) tile.title = `${source.deviceName} — ${source.reason || 'sem sinal'}`;
      tile.innerHTML = `
        <canvas width="320" height="180" aria-hidden="true"></canvas>
        <span class="tally pgm" aria-hidden="true">PGM</span>
        <span class="tally noar" aria-hidden="true">NO AR</span>
        <span class="tally pvw" aria-hidden="true">PVW</span>
        <span class="tile-top">
          <span class="kind">${esc(SOURCE_KIND_LABEL[source.kind] || source.kind)}</span>
          <span class="sk">${index < 9 ? index + 1 : ''}</span>
        </span>
        ${source.ptz ? '<span class="tile-ptz" aria-hidden="true">PTZ</span>' : ''}
        <span class="tile-label">${esc(source.label)}</span>
        ${showDevice ? `<span class="tile-device">${esc(source.deviceName)}</span>` : ''}
        ${source.available ? '' : '<span class="tile-ns">SEM SINAL</span>'}
      `;
      tile.addEventListener('click', (event) => {
        choosePreview(source.id);
        // Depois de escolher no mouse, o foco vai para o CUT: o Espaço corta sem roubar
        // o comportamento nativo dos botões de carregar/parar.
        if (source.available && event.detail > 0 && !el.cut.disabled) el.cut.focus({ preventScroll: true });
      });
      el.mv.append(tile);
      // O tile já tem a faixa "SEM SINAL" no DOM; o canvas só recebe o sombreado.
      paint(tile.querySelector('canvas'), source, false);
    });
    renderTiles();
  }

  function renderTiles() {
    if (!el.mv) return;
    for (const tile of el.mv.querySelectorAll('.tile')) {
      const id = tile.dataset.id;
      const source = sourceOf(id);
      const isPgm = Boolean(operation && operation.program === id);
      const isPvw = Boolean(operation && operation.preview === id && !isPgm);
      tile.classList.toggle('pgm', isPgm);
      tile.classList.toggle('pvw', isPvw);
      // NO AR só para câmera ativa no programa. Sem central de tally ele é local.
      tile.classList.toggle('onair-camera', Boolean(isPgm && source?.kind === 'camera' && source.available));
      tile.setAttribute('aria-pressed', isPvw ? 'true' : 'false');
    }
  }

  function choosePreview(sourceId) {
    if (!operation) return;
    const source = operation.sources.find((s) => s.id === sourceId);
    if (!source) return;
    if (!source.available) {
      toast(`${source.label}: ${source.reason || 'sem sinal'}`);
      return;
    }
    if (setPreview(operation, sourceId)) {
      renderTiles();
      renderMonitors();
      renderControls();
      renderPtz();
    }
  }

  function sourceOf(id) {
    return operation ? operation.sources.find((s) => s.id === id) || null : null;
  }

  function renderMonitors() {
    const preview = sourceOf(operation?.preview);
    const program = sourceOf(operation?.program);
    paint(el.pvw, preview);
    paint(el.pgm, program);
    el.pvwName.textContent = preview ? preview.label : 'PRETO';
    el.pgmName.textContent = program ? program.label : 'PRETO';
    el.pvwBox.classList.toggle('nosignal', Boolean(preview && !preview.available));
    el.pgmBox.classList.toggle('nosignal', Boolean(program && !program.available));
    el.pgmBox.classList.toggle('live', Boolean(program && program.available));
    el.pvwBox.setAttribute('aria-label', preview ? `Preview: ${preview.label}` : 'Preview: preto');
    el.pgmBox.setAttribute('aria-label', program ? `Program: ${program.label}` : 'Program: preto');
    paintAudioStatus();
    renderGcOverlay();
  }

  // Badge de áudio sobre o programa. Sem caminho de microfone/mesa, o PGM fica "SEM ÁUDIO".
  function paintAudioStatus() {
    if (!el.pgmAudio) return;
    const program = sourceOf(operation?.program);
    const audio = audioStatus(operation);
    el.pgmAudio.hidden = !program;
    el.pgmAudio.textContent = audio.onAir ? `ÁUDIO ${audio.level}%` : 'SEM ÁUDIO';
    el.pgmAudio.classList.toggle('on', Boolean(program && audio.onAir));
    el.pgmAudio.classList.toggle('off', Boolean(program && !audio.onAir));
    el.pgmAudio.title = audio.reason || (audio.onAir ? 'Áudio do programa no ar' : '');
  }

  /* ---------- operação e diretor ---------- */
  function cueDuration(command) {
    const text = `${command.label || ''} ${command.title || ''}`;
    return clamp(7600 + text.length * 18, CUE_MIN_MS, CUE_MAX_MS);
  }

  function clearTimers() {
    if (cueTimer) { clearTimeout(cueTimer); cueTimer = null; }
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
    if (barFrame) { cancelAnimationFrame(barFrame); barFrame = null; }
  }

  function tickBar(now) {
    if (!activeCue) { el.bar.style.width = '0%'; return; }
    const left = Math.max(0, 1 - (now - activeCue.started) / activeCue.duration);
    el.bar.style.width = `${(left * 100).toFixed(1)}%`;
    if (running && activeCue) barFrame = requestAnimationFrame(tickBar);
  }

  function startProgram() {
    if (!operation || !commands.length) return;
    clearTimers();
    clearReplayTimer();
    const keepAudio = operation.audio || setup.audio;
    operation = createOperation({
      sources,
      commands,
      audio: keepAudio,
      gc: setup.gc,
      replay: setup.replay,
      tally: setup.tally
    });
    running = true;
    activeCue = null;
    resultShown = false;
    el.result.hidden = true;
    el.gcPanel.hidden = true;
    logEntries = [];
    el.cue.classList.remove('alarm');
    el.bar.style.width = '0%';
    pushLog('Diretor: vamos ao ar.', 'cue', '00:00');
    renderAll();
    el.cue.innerHTML = '<span class="cue-kind">Diretor</span><b>Preparando o primeiro comando...</b><small>Fique no preview e corte quando ele chamar.</small>';
    nextTimer = setTimeout(startNextCue, READY_MS);
  }

  function startNextCue() {
    if (!running || !operation) return;
    if (operation.index >= operation.commands.length) { finishProgram(); return; }
    const command = currentCommand(operation);
    if (!command) { finishProgram(); return; }
    const source = sourceOf(command.sourceId);

    if (!source || !source.available) {
      activeCue = { command, started: performance.now(), duration: 1200 };
      el.cue.classList.add('alarm');
      el.cue.innerHTML = `<span class="cue-kind">Sem sinal</span><b>${esc(command.label)}</b><small>Essa fonte não está disponível na montagem.</small>`;
      pushLog(`Sem sinal: ${command.label}`, 'warn', command.time);
      cueTimer = setTimeout(resolveCue, 1200);
      return;
    }

    const duration = cueDuration(command);
    activeCue = { command, started: performance.now(), duration };
    el.cue.classList.remove('alarm');
    el.cue.innerHTML = `<span class="cue-kind">Diretor chama</span><b>${esc(command.label)}</b><small>${esc(command.title || 'Corte quando estiver pronto.')}</small>`;
    pushLog(`Diretor: ${command.label}${command.title ? ' · ' + command.title : ''}`, 'cue', command.time);
    cueTimer = setTimeout(resolveCue, duration);
    barFrame = requestAnimationFrame(tickBar);

    // Comando repetido: se a fonte já está no ar, confirma sem exigir um corte redundante.
    if (operation.program === command.sourceId) {
      nextTimer = setTimeout(() => {
        if (running && activeCue && activeCue.command === command) resolveCue();
      }, 700);
    }
  }

  function resolveCue() {
    if (!activeCue || !running || !operation) return;
    const cue = activeCue;
    activeCue = null;
    clearTimers();
    el.bar.style.width = '0%';

    applyCommand(operation);
    const command = operation.commands[operation.index - 1] || cue.command;
    const ok = command.status === 'hit';
    const got = sourceOf(operation.program)?.label || 'PRETO';

    if (ok) {
      el.cue.classList.remove('alarm');
      pushLog(`✓ ${command.label} no ar`, 'ok', command.time);
    } else {
      el.cue.classList.add('alarm');
      pushLog(`✗ Pediu ${command.label}, ficou ${got}`, 'x', command.time);
    }

    renderScore();
    renderTiles();
    renderMonitors();
    renderControls();

    if (operationResult(operation).finished) { finishProgram(); return; }
    nextTimer = setTimeout(startNextCue, AFTER_MS);
  }

  function finishProgram() {
    running = false;
    activeCue = null;
    clearTimers();
    clearReplayTimer();
    el.bar.style.width = '0%';
    el.cue.classList.remove('alarm');
    el.cue.innerHTML = '<span class="cue-kind">Fim</span><b>Programa encerrado</b><small>Confira o resultado da operação.</small>';
    resultShown = true;
    renderResult();
    renderScore();
    renderControls();
    renderTools();
    renderPtz();
    renderGc();
    renderAudio();
  }

  function stopProgram({ silent = false } = {}) {
    const wasRunning = running;
    running = false;
    activeCue = null;
    clearTimers();
    clearReplayTimer();
    el.bar.style.width = '0%';
    el.stop.hidden = true;
    if (!silent && wasRunning) {
      el.cue.classList.remove('alarm');
      el.cue.textContent = 'Programa parado.';
      pushLog('Programa parado.', 'cue', '');
    }
    if (!silent) renderControls();
  }

  function cutNow(mode = 'cut') {
    if (!operation || !cut(operation)) {
      if (operation) toast('Selecione uma fonte disponível no preview.');
      return;
    }
    flash(mode);
    const program = sourceOf(operation.program);
    if (program?.kind === 'replay') {
      pushLog(`Replay no ar: ${program.label}`, 'cue', '');
      scheduleReplayReturn();
    }
    renderTiles();
    renderMonitors();
    renderControls();
    renderTools();
    renderPtz();
    if (running && activeCue) resolveCue();
  }

  // O replay toca uma vez e volta sozinho para o programa que estava no ar.
  function scheduleReplayReturn() {
    clearReplayTimer();
    const playing = operation?.program;
    if (!playing || sourceOf(playing)?.kind !== 'replay') return;
    replayTimer = setTimeout(() => {
      replayTimer = null;
      if (!operation || operation.program !== playing) return;
      const back = operation.replay?.returnTo ? sourceOf(operation.replay.returnTo) : null;
      if (returnFromReplay(operation)) {
        pushLog(`Replay voltou para ${back?.label || 'o programa'}`, 'cue', '');
        renderTiles();
        renderMonitors();
        renderControls();
        renderPtz();
        renderTools();
      }
    }, 3000);
  }

  function clearReplayTimer() {
    if (replayTimer) { clearTimeout(replayTimer); replayTimer = null; }
  }

  function flash(mode) {
    el.pgmBox.classList.remove('cutflash', 'takeflash');
    // Reinicia a animação mesmo em cortes seguidos.
    void el.pgmBox.offsetWidth;
    el.pgmBox.classList.add(mode === 'take' ? 'takeflash' : 'cutflash');
    setTimeout(() => el.pgmBox.classList.remove('cutflash', 'takeflash'), 460);
  }

  function renderResult() {
    const result = operationResult(operation);
    el.result.hidden = false;
    el.resPct.textContent = `${result.accuracy}%`;
    el.resTxt.textContent = resultMessage(result);
    el.resHits.textContent = result.hits;
    el.resErrors.textContent = result.errors;
    el.resTotal.textContent = result.total;
    el.resMissed.textContent = result.missed;
    el.resGc.textContent = result.gcUsed ? 'sim' : 'não';
    el.resReplay.textContent = result.replayUsed ? 'sim' : 'não';
    el.resAudio.textContent = result.audioOnAir ? `${result.audioLevel}%` : 'fora';
    el.resAssembly.textContent = result.assemblyLine;
    el.resTally.textContent = result.tallyMode === 'oficial'
      ? `Tally oficial · ${operation?.tally?.deviceName || 'central de tally ativa'}`
      : 'Tally local · sem central de tally na montagem';
    el.resNote.textContent = `Operação · ${phase.title}. Este placar não altera estrelas, XP, dinheiro nem a carreira.`;
  }

  function resultMessage(result) {
    if (!result.total) return 'Esta fase não tem comandos para avaliar.';
    if (result.accuracy >= 90 && result.errors === 0) return 'Programa limpo. O diretor confiaria a mesa a você.';
    if (result.accuracy >= 80) return 'Bom programa, com poucos tropeços.';
    if (result.accuracy >= 60) return 'Deu para ir ao ar, mas o diretor ficou nervoso.';
    return 'Ainda é treino: refaça a operação com calma.';
  }

  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2600);
  }

  /* ---------- áudio, GC, replay e PTZ (painéis da bancada) ---------- */
  function renderTools() {
    const gc = operation?.gc;
    el.gcBtn.disabled = !gc?.available;
    el.gcBtn.classList.toggle('on', Boolean(gc?.active));
    el.gcBtn.title = gc?.available
      ? 'Abrir o gerador de caracteres'
      : 'Sem gerador de caracteres ativo na montagem';
    if (!gc?.available) el.gcPanel.hidden = true;

    const replay = operation?.replay;
    el.replayBtn.disabled = !replay?.available || !replay?.lastCut;
    el.replayBtn.classList.toggle('on', Boolean(operation && operation.program === 'replay:clip'));
    el.replayBtn.title = !replay?.available
      ? 'Sem servidor de replay ativo na montagem'
      : (!replay?.lastCut ? 'Faça um corte para marcar o clipe' : 'Marcar o último corte como clipe');

    const official = Boolean(operation?.tally?.official);
    el.tallyMode.textContent = official
      ? `Tally oficial · ${operation.tally.deviceName}`
      : 'Tally local · sem central';
    el.tallyMode.className = official ? 'official' : 'local';
    el.tallyNote.textContent = official
      ? 'A central de tally acende o NO AR das câmeras.'
      : 'O NO AR do tile é local; sem central de tally ele não conta como tally oficial.';
  }

  function renderGc() {
    const gc = operation?.gc;
    if (!gc) return;
    if (document.activeElement !== el.gcName) el.gcName.value = gc.name;
    if (document.activeElement !== el.gcRole) el.gcRole.value = gc.role;
    el.gcApply.textContent = gc.active ? 'Tirar do ar' : 'Colocar no ar';
    el.gcApply.disabled = !gc.available;
    el.gcHint.textContent = !gc.available
      ? 'Sem gerador de caracteres ativo: o botão GC fica indisponível.'
      : (gc.active
        ? 'GC no ar como overlay do programa.'
        : 'O GC entra como tarja sobre o programa, sem virar fonte do multiview.');
    renderGcOverlay();
  }

  function renderGcOverlay() {
    const gc = operation?.gc;
    const program = sourceOf(operation?.program);
    const show = Boolean(gc?.active && program);
    el.pgmGcOverlay.hidden = !show;
    if (!show) return;
    const name = gc.name.trim();
    const role = gc.role.trim();
    el.pgmGcName.textContent = name || role || 'GC';
    el.pgmGcRole.textContent = name ? role : '';
  }

  function updateAudioUI() {
    const status = audioStatus(operation);
    el.audioStatus.textContent = status.onAir ? `NO AR · ${status.level}%` : 'SEM ÁUDIO';
    el.audioStatus.classList.toggle('on', status.onAir);
    el.audioStatus.classList.toggle('off', !status.onAir);
    el.audioStatus.title = status.reason || '';
    const audio = operation?.audio;
    const mics = audio?.channels.filter(c => c.kind === 'mic').length || 0;
    const missingSource = audio?.sources?.find(s => !s.available && (s.kind === 'console' || s.kind === 'mic'));
    const missingNote = missingSource ? ` · ${missingSource.label}: ${missingSource.reason || 'sem sinal'}` : '';
    el.audioNote.textContent = (status.reason
      || (audio?.console
        ? `${audio.console.label} · ${audio.console.deviceName} · ${mics} mic${mics === 1 ? '' : 's'} na montagem.`
        : 'A montagem não tem mesa de som ou interface de áudio ativa.')) + missingNote;
    paintAudioStatus();
  }

  function renderAudio() {
    const audio = operation?.audio;
    const channels = audio?.channels || [];
    el.masterFader.disabled = !audio?.console;
    el.masterFader.value = String(audio?.master ?? 80);
    el.masterVal.textContent = String(audio?.master ?? 80);

    if (!channels.length) {
      el.audioChannels.innerHTML = `<p class="audio-empty">${esc(audioStatus(operation).reason || 'Sem canais de áudio na montagem.')}</p>`;
      updateAudioUI();
      return;
    }

    el.audioChannels.innerHTML = channels.map((channel) => `
      <div class="ch ${channel.kind}${channel.mute ? ' mute' : ''}" data-id="${esc(channel.id)}">
        <div class="ch-top"><span>${esc(channel.label)}</span><b>${channel.level}</b></div>
        <div class="ch-controls">
          <input class="ch-fader" type="range" min="0" max="100" step="1" value="${channel.level}" aria-label="Fader de ${esc(channel.label)}">
          <button class="ch-mute${channel.mute ? ' on' : ''}" type="button" aria-pressed="${channel.mute ? 'true' : 'false'}">MUTE</button>
        </div>
      </div>
    `).join('');

    for (const row of el.audioChannels.querySelectorAll('.ch')) {
      const id = row.dataset.id;
      const fader = row.querySelector('.ch-fader');
      const value = row.querySelector('.ch-top b');
      const mute = row.querySelector('.ch-mute');
      fader.addEventListener('input', () => {
        setFader(operation, id, Number(fader.value));
        value.textContent = fader.value;
        updateAudioUI();
      });
      mute.addEventListener('click', () => {
        toggleMute(operation, id);
        renderAudio();
      });
    }
    updateAudioUI();
  }

  function ptzSource() {
    if (!operation) return null;
    const candidates = [sourceOf(operation.preview), sourceOf(operation.program)];
    return candidates.find(s => s?.ptz && s.available)
      || operation.sources.find(s => s.ptz && s.available)
      || null;
  }

  function syncPtzOutputs(view) {
    el.ptzPanVal.textContent = String(view.pan);
    el.ptzTiltVal.textContent = String(view.tilt);
    el.ptzZoomVal.textContent = `${Number(view.zoom).toFixed(1)}x`;
  }

  function renderPtz() {
    const target = ptzSource();
    el.ptzPanel.hidden = !target;
    if (!target) return;
    el.ptzPanel.dataset.source = target.id;
    el.ptzTarget.textContent = target.label;
    const view = ptzFor(operation, target.id);
    el.ptzPan.value = String(view.pan);
    el.ptzTilt.value = String(view.tilt);
    el.ptzZoom.value = String(view.zoom);
    syncPtzOutputs(view);
  }

  function applyPtz() {
    if (!operation) return;
    const id = el.ptzPanel.dataset.source;
    if (!id) return;
    setPtz(operation, id, {
      pan: Number(el.ptzPan.value),
      tilt: Number(el.ptzTilt.value),
      zoom: Number(el.ptzZoom.value)
    });
    const view = ptzFor(operation, id);
    syncPtzOutputs(view);
    paintTiles();
    renderMonitors();
  }

  function paintTiles() {
    for (const tile of el.mv.querySelectorAll('.tile')) {
      const source = sourceOf(tile.dataset.id);
      if (source) paint(tile.querySelector('canvas'), source, false);
    }
  }

  /* ---------- pintura dos monitores (canvas, sem dependências) ---------- */
  const hash = (text) => {
    let value = 2166136261;
    for (let i = 0; i < String(text).length; i += 1) {
      value ^= String(text).charCodeAt(i);
      value = Math.imul(value, 16777619);
    }
    return Math.abs(value);
  };

  function paint(canvas, source, showText = true) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!source) {
      drawBlack(ctx, w, h);
      return;
    }
    const seed = hash(source.id);
    if (source.kind === 'camera') drawCamera(ctx, w, h, seed, ptzFor(operation, source.id));
    else if (source.kind === 'slides') drawSlides(ctx, w, h, seed);
    else if (source.kind === 'playback') drawPlayback(ctx, w, h, seed);
    else if (source.kind === 'graphics') drawGraphics(ctx, w, h, seed);
    else if (source.kind === 'replay') drawReplay(ctx, w, h, seed);
    else drawBlack(ctx, w, h);

    if (!source.available) {
      ctx.fillStyle = 'rgba(6, 8, 11, .68)';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = 'rgba(236, 59, 50, .75)';
      ctx.lineWidth = Math.max(2, h * 0.012);
      for (let x = -h; x < w + h; x += h * 0.34) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h * 0.5, h);
        ctx.stroke();
      }
      ctx.restore();
      if (showText) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ec3b32';
        ctx.font = `700 ${Math.round(h * 0.12)}px "Barlow Condensed", sans-serif`;
        ctx.fillText('SEM SINAL', w / 2, h * 0.51);
        ctx.fillStyle = '#f2c9c6';
        ctx.font = `500 ${Math.round(h * 0.052)}px Barlow, sans-serif`;
        ctx.fillText(source.reason || 'Sem energia ou conexão', w / 2, h * 0.60);
      }
    }
  }

  function drawBlack(ctx, w, h) {
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.035)';
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(233,236,241,.32)';
    ctx.font = `700 ${Math.round(h * 0.1)}px "Barlow Condensed", sans-serif`;
    ctx.fillText('PRETO', w / 2, h * 0.54);
  }

  function drawCamera(ctx, w, h, seed, view = { pan: 0, tilt: 0, zoom: 1 }) {
    // Enquadramento PTZ: pan/tilt deslocam e zoom aproxima o desenho da câmera.
    const zoom = clamp(Number(view.zoom) || 1, 1, 8);
    const pan = clamp(Number(view.pan) || 0, -100, 100);
    const tilt = clamp(Number(view.tilt) || 0, -100, 100);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.translate(w / 2 + pan * w * 0.0018, h / 2 + tilt * h * 0.0018);
    ctx.scale(zoom, zoom);
    ctx.translate(-w / 2, -h / 2);
    const hue = 205 + (seed % 34);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, `hsl(${hue} 42% 20%)`);
    sky.addColorStop(0.65, `hsl(${hue + 6} 38% 10%)`);
    sky.addColorStop(1, '#07090d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Painéis de fundo e refletores.
    ctx.fillStyle = 'rgba(255,255,255,.045)';
    for (let i = 0; i < 5; i += 1) {
      const panelX = w * (0.05 + i * 0.2);
      ctx.fillRect(panelX, h * 0.1, w * 0.14, h * 0.48);
    }
    ctx.fillStyle = 'rgba(255, 178, 30, .1)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(w * (0.2 + i * 0.3), h * 0.08, h * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Palco.
    ctx.fillStyle = 'rgba(255,255,255,.055)';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.fillRect(0, h * 0.72, w, h * 0.035);

    // Pessoas.
    const people = 1 + (seed % 2);
    for (let i = 0; i < people; i += 1) {
      const x = w * (people === 1 ? 0.5 : 0.37 + i * 0.26);
      const body = h * (0.34 + ((seed >> (i + 1)) % 12) * 0.006);
      const head = body * 0.22;
      ctx.fillStyle = i === 0 ? '#24384a' : '#3a2e46';
      ctx.beginPath();
      ctx.roundRect(x - body * 0.22, h * 0.73 - body, body * 0.44, body, body * 0.12);
      ctx.fill();
      ctx.fillStyle = i === 0 ? '#dca27a' : '#c48b64';
      ctx.beginPath();
      ctx.arc(x, h * 0.73 - body - head * 0.1, head, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#20140f';
      ctx.beginPath();
      ctx.arc(x, h * 0.73 - body - head * 0.18, head * 1.03, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
    }

    // Plateia.
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.fillRect(0, h * 0.83, w, h * 0.17);
    for (let i = 0; i < 14; i += 1) {
      const x = (i + 0.5) * (w / 14);
      const y = h * (0.86 + (i % 3) * 0.035);
      ctx.fillStyle = i % 2 ? '#161a20' : '#101317';
      ctx.beginPath();
      ctx.arc(x, y, h * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moldura de câmera e número do plano.
    ctx.strokeStyle = 'rgba(255,255,255,.14)';
    ctx.lineWidth = Math.max(1, h * 0.005);
    ctx.strokeRect(w * 0.035, h * 0.05, w * 0.93, h * 0.9);
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.font = `600 ${Math.round(h * 0.045)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('REC', w * 0.06, h * 0.1);
    ctx.fillStyle = '#ec3b32';
    ctx.beginPath();
    ctx.arc(w * 0.052, h * 0.085, h * 0.012, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSlides(ctx, w, h, seed) {
    ctx.fillStyle = '#f3efe5';
    ctx.fillRect(0, 0, w, h);
    const titles = ['Agenda do evento', 'Bem-vindo', 'Próximos passos', 'O que vem por aí'];
    const title = titles[seed % titles.length];
    ctx.fillStyle = '#ffb21e';
    ctx.fillRect(0, 0, w, h * 0.045);
    ctx.fillStyle = '#13212e';
    ctx.font = `700 ${Math.round(h * 0.1)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(title, w * 0.09, h * 0.26);
    ctx.fillStyle = '#7d8790';
    ctx.font = `500 ${Math.round(h * 0.044)}px Barlow, sans-serif`;
    ctx.fillText('APRESENTAÇÃO · EVENTO AO VIVO', w * 0.09, h * 0.36);

    const lines = ['Abertura e boas-vindas', 'Conteúdo principal', 'Perguntas e encerramento'];
    lines.forEach((line, i) => {
      const y = h * (0.52 + i * 0.13);
      ctx.fillStyle = i === 1 ? '#ffb21e' : '#164863';
      ctx.fillRect(w * 0.09, y - h * 0.022, h * 0.032, h * 0.032);
      ctx.fillStyle = '#26323b';
      ctx.font = `500 ${Math.round(h * 0.052)}px Barlow, sans-serif`;
      ctx.fillText(line, w * 0.15, y);
    });

    ctx.fillStyle = '#d8d2c5';
    ctx.fillRect(w * 0.09, h * 0.9, w * 0.82, h * 0.004);
    ctx.fillStyle = '#8b949b';
    ctx.font = `500 ${Math.round(h * 0.034)}px Barlow, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('SLIDE 01', w * 0.91, h * 0.86);
  }

  function drawPlayback(ctx, w, h, seed) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0b2740');
    g.addColorStop(1, '#071018');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Faixa de filme.
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    ctx.fillRect(0, h * 0.08, w, h * 0.035);
    ctx.fillRect(0, h * 0.885, w, h * 0.035);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    for (let x = w * 0.02; x < w * 0.98; x += w * 0.045) {
      ctx.fillRect(x, h * 0.085, w * 0.014, h * 0.024);
      ctx.fillRect(x, h * 0.891, w * 0.014, h * 0.024);
    }

    // Play.
    ctx.fillStyle = 'rgba(255,178,30,.92)';
    ctx.beginPath();
    ctx.moveTo(w * 0.455, h * 0.38);
    ctx.lineTo(w * 0.455, h * 0.62);
    ctx.lineTo(w * 0.59, h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    ctx.lineWidth = Math.max(1.5, h * 0.006);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, h * 0.19, 0, Math.PI * 2);
    ctx.stroke();

    const labels = ['VINHETA', 'VÍDEO INSTITUCIONAL', 'CARTELA', 'MATÉRIA'];
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9ecf1';
    ctx.font = `700 ${Math.round(h * 0.07)}px "Barlow Condensed", sans-serif`;
    ctx.fillText(labels[seed % labels.length], w * 0.5, h * 0.79);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.font = `500 ${Math.round(h * 0.04)}px Barlow, sans-serif`;
    ctx.fillText('PLAYBACK', w * 0.5, h * 0.86);

    // Barra de progresso.
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.fillRect(w * 0.18, h * 0.83, w * 0.64, h * 0.012);
    ctx.fillStyle = '#ffb21e';
    ctx.fillRect(w * 0.18, h * 0.83, w * (0.24 + (seed % 45) / 100), h * 0.012);
  }

  function drawGraphics(ctx, w, h, seed) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#132a3a');
    g.addColorStop(1, '#070d12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.04)';
    for (let i = 0; i < 8; i += 1) {
      ctx.fillRect(w * (0.06 + i * 0.12), h * 0.1, w * 0.05, h * 0.52);
    }
    ctx.fillStyle = 'rgba(255,178,30,.16)';
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.24, h * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Tarja (lower third).
    ctx.fillStyle = 'rgba(7,12,17,.92)';
    ctx.fillRect(w * 0.07, h * 0.62, w * 0.7, h * 0.22);
    ctx.fillStyle = '#ffb21e';
    ctx.fillRect(w * 0.07, h * 0.62, w * 0.012, h * 0.22);
    const names = ['Marina Costa', 'Paulo Reis', 'Ana Lima', 'Rafael Souza'];
    const roles = ['APRESENTADORA', 'CONVIDADO', 'REPÓRTER', 'COMENTARISTA'];
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(h * 0.085)}px "Barlow Condensed", sans-serif`;
    ctx.fillText(names[seed % names.length].toUpperCase(), w * 0.1, h * 0.715);
    ctx.fillStyle = '#9fc4e8';
    ctx.font = `500 ${Math.round(h * 0.042)}px Barlow, sans-serif`;
    ctx.fillText(roles[seed % roles.length], w * 0.1, h * 0.775);

    ctx.fillStyle = 'rgba(255,178,30,.92)';
    ctx.fillRect(w * 0.84, h * 0.08, w * 0.09, h * 0.09);
    ctx.fillStyle = '#231700';
    ctx.font = `700 ${Math.round(h * 0.05)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('GC', w * 0.885, h * 0.145);
  }

  function drawReplay(ctx, w, h, seed) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0f4d2f');
    g.addColorStop(1, '#082617');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.38)';
    ctx.lineWidth = Math.max(1, h * 0.005);
    ctx.strokeRect(w * 0.06, h * 0.12, w * 0.88, h * 0.76);
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.12);
    ctx.lineTo(w * 0.5, h * 0.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, h * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    for (let i = 0; i < 7; i += 1) {
      ctx.fillRect(w * (0.1 + i * 0.12), h * (0.18 + (i % 2) * 0.08), w * 0.035, h * 0.03);
    }
    ctx.fillStyle = '#ec3b32';
    ctx.fillRect(w * 0.07, h * 0.07, w * 0.22, h * 0.1);
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${Math.round(h * 0.055)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('REPLAY', w * 0.18, h * 0.14);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.font = `500 ${Math.round(h * 0.04)}px Barlow, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('SLOW MOTION', w * 0.07, h * 0.93);
  }

  /* ---------- eventos ---------- */
  el.phase.addEventListener('change', () => loadSelected());
  el.load.addEventListener('click', () => loadSelected());
  el.start.addEventListener('click', startProgram);
  el.stop.addEventListener('click', () => stopProgram());
  el.cut.addEventListener('click', () => cutNow('cut'));
  el.take.addEventListener('click', () => cutNow('take'));
  el.resAgain.addEventListener('click', startProgram);

  el.gcBtn.addEventListener('click', () => {
    if (!operation?.gc?.available) return;
    el.gcPanel.hidden = !el.gcPanel.hidden;
    if (!el.gcPanel.hidden) el.gcName.focus();
  });
  el.gcClose.addEventListener('click', () => { el.gcPanel.hidden = true; });
  el.gcApply.addEventListener('click', () => {
    if (!operation?.gc?.available) return;
    setGc(operation, { name: el.gcName.value, role: el.gcRole.value });
    if (!toggleGc(operation, !operation.gc.active)) {
      toast('Preencha o nome ou a função para colocar o GC no ar.');
      return;
    }
    toast(operation.gc.active
      ? `GC no ar: ${operation.gc.name || operation.gc.role}`
      : 'GC fora do ar.');
    renderGc();
    renderTools();
    renderMonitors();
  });
  const inputGc = () => {
    if (!operation?.gc?.available) return;
    setGc(operation, { name: el.gcName.value, role: el.gcRole.value });
    renderGcOverlay();
  };
  el.gcName.addEventListener('input', inputGc);
  el.gcRole.addEventListener('input', inputGc);

  el.replayBtn.addEventListener('click', () => {
    if (!operation?.replay?.available) return;
    if (!markReplay(operation)) {
      toast(operation.replay.lastCut
        ? 'O último corte não tem uma fonte disponível para o clipe.'
        : 'Faça um corte primeiro para marcar o clipe.');
      return;
    }
    toast(`Clipe marcado: ${operation.replay.clip?.label || 'Replay'}`);
    renderTiles();
    renderMonitors();
    renderControls();
    renderTools();
    renderPtz();
  });

  el.masterFader.addEventListener('input', () => {
    if (!operation) return;
    setMaster(operation, Number(el.masterFader.value));
    el.masterVal.textContent = el.masterFader.value;
    updateAudioUI();
  });

  [el.ptzPan, el.ptzTilt, el.ptzZoom].forEach((control) => {
    control.addEventListener('input', applyPtz);
  });
  el.ptzReset.addEventListener('click', () => {
    if (!operation) return;
    const id = el.ptzPanel.dataset.source;
    if (!id) return;
    setPtz(operation, id, { pan: 0, tilt: 0, zoom: 1 });
    renderPtz();
    paintTiles();
    renderMonitors();
  });

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (event.key === 'Escape' && running) { stopProgram(); return; }
    const tag = event.target?.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'A') return;
    // 1–9 escolhem a fonte mesmo com um botão focado; Espaço/Enter seguem o comportamento
    // nativo dos botões (o CUT recebe o foco depois de clicar numa fonte).
    if (/^[1-9]$/.test(event.key) && operation) {
      const source = operation.sources[Number(event.key) - 1];
      if (source) choosePreview(source.id);
      return;
    }
    if (tag === 'BUTTON') return;
    if (event.code === 'Space') {
      event.preventDefault();
      cutNow('cut');
    } else if (event.key === 'Enter') {
      event.preventDefault();
      cutNow('take');
    }
  });

  populatePhases();
  loadSelected();
}
