// Banco de quiz da formação. Dados puros: nenhuma função toca no DOM.
// Categorias: múltipla escolha (mc), conector, equipamento, erro, solução,
// diagrama e verdadeiro/falso (tf). Errar mostra explicação e nunca trava o jogo.

import { INTRO } from './intro.js';

const Q = (id, type, category, prompt, options, answer, explanation, extra = {}) => ({
  id, type, category, prompt, options, answer, explanation,
  skill: extra.skill || category,
  success: extra.success || 'Isso mesmo.',
  ...extra
});

export const QUESTIONS = [
  // --- A1 · reconhecimento ---
  Q('q01', 'mc', 'equipamento', 'Qual equipamento produz a imagem que vai para a house mix?', ['Câmera', 'Tripé', 'Régua de energia', 'Monitor'], 0, 'A câmera é a fonte de imagem. O tripé só apoia, a régua só distribui energia e o monitor só mostra o sinal.', { skill: 'camera' }),
  Q('q02', 'mc', 'equipamento', 'Para que serve o tripé na bancada?', ['Apoiar a câmera e manter a imagem parada', 'Amplificar o áudio', 'Converter HDMI em SDI', 'Transmitir para a internet'], 0, 'O tripé é apoio: não tem cabo de vídeo e não participa do caminho do sinal.', { skill: 'tripod' }),
  Q('q03', 'mc', 'equipamento', 'Na A1 você deve colocar na bancada…', ['Câmera e tripé', 'Câmera, monitor e internet', 'Microfone e mesa de som', 'Computador e encoder'], 0, 'A primeira etapa é só reconhecimento: câmera e tripé. Energia, cabos e transmissão vêm depois.', { skill: 'camera' }),
  Q('q04', 'connector', 'conector', 'Qual porta da câmera recebe energia?', ['AC', 'HDMI', 'SDI', 'XLR'], 0, 'Energia entra pela porta AC (ou por pilha em equipamentos de campo). HDMI e SDI levam vídeo; XLR leva áudio.', { skill: 'power' }),

  // --- A2 · energia ---
  Q('q05', 'connector', 'conector', 'De onde sai o cabo que liga a câmera na A2?', ['Da tomada do local', 'Da entrada AC da câmera', 'Do monitor', 'Da internet'], 0, 'Cabo sempre sai de uma saída e entra numa entrada: a tomada tem saída AC, a câmera tem entrada AC.', { skill: 'power' }),
  Q('q06', 'tf', 'vf', 'Sem energia na entrada obrigatória, o equipamento fica inativo e o sinal não atravessa.', ['Verdadeiro', 'Falso'], 0, 'É o que o motor verifica: entradas obrigatórias (AC, pilha, lente) precisam receber cabo de um equipamento ativo.', { skill: 'power' }),
  Q('q07', 'equipment', 'equipamento', 'Um microfone sem fio normalmente precisa de…', ['Pilhas no transmissor', 'Cabo XLR direto no computador', 'Entrada HDMI', 'Nenhuma energia'], 0, 'O transmissor usa pilhas e o receptor fica na tomada; o áudio chega à mesa por XLR.', { skill: 'microphone' }),
  Q('q08', 'error', 'erro', 'Você ligou a entrada AC da câmera na entrada AC do monitor. O que acontece?', ['Conexão recusada: saída com entrada é obrigatória', 'A câmera liga os dois', 'O monitor vira fonte', 'O sinal chega na internet'], 0, 'Duas entradas não fecham o caminho. Use a saída AC da tomada ou da régua para cada entrada.', { skill: 'power' }),

  // --- A3 · imagem por HDMI ---
  Q('q09', 'connector', 'conector', 'Na A3, que cabo leva a imagem da câmera ao monitor?', ['HDMI', 'XLR', 'RJ45', 'AC'], 0, 'HDMI é o cabo de vídeo comum em câmeras compactas e monitores pequenos.', { skill: 'hdmi' }),
  Q('q10', 'error', 'erro', 'HDMI da saída da câmera ligado na saída HDMI do monitor: qual o problema?', ['As duas pontas são saídas', 'HDMI não existe', 'O monitor não precisa de energia', 'Falta internet'], 0, 'O sinal precisa sair de uma porta e entrar em outra. Saída com saída é recusada pelo motor.', { skill: 'direction' }),
  Q('q11', 'solution', 'solucao', 'O monitor continua apagado mesmo com o cabo HDMI certo. O que conferir?', ['Energia do monitor', 'Cor do cabo', 'Nome do cliente', 'Verba da fase'], 0, 'O monitor tem entrada obrigatória de energia. Sem ela, não acende nem mostra o sinal.', { skill: 'monitor' }),
  Q('q12', 'tf', 'vf', 'HDMI é a melhor escolha para levar uma câmera a 25 m da house mix.', ['Falso', 'Verdadeiro'], 0, 'HDMI não é confiável nessa distância: use SDI ou converta para SDI ao lado da câmera.', { skill: 'sdi' }),

  // --- A4 · áudio ---
  Q('q13', 'connector', 'conector', 'Microfone com fio sai por qual conector?', ['XLR', 'HDMI', 'RJ45', 'USB-C'], 0, 'O XLR tem três pinos e trava, e é a saída padrão dos microfones com fio.', { skill: 'microphone' }),
  Q('q14', 'equipment', 'equipamento', 'Onde o áudio do microfone entra na A4?', ['Em uma entrada XLR da mesa de som', 'Na entrada HDMI do monitor', 'Na internet direto', 'Na entrada AC da tomada'], 0, 'A mesa recebe o XLR do microfone e precisa estar ligada para o som chegar.', { skill: 'audio-mixer' }),
  Q('q15', 'tf', 'vf', 'O microfone com fio da A4 precisa de pilhas para funcionar.', ['Falso', 'Verdadeiro'], 0, 'Microfone com fio não usa pilha; quem precisa de energia nessa etapa é a mesa de som.', { skill: 'microphone' }),
  Q('q16', 'equipment', 'equipamento', 'Uma interface de áudio, por si só, faz o quê?', ['Digitaliza os canais para o computador', 'Mistura volumes como uma mesa', 'Corta entre câmeras', 'Publica a live'], 0, 'Interface converte analógico em digital; misturar é trabalho da mesa de som.', { skill: 'interface' }),

  // --- A5 · conversores ---
  Q('q17', 'solution', 'solucao', 'A câmera sai em SDI e o monitor só tem HDMI. O que você usa?', ['Conversor SDI → HDMI', 'Conversor HDMI → SDI', 'Outro monitor SDI', 'Cabo XLR'], 0, 'A direção importa: a entrada do conversor é SDI e a saída é HDMI, chegando ao monitor.', { skill: 'converter' }),
  Q('q18', 'error', 'erro', 'Você ligou HDMI na entrada SDI do conversor. Por que falhou?', ['Tipos diferentes não encaixam', 'A câmera está desligada', 'O monitor está no ar', 'Faltou internet'], 0, 'HDMI e SDI são padrões diferentes. Use o conversor na direção certa.', { skill: 'converter' }),
  Q('q19', 'tf', 'vf', 'O conversor ativo também precisa de energia na bancada.', ['Verdadeiro', 'Falso'], 0, 'Sim: conversores ativos têm entrada obrigatória e não repassam sinal sem energia.', { skill: 'converter' }),
  Q('q20', 'solution', 'solucao', 'Câmera compacta HDMI a 25 m da house mix. Qual caminho funciona?', ['HDMI → conversor HDMI/SDI perto da câmera → cabo SDI', 'HDMI direto em 25 m', 'XLR até o monitor', 'Cabo AC até a captura'], 0, 'O conversor perto da origem transforma HDMI em SDI, e o cabo SDI aguenta a distância.', { skill: 'sdi' }),

  // --- A6 · captura ---
  Q('q21', 'equipment', 'equipamento', 'O computador não tem entrada HDMI. Como a câmera entra nele?', ['Por uma captura HDMI → USB', 'Pelo cabo AC', 'Pelo fone', 'Pela porta XLR do monitor'], 0, 'A captura USB tem entrada HDMI e saída USB; é assim que o computador recebe o vídeo.', { skill: 'capture' }),
  Q('q22', 'connector', 'conector', 'A captura USB tem entrada HDMI e saída…', ['USB', 'SDI', 'XLR', 'RJ45'], 0, 'A saída da captura USB vai para uma porta USB do computador. HDMI direto no USB não encaixa.', { skill: 'capture' }),
  Q('q23', 'equipment', 'equipamento', 'Para quatro câmeras entrarem no computador, o mais indicado é…', ['Placa de captura PCIe com várias entradas', 'Quatro capturas USB em série', 'Um tripé extra', 'Uma régua maior'], 0, 'A placa PCIe tem várias entradas HDMI/SDI no mesmo equipamento.', { skill: 'capture' }),
  Q('q24', 'error', 'erro', 'Você ligou HDMI direto na porta USB do computador. O motor recusa por quê?', ['Tipo de conector diferente', 'Porta USB ocupada por energia', 'O computador não tem energia', 'Falta monitor'], 0, 'HDMI e USB são tipos diferentes: é preciso a captura no meio.', { skill: 'capture' }),

  // --- A7 · transmissão ---
  Q('q25', 'connector', 'conector', 'O programa sai do computador para a internet por qual porta?', ['RJ45', 'HDMI', 'XLR', 'AC'], 0, 'O cabo de rede RJ45 leva o stream até o ponto de internet do local.', { skill: 'network' }),
  Q('q26', 'tf', 'vf', 'Cabo de rede é mais estável que Wi-Fi para transmissão ao vivo.', ['Verdadeiro', 'Falso'], 0, 'Por isso o briefing pede o ponto de internet cabeada.', { skill: 'network' }),
  Q('q27', 'equipment', 'equipamento', 'Na A7, o monitor é obrigatório para ir ao ar?', ['Não, mas ajuda a conferir', 'Sim, sempre', 'Só sem energia', 'Apenas com SDI'], 0, 'O checklist pede o monitor para conferir, mas o caminho do sinal até a internet não depende dele.', { skill: 'monitor' }),
  Q('q28', 'solution', 'solucao', 'A câmera chegou no computador, mas a live não sai. O que falta?', ['Cabo de rede do computador à internet', 'Outro tripé', 'Mais pilhas na câmera', 'Um conversor SDI'], 0, 'Sem o cabo RJ45 até a internet, o sinal para no computador.', { skill: 'network' }),

  // --- A8 · avaliação ---
  Q('q29', 'diagram', 'diagrama', 'Câmera → captura → computador → internet. O que entra no computador pela captura?', ['HDMI da câmera, saindo em USB', 'AC da tomada', 'XLR do microfone', 'RJ45 da internet'], 0, 'A captura pega o HDMI da câmera e entrega USB ao computador.', { skill: 'capture' }),
  Q('q30', 'diagram', 'diagrama', 'No diagrama mic → mesa → computador, que cabo sai da mesa?', ['USB', 'HDMI', 'AC', 'SDI'], 0, 'A mesa de som entrega a mixagem para o computador por USB na bancada.', { skill: 'audio-mixer' }),
  Q('q31', 'equipment', 'equipamento', 'Na avaliação, quantas saídas a tomada precisa atender sem régua?', ['Três', 'Uma', 'Dez', 'Nenhuma'], 0, 'A tomada do local tem três saídas; use uma régua para multiplicar sem ligar régua em régua.', { skill: 'power' }),
  Q('q32', 'tf', 'vf', 'Na A8, a câmera pode ficar sem tripé se o resto estiver no ar.', ['Falso', 'Verdadeiro'], 0, 'O checklist da avaliação exige tripé por câmera, mesmo com o sinal chegando na internet.', { skill: 'tripod' }),

  // --- house mix e carreira ---
  Q('q33', 'equipment', 'equipamento', 'O que faz o switcher (mesa de corte) na house mix?', ['Escolhe qual fonte vai ao ar', 'Só ilumina o palco', 'Distribui energia', 'Grava o áudio'], 0, 'O switcher recebe as fontes e escolhe o programa; pode ser hardware ou computador.', { skill: 'switcher' }),
  Q('q34', 'equipment', 'equipamento', 'Por que usar um encoder separado do computador de corte?', ['Para a live não cair se o corte reiniciar', 'Porque HDMI não entra no monitor', 'Para reduzir o número de câmeras', 'Porque o switcher não tem energia'], 0, 'Separando corte e transmissão, reiniciar o corte não derruba o stream.', { skill: 'encoder' }),
  Q('q35', 'equipment', 'equipamento', 'Um switch de rede serve para…', ['Multiplicar portas RJ45 para equipamentos de rede', 'Misturar microfones', 'Converter SDI em HDMI', 'Apoiar a câmera'], 0, 'O switch distribui a rede cabeada para encoder, câmeras IP e computadores.', { skill: 'network' }),
  Q('q36', 'solution', 'solucao', 'O som do microfone precisa chegar ao fone do apresentador. Qual caminho?', ['Microfone → mesa → amplificador de fones → fone', 'Microfone → fone direto', 'Microfone → monitor → internet', 'Fone → mesa → microfone'], 0, 'O retorno sai do auxiliar da mesa, passa pelo amplificador e chega ao fone.', { skill: 'audio' }),
  Q('q37', 'equipment', 'equipamento', 'O que conta como "house mix" no jogo?', ['O posto onde corte, captura, áudio e monitoração ficam', 'O palco', 'A plateia', 'A internet'], 0, 'House mix é o posto de operação: corte, capturas, mesa de som e monitor do operador. Nunca use "house mix".', { skill: 'terminology' }),

  // --- erros e diagnóstico ---
  Q('q38', 'error', 'erro', 'A porta já está ocupada por outro cabo. O que fazer?', ['Usar outra porta livre do mesmo tipo ou remover o cabo', 'Ligar outro cabo em cima', 'Trocar a cor do cabo', 'Zerar a carreira'], 0, 'Cada porta aceita um cabo. O motor recusa a segunda ligação com motivo "busy".', { skill: 'error' }),
  Q('q39', 'error', 'erro', 'Erro de conexão na bancada…', ['Não trava o jogo: o cabo recusado não entra na montagem', 'Apaga o save', 'Termina a carreira', 'Tira XP na hora'], 0, 'O encaixe recusado só é contado para a 3ª estrela; você pode corrigir e continuar.', { skill: 'error' }),
  Q('q40', 'error', 'erro', 'Cabo SDI na entrada HDMI do monitor: qual é o diagnóstico?', ['Tipos diferentes: use conversor ou troque a porta', 'O monitor está com problema', 'Faltou pilha', 'O cabo está curto'], 0, 'O motor avisa o tipo errado e sugere o conversor na direção correta.', { skill: 'converter' }),
  Q('q41', 'error', 'erro', 'Duas saídas HDMI ligadas uma na outra. Qual o motivo da recusa?', ['Direção: saída precisa entrar em entrada', 'Tipo de cabo', 'Verba estourada', 'Porta ocupada'], 0, 'O motivo é "dir": o sinal precisa sair de uma ponta e entrar na outra.', { skill: 'direction' }),
  Q('q42', 'solution', 'solucao', 'O checklist marca "Sem energia" num gravador. O que você faz?', ['Liga uma saída AC livre na entrada AC dele', 'Troca o cabo HDMI', 'Adiciona outro gravador', 'Clica em Testar de novo'], 0, 'Entradas obrigatórias precisam receber energia de uma saída ativa.', { skill: 'power' }),

  // --- diagramas ---
  Q('q43', 'diagram', 'diagrama', 'No esquema tomada → câmera → monitor, o cabo entre câmera e monitor é…', ['HDMI', 'AC', 'XLR', 'RJ45'], 0, 'AC alimenta a câmera; o vídeo local até o monitor vai por HDMI.', { skill: 'hdmi' }),
  Q('q44', 'diagram', 'diagrama', 'Esquema: câmera → SDI → conversor → HDMI → monitor. O conversor é…', ['SDI → HDMI', 'HDMI → SDI', 'XLR → USB', 'AC → RJ45'], 0, 'A entrada recebe SDI da câmera; a saída entrega HDMI ao monitor.', { skill: 'converter' }),
  Q('q45', 'diagram', 'diagrama', 'Esquema: switcher → captura → encoder → internet. A captura sai por…', ['USB', 'HDMI', 'XLR', 'AC'], 0, 'O encoder recebe o programa da captura USB e publica pela rede.', { skill: 'encoder' }),
  Q('q46', 'diagram', 'diagrama', 'Esquema: microfone → mesa → computador. A mesa entrega a mixagem por…', ['USB', 'SDI', 'RJ45', 'Pilha'], 0, 'A saída USB da mesa leva o áudio mixado ao computador de corte.', { skill: 'audio-mixer' }),

  // --- V/F extra ---
  Q('q47', 'tf', 'vf', 'O Modo Livre pontua estrelas, XP e cartas da carreira.', ['Falso', 'Verdadeiro'], 0, 'Modo Livre não pontua nada: o teste é só diagnóstico e a campanha continua intacta.', { skill: 'free-mode' }),
  Q('q48', 'tf', 'vf', 'Quiz errado não trava a etapa: a explicação aparece e você pode tentar de novo.', ['Verdadeiro', 'Falso'], 0, 'Errar mostra a explicação e registra a tentativa sem punir permanentemente.', { skill: 'quiz' }),
  Q('q49', 'tf', 'vf', 'Slides de formação usam quadros em HTML/SVG e não vídeo externo.', ['Verdadeiro', 'Falso'], 0, 'Os quadros são leves, locais e funcionam sem servidor de vídeo; o espaço do vídeo fica reservado para depois.', { skill: 'slides' }),
  Q('q50', 'tf', 'vf', 'Um cabo HDMI pode ligar dois equipamentos diferentes, mas não o mesmo equipamento nele mesmo.', ['Verdadeiro', 'Falso'], 0, 'O motor recusa a ligação de uma porta no mesmo aparelho (motivo "self").', { skill: 'error' }),
  Q('q51', 'connector', 'conector', 'Qual conector leva o sinal de rede do encoder ao switch?', ['RJ45', 'XLR', 'HDMI', 'Fone'], 0, 'Rede cabeada usa RJ45; é o caminho mais estável até a internet.', { skill: 'network' }),
  Q('q52', 'equipment', 'equipamento', 'O coach avança para o próximo passo quando…', ['A ação é confirmada por canConnect/evaluate', 'Você clica em "Próximo"', 'Passam 10 segundos', 'Você fecha o briefing'], 0, 'O instrutor usa o próprio motor: a ligação correta é validada por canConnect e o passo por evaluate.', { skill: 'coach' })
];

