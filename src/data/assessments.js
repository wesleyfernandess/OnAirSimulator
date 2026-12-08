// Avaliações formais por capítulo (CAM-07).
// Dados puros: nenhuma função toca no DOM nem grava nada sozinha. Cada critério é
// verificável pelo motor (id de requisito de evaluate) ou pelo quiz (id de pergunta).
// Errar uma avaliação nunca remove competência já conquistada: só registra a tentativa.
// Adaptação para a main: módulo isolado, sem UI e sem launcher. Textos canônicos em pt,
// dicionário pt/en/es em `i18n` e cópia localizada via `localizeAssessment()`. As fases
// citadas são um contrato de conteúdo; fases ainda não publicadas na main não são abertas aqui.
import { ASSESSMENT_I18N, ccText, localizeAssessment } from './career-i18n.js';

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

// Critérios usam os ids reais dos requisitos das fases (`evaluate().reqs`) ou as
// perguntas de quiz existentes em quiz.js. `hint` é a dica didática da UI.
export const CHAPTER_ASSESSMENTS = [
  {
    id: 'fundamentos', name: 'Fundamentos', competence: 'fundamentos',
    desc: 'Ligar, levar sinal ao monitor e publicar o primeiro programa.',
    phases: ['f0-08-avaliacao', 'f1-forum', 'f7-webinar'],
    criteria: [
      { id: 'camera', label: 'Câmera na bancada com imagem', hint: 'Abra o catálogo e escolha uma câmera; o apoio vem do tripé.', verify: { engine: ['cam', 'cams'] } },
      { id: 'energia', label: 'Equipamentos ativos na bancada', hint: 'Saída AC da tomada entra na entrada AC de cada equipamento.', verify: { engine: ['power'] } },
      { id: 'hdmi', label: 'HDMI sai da câmera e entra no monitor', hint: 'Cabo sempre sai de uma porta e entra em outra do mesmo tipo.', verify: { quiz: ['q09', 'q10'] } },
      { id: 'internet', label: 'Corte chegando à internet', hint: 'Câmera → captura → computador → cabo RJ45 → internet.', verify: { engine: ['mixer', 'cam'] } },
      { id: 'ac', label: 'Energia entra pela porta AC', hint: 'A tomada tem saída AC; a câmera tem entrada AC.', verify: { quiz: ['q04', 'q05'] } }
    ]
  },
  {
    id: 'audio', name: 'Áudio', competence: 'audio',
    desc: 'Microfone, mesa, retorno e som ambiente no programa.',
    phases: ['f0-04-audio', 'f2-podcast', 'f10-debate'],
    criteria: [
      { id: 'mic', label: 'Microfone chegando na mesa', hint: 'O XLR do microfone entra numa entrada XLR da mesa de som.', verify: { engine: ['mic', 'mics', 'audio'] } },
      { id: 'retorno', label: 'Som do microfone chega no fone', hint: 'A saída auxiliar da mesa alimenta o amplificador e o fone.', verify: { engine: ['fones', 'retorno', 'audio'] } },
      { id: 'xlr', label: 'XLR e mesa de som', hint: 'Microfone com fio usa XLR; a mesa precisa de energia para misturar.', verify: { quiz: ['q13', 'q14'] } },
      { id: 'ambiente', label: 'Áudio ambiente no ar', hint: 'Um microfone condensador capta plateia ou torcida.', verify: { engine: ['amb', 'torcida'] } }
    ]
  },
  {
    id: 'video', name: 'Vídeo', competence: 'video',
    desc: 'Conversão, distância, captura e monitoração da imagem.',
    phases: ['f0-05-conversor', 'f3-culto', 'f8-camara'],
    criteria: [
      { id: 'sdi', label: 'Câmeras distantes chegando por SDI', hint: 'HDMI não aguenta 25 m: use SDI ou converta ao lado da câmera.', verify: { engine: ['sdi'] } },
      { id: 'captura', label: 'Vídeo entra no computador pela captura', hint: 'HDMI na captura, USB da captura no computador.', verify: { quiz: ['q21', 'q22'] } },
      { id: 'conversor', label: 'Conversor na direção certa', hint: 'SDI → HDMI significa entrada SDI e saída HDMI.', verify: { quiz: ['q17', 'q20'] } },
      { id: 'monitor', label: 'Monitor mostrando a fonte correta', hint: 'Multiview liga direto numa saída do corte; telão mostra a projeção.', verify: { engine: ['mv', 'telao', 'tv', 'tv-pgm', 'tv-letras', 'rec'] } }
    ]
  },
  {
    id: 'rede', name: 'Rede', competence: 'rede',
    desc: 'Rede cabeada, switch e caminho de transmissão.',
    phases: ['f7-webinar', 'f4-culto-completo', 'f8-camara'],
    criteria: [
      { id: 'caminho', label: 'Programa chega à internet', hint: 'O corte precisa de um caminho de rede até o ponto de internet do local.', verify: { engine: ['mixer'] } },
      { id: 'switch', label: 'Switch multiplica as portas RJ45', hint: 'Rede cabeada é mais estável que Wi-Fi para transmissão.', verify: { quiz: ['q35', 'q51'] } },
      { id: 'encoder', label: 'Transmissão passa pelo encoder', hint: 'Corte → captura → encoder → internet; o corte não vai direto na rede.', verify: { engine: ['encoder'] } },
      { id: 'cabeada', label: 'Cabo de rede é o caminho estável', hint: 'Use RJ45 até o ponto de internet; Wi-Fi fica como plano B.', verify: { quiz: ['q26', 'q28'] } }
    ]
  },
  {
    id: 'energia', name: 'Energia', competence: 'energia',
    desc: 'Entradas obrigatórias, réguas e consumo da bancada.',
    phases: ['f0-02-energia', 'f7-webinar', 'f9-telejornal'],
    criteria: [
      { id: 'tudo-ligado', label: 'Tudo ligado e funcionando', hint: 'Conte energia, pilhas e lentes antes de testar.', verify: { engine: ['power'] } },
      { id: 'direcao', label: 'Saída AC na entrada AC', hint: 'Duas entradas não fecham o caminho da energia.', verify: { quiz: ['q04', 'q05', 'q08'] } },
      { id: 'regua', label: 'Régua multiplica tomadas', hint: 'Ligue a régua na tomada e os equipamentos na régua, nunca régua em régua.', verify: { quiz: ['q31', 'q42'] } },
      { id: 'ativo', label: 'Equipamento ativo repassa o sinal', hint: 'Conversores ativos também precisam de energia.', verify: { quiz: ['q19'] } }
    ]
  },
  {
    id: 'producao-corporativa', name: 'Produção corporativa', competence: 'producao-corporativa',
    desc: 'Webinar, reunião híbrida e produção enxuta com slides e corte.',
    phases: ['b2-reuniao', 'f7-webinar', 'f1-forum'],
    criteria: [
      { id: 'slides', label: 'Slides passando pelo corte', hint: 'A saída HDMI do notebook entra na captura ou na mesa de corte.', verify: { engine: ['slides', 'slides-corte'] } },
      { id: 'camera', label: 'Câmera no ar', hint: 'Uma câmera HDMI já basta para o estúdio do webinar.', verify: { engine: ['cam', 'cams'] } },
      { id: 'apresentador', label: 'Microfone da apresentadora no ar', hint: 'O headset XLR entra direto numa entrada da mesa de corte.', verify: { engine: ['mic', 'mic-headset'] } },
      { id: 'enxuto', label: 'Produção dentro da verba', hint: 'Não adicione equipamento que não entra no checklist.', verify: { engine: ['budget'] } },
      { id: 'corte', label: 'Corte junta as fontes antes da internet', hint: 'Nada de fonte direta na rede: o corte escolhe o programa.', verify: { quiz: ['q33', 'q37'] } }
    ]
  },
  {
    id: 'esportes', name: 'Esportes', competence: 'esportes',
    desc: 'Câmeras longe, narração, torcida, replay e equipe de jogo.',
    phases: ['f6-futsal', 'c25-final-campeonato', 'f6-futsal'],
    criteria: [
      { id: 'replay', label: 'Replay recebe câmera e volta ao ar', hint: 'Pelo menos uma câmera entra no servidor de replay.', verify: { engine: ['replay', 'replay-in'] } },
      { id: 'narração', label: 'Narração sem fio no ar', hint: 'Transmissor com pilha + receptor + entrada XLR na mesa.', verify: { engine: ['narra'] } },
      { id: 'torcida', label: 'Som da torcida no ar', hint: 'Microfone ambiente apontado para a arquibancada.', verify: { engine: ['torcida', 'amb'] } },
      { id: 'equipe', label: 'Operadores de corte e replay contratados', hint: 'Jogo ao vivo pede gente dedicada ao corte e ao replay.', verify: { engine: ['op', 'replay-op', 'crew'] } },
      { id: 'distancia', label: 'Câmeras do outro lado da quadra por SDI', hint: 'Cabo SDI aguenta a distância; HDMI não.', verify: { engine: ['sdi'] } }
    ]
  },
  {
    id: 'broadcast', name: 'Broadcast', competence: 'broadcast',
    desc: 'Telejornal, GC, teleprompter, câmera de ombro e encoder separado.',
    phases: ['f9-telejornal', 'f10-debate', 'f8-camara'],
    criteria: [
      { id: 'encoder', label: 'Programa pelo encoder separado', hint: 'Se o corte reiniciar, a live continua no ar.', verify: { engine: ['encoder'] } },
      { id: 'gc', label: 'Gerador de caracteres no ar', hint: 'A saída HDMI do GC entra numa captura do computador de corte.', verify: { engine: ['gc'] } },
      { id: 'camera-broadcast', label: 'Câmera broadcast ou PTZ no ar', hint: 'Câmera de ombro com saídas SDI ou PTZ no plenário.', verify: { engine: ['broadcast', 'ptz'] } },
      { id: 'retorno', label: 'Teleprompter ou gravador recebe o corte', hint: 'Não basta ter o equipamento: ele precisa receber a saída do corte.', verify: { engine: ['prompter', 'rec'] } },
      { id: 'separacao', label: 'Corte e transmissão em equipamentos distintos', hint: 'Encoder separado evita que um travamento derrube a live.', verify: { quiz: ['q34'] } }
    ]
  },
  {
    id: 'redundancia', name: 'Redundância', competence: 'redundancia',
    desc: 'Caminhos alternativos, gravação fora da live e energia conferida.',
    phases: ['f4-culto-completo', 'f10-debate', 'c26-festival-inverno'],
    criteria: [
      { id: 'separacao', label: 'Corte e transmissão separados', hint: 'O encoder publica; o corte apenas entrega o programa.', verify: { engine: ['encoder'] } },
      { id: 'gravacao', label: 'Gravação fora do caminho da live', hint: 'O gravador recebe o programa sem substituir o encoder.', verify: { engine: ['rec'] } },
      { id: 'backup', label: 'Rede cabeada e plano B', hint: 'Cabo RJ45 é o caminho principal; modem 4G entra se o link cair.', verify: { quiz: ['q26', 'q34'] } },
      { id: 'energia', label: 'Energia conferida na bancada', hint: 'Toda entrada obrigatória precisa receber cabo de uma fonte ativa.', verify: { engine: ['power'] } }
    ]
  },
  {
    id: 'diagnostico', name: 'Diagnóstico', competence: 'diagnostico',
    desc: 'Ler a recusa do motor, corrigir direção, tipo e energia sem punição.',
    phases: ['f0-03-imagem', 'f0-06-captura', 'f1-forum'],
    criteria: [
      { id: 'recusa', label: 'Encaixe recusado não trava o jogo', hint: 'O cabo recusado não entra na montagem; corrija e continue.', verify: { quiz: ['q38', 'q39'] } },
      { id: 'direcao', label: 'Saída com entrada, sempre do mesmo tipo', hint: 'O motivo "dir" aparece quando duas saídas são ligadas.', verify: { quiz: ['q08', 'q10', 'q41'] } },
      { id: 'tipo', label: 'Tipo errado pede conversor', hint: 'SDI na entrada HDMI: use conversor na direção correta.', verify: { quiz: ['q40'] } },
      { id: 'sintoma', label: 'Live parada: faltou rede ou energia', hint: 'Confira o cabo RJ45 e as entradas obrigatórias antes de culpar o equipamento.', verify: { quiz: ['q11', 'q28', 'q42'] } }
    ]
  }
];

