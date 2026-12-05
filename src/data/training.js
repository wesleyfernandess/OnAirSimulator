// P6 — treinamento personalizado por perfil de operação.
// Catálogos e procedimentos são locais, declarativos e gratuitos: nenhuma chamada
// de rede, nenhum serviço pago, nenhuma cobrança e nenhum crédito. Reaproveita o
// catálogo canônico (src/data/equipment.js) e o schema de cenários (P6).

import { CATALOG } from './equipment.js';
import { ROLES } from './roles.js';
import { fromBriefing } from './scenario-schema.js';

const CORE = [
  'local-tomada', 'local-internet', 'regua', 'monitor', 'pc', 'notebook',
  'cam-fixa', 'cap-sdi', 'conv-hdmi-sdi', 'switcher', 'mic-fio', 'mic-amb',
  'interface', 'tripe', 'operador',
];
const AUDIO = ['mic-sf', 'mic-rx', 'pilhas', 'mesa-som', 'amp-fone', 'fone', 'tripe-mic', 'mic-amb'];
const VIDEO = ['cam-mirrorless', 'lente', 'cam-ptz', 'cap-hdmi', 'cap-usb', 'conv-sdi-hdmi', 'dist-hdmi', 'tv-retorno'];
const STREAM = ['pc-encoder', 'modem-4g', 'switch-rede', 'roteador', 'nobreak', 'gerador'];
const unique = (list) => [...new Set(list)];