export const QUESTION_TYPES = ['mc', 'connector', 'equipment', 'error', 'solution', 'diagram', 'tf'];
export const questionById = (id) => QUESTIONS.find((q) => q.id === id) || null;
export const questionsByIds = (ids = []) => ids.map(questionById).filter(Boolean);

// Um conjunto curto por etapa A1–A8 (4 perguntas cada).
export const STEP_QUIZ = {
  [INTRO[0].id]: ['q01', 'q02', 'q03', 'q04'],
  [INTRO[1].id]: ['q05', 'q06', 'q07', 'q08'],
  [INTRO[2].id]: ['q09', 'q10', 'q11', 'q12'],
  [INTRO[3].id]: ['q13', 'q14', 'q15', 'q16'],
  [INTRO[4].id]: ['q17', 'q18', 'q19', 'q20'],
  [INTRO[5].id]: ['q21', 'q22', 'q23', 'q24'],
  [INTRO[6].id]: ['q25', 'q26', 'q27', 'q28'],
  [INTRO[7].id]: ['q29', 'q30', 'q31', 'q32']
};

export const stepQuizIds = (phaseId) => STEP_QUIZ[phaseId] || null;

// Revisão periódica na Carreira: a cada 3 fases concluídas, um conjunto de 4 perguntas.
const CAREER_SETS = [
  ['q33', 'q34', 'q35', 'q37'],
  ['q36', 'q38', 'q40', 'q42'],
  ['q43', 'q45', 'q47', 'q48'],
  ['q41', 'q44', 'q49', 'q52']
];
export const careerQuizIds = (completedPhases) => {
  const n = Number(completedPhases);
  if (!Number.isFinite(n) || n <= 0 || n % 3 !== 0) return null;
  return CAREER_SETS[(n / 3 - 1) % CAREER_SETS.length].slice();
};