// Anexa o dicionário mantendo os textos canônicos (ids e critérios intactos).
for (const a of CHAPTER_ASSESSMENTS) a.i18n = ASSESSMENT_I18N[a.id] || {};

export const CHAPTER_IDS = CHAPTER_ASSESSMENTS.map((a) => a.id);

export function assessmentById(chapterId) {
  if (!chapterId) return null;
  const key = String(chapterId).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return CHAPTER_ASSESSMENTS.find((a) => a.id === key || a.name.toLowerCase() === String(chapterId).toLowerCase()
    || a.competence === key) || null;
}

// Aceita um resultado de evaluate(), um estado de quiz, ou `{ evaluation, quiz }`.
function evidenceParts(evidence) {
  if (!isObj(evidence)) return { reqs: [], quiz: null };
  const evaluation = isObj(evidence.evaluation) ? evidence.evaluation
    : (Array.isArray(evidence.reqs) || 'allOk' in evidence ? evidence : null);
  const quiz = isObj(evidence.quiz) ? evidence.quiz
    : (isObj(evidence.answers) || Array.isArray(evidence.correct) || Array.isArray(evidence.correctIds) ? evidence : null);
  return { reqs: Array.isArray(evaluation?.reqs) ? evaluation.reqs : [], quiz };
}