// Cada template define: público, catálogo permitido, procedimentos próprios,
// competências avaliadas e fases de origem (usadas só como molde declarativo).
export const TRAINING_TEMPLATES = Object.freeze([
  {
    id: 'produtora',
    name: 'Produtora',
    audience: 'Produtora que entrega transmissões para clientes',
    description: 'Do briefing ao cachê: orçamento, equipe, montagem, ensaio e entrega.',
    catalog: unique([...CORE, ...AUDIO, ...VIDEO, ...STREAM, 'cinegrafista']),
    competencies: ['camera', 'mixer', 'mic', 'internet', 'operator', 'budget'],
    procedures: [
      { id: 'prod-brief', title: 'Briefing do cliente', steps: ['Confirmar data, local e duração.', 'Listar fontes de vídeo e áudio.', 'Definir verba e critérios de aceite.'] },
      { id: 'prod-cotacao', title: 'Cotação e equipe', steps: ['Selecionar equipamentos do catálogo do template.', 'Somar diárias, cabos e equipe.', 'Verificar folga contra a verba.'] },
      { id: 'prod-montagem', title: 'Montagem e ensaio', steps: ['Ligar energia antes do sinal.', 'Levar cada fonte até a internet.', 'Rodar o teste de transmissão e corrigir o diagnóstico.'] },
      { id: 'prod-entrega', title: 'Entrega', steps: ['Registrar custo final e estrelas.', 'Anotar imprevistos para o próximo evento.'] },
    ],
    scenarioIds: ['f1-forum', 'f11-formatura', 'f16-congresso'],
  },
  {
    id: 'unidade-movel',
    name: 'Unidade móvel',
    audience: 'Equipe que transmite fora do estúdio',
    description: 'Energia, redes e redundância em locais sem estrutura.',
    catalog: unique([...CORE, ...STREAM, 'cam-ptz', 'mic-sf', 'mic-rx', 'pilhas', 'mesa-som', 'fone']),
    competencies: ['camera', 'encoder', 'internet', 'mic', 'operator'],
    procedures: [
      { id: 'um-visit', title: 'Visita técnica', steps: ['Mapear tomadas e pontos de rede.', 'Medir distância das câmeras até a house mix.', 'Escolher SDI ou fibra para cabos longos.'] },
      { id: 'um-energy', title: 'Energia e backup', steps: ['Distribuir tomadas com régua sem corrente em cascata.', 'Ligar nobreak ou gerador quando houver.', 'Conferir consumo declarado das fontes.'] },
      { id: 'um-redundancia', title: 'Redundância', steps: ['Prever modem 4G como segundo caminho.', 'Separar encoder de corte quando possível.', 'Testar queda do caminho principal.'] },
      { id: 'um-checkin', title: 'Check-in de campo', steps: ['Checar câmeras, microfones e retorno.', 'Rodar o teste de transmissão antes do ao vivo.'] },
    ],
    scenarioIds: ['f5-show', 'f19-futebol', 'f20-kart'],
  },
  {
    id: 'estudio',
    name: 'Estúdio',
    audience: 'Estúdio pequeno de podcast, entrevista ou aula',
    description: 'Poucos metros de cabo, muita atenção ao retorno e ao áudio.',
    catalog: unique([...CORE, ...AUDIO, 'cap-usb', 'dist-hdmi']),
    competencies: ['camera', 'mic', 'headphone', 'mixer', 'slides'],
    procedures: [
      { id: 'est-mesa', title: 'Posicionamento', steps: ['Uma câmera por plano e um microfone por pessoa.', 'Colocar os participantes a poucos metros da house mix.', 'Usar HDMI curto quando a distância permitir.'] },
      { id: 'est-audio', title: 'Áudio e retorno', steps: ['Levar os microfones para a mesa de som.', 'Mandar a saída PGM para o corte.', 'Distribuir a auxiliar pelo amplificador de fones.'] },
      { id: 'est-live', title: 'Live e gravação', steps: ['Conferir o multiview do operador.', 'Testar a transmissão com todos os participantes falando.'] },
    ],
    scenarioIds: ['f2-podcast', 'f15-podcast-4', 'f7-webinar'],
  },
  {
    id: 'emissora',
    name: 'Emissora',
    audience: 'Telejornal e programa de televisão',
    description: 'SDI, encoder separado, GC e caminhos com redundância.',
    catalog: unique([...CORE, ...VIDEO, ...STREAM, 'cinegrafista', 'modem-4g']),
    competencies: ['camera', 'mixer', 'encoder', 'graphics', 'playback', 'internet'],
    procedures: [
      { id: 'emi-sinal', title: 'Cadeia de sinal', steps: ['Câmeras em SDI até a placa de captura.', 'Conferir genlock e sincronismo quando existirem.', 'Levar o programa ao encoder antes da internet.'] },
      { id: 'emi-gc', title: 'GC e Vinhetas', steps: ['Conferir a fonte de caracteres no corte.', 'Testar vinhetas e replay no ensaio.', 'Repetir o caminho no telão de retorno.'] },
      { id: 'emi-ao-vivo', title: 'Ao vivo', steps: ['Operar corte com o multiview.', 'Monitorar o encoder e a rede.', 'Registrar falhas para o plantão seguinte.'] },
    ],
    scenarioIds: ['f8-camara', 'f9-telejornal', 'f4-culto-completo'],
  },
  {
    id: 'escola',
    name: 'Escola',
    audience: 'Professores e alunos de ensino técnico',
    description: 'Aula prática com equipamentos poucos, baratos e reutilizáveis.',
    catalog: unique([...CORE, 'conv-sdi-hdmi', 'cap-usb', 'tv-retorno', 'tripe-mic']),
    competencies: ['camera', 'mic', 'slides', 'monitor', 'internet'],
    procedures: [
      { id: 'esc-intro', title: 'Conceitos', steps: ['Explicar saída, entrada e tipo de cabo.', 'Mostrar energia versus sinal de programa.', 'Ler o briefing antes de montar.'] },
      { id: 'esc-pratica', title: 'Prática guiada', steps: ['Montar câmera, slides e microfone.', 'Usar o diagnóstico para achar o problema.', 'Refazer a montagem sem copiar a referência.'] },
      { id: 'esc-avaliacao', title: 'Avaliação', steps: ['Exigir todos os requisitos do cenário.', 'Registrar competências por aluno.', 'Repetir até o teste passar.'] },
    ],
    scenarioIds: ['f0-02-energia', 'f0-06-captura', 'f7-webinar'],
  },
  {
    id: 'igreja',
    name: 'Igreja',
    audience: 'Equipe de mídia e som da congregação',
    description: 'Culto com banda, mesa do PA, telão e retorno para o palco.',
    catalog: unique([...CORE, ...AUDIO, 'dist-hdmi', 'tv-retorno', 'local-mesa-pa', 'local-telao']),
    competencies: ['mic', 'pa-feed', 'projection', 'screen', 'internet'],
    procedures: [
      { id: 'igr-pa', title: ' Som do local', steps: ['Pedir uma saída auxiliar da mesa do PA.', 'Acrescentar microfone ambiente da congregação.', 'Não microfone a banda duas vezes.'] },
      { id: 'igr-imagem', title: 'Imagem e telão', steps: ['Levar o programa para o telão do templo.', 'Conferir o que cada TV de retorno mostra.', 'Enviar as letras da projeção também para a live.'] },
      { id: 'igr-culto', title: 'Culto', steps: ['Testar antes do louvor.', 'Acompanhar o teste de transmissão.', 'Anotar avisos para o próximo domingo.'] },
    ],
    scenarioIds: ['f3-culto', 'f4-culto-completo', 'f10-debate'],
  },
  {
    id: 'centro-eventos',
    name: 'Centro de eventos',
    audience: 'Centro de convenções e casas de show',
    description: 'Múltiplos ambientes, projeção e montagem rápida com planejamento.',
    catalog: unique([...CORE, ...AUDIO, ...VIDEO, ...STREAM, 'cinegrafista']),
    competencies: ['camera', 'audio-mixer', 'projection', 'mixer', 'internet', 'operator'],
    procedures: [
      { id: 'ce-planta', title: 'Planta e fluxo', steps: ['Dividir house mix, palco e plateia em zonas.', 'Definir por onde passam vídeo, áudio e energia.', 'Reservar caminhos alternativos para cabos longos.'] },
      { id: 'ce-montagem', title: 'Montagem por zona', steps: ['Instalar os equipamentos fixos do local primeiro.', 'Ligar as fontes de cada zona ao corte.', 'Conferir telões e retornos antes da abertura.'] },
      { id: 'ce-evento', title: 'Operação do evento', steps: ['Rodar o teste de transmissão com plateia.', 'Registrar falhas e resolução no relatório.', 'Desmontar e conferir o inventário local.'] },
    ],
    scenarioIds: ['f6-futsal', 'f11-formatura', 'f16-congresso', 'f12-leilao'],
  },
]);

