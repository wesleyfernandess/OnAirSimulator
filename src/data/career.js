// Carreira: cargos exibidos ao jogador conforme o tutorial e o nível.
// O tutorial é a primeira promoção: quem conclui o primeiro dia deixa de ser assistente.
export const CAREER_ROLES = [
  { minLevel: 1, name: 'Assistente de montagem', desc: 'Aprende portas, cabos e energia no primeiro dia.' },
  { minLevel: 2, name: 'Operador de montagem', desc: 'Monta a bancada e testa o sinal sozinho.' },
  { minLevel: 3, name: 'Operador de corte', desc: 'Corta as fontes e mantém o programa no ar.' },
  { minLevel: 5, name: 'Técnico de vídeo', desc: 'Cuida de conversores, distribuição e monitoração.' },
  { minLevel: 7, name: 'Coordenador técnico', desc: 'Organiza a equipe e a estrutura da produção.' },
  { minLevel: 10, name: 'Diretor técnico', desc: 'Responde pela produção inteira e pelas decisões difíceis.' },
];

// O tutorial concluído promove a operador mesmo com 1 estrela (o jogador venceu o primeiro dia).
export function roleFor(career, level) {
  const tutorialDone = !!career?.phases?.['f0-tutorial'];
  let idx = 0;
  if (tutorialDone || level >= 2) idx = 1;
  for (let i = 0; i < CAREER_ROLES.length; i++) {
    if (level >= CAREER_ROLES[i].minLevel) idx = Math.max(idx, i);
  }
  return CAREER_ROLES[idx].name;
}

export function nextRole(role) {
  const i = CAREER_ROLES.findIndex((r) => r.name === role);
  return i >= 0 ? CAREER_ROLES[i + 1] || null : null;
}
