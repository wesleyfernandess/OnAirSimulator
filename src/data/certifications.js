// Certificações internas do jogo. Não são acreditações profissionais externas.
// Cada certificação exige a conclusão de um conjunto de fases; a UI mostra progresso e badge.
import { INTRO, OPERATOR, CAMPAIGN2, CAMPAIGN3, CAMPAIGN4, CAMPAIGN5, CAMPAIGN6, CAMPAIGN7 } from './briefings.js';

const ids = (list) => list.map((p) => (typeof p === 'string' ? p : p.id));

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
    phases: ['f6-futsal', 'f17-volei', 'f18-basquete', 'f19-futebol', 'f20-kart'],
    color: 'green',
  },
  {
    id: 'redundancia-backup',
    name: 'Redundância e backup',
    desc: 'Encoder separado, modem 4G, gravação e caminhos alternativos.',
    phases: ['f4-culto-completo', 'f10-debate', 'f19-futebol'],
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
