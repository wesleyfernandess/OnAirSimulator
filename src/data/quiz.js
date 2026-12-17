// Banco de quiz da formação. Dados puros: nenhuma função toca no DOM e nenhuma importa intro.js.
// Compatível com a main: só perguntas gerais sobre equipamentos, cabos, energia e carreira.
// Errar mostra explicação e nunca trava o jogo; competências ficam em localStorage próprio.

const Q = (id, type, category, prompt, options, answer, explanation, extra = {}) => ({
  id, type, category, prompt, options, answer, explanation,
  skill: extra.skill || category,
  success: extra.success || 'Isso mesmo.',
  ...extra
});

export const QUESTIONS = [
  // --- reconhecimento e energia ---
  Q('q01', 'mc', 'equipamento', 'Qual equipamento produz a imagem que vai para a house mix?', ['Câmera', 'Tripé', 'Régua de energia', 'Monitor'], 0, 'A câmera é a fonte de imagem. O tripé só apoia, a régua só distribui energia e o monitor só mostra o sinal.', { skill: 'camera' }),
  Q('q02', 'mc', 'equipamento', 'Para que serve o tripé na bancada?', ['Apoiar a câmera e manter a imagem parada', 'Amplificar o áudio', 'Converter HDMI em SDI', 'Transmitir para a internet'], 0, 'O tripé é apoio: não tem cabo de vídeo e não participa do caminho do sinal.', { skill: 'tripod' }),
  Q('q04', 'connector', 'conector', 'Qual porta da câmera recebe energia?', ['AC', 'HDMI', 'SDI', 'XLR'], 0, 'Energia entra pela porta AC (ou por pilha em equipamentos de campo). HDMI e SDI levam vídeo; XLR leva áudio.', { skill: 'power' }),
  Q('q06', 'tf', 'vf', 'Sem energia na entrada obrigatória, o equipamento fica inativo e o sinal não atravessa.', ['Verdadeiro', 'Falso'], 0, 'É o que o motor verifica: entradas obrigatórias (AC, pilha, lente) precisam receber cabo de um equipamento ativo.', { skill: 'power' }),
  Q('q07', 'equipment', 'equipamento', 'Um microfone sem fio normalmente precisa de…', ['Pilhas no transmissor', 'Cabo XLR direto no computador', 'Entrada HDMI', 'Nenhuma energia'], 0, 'O transmissor usa pilhas e o receptor fica na tomada; o áudio chega à mesa por XLR.', { skill: 'microphone' }),
  Q('q08', 'error', 'erro', 'Você ligou a entrada AC da câmera na entrada AC do monitor. O que acontece?', ['Conexão recusada: saída com entrada é obrigatória', 'A câmera liga os dois', 'O monitor vira fonte', 'O sinal chega na internet'], 0, 'Duas entradas não fecham o caminho. Use a saída AC da tomada ou da régua para cada entrada.', { skill: 'power' }),

  // --- imagem, monitor e direção ---
  Q('q09', 'connector', 'conector', 'Que cabo leva a imagem da câmera ao monitor?', ['HDMI', 'XLR', 'RJ45', 'AC'], 0, 'HDMI é o cabo de vídeo comum em câmeras compactas e monitores pequenos.', { skill: 'hdmi' }),
  Q('q10', 'error', 'erro', 'HDMI da saída da câmera ligado na saída HDMI do monitor: qual o problema?', ['As duas pontas são saídas', 'HDMI não existe', 'O monitor não precisa de energia', 'Falta internet'], 0, 'O sinal precisa sair de uma porta e entrar em outra. Saída com saída é recusada pelo motor.', { skill: 'direction' }),
  Q('q11', 'solution', 'solucao', 'O monitor continua apagado mesmo com o cabo HDMI certo. O que conferir?', ['Energia do monitor', 'Cor do cabo', 'Nome do cliente', 'Verba da fase'], 0, 'O monitor tem entrada obrigatória de energia. Sem ela, não acende nem mostra o sinal.', { skill: 'monitor' }),
  Q('q12', 'tf', 'vf', 'HDMI é a melhor escolha para levar uma câmera a 25 m da house mix.', ['Falso', 'Verdadeiro'], 0, 'HDMI não é confiável nessa distância: use SDI ou converta para SDI ao lado da câmera.', { skill: 'sdi' }),

  // --- áudio e conversão ---
  Q('q13', 'connector', 'conector', 'Microfone com fio sai por qual conector?', ['XLR', 'HDMI', 'RJ45', 'USB-C'], 0, 'O XLR tem três pinos e trava, e é a saída padrão dos microfones com fio.', { skill: 'microphone' }),
  Q('q16', 'equipment', 'equipamento', 'Uma interface de áudio, por si só, faz o quê?', ['Digitaliza os canais para o computador', 'Mistura volumes como uma mesa', 'Corta entre câmeras', 'Publica a live'], 0, 'Interface converte analógico em digital; misturar é trabalho da mesa de som.', { skill: 'interface' }),
  Q('q17', 'solution', 'solucao', 'A câmera sai em SDI e o monitor só tem HDMI. O que você usa?', ['Conversor SDI → HDMI', 'Conversor HDMI → SDI', 'Outro monitor SDI', 'Cabo XLR'], 0, 'A direção importa: a entrada do conversor é SDI e a saída é HDMI, chegando ao monitor.', { skill: 'converter' }),
  Q('q18', 'error', 'erro', 'Você ligou HDMI na entrada SDI do conversor. Por que falhou?', ['Tipos diferentes não encaixam', 'A câmera está desligada', 'O monitor está no ar', 'Faltou internet'], 0, 'HDMI e SDI são padrões diferentes. Use o conversor na direção certa.', { skill: 'converter' }),
  Q('q19', 'tf', 'vf', 'O conversor ativo também precisa de energia na bancada.', ['Verdadeiro', 'Falso'], 0, 'Sim: conversores ativos têm entrada obrigatória e não repassam sinal sem energia.', { skill: 'converter' }),
  Q('q20', 'solution', 'solucao', 'Câmera compacta HDMI a 25 m da house mix. Qual caminho funciona?', ['HDMI → conversor HDMI/SDI perto da câmera → cabo SDI', 'HDMI direto em 25 m', 'XLR até o monitor', 'Cabo AC até a captura'], 0, 'O conversor perto da origem transforma HDMI em SDI, e o cabo SDI aguenta a distância.', { skill: 'sdi' }),

  // --- captura ---
  Q('q21', 'equipment', 'equipamento', 'O computador não tem entrada HDMI. Como a câmera entra nele?', ['Por uma captura HDMI → USB', 'Pelo cabo AC', 'Pelo fone', 'Pela porta XLR do monitor'], 0, 'A captura USB tem entrada HDMI e saída USB; é assim que o computador recebe o vídeo.', { skill: 'capture' }),
  Q('q22', 'connector', 'conector', 'A captura USB tem entrada HDMI e saída…', ['USB', 'SDI', 'XLR', 'RJ45'], 0, 'A saída da captura USB vai para uma porta USB do computador. HDMI direto no USB não encaixa.', { skill: 'capture' }),
  Q('q23', 'equipment', 'equipamento', 'Para quatro câmeras entrarem no computador, o mais indicado é…', ['Placa de captura PCIe com várias entradas', 'Quatro capturas USB em série', 'Um tripé extra', 'Uma régua maior'], 0, 'A placa PCIe tem várias entradas HDMI/SDI no mesmo equipamento.', { skill: 'capture' }),
  Q('q24', 'error', 'erro', 'Você ligou HDMI direto na porta USB do computador. O motor recusa por quê?', ['Tipo de conector diferente', 'Porta USB ocupada por energia', 'O computador não tem energia', 'Falta monitor'], 0, 'HDMI e USB são tipos diferentes: é preciso a captura no meio.', { skill: 'capture' }),

  // --- rede e transmissão ---
  Q('q25', 'connector', 'conector', 'O programa sai do computador para a internet por qual porta?', ['RJ45', 'HDMI', 'XLR', 'AC'], 0, 'O cabo de rede RJ45 leva o stream até o ponto de internet do local.', { skill: 'network' }),
  Q('q26', 'tf', 'vf', 'Cabo de rede é mais estável que Wi-Fi para transmissão ao vivo.', ['Verdadeiro', 'Falso'], 0, 'Por isso o briefing pede o ponto de internet cabeada.', { skill: 'network' }),
  Q('q28', 'solution', 'solucao', 'A câmera chegou no computador, mas a live não sai. O que falta?', ['Cabo de rede do computador à internet', 'Outro tripé', 'Mais pilhas na câmera', 'Um conversor SDI'], 0, 'Sem o cabo RJ45 até a internet, o sinal para no computador.', { skill: 'network' }),
  Q('q35', 'equipment', 'equipamento', 'Um switch de rede serve para…', ['Multiplicar portas RJ45 para equipamentos de rede', 'Misturar microfones', 'Converter SDI em HDMI', 'Apoiar a câmera'], 0, 'O switch distribui a rede cabeada para encoder, câmeras IP e computadores.', { skill: 'network' }),

  // --- diagramas e carreira ---
  Q('q29', 'diagram', 'diagrama', 'Câmera → captura → computador → internet. O que entra no computador pela captura?', ['HDMI da câmera, saindo em USB', 'AC da tomada', 'XLR do microfone', 'RJ45 da internet'], 0, 'A captura pega o HDMI da câmera e entrega USB ao computador.', { skill: 'capture' }),
  Q('q30', 'diagram', 'diagrama', 'No diagrama mic → mesa → computador, que cabo sai da mesa?', ['USB', 'HDMI', 'AC', 'SDI'], 0, 'A mesa de som entrega a mixagem para o computador por USB na bancada.', { skill: 'audio-mixer' }),
  Q('q33', 'equipment', 'equipamento', 'O que faz o switcher (mesa de corte) na house mix?', ['Escolhe qual fonte vai ao ar', 'Só ilumina o palco', 'Distribui energia', 'Grava o áudio'], 0, 'O switcher recebe as fontes e escolhe o programa; pode ser hardware ou computador.', { skill: 'switcher' }),
  Q('q34', 'equipment', 'equipamento', 'Por que usar um encoder separado do computador de corte?', ['Para a live não cair se o corte reiniciar', 'Porque HDMI não entra no monitor', 'Para reduzir o número de câmeras', 'Porque o switcher não tem energia'], 0, 'Separando corte e transmissão, reiniciar o corte não derruba o stream.', { skill: 'encoder' }),

  // --- erros e diagnóstico ---
  Q('q38', 'error', 'erro', 'A porta já está ocupada por outro cabo. O que fazer?', ['Usar outra porta livre do mesmo tipo ou remover o cabo', 'Ligar outro cabo em cima', 'Trocar a cor do cabo', 'Zerar a carreira'], 0, 'Cada porta aceita um cabo. O motor recusa a segunda ligação com motivo "busy".', { skill: 'error' }),
  Q('q39', 'error', 'erro', 'Erro de conexão na bancada…', ['Não trava o jogo: o cabo recusado não entra na montagem', 'Apaga o save', 'Termina a carreira', 'Tira XP na hora'], 0, 'O encaixe recusado só é contado para a 3ª estrela; você pode corrigir e continuar.', { skill: 'error' }),
  Q('q40', 'error', 'erro', 'Cabo SDI na entrada HDMI do monitor: qual é o diagnóstico?', ['Tipos diferentes: use conversor ou troque a porta', 'O monitor está com problema', 'Faltou pilha', 'O cabo está curto'], 0, 'O motor avisa o tipo errado e sugere o conversor na direção correta.', { skill: 'converter' }),
  Q('q41', 'error', 'erro', 'Duas saídas HDMI ligadas uma na outra. Qual o motivo da recusa?', ['Direção: saída precisa entrar em entrada', 'Tipo de cabo', 'Verba estourada', 'Porta ocupada'], 0, 'O motivo é "dir": o sinal precisa sair de uma ponta e entrar na outra.', { skill: 'direction' })
];

