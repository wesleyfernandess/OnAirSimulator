// Certificações internas do jogo. Não são acreditações profissionais externas.
// Cada certificação exige a conclusão de um conjunto de fases; a UI mostra progresso e badge.
// Adaptação para a main: módulo isolado, sem UI e sem launcher. A main só publica F1-F7;
// os grupos abaixo preservam os ids da homologação como contrato de conteúdo (fases futuras
// ou do módulo intro). Nada aqui registra credencial profissional fora do simulador.
import { INTRO_IDS } from './intro.js';
import {
  CERTIFICATION_I18N, CERTIFICATION_DESC_I18N, CERTIFICATION_DISCLAIMER,
  CERTIFICATION_SCOPE, ccText, localizeCertification
} from './career-i18n.js';

const ids = (list) => list.map((p) => (typeof p === 'string' ? p : p.id));

// Grupos da homologação reproduzidos como ids estáveis (a main não exporta esses arrays).
const INTRO = INTRO_IDS;
const OPERATOR = ['b1-gravacao', 'b2-reuniao'];
const CAMPAIGN2 = ['c1-esports', 'c2-aula-magna', 'c3-feira-negocios', 'c4-show-acustico', 'c5-podcast-plateia', 'c6-treinamento-encoder'];
const CAMPAIGN3 = ['c7-telejornal-gc', 'c8-festival-led', 'c9-movel-esportiva', 'c10-externa-4g', 'c11-formatura-telao', 'c12-podcast-ifb'];
const CAMPAIGN4 = ['c13-documentario-campo', 'c14-cozinha-ao-vivo', 'c15-arena-esports-2', 'c16-congresso-hibrido', 'c17-casamento-externo', 'c18-comedia-clube', 'c19-telemedicina'];
const CAMPAIGN5 = ['c20-aula-remota', 'c21-leilao-arte', 'c22-desfile-moda', 'c23-feira-agro', 'c24-culto-natal'];
const CAMPAIGN6 = ['c25-final-campeonato', 'c26-festival-inverno', 'c27-opera-legendas', 'c28-apuracao-eleitoral', 'c29-formatura-militar'];
const CAMPAIGN7 = ['c30-final-esportiva', 'c31-estudio-ptz-remoto'];

export const CERTIFICATIONS = [
  {
    id: 'montagem-basica',
    name: 'Montagem básica',
    desc: 'Câmera, monitor, energia, HDMI, áudio, conversor, captura e primeira transmissão.',
    phases: ids(INTRO),
    color: 'amber',
  },
  {
    id: 'operador-montagem',
    name: 'Operador de montagem',
    desc: 'Gravação local e reunião híbrida com tela, áudio e rede.',
    phases: ids(OPERATOR),
    color: 'green',
  },
  {
    id: 'fundamentos-live',
    name: 'Fundamentos de live',
    desc: 'Fórum, podcast e webinar com corte, áudio e transmissão.',
    phases: ['f1-forum', 'f2-podcast', 'f7-webinar'],
    color: 'blue',
  },
  {
    id: 'audio-ao-vivo',
    name: 'Áudio ao vivo',
    desc: 'Culto com PA, debate com retornos e podcast com quatro participantes.',
    phases: ['f3-culto', 'f10-debate', 'f15-podcast-4'],
    color: 'purple',
  },
  {
    id: 'video-broadcast',
    name: 'Vídeo broadcast',
    desc: 'Culto completo, Câmara Municipal e telejornal com SDI, gravação e GC.',
    phases: ['f4-culto-completo', 'f8-camara', 'f9-telejornal'],
    color: 'blue',
  },
  {
    id: 'esportes-ao-vivo',
    name: 'Esportes ao vivo',
    desc: 'Futsal, vôlei, basquete, futebol regional e kart com replay, GC e redundância.',
    phases: ['f6-futsal', 'c25-final-campeonato', 'c30-final-esportiva', 'c26-festival-inverno', 'c31-estudio-ptz-remoto'],
    color: 'green',
  },
  {
    id: 'redundancia-backup',
    name: 'Redundância e backup',
    desc: 'Encoder separado, modem 4G, gravação e caminhos alternativos.',
    phases: ['f4-culto-completo', 'f10-debate', 'c26-festival-inverno'],
    color: 'amber',
  },
  {
    id: 'producoes-profissionais',
    name: 'Produções profissionais',
    desc: 'E-sports, aula magna, feira, show acústico, podcast com plateia e treinamento com encoder.',
    phases: ids(CAMPAIGN2),
    color: 'purple',
  },
  {
    id: 'broadcast-avancado',
    name: 'Broadcast avançado',
    desc: 'Telejornal com GC, festival com LED, unidade móvel, externa 4G, formatura e podcast com IFB.',
    phases: ids(CAMPAIGN3),
    color: 'blue',
  },
  {
    id: 'temporada-completa',
    name: 'Temporada completa',
    desc: 'As 19 produções finais: documentário, cozinha, arena, congresso, casamento, comédia, telemedicina, aula, leilão, desfile, feira, Natal, campeonato, festival, ópera, eleição, formatura, final esportiva e estúdio remoto com PTZ/NDI/PoE.',
    phases: [...ids(CAMPAIGN4), ...ids(CAMPAIGN5), ...ids(CAMPAIGN6), ...ids(CAMPAIGN7)],
    color: 'amber',
  },
];

// Marca escopo e anexa o dicionário sem mexer nos ids nem nas fases exigidas.
for (const cert of CERTIFICATIONS) {
  cert.scope = CERTIFICATION_SCOPE;
  cert.internal = true;
  cert.disclaimer = CERTIFICATION_DISCLAIMER;
  cert.i18n = {
    name: CERTIFICATION_I18N[cert.id],
    desc: CERTIFICATION_DESC_I18N[cert.id]
  };
}

const done = (career, id) => Boolean(career?.phases?.[id]?.bestStars > 0);
const progressOf = (career, phases) => phases.filter((id) => done(career, id)).length;

// Devolve todas as certificações com estado e progresso. Não muta a carreira.
export function certificationState(career) {
  return CERTIFICATIONS.map((cert) => {
    const count = progressOf(career, cert.phases);
    const total = cert.phases.length;
    return { ...cert, count, total, earned: total > 0 && count === total, missing: cert.phases.filter((id) => !done(career, id)) };
  });
}

export function earnedCertifications(career) {
  return certificationState(career).filter((c) => c.earned);
}

export function certificationSummary(career) {
  const state = certificationState(career);
  return { earned: state.filter((c) => c.earned).length, total: state.length, state };
}

// Texto: rótulos canônicos em pt e cópia localizada; o aviso de escopo interno acompanha tudo.
export const certificationText = (field, lang = 'pt') => ccText(field, lang);
export const localizedCertification = (cert, lang = 'pt') => localizeCertification(lang, cert);
export const certificationDisclaimer = (lang = 'pt') => ccText(CERTIFICATION_DISCLAIMER, lang);