function quizOk(quiz, id) {
  if (!quiz) return false;
  const answers = isObj(quiz.answers) ? quiz.answers : null;
  if (answers && isObj(answers[id])) return answers[id].ok === true;
  if (answers && typeof answers[id] === 'boolean') return answers[id];
  if (Array.isArray(quiz.correctIds) || Array.isArray(quiz.correct)) {
    return (quiz.correctIds || quiz.correct).includes(id);
  }
  if (isObj(quiz[id])) return quiz[id].ok === true;
  return quiz[id] === true;
}

function engineOk(reqs, ids) {
  return ids.some((id) => reqs.some((r) => isObj(r) && r.id === id && r.ok === true));
}

export function evaluateCriterion(criterion, evidence = {}) {
  const { reqs, quiz } = evidenceParts(evidence);
  const verify = criterion.verify || {};
  const byEngine = Array.isArray(verify.engine) ? engineOk(reqs, verify.engine) : false;
  const byQuiz = Array.isArray(verify.quiz) ? verify.quiz.every((id) => quizOk(quiz, id)) : false;
  return {
    id: criterion.id,
    label: criterion.label,
    hint: criterion.hint || '',
    source: byQuiz || !verify.engine ? 'quiz' : 'motor',
    ok: byEngine || byQuiz
  };
}