// Avaliação pura da resposta. `choice` pode ser índice, string de opção ou booleano (tf).
export function evaluateAnswer(question, choice) {
  if (!question) return { ok: false, explanation: 'Pergunta indisponível.', correctIndex: -1 };
  let chosen = choice;
  if (typeof chosen === 'boolean' && question.type === 'tf') chosen = chosen ? 0 : 1;
  if (typeof chosen === 'string') chosen = question.options.findIndex((o) => String(o) === chosen);
  const ok = chosen === question.answer;
  return {
    ok,
    correctIndex: question.answer,
    explanation: ok ? question.success : question.explanation
  };
}

/* ---------- persistência de competências (sem punição permanente) ---------- */
export const QUIZ_KEY = 'onair-quiz-v1';

export function freshQuizState() {
  return { version: 1, answers: {}, skills: {}, attempts: 0, correct: 0 };
}

export function readQuizState(raw) {
  const base = freshQuizState();
  if (!raw || typeof raw !== 'object') return base;
  const answers = raw.answers && typeof raw.answers === 'object' && !Array.isArray(raw.answers) ? raw.answers : {};
  const skills = raw.skills && typeof raw.skills === 'object' && !Array.isArray(raw.skills) ? raw.skills : {};
  return {
    version: 1,
    answers,
    skills,
    attempts: Number.isFinite(raw.attempts) ? raw.attempts : Object.keys(answers).length,
    correct: Number.isFinite(raw.correct) ? raw.correct : 0
  };
}

