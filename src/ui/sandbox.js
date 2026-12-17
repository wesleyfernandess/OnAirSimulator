// Sandbox (UI): entrada, explicação e saída do modo de montagem livre.
// A bancada e o diagnóstico ficam em src/data/sandbox.js; aqui só há a tela.
import { icon } from './icons.js';
import { t } from '../i18n/i18n.js';

export function openSandbox({ active = false, onStart = null, onExit = null } = {}) {
  const modal = document.getElementById('sandbox');
  const body = document.getElementById('sandboxBody');
  if (!modal || !body) return;
  body.innerHTML = `<div class="ac-head">
      <div><p class="cl">${t('sandbox.title')}</p><h2 id="sT">${t('sandbox.title')}</h2></div>
      <button class="btn" id="sClose" type="button">${t('sandbox.close')}</button>
    </div>
    <p class="small muted ac-note">${t('sandbox.note')}</p>
    <ul class="ac-steps">
      <li>${t('sandbox.step1')}</li>
      <li>${t('sandbox.step2')}</li>
      <li><b>${t('sandbox.step3')}</b></li>
    </ul>
    ${active ? `<p class="ac-note"><b>${t('sandbox.active')}</b></p>` : ''}
    <div class="acts ac-foot">
      ${active
        ? `<button class="btn" id="sContinue" type="button">${t('sandbox.continue')}</button><button class="btn go" id="sExit" type="button">${t('sandbox.exit')}</button>`
        : `<button class="btn go" id="sStart" type="button">${icon('sandbox', 18)} ${t('sandbox.start')}</button><button class="btn" id="sClose2" type="button">${t('sandbox.back')}</button>`}
    </div>`;
  const close = () => closeSandbox();
  document.getElementById('sClose').onclick = close;
  if (document.getElementById('sClose2')) document.getElementById('sClose2').onclick = close;
  if (document.getElementById('sContinue')) document.getElementById('sContinue').onclick = close;
  if (document.getElementById('sStart')) document.getElementById('sStart').onclick = () => { close(); onStart?.(); };
  if (document.getElementById('sExit')) document.getElementById('sExit').onclick = () => { close(); onExit?.(); };
  // Clique no fundo fecha; atribuição direta evita empilhar ouvintes a cada abertura.
  modal.onclick = (ev) => { if (ev.target === modal) close(); };
  modal.scrollTop = 0;
  modal.classList.add('show');
  body.querySelector('#sStart, #sContinue, #sExit')?.focus({ preventScroll: true });
}

export function closeSandbox() {
  const modal = document.getElementById('sandbox');
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  document.getElementById('bSandbox')?.focus();
}

export const sandboxOpen = () => !!document.getElementById('sandbox')?.classList.contains('show');

// Escape fecha e Tab fica preso na janela (o app também escuta Escape: por isso capture + stop).
function onKeydown(e) {
  const modal = document.getElementById('sandbox');
  if (!modal || !modal.classList.contains('show')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSandbox(); return; }
  if (e.key !== 'Tab') return;
  const list = [...modal.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!list.length) { e.preventDefault(); return; }
  const first = list[0], last = list[list.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
document.addEventListener('keydown', onKeydown, true);