export const QUESTION_TYPES = ['mc', 'connector', 'equipment', 'error', 'solution', 'diagram', 'tf'];
export const questionById = (id) => QUESTIONS.find((q) => q.id === id) || null;
export const questionsByIds = (ids = []) => (Array.isArray(ids) ? ids : []).map(questionById).filter(Boolean);

// Conjuntos por fase. IDs novos da main (f1–f8) e IDs legados da carreira introdutória (f0) apontam
// para os mesmos conjuntos; ids desconhecidos devolvem null sem lançar erro.
const SETS = [
  ['q01', 'q02', 'q04', 'q06'],
  ['q07', 'q13', 'q16', 'q17'],
  ['q09', 'q10', 'q11', 'q12'],
  ['q18', 'q19', 'q20', 'q33'],
  ['q21', 'q22', 'q23', 'q24'],
  ['q25', 'q26', 'q28', 'q35'],
  ['q29', 'q30', 'q34', 'q41'],
  ['q38', 'q39', 'q40', 'q08']
];
const PHASE_TO_SET = {
  'f1-forum': 0, 'f2-podcast': 1, 'f3-culto': 2, 'f4-culto-completo': 3,
  'f5-show': 4, 'f6-futsal': 5, 'f7-webinar': 6, 'f8-camara': 7,
  'f0-tutorial': 0, 'f0-02-energia': 1, 'f0-03-imagem': 2, 'f0-04-audio': 3,
  'f0-05-conversor': 4, 'f0-06-captura': 5, 'f0-07-transmissao': 6, 'f0-08-avaliacao': 7
};
export const STEP_QUIZ = Object.fromEntries(Object.entries(PHASE_TO_SET).map(([id, i]) => [id, SETS[i].slice()]));