export const TRAINING_VERSION = 1;

export function getTrainingTemplate(id) {
  return TRAINING_TEMPLATES.find((t) => t.id === id) || null;
}

export function validateTrainingTemplate(template) {
  const errors = [];
  if (!template || typeof template !== 'object') return { ok: false, errors: ['template: objeto obrigatório.'] };
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(String(template.id ?? ''))) errors.push('id: inválido.');
  if (!Array.isArray(template.catalog) || template.catalog.length < 3) errors.push('catalog: catálogo próprio obrigatório.');
  else template.catalog.forEach((type, i) => { if (!CATALOG[type]) errors.push(`catalog[${i}]: ${String(type)} não existe.`); });
  if (!Array.isArray(template.procedures) || template.procedures.length < 1) errors.push('procedures: pelo menos um procedimento.');
  else template.procedures.forEach((p, i) => {
    if (!p?.id || !p?.title || !Array.isArray(p.steps) || p.steps.length < 1) errors.push(`procedures[${i}]: id, título e passos obrigatórios.`);
  });
  if (!Array.isArray(template.competencies) || template.competencies.some((c) => c !== 'budget' && !ROLES[c])) errors.push('competencies: roles documentadas.');
  if (template.paid === true || template.externalServices?.length) errors.push('template: não pode depender de serviço pago.');
  return { ok: errors.length === 0, errors };
}

export function catalogFor(templateOrId) {
  const template = typeof templateOrId === 'string' ? getTrainingTemplate(templateOrId) : templateOrId;
  if (!template) return [];
  return unique(template.catalog || []).filter((type) => CATALOG[type]).map((type) => ({ type, ...CATALOG[type] }));
}

export const proceduresFor = (templateOrId) => {
  const template = typeof templateOrId === 'string' ? getTrainingTemplate(templateOrId) : templateOrId;
  return template && Array.isArray(template.procedures) ? JSON.parse(JSON.stringify(template.procedures)) : [];
};

// Gera um cenário editável para aquele perfil. O catálogo do template é
// interseccionado com o da fase; os tipos usados pela referência ficam sempre
// presentes para o cenário continuar jogável (não criamos montagem inválida).
export function trainingScenario(templateId, phase, options = {}) {
  const template = getTrainingTemplate(templateId);
  if (!template) throw new Error(`trainingScenario: template desconhecido (${String(templateId)}).`);
  const scenario = fromBriefing(phase, options);
  const allowed = new Set((template.catalog || []).filter((type) => CATALOG[type]));
  const needed = scenario.reference.devices.map((d) => d.type);
  scenario.id = `${template.id}-${scenario.id}`;
  scenario.title = `${template.name} · ${scenario.title}`;
  scenario.allowedEquipment = unique([...needed, ...(scenario.allowedEquipment || []).filter((type) => allowed.has(type))]);
  scenario.competencies = [...template.competencies];
  scenario.procedures = proceduresFor(template);
  scenario.training = { templateId: template.id, paid: false, externalServices: [] };
  return scenario;
}

export function trainingPlan(templateId, phases = [], options = {}) {
  const template = getTrainingTemplate(templateId);
  if (!template) throw new Error(`trainingPlan: template desconhecido (${String(templateId)}).`);
  return {
    version: TRAINING_VERSION,
    templateId: template.id,
    name: template.name,
    catalog: catalogFor(template).map((item) => item.type),
    procedures: proceduresFor(template),
    scenarios: phases.map((phase) => trainingScenario(template.id, phase, options)),
    paid: false,
  };
}
