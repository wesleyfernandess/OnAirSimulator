// Sandbox (UI): entrada, explicação e saída do modo de montagem livre.
// A bancada e o diagnóstico ficam em src/data/sandbox.js; aqui só há a tela.
import { SANDBOX } from '../data/sandbox.js';
import { icon } from './icons.js';

export function openSandbox({ active = false, onStart = null, onExit = null } = {}) {
  const modal = document.getElementById('sandbox');
  const body = document.getElementById('sandboxBody');
  if (!modal || !body) return;
  body.innerHTML = `<div class="ac-head">
      <div><p class="cl">Modo livre</p><h2 id="sT">${SANDBOX.title}</h2></div>
      <button class="btn" id="sClose" type="button">Fechar</button>
    </div>
    <p class="small muted ac-note">Monte com o catálogo inteiro, sem briefing, verba ou meta. A bancada do sandbox tem tomada e internet do local; o resto é com você.</p>
    <ul class="ac-steps">
      <li>Teste caminhos e equipamentos sem medo de estragar a campanha.</li>
      <li>O diagnóstico mostra o que está ligado e se algum sinal chegou na internet.</li>
      <li><b>Nada aqui gera XP, dinheiro, estrelas ou cartas.</b> Sua carreira fica exatamente como estava.</li>
    </ul>
    ${active ? '<p class="ac-note"><b>Você está no Sandbox.</b> Pode continuar montando ou voltar para a fase da campanha.</p>' : ''}
    <div class="acts ac-foot">
      ${active
        ? '<button class="btn" id="sContinue" type="button">Continuar montando</button><button class="btn go" id="sExit" type="button">Sair para a campanha</button>'
        : `<button class="btn go" id="sStart" type="button">${icon('sandbox', 18)}Entrar no Sandbox</button><button class="btn" id="sClose2" type="button">Voltar para a bancada</button>`}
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
