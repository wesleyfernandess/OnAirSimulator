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
    status: 'VALIDATED', dependsOn: ['P1-015', 'P2-008'],
    files: ['src/data/campaign2.js', 'src/data/briefings.js', 'src/data/solutions.js'],
    acceptance: 'Novas fases com eixo próprio, sem duplicar assinaturas, referência/alternativa, 3 estrelas e QA.',
    evidence: ['src/data/campaign4.js', 'src/data/campaign5.js', 'src/data/campaign6.js', 'tests/campaign4.test.mjs', 'tests/campaign5.test.mjs', 'tests/campaign6.test.mjs', 'npm test']
  },
  {
    id: 'P2-005', area: 'catalogo', priority: 'P2',
    title: 'Ampliar a biblioteca de 122 para ~400 itens',
    status: 'VALIDATED', dependsOn: ['P1-012'],
    files: ['src/data/equipment.js', 'src/data/taxonomy.js', 'src/data/roles.js'],
    acceptance: 'Novas famílias com capacidade real, sem cosméticos; registrar separadamente equipamentos, acessórios, cabos, consumíveis e profissionais.',
    evidence: ['src/data/equipment-extra-a.js', 'src/data/equipment-extra-b.js', 'src/data/equipment-extra-c.js', 'tests/catalog-expansion.test.mjs', 'homologacao/data.json']
  },
  {
    id: 'P2-006', area: 'assets', priority: 'P2',
    title: 'Auditoria visual e assets específicos',
    status: 'VALIDATED', dependsOn: ['P1-012'],
    files: ['assets/icons/', 'tests/catalog-icons.test.mjs', 'src/ui/icons.js'],
    acceptance: 'Auditoria automatizada dos 420 itens: toda chave de icon existe no mapa, todo img existe no index.json e no disco, item sem arte usa ícone genérico válido. Arte própria das variantes segue como pendência separada.',
    evidence: ['tests/catalog-icons.test.mjs', 'homologacao/evidencias/assets-audit.md', 'src/ui/icons.js']
  },
  {
    id: 'P2-007', area: 'motor', priority: 'P2',
    title: 'Extensões de motor: P10, fibra, NDI, PoE, Dante, intercom, tally',
    status: 'VALIDATED', dependsOn: ['P1-010'],
    files: ['src/engine/graph.js', 'src/data/ports.js', 'src/data/equipment.js'],
    acceptance: 'Contratos incrementais, testes negativos e nenhuma conexão de controle tratada como programa.',
    evidence: ['src/data/ports.js', 'src/engine/graph.js', 'tests/engine.test.mjs', 'tests/catalog.test.mjs']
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
  { id: 'P2-004', area: 'campanha', priority: 'P2', title: 'Ampliar a campanha para ~60 fases (subdividida)', status: 'BLOCKED', dependsOn: ['P2-020', 'P2-021', 'P2-022'], files: ['src/data/campaign4.js', 'src/data/campaign5.js', 'src/data/campaign6.js'], acceptance: 'Subdividida em P2-020, P2-021 e P2-022.', evidence: [] },
  { id: 'P2-005', area: 'catalogo', priority: 'P2', title: 'Biblioteca de ~420 itens (subdividida)', status: 'BLOCKED', dependsOn: ['P2-023', 'P2-024', 'P2-025'], files: ['src/data/equipment.js'], acceptance: 'Subdividida em P2-023, P2-024 e P2-025.', evidence: [] },
  { id: 'P2-014', area: 'campanha', priority: 'P2', title: 'Campanha de ~60 fases (subdividida)', status: 'BLOCKED', dependsOn: ['P2-020', 'P2-021', 'P2-022'], files: ['src/data/campaign4.js'], acceptance: 'Subdividida em P2-020..P2-022.', evidence: [] },
  { id: 'P2-015', area: 'catalogo', priority: 'P2', title: 'Biblioteca de ~400 itens (subdividida)', status: 'BLOCKED', dependsOn: ['P2-023', 'P2-024', 'P2-025'], files: ['src/data/equipment.js'], acceptance: 'Subdividida em P2-023..P2-025.', evidence: [] },
  { id: 'P2-016', area: 'operacao', priority: 'P2', title: 'Planta/ensaio/operação (subdividida)', status: 'BLOCKED', dependsOn: ['P2-027', 'P2-028'], files: ['src/ui/'], acceptance: 'Subdividida em P2-027/P2-028.', evidence: [] },
  { id: 'P2-007', area: 'motor', priority: 'P2', title: 'Motor restante: roteamento, comprimento, redundância e protocolos', status: 'PENDING', dependsOn: ['P2-011'], files: ['src/engine/graph.js', 'src/data/ports.js'], acceptance: 'Portas novas já validadas; falta roteamento interno, comprimento, redundância e semântica de PoE/NDI/Dante.', evidence: ['tests/motor-expansion.test.mjs'] },
  { id: 'P2-009', area: 'operacao', priority: 'P2', title: 'Inspector/planta/ensaio (subdividida)', status: 'BLOCKED', dependsOn: ['P2-027', 'P2-028'], files: ['src/ui/'], acceptance: 'Inspector pronto; planta/ensaio em P2-027/P2-028.', evidence: [] },
  { id: 'ONLINE-003', area: 'online', priority: 'P2', title: 'UI de conta, OTP, status de sync e rankings', status: 'VALIDATED', dependsOn: ['ONLINE-002'], files: ['src/ui/online.js', 'src/ui/app.js', 'index.html'], acceptance: 'UI visitante/OTP/rankings com fallback e QA.', evidence: ['tests/e2e/qa_online.py'] },
  { id: 'P5-002', area: 'entrega', priority: 'P5', title: 'PR único consolidado para o Wesley', status: 'BLOCKED', dependsOn: ['P2-020', 'P2-021', 'P2-022', 'P2-023', 'P2-024', 'P2-025', 'ONLINE-006'], files: ['RELATORIO-FINAL.md'], acceptance: 'Só depois do escopo global e da revisão do Eddy.', evidence: [] },
  { id: 'P2-010', area: 'campanha', priority: 'P2', title: 'Fases C7-C12 e campanha de 42 fases', status: 'VALIDATED', dependsOn: ['P1-015'], files: ['src/data/campaign3.js', 'tests/campaign3.test.mjs'], acceptance: '6 fases novas validadas; 42 fases.', evidence: ['tests/campaign3.test.mjs', 'tests/e2e/qa_campaign3.py'] },
  { id: 'P2-011', area: 'catalogo', priority: 'P2', title: 'Catálogo de 167 itens e 24 tipos de porta', status: 'VALIDATED', dependsOn: ['P1-012'], files: ['src/data/equipment.js', 'src/data/ports.js'], acceptance: 'Variantes e portas novas com testes.', evidence: ['tests/catalog.test.mjs', 'tests/motor-expansion.test.mjs'] },
  { id: 'P2-012', area: 'interface', priority: 'P2', title: 'Inspector e painel de recordes', status: 'VALIDATED', dependsOn: ['P1-010'], files: ['src/ui/inspector.js', 'src/ui/records.js'], acceptance: 'Inspector e recordes com QA.', evidence: ['tests/e2e/qa_inspector.py', 'tests/e2e/qa_records.py'] },
  { id: 'P2-020', area: 'campanha', priority: 'P2', title: 'Fases C13-C18', status: 'VALIDATED', dependsOn: ['P2-010'], files: ['src/data/campaign4.js', 'src/data/solutions-campaign4.js', 'tests/campaign4.test.mjs'], acceptance: '6 fases novas com ref/alt, 3 estrelas, verba e QA.', evidence: ["src/data/campaign4.js","tests/campaign4.test.mjs"] },
  { id: 'P2-021', area: 'campanha', priority: 'P2', title: 'Fases C19-C24', status: 'VALIDATED', dependsOn: ['P2-020'], files: ['src/data/campaign5.js', 'src/data/solutions-campaign5.js', 'tests/campaign5.test.mjs'], acceptance: '6 fases novas com ref/alt, 3 estrelas, verba e QA.', evidence: ["src/data/campaign5.js","tests/campaign5.test.mjs"] },
  { id: 'P2-022', area: 'campanha', priority: 'P2', title: 'Fases C25-C30', status: 'VALIDATED', dependsOn: ['P2-021'], files: ['src/data/campaign6.js', 'src/data/solutions-campaign6.js', 'tests/campaign6.test.mjs'], acceptance: '6 fases novas com ref/alt, 3 estrelas, verba e QA.', evidence: ["src/data/campaign6.js","tests/campaign6.test.mjs"] },
  { id: 'P2-023', area: 'catalogo', priority: 'P2', title: 'Expandir vídeo/broadcast para ~200 itens', status: 'VALIDATED', dependsOn: ['P2-011'], files: ['src/data/equipment.js', 'src/data/taxonomy.js', 'tests/catalog.test.mjs'], acceptance: 'Novas variantes de câmera, switcher, captura, monitor, gravação, replay/GC/playback com capacidade real.', evidence: ["src/data/equipment-extra-a.js","tests/catalog-expansion.test.mjs"] },
  { id: 'P2-024', area: 'catalogo', priority: 'P2', title: 'Expandir áudio/comunicação para ~250 itens', status: 'VALIDATED', dependsOn: ['P2-023'], files: ['src/data/equipment.js', 'src/data/taxonomy.js'], acceptance: 'Mesas, interfaces, stageboxes, microfones, intercom, tally e retornos com portas reais.', evidence: ["src/data/equipment-extra-b.js","tests/catalog-expansion.test.mjs"] },
  { id: 'P2-025', area: 'catalogo', priority: 'P2', title: 'Expandir rede/energia/suportes/estrutura para ~420 itens', status: 'VALIDATED', dependsOn: ['P2-024'], files: ['src/data/equipment.js', 'src/data/taxonomy.js'], acceptance: 'Famílias restantes com capacidade real e sem cosméticos.', evidence: ["src/data/equipment-extra-c.js","tests/catalog-expansion.test.mjs"] },
  { id: 'P2-026', area: 'assets', priority: 'P2', title: 'Auditoria visual e assets específicos', status: 'PENDING', dependsOn: ['P2-011'], files: ['assets/icons/', 'src/data/equipment.js'], acceptance: 'Corrigir reutilizações enganosas e criar arte para novas famílias.', evidence: [] },
  { id: 'P2-027', area: 'operacao', priority: 'P2', title: 'Planta física 2D e visita técnica', status: 'PENDING', dependsOn: ['P2-012'], files: ['src/ui/', 'src/data/venues.js'], acceptance: 'Planta com zonas, distâncias, energia/rede e visita que altera a montagem.', evidence: [] },
  { id: 'P2-028', area: 'operacao', priority: 'P2', title: 'Ensaio, imprevistos e ciclo completo do evento', status: 'PENDING', dependsOn: ['P2-027'], files: ['src/data/', 'src/ui/'], acceptance: 'Ensaio, falhas reproduzíveis e etapas do evento integradas.', evidence: [] },
  { id: 'P2-029', area: 'produtora', priority: 'P2', title: 'Produtora, patrimônio, estoque, contratos e agenda', status: 'PENDING', dependsOn: ['P2-028'], files: ['src/data/', 'src/ui/'], acceptance: 'Gestão inicial com contratos validados e sem economia quebrada.', evidence: [] },
  { id: 'P2-030', area: 'produtora', priority: 'P2', title: 'Equipe, logística, veículos e manutenção', status: 'PENDING', dependsOn: ['P2-029'], files: ['src/data/', 'src/ui/'], acceptance: 'Área de equipe e logística com consequências reais.', evidence: [] },
  { id: 'P2-031', area: 'conteudo', priority: 'P2', title: 'Presets, comparador, editor de fases e i18n', status: 'PENDING', dependsOn: ['P2-030'], files: ['src/ui/', 'src/data/'], acceptance: 'Ferramentas declarativas com validação e import/export seguro.', evidence: [] },
  { id: 'P2-032', area: 'carreira', priority: 'P2', title: 'Teste prático de corte para promoção a Operador de corte', status: 'VALIDATED', dependsOn: ['P1-008'], files: ['simulador-corte/index.html', 'src/data/career.js', 'src/ui/app.js', 'tests/career.test.mjs', 'tests/e2e/qa_corte.py'], acceptance: 'Cargo exige 80% de acertos em 8+ comandos; resultado persistido e exibido na carreira.', evidence: ['tests/career.test.mjs', 'tests/e2e/qa_corte.py', 'simulador-corte/index.html'] },
  { id: 'ISS-002', area: 'interface', priority: 'P2', issue: 2, title: 'Bancada: zonas, cards compactos, cabos ortogonais e filtros', status: 'VALIDATED', dependsOn: ['P1-012'], files: ['src/ui/board.js', 'src/ui/app.js', 'index.html', 'tests/board.test.mjs', 'tests/e2e/qa_board.py'], acceptance: 'Zonas Palco/Régie/Saída, snap, filtros de cabo, legibilidade mobile e F1 jogável.', evidence: ["src/ui/board.js","tests/board.test.mjs","tests/e2e/qa_board.py"] },
  { id: 'ISS-004', area: 'motor', priority: 'P2', issue: 4, title: 'Ensaio, distância de cabo, phantom e redundância', status: 'IMPLEMENTED', dependsOn: ['P2-007'], files: ['src/engine/graph.js', 'src/data/ports.js', 'src/data/equipment.js', 'tests/engine-ptz.test.mjs'], acceptance: 'Falhas sem contingência, sucesso com contingência e limites de cabo testados.', evidence: ["src/data/rehearsal.js","src/ui/rehearsal-panel.js","tests/rehearsal.test.mjs"] },
  { id: 'ISS-005', area: 'operacao', priority: 'P2', issue: 5, title: 'Operação derivada da montagem', status: 'VALIDATED', dependsOn: ['ISS-004'], files: ['operacao/', 'tests/operation.test.mjs', 'tests/e2e/qa_operacao.py'], acceptance: 'Fontes vêm da bancada; sem fonte montada não há corte; CUT e comandos funcionam.', evidence: ["operacao/","tests/operation.test.mjs","tests/e2e/qa_operacao.py"] },
  { id: 'ISS-010', area: 'i18n', priority: 'P2', issue: 10, title: 'PT/EN/ES com seletor, fallback e persistência', status: 'IMPLEMENTED', dependsOn: ['P1-011'], files: ['src/i18n/', 'tests/i18n.test.mjs'], acceptance: 'Detecção, fallback en, dicionários em paridade e localização sem quebrar IDs.', evidence: ["src/i18n/phases-en.js","src/i18n/phases-es.js","tests/i18n-phases.test.mjs"] },
  { id: 'ISS-012', area: 'tempo', priority: 'P2', issue: 12, title: 'Cronômetro de montagem com pausa e recorde', status: 'VALIDATED', dependsOn: ['P1-008'], files: ['src/data/timer.js', 'tests/timer.test.mjs'], acceptance: 'Pausa/retomada/reload/reset e melhor tempo por fase.', evidence: ["src/data/timer.js","src/ui/timer-ui.js","tests/timer.test.mjs","tests/e2e/qa_timer_lang.py"] },
  { id: 'ISS-016', area: 'economia', priority: 'P2', issue: 16, title: 'Fechamento financeiro, patrimônio e idempotência', status: 'IMPLEMENTED', dependsOn: ['P1-008'], files: ['src/data/finance.js', 'tests/finance.test.mjs'], acceptance: 'Receita, despesas, lucro, margem, compra e caixa atualizado uma vez.', evidence: ["src/ui/shop.js","tests/shop.test.mjs","tests/e2e/qa_day_shop.py"] },
  { id: 'ISS-017', area: 'eventos', priority: 'P2', issue: 17, title: 'Dia do evento com perguntas, pedidos e satisfação', status: 'VALIDATED', dependsOn: ['ISS-012'], files: ['src/data/events.js', 'tests/events.test.mjs'], acceptance: 'Agenda, 12 acontecimentos, resolução única e resumo final.', evidence: ["src/ui/day-panel.js","tests/day-panel.test.mjs","tests/e2e/qa_day_shop.py"] },
  { id: 'ISS-020', area: 'interface', priority: 'P2', issue: 20, title: 'Erros explicados e dicas progressivas', status: 'VALIDATED', dependsOn: ['P1-011'], files: ['src/ui/app.js', 'tests/e2e/qa_board.py'], acceptance: 'Equipamento/porta/motivo/sugestão, dica longa na reincidência e fase concluível.', evidence: ["src/ui/app.js","tests/e2e/qa_board.py","tests/e2e/qa_carreira_inicial.py"] },
  { id: 'ISS-022', area: 'motor', priority: 'P2', issue: 22, title: 'Câmera PTZ com SDI, HDMI, NDI e PoE', status: 'IMPLEMENTED', dependsOn: ['P2-007'], files: ['src/data/equipment.js', 'src/engine/graph.js', 'tests/engine-ptz.test.mjs'], acceptance: 'AC ou PoE, NDI leva programa, controle/tally separados e testes negativos.', evidence: ["tests/engine-ptz.test.mjs","src/data/academy.js"] },
  { id: 'ISS-023', area: 'interface', priority: 'P2', issue: 23, title: 'Organizar bancada, snap e pontos de dobra', status: 'IMPLEMENTED', dependsOn: ['ISS-002'], files: ['src/ui/board.js', 'src/ui/app.js', 'tests/board.test.mjs'], acceptance: 'Organizar preserva topologia, snap e filtros; selo de acabamento informativo.', evidence: ["src/ui/selection.js","tests/selection.test.mjs","tests/e2e/qa_board.py"] },
  { id: 'ISS-026', area: 'auditoria', priority: 'P2', issue: 26, title: 'Auditar lote 1 (45 itens e F5-F10)', status: 'VALIDATED', dependsOn: ['P2-020'], files: ['RELATORIO-FINAL.md', 'docs/planejamento/github-issues-matrix.md'], acceptance: 'Critérios do lote 1 conferidos sem encerrar a issue antes do merge.', evidence: ['docs/planejamento/github-issues-matrix.md', 'tests/campaign2.test.mjs'] },
  { id: 'ISS-028', area: 'motor', priority: 'P2', issue: 28, title: 'Áudio profissional, P10, phantom, IFB, intercom e tally', status: 'IMPLEMENTED', dependsOn: ['P2-007'], files: ['src/data/equipment.js', 'src/engine/graph.js', 'tests/audio-pro.test.mjs'], acceptance: 'P10/DI, phantom, amplificação, IFB/intercom/tally separados e limitação de canal documentada.', evidence: ["src/data/equipment.js","src/engine/graph.js","tests/audio-pro.test.mjs"] },
  { id: 'AUT-004', area: 'autonomia', priority: 'P2', title: 'Reativar supervisor com backlog granular', status: 'RUNNING', dependsOn: ['AUT-001'], files: ['tools/autonomy/'], acceptance: 'Sessão real executada e commit produzido.', evidence: [] },
  { id: 'ONLINE-006', area: 'online', priority: 'P2', title: 'Validar submissão com o motor oficial no servidor', status: 'VALIDATED', dependsOn: ['ONLINE-001'], files: ['supabase/functions/submit-run/', 'tools/homologacao/build-edge-engine.mjs', 'tests/edge-engine.test.mjs'], acceptance: 'Bundle gerado, verificação real e teste local.', evidence: ['tests/edge-engine.test.mjs', 'docs/online/local-validation.md', 'homologacao/evidencias/supabase-local.txt'] },
  { id: 'ONLINE-007', area: 'online', priority: 'P2', title: 'Provisionar Supabase/SMTP e validar OTP/sync/ranking', status: 'BLOCKED', dependsOn: ['ONLINE-006'], files: ['docs/online/'], acceptance: 'Projeto autorizado, SMTP, dois navegadores, RLS e ranking.', evidence: [] },
  {
    id: 'P5-002', area: 'entrega', priority: 'P5',
    title: 'PR único consolidado para o Wesley',
    status: 'BLOCKED', dependsOn: ['P2-020', 'P2-021', 'P2-022', 'P2-023', 'P2-024', 'P2-025', 'ONLINE-006'],
    files: ['RELATORIO-FINAL.md', 'release-homologacao/'],
    acceptance: 'Só depois do escopo global e da revisão do Eddy; um PR, sem merge.',
    evidence: []
  }
];

const byId = new Map(data.tasks.map((t) => [t.id, t]));
for (const t of tasks) byId.set(t.id, { ...(byId.get(t.id) || {}), ...t, updatedAt: new Date().toISOString() });
data.tasks = [...byId.values()];
// Ordem de execução para o supervisor: campanha primeiro, depois catálogo/engenharia.
const order = ['P2-020', 'P2-021', 'P2-022', 'P2-023', 'P2-024', 'P2-025', 'P2-006', 'P2-007', 'P2-008', 'P2-026', 'P2-027', 'P2-028', 'P2-029', 'P2-030', 'P2-031'];
const rank = (id) => { const i = order.indexOf(id); return i === -1 ? 1000 : i; };
data.tasks.sort((a, b) => rank(a.id) - rank(b.id));
data.updatedAt = new Date().toISOString();
writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log(`backlog: ${data.tasks.length} tarefas (${tasks.length} atualizadas)`);