// Resultado puro: devolve a carreira atualizada sem mutar a recebida. Uma nota
// baixa aumenta `attempts` e guarda `lastScore`, mas nunca apaga competência antiga.
export function assessmentResult(career, chapterId, evidence = {}, options = {}) {
  const base = isObj(career) ? career : {};
  const assessment = assessmentById(chapterId);
  if (!assessment) {
    return { chapterId, name: null, ok: false, passed: false, score: 0, total: 0,
      criteria: [], newCompetencies: [], career: base, error: 'capítulo inexistente' };
  }
  const parts = evidenceParts(evidence);
  const criteria = assessment.criteria.map((c) => evaluateCriterion(c, parts));
  const score = criteria.filter((c) => c.ok).length;
  const total = criteria.length;
  const ok = total > 0 && score === total;
  const at = options.at || new Date().toISOString();
  const prev = isObj(base.assessments) ? (base.assessments[assessment.id] || {}) : {};
  const passed = prev.passed === true || ok;
  const newCompetencies = ok && prev.passed !== true ? [assessment.competence] : [];
  const entry = {
    passed,
    score,
    total,
    bestScore: Math.max(Number(prev.bestScore) || 0, score),
    lastScore: score,
    attempts: (Number(prev.attempts) || 0) + 1,
    passedAt: prev.passedAt || (ok ? at : null),
    at,
    criteria: criteria.filter((c) => c.ok).map((c) => c.id)
  };
  return {
    chapterId: assessment.id,
    name: assessment.name,
    ok,
    passed,
    score,
    total,
    criteria,
    newCompetencies,
    career: {
      ...base,
      assessments: { ...(isObj(base.assessments) ? base.assessments : {}), [assessment.id]: entry },
      competencies: {
        ...(isObj(base.competencies) ? base.competencies : {}),
        ...(passed ? { [assessment.competence]: true } : {})
      }
    }
  };
}

export function assessmentStatus(career) {
  const saved = isObj(career?.assessments) ? career.assessments : {};
  return CHAPTER_ASSESSMENTS.map((a) => {
    const entry = isObj(saved[a.id]) ? saved[a.id] : {};
    return {
      id: a.id, name: a.name, competence: a.competence,
      passed: entry.passed === true,
      score: Number(entry.bestScore) || 0,
      total: a.criteria.length,
      attempts: Number(entry.attempts) || 0,
      passedAt: entry.passedAt || null
    };
  });
}

// Texto: nomes/descrições/dicas em pt no dado; versão localizada sob demanda.
export const assessmentText = (field, lang = 'pt') => ccText(field, lang);
export const localizedAssessment = (assessment, lang = 'pt') => localizeAssessment(lang, assessment);