// Um erro aumenta o contador de tentativas, mas nunca guarda "perda" de competência.
// A competência só vira `mastered` quando a pessoa acerta; errar deixa `mastered` como estava.
export function recordAnswer(state, id, ok, { at = new Date().toISOString() } = {}) {
  const q = questionById(id);
  if (!q) return state;
  const prev = state.answers?.[id] || { tries: 0, wrong: 0, correct: 0, ok: false };
  const entry = {
    tries: (prev.tries || 0) + 1,
    wrong: (prev.wrong || 0) + (ok ? 0 : 1),
    correct: (prev.correct || 0) + (ok ? 1 : 0),
    ok: !!prev.ok || !!ok,
    at
  };
  const skill = q.skill || q.category;
  const before = state.skills?.[skill] || { tries: 0, correct: 0, mastered: false };
  const skillEntry = {
    tries: (before.tries || 0) + 1,
    correct: (before.correct || 0) + (ok ? 1 : 0),
    mastered: !!before.mastered || !!ok
  };
  return {
    ...state,
    version: 1,
    answers: { ...state.answers, [id]: entry },
    skills: { ...state.skills, [skill]: skillEntry },
    attempts: (state.attempts || 0) + 1,
    correct: (state.correct || 0) + (ok ? 1 : 0)
  };
}

export function quizStats(state = freshQuizState()) {
  const answers = Object.values(state.answers || {});
  return {
    attempts: state.attempts || 0,
    correct: state.correct || 0,
    learned: answers.filter((a) => a.ok).length,
    mastered: Object.values(state.skills || {}).filter((s) => s.mastered).length,
    total: QUESTIONS.length
  };
}
