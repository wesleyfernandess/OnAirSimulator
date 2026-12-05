// Reabastece o backlog persistente sem duplicar tarefas. Uso: node tools/homologacao/update-backlog.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const file = join(root, 'homologacao', 'backlog.json');
const data = JSON.parse(readFileSync(file, 'utf8'));

const tasks = [
  {
    id: 'P1-008', area: 'carreira', priority: 'P1',
    title: 'Carreira inicial A1-A8 com instrutor e promoção por competência',
    status: 'VALIDATED', dependsOn: ['P1-006'],
    files: ['src/data/intro.js', 'src/data/career.js', 'src/ui/app.js', 'tests/e2e/qa_carreira_inicial.py'],
    acceptance: 'Oito etapas curtas, instrução contextual, erro sem punição permanente, promoção para Operador de montagem na A8 e saves antigos preservados.',
    evidence: ['tests/e2e/qa_carreira_inicial.py', 'tests/career.test.mjs']
  },
  {
    id: 'P1-009', area: 'carreira', priority: 'P1',
    title: 'Capítulo Operador de montagem B1 gravação local e B2 reunião híbrida',
    status: 'VALIDATED', dependsOn: ['P1-008'],
    files: ['src/data/operator.js', 'src/data/solutions.js', 'tests/e2e/qa_operador.py'],
    acceptance: 'B1 local sem internet com distribuidor e gravadores; B2 híbrida com tela local e transmissão; F1 só depois de B2.',
    evidence: ['tests/e2e/qa_operador.py']
  },
  {
    id: 'P1-010', area: 'catalogo', priority: 'P1',
    title: 'Taxonomia de 12 departamentos, categorias e subcategorias',
    status: 'VALIDATED', dependsOn: ['P1-001'],
    files: ['src/data/taxonomy.js', 'src/data/equipment.js', 'tests/catalog.test.mjs'],
    acceptance: 'Fonte única, todos os itens classificados, campos department/category/subcategory/kind/tier/capacity/tags e zero IDs quebrados.',
    evidence: ['tests/catalog.test.mjs', 'docs/planejamento/catalogo-taxonomia.md']
  },
  {
    id: 'P1-011', area: 'catalogo', priority: 'P1',
    title: 'Aba Equipe separada e catálogo contextual do iniciante',
    status: 'VALIDATED', dependsOn: ['P1-010'],
    files: ['src/ui/app.js', 'index.html', 'tests/e2e/qa_catalogo.py'],
    acceptance: 'Equipe fora da bancada física, catálogo reduzido em A1-A8/B1-B2, catálogo completo em produção/Sandbox e mobile funcional.',
    evidence: ['tests/e2e/qa_catalogo.py']
  },
  {
    id: 'P1-012', area: 'catalogo', priority: 'P1',
    title: 'Variantes funcionais e expansão da equipe para 17 funções',
    status: 'VALIDATED', dependsOn: ['P1-010'],
    files: ['src/data/equipment.js', 'src/data/roles.js', 'src/data/taxonomy.js', 'tests/catalog.test.mjs'],
    acceptance: '122 itens, 117 selecionáveis, 17 profissionais, capacidades reais de portas e nenhuma variante cosmética.',
    evidence: ['tests/catalog.test.mjs', 'homologacao/data.json']
  },
  {
    id: 'P1-013', area: 'academia', priority: 'P1',
    title: 'Academia com 20 exercícios',
    status: 'VALIDATED', dependsOn: ['P3-001'],
    files: ['src/data/academy.js', 'tests/academy.test.mjs', 'tests/e2e/qa_academy.py'],
    acceptance: '20 exercícios, IDs antigos preservados, solução validada pelo motor e progresso isolado da carreira.',
    evidence: ['tests/e2e/qa_academy.py']
  },
  {
    id: 'P1-014', area: 'sos', priority: 'P1',
    title: 'Plantão SOS com 20 chamados',
    status: 'VALIDATED', dependsOn: ['P3-003'],
    files: ['src/data/sos.js', 'src/ui/sos.js', 'tests/sos.test.mjs', 'tests/e2e/qa_sos.py'],
    acceptance: '20 chamados reproduzíveis, categorizados, solucionáveis e isolados da carreira.',
    evidence: ['tests/e2e/qa_sos.py']
  },
  {
    id: 'P1-015', area: 'campanha', priority: 'P1',
    title: 'Seis fases novas C1-C6 sem duplicar assinaturas',
    status: 'VALIDATED', dependsOn: ['P1-007'],
    files: ['src/data/campaign2.js', 'src/data/briefings.js', 'src/data/solutions.js', 'tests/campaign2.test.mjs', 'tests/e2e/qa_campaign2.py'],
    acceptance: 'E-sports, aula magna, feira, show acústico, podcast com plateia e treinamento com encoder; referência/alternativa, 3 estrelas, verba e findProblem nulo.',
    evidence: ['tests/e2e/qa_campaign2.py']
  },
  {
    id: 'P2-003', area: 'experiencia', priority: 'P2',
    title: 'Dificuldade recomendada e próxima missão',
    status: 'VALIDATED', dependsOn: ['P2-001'],
    files: ['src/data/briefings.js', 'src/ui/app.js', 'tests/catalog.test.mjs'],
    acceptance: 'Treinamento travado, fases guiadas em Fácil, recomendação por nível e próxima missão destacada.',
    evidence: ['tests/e2e/qa_carreira_inicial.py', 'tests/e2e/qa_catalogo.py']
  },
  {
    id: 'P2-004', area: 'campanha', priority: 'P2',
    title: 'Ampliar a campanha de 36 para ~60 fases',
    status: 'PENDING', dependsOn: ['P1-015', 'P2-008'],
    files: ['src/data/campaign2.js', 'src/data/briefings.js', 'src/data/solutions.js'],
    acceptance: 'Novas fases com eixo próprio, sem duplicar assinaturas, referência/alternativa, 3 estrelas e QA.',
    evidence: []
  },
  {
    id: 'P2-005', area: 'catalogo', priority: 'P2',
    title: 'Ampliar a biblioteca de 122 para ~400 itens',
    status: 'PENDING', dependsOn: ['P1-012'],
    files: ['src/data/equipment.js', 'src/data/taxonomy.js', 'src/data/roles.js'],
    acceptance: 'Novas famílias com capacidade real, sem cosméticos; registrar separadamente equipamentos, acessórios, cabos, consumíveis e profissionais.',
    evidence: []
  },
  {
    id: 'P2-006', area: 'assets', priority: 'P2',
    title: 'Auditoria visual e assets específicos',
    status: 'PENDING', dependsOn: ['P1-012'],
    files: ['assets/icons/', 'src/data/equipment.js'],
    acceptance: 'Corrigir gimbal/monopé/câmera/mesa/encoder/replay/profissionais e criar arte para variantes sem reutilização enganosa.',
    evidence: []
  },
  {
    id: 'P2-007', area: 'motor', priority: 'P2',
    title: 'Extensões de motor: P10, fibra, NDI, PoE, Dante, intercom, tally',
    status: 'PENDING', dependsOn: ['P1-010'],
    files: ['src/engine/graph.js', 'src/data/ports.js', 'src/data/equipment.js'],
    acceptance: 'Contratos incrementais, testes negativos e nenhuma conexão de controle tratada como programa.',
    evidence: []
  },
  {
    id: 'P2-008', area: 'campanha', priority: 'P2',
    title: 'Reorganizar níveis e competências das fases existentes',
    status: 'PENDING', dependsOn: ['P1-008', 'P1-009'],
    files: ['src/data/briefings.js', 'src/data/career.js'],
    acceptance: 'Entrevista/webinar/podcast em ordem pedagógica, capítulos coerentes e saves preservados.',
    evidence: []
  },
  {
    id: 'ONLINE-001', area: 'online', priority: 'P2',
    title: 'Schema Supabase, RLS e Edge Functions',
    status: 'RUNNING', dependsOn: ['P1-008'],
    files: ['supabase/migrations/', 'supabase/functions/', 'tests/supabase.test.mjs'],
    acceptance: 'Tabelas centrais, RLS, ranking público seguro, start-run/submit-run com validação e testes estáticos.',
    evidence: []
  },
  {
    id: 'ONLINE-002', area: 'online', priority: 'P2',
    title: 'Camada de serviços, persistência e sincronização',
    status: 'RUNNING', dependsOn: ['ONLINE-001'],
    files: ['src/services/', 'src/config/supabase.js', 'tests/services.test.mjs'],
    acceptance: 'Modo visitante, OTP via SDK quando configurado, fila/debounce, conflito por revisão, migração explícita e rankings vazios sem backend.',
    evidence: []
  },
  {
    id: 'ONLINE-003', area: 'online', priority: 'P2',
    title: 'UI de conta, OTP, status de sync e rankings',
    status: 'PENDING', dependsOn: ['ONLINE-002'],
    files: ['src/ui/auth.js', 'src/ui/rankings.js', 'index.html', 'src/ui/app.js'],
    acceptance: 'Modal acessível, modo visitante, mensagem clara sem configuração, sem fake login; rankings com estado vazio.',
    evidence: []
  },
  {
    id: 'ONLINE-004', area: 'online', priority: 'P2',
    title: 'Documentação, segurança e QA online',
    status: 'RUNNING', dependsOn: ['ONLINE-001'],
    files: ['docs/online/'],
    acceptance: 'Arquitetura, threat model, setup local, plano de QA e limites declarados.',
    evidence: []
  },
  {
    id: 'ONLINE-005', area: 'online', priority: 'P2',
    title: 'Provisionar Supabase autorizado, SMTP e validar OTP/sync reais',
    status: 'BLOCKED', dependsOn: ['ONLINE-001', 'ONLINE-002', 'ONLINE-003'],
    files: ['docs/online/local-setup.md'],
    acceptance: 'Projeto sob controle da equipe, SMTP testado, dois navegadores sincronizados, RLS e ranking validados. Sem credenciais no repositório.',
    evidence: []
  },
  {
    id: 'P2-009', area: 'operacao', priority: 'P3',
    title: 'Inspector, planta física, ensaio e imprevistos operacionais',
    status: 'PENDING', dependsOn: ['P2-007'],
    files: ['src/ui/', 'src/engine/'],
    acceptance: 'Inspector derivado do modelo, planta 2D compartilhando IDs, ensaio e falhas reproduzíveis.',
    evidence: []
  },
  {
    id: 'P2-010', area: 'campanha', priority: 'P2',
    title: 'Fases C7-C12 e campanha de 42 fases',
    status: 'RUNNING', dependsOn: ['P1-015'],
    files: ['src/data/campaign3.js', 'src/data/briefings.js', 'src/data/solutions.js', 'tests/campaign3.test.mjs'],
    acceptance: 'Seis fases novas com eixo próprio, ref/alt, 3 estrelas, verba, findProblem nulo e testes.',
    evidence: []
  },
  {
    id: 'P2-011', area: 'catalogo', priority: 'P2',
    title: 'Ampliar catálogo para ~152 itens com variantes reais',
    status: 'RUNNING', dependsOn: ['P1-012'],
    files: ['src/data/equipment.js', 'src/data/taxonomy.js', 'src/data/roles.js', 'tests/catalog.test.mjs'],
    acceptance: 'Cerca de 30 variantes funcionais, portas/capacidades reais, taxonomia válida e testes.',
    evidence: []
  },
  {
    id: 'P2-012', area: 'interface', priority: 'P2',
    title: 'Inspector de equipamento e painel de recordes',
    status: 'RUNNING', dependsOn: ['P1-010'],
    files: ['src/ui/inspector.js', 'src/ui/records.js', 'tests/e2e/qa_inspector.py', 'tests/e2e/qa_records.py'],
    acceptance: 'Inspector derivado do modelo, portas/estado/conexões, recordes e certificações sem dados inventados.',
    evidence: []
  },
  {
    id: 'P2-013', area: 'carreira', priority: 'P2',
    title: 'Certificações internas por competência',
    status: 'VALIDATED', dependsOn: ['P1-008'],
    files: ['src/data/certifications.js', 'src/ui/app.js', 'tests/certifications.test.mjs', 'tests/e2e/qa_certifications.py'],
    acceptance: 'Certificações com fases existentes, progresso, badges na carreira e QA.',
    evidence: ['tests/certifications.test.mjs', 'tests/e2e/qa_certifications.py']
  },
  {
    id: 'P2-014', area: 'campanha', priority: 'P2',
    title: 'Campanha de ~60 fases',
    status: 'PENDING', dependsOn: ['P2-010'],
    files: ['src/data/campaign3.js', 'src/data/campaign4.js'],
    acceptance: 'Completar as fases restantes com eixos próprios e QA.',
    evidence: []
  },
  {
    id: 'P2-015', area: 'catalogo', priority: 'P2',
    title: 'Biblioteca de ~400 itens',
    status: 'PENDING', dependsOn: ['P2-011'],
    files: ['src/data/equipment.js', 'src/data/taxonomy.js'],
    acceptance: 'Expandir famílias com capacidade real e registrar o que depende de motor novo.',
    evidence: []
  },
  {
    id: 'P2-016', area: 'operacao', priority: 'P2',
    title: 'Planta 2D, ensaio, imprevistos e operação integrada',
    status: 'PENDING', dependsOn: ['P2-012'],
    files: ['src/ui/', 'src/engine/', 'simulador-corte/'],
    acceptance: 'Planta compartilhando IDs, ensaio, falhas reproduzíveis e fontes reais no corte.',
    evidence: []
  },
  {
    id: 'P5-002', area: 'entrega', priority: 'P5',
    title: 'PR único consolidado para o Wesley',
    status: 'PENDING', dependsOn: ['P1-015', 'P2-004', 'ONLINE-003'],
    files: ['RELATORIO-FINAL.md', 'release-homologacao/'],
    acceptance: 'Um único PR contra main, commits organizados, sem merge, com evidências e limitações.',
    evidence: []
  }
];

const byId = new Map(data.tasks.map((t) => [t.id, t]));
for (const t of tasks) byId.set(t.id, { ...(byId.get(t.id) || {}), ...t, updatedAt: new Date().toISOString() });
data.tasks = [...byId.values()];
data.updatedAt = new Date().toISOString();
writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log(`backlog: ${data.tasks.length} tarefas (${tasks.length} atualizadas)`);
