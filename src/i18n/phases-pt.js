// Mapa PT de paridade para as 60 fases canônicas (issue #10).
// Em PT o texto editorial é o próprio original de src/data/briefings.js:
// este módulo referencia a fonte para não duplicar conteúdo. notes/rundown
// entram apenas nas 20 fases F1-F20, as mesmas traduzidas em EN/ES, para que
// a paridade estrutural dos três dicionários seja exata.
import { ALL_PHASES } from '../data/briefings.js';

const WITH_NOTES = new Set([
  'f1-forum',
  'f2-podcast',
  'f3-culto',
  'f4-culto-completo',
  'f5-show',
  'f6-futsal',
  'f7-webinar',
  'f8-camara',
  'f9-telejornal',
  'f10-debate',
  'f11-formatura',
  'f12-leilao',
  'f13-casamento',
  'f14-entrevista',
  'f15-podcast-4',
  'f16-congresso',
  'f17-volei',
  'f18-basquete',
  'f19-futebol',
  'f20-kart'
]);

export const PHASES_PT = Object.freeze(Object.fromEntries(
  ALL_PHASES.map((phase) => {
    const entry = {
      title: phase.title,
      summary: phase.summary,
      client: phase.client,
      chapter: phase.chapter
    };
    if (WITH_NOTES.has(phase.id) && Array.isArray(phase.notes) && Array.isArray(phase.rundown)) {
      entry.notes = [...phase.notes];
      entry.rundown = phase.rundown.map((row) => (Array.isArray(row) ? [...row] : row));
    }
    return [phase.id, entry];
  })
));

export default PHASES_PT;
