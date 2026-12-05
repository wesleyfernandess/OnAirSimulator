// Sandbox: bancada livre para experimentar o catálogo inteiro, sem briefing, verba ou fase.
// Usa as mesmas funções puras do motor (computeActive/onAir) e nunca altera a carreira:
// não há estrelas, XP, dinheiro, cartas nem gravação em onair-carreira-v1.
// O modo é só uma bancada: quem decide o que montar é o jogador.
import { computeActive, onAir } from '../engine/graph.js';

// Local padrão do sandbox: a mesma tomada e o mesmo ponto de internet fixos do jogo.
// Os fixos do local ficam na bancada como nas fases; o resto é livre.
export const SANDBOX = {
  id: 'sandbox',
  title: 'Sandbox',
  venue: ['local-tomada', 'local-internet'],
  noCareer: true
};

// Bancada inicial do sandbox: os fixos do local em grade. Cópia nova a cada entrada,
// para a bancada salva nunca compartilhar objetos com esta definição.
export function freshSandboxState(cat, venue = SANDBOX.venue) {
  const types = venue.filter((t) => cat[t]);
  const devices = types.map((type, i) => ({
    uid: `${type}#${i + 1}`,
    type,
    x: 24 + (i % 2) * 250,
    y: 24 + Math.floor(i / 2) * 220
  }));
  return {
    seq: devices.length,
    mistakes: 0,
    mistakeLog: [],
    cables: [],
    devices
  };
}

// Diagnóstico da montagem livre. Não é uma fase: não existe requisito obrigatório nem verba.
// Devolve o mesmo formato de evaluate() para a bancada reaproveitar checklist e render:
//   1. Equipamentos ligados: todo equipamento na bancada está ativo (energia/pilha/lente).
//   2. Sinal na internet: alguma fonte ativa tem caminho de sinal até o ponto de internet.
export function evaluateSandbox(cat, state) {
  const active = computeActive(cat, state);
  const air = onAir(cat, state, active);
  const off = state.devices.filter((d) => !active.get(d.uid));
  const total = state.devices.length;
  const powered = off.length === 0;
  // O ponto de internet entra no conjunto `air`; as fontes são os outros equipamentos no ar.
  const nets = new Set(state.devices.filter((d) => cat[d.type]?.roles.includes('internet')).map((d) => d.uid));
  const sources = [...air].filter((uid) => !nets.has(uid)).length;
  const signal = sources > 0;
  const reqs = [
    {
      id: 'ligados',
      label: 'Equipamentos ligados',
      hint: 'Ligue a energia, a pilha ou a lente de cada equipamento. Um aparelho sem a entrada obrigatória fica apagado.',
      detail: `${total - off.length}/${total}`,
      ok: powered
    },
    {
      id: 'sinal',
      label: 'Sinal na internet',
      hint: 'Leve o sinal de uma fonte (câmera, microfone, computador) até o ponto de internet do local.',
      detail: signal ? `${sources} ${sources === 1 ? 'fonte' : 'fontes'}` : 'sem sinal',
      ok: signal
    }
  ];
  return { reqs, allOk: reqs.every((r) => r.ok), active, air };
}