export function stepQuizIds(phaseId) {
  const ids = STEP_QUIZ[phaseId];
  return ids ? ids.slice() : null;
}

// Revisão periódica na carreira: a cada 3 fases concluídas, um conjunto de 4 perguntas.
const CAREER_SETS = [
  ['q01', 'q02', 'q33', 'q34'],
  ['q35', 'q38', 'q40', 'q41'],
  ['q09', 'q17', 'q21', 'q25'],
  ['q29', 'q30', 'q22', 'q39']
];

export function careerQuizIds(completedPhases) {
  const n = Number(completedPhases);
  if (!Number.isFinite(n) || n <= 0 || n % 3 !== 0) return null;
  return CAREER_SETS[(n / 3 - 1) % CAREER_SETS.length].slice();
}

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
  const answers = raw && typeof raw.answers === 'object' && !Array.isArray(raw.answers) ? raw.answers : {};
  const skills = raw && typeof raw.skills === 'object' && !Array.isArray(raw.skills) ? raw.skills : {};
  return {
    version: 1,
    answers,
    skills,
    attempts: Number.isFinite(raw?.attempts) ? raw.attempts : Object.keys(answers).length,
    correct: Number.isFinite(raw?.correct) ? raw.correct : 0
  };
}

// Um erro aumenta o contador de tentativas, mas nunca guarda "perda" de competência.
// A competência só vira `mastered` quando a pessoa acerta; errar deixa `mastered` como estava.
export function recordAnswer(state, id, ok, { at = new Date().toISOString() } = {}) {
  const q = questionById(id);
  if (!q) return state;
  const prev = state?.answers?.[id] || { tries: 0, wrong: 0, correct: 0, ok: false };
  const entry = {
    tries: (prev.tries || 0) + 1,
    wrong: (prev.wrong || 0) + (ok ? 0 : 1),
    correct: (prev.correct || 0) + (ok ? 1 : 0),
    ok: !!prev.ok || !!ok,
    at
  };
  const skill = q.skill || q.category;
  const before = state?.skills?.[skill] || { tries: 0, correct: 0, mastered: false };
  const skillEntry = {
    tries: (before.tries || 0) + 1,
    correct: (before.correct || 0) + (ok ? 1 : 0),
    mastered: !!before.mastered || !!ok
  };
  return {
    ...state,
    version: 1,
    answers: { ...state?.answers, [id]: entry },
    skills: { ...state?.skills, [skill]: skillEntry },
    attempts: (state?.attempts || 0) + 1,
    correct: (state?.correct || 0) + (ok ? 1 : 0)
  };
}

export function quizStats(state = freshQuizState()) {
  const answers = Object.values(state?.answers || {});
  return {
    attempts: state?.attempts || 0,
    correct: state?.correct || 0,
    learned: answers.filter((a) => a.ok).length,
    mastered: Object.values(state?.skills || {}).filter((s) => s.mastered).length,
    total: QUESTIONS.length
  };
}
