# Matriz global de requisitos — OnAirSimulator

Atualizada em 2026-12-05. Cada linha é um requisito auditável, com estado real e próxima ação.
Estados: **Implementado**, **Parcial**, **Fundação**, **Bloqueado**, **Pendente**.

## A. Carreira, tutorial e progressão

| ID | Requisito | Estado | Evidência | Próxima ação |
|---|---|---|---|---|
| CAR-01 | Começar como assistente, não no fórum | Implementado | `src/data/intro.js`, `qa_carreira_inicial.py` | — |
| CAR-02 | A1 mais simples que A2 | Implementado nesta rodada | A1 = câmera + tripé; A2 = câmera + energia | Validar QA de iniciante |
| CAR-03 | Instrutor contextual e feedback de erro | Implementado | `src/ui/app.js`, QA 36/36 | — |
| CAR-04 | A1–A8 com uma competência por etapa | Implementado | `src/data/intro.js` | — |
| CAR-05 | Promoção para Operador de montagem por competência | Implementado | `src/data/career.js` | — |
| CAR-06 | B1 gravação local e B2 reunião híbrida | Implementado | `src/data/operator.js`, QA 18/18 | — |
| CAR-07 | F1 só depois de B2 | Implementado | `requires` em `f1-forum` | — |
| CAR-08 | Operador de corte não por XP de montagem | Parcial | cargo exige fases, mas não avaliação operacional real | Criar avaliação prática de corte (P4-001) |
| CAR-09 | Cargos seguintes por competência | Parcial | `CAREER_ROLES` com fases, mas ainda há nível | Revisar requisitos por certificação |
| CAR-10 | Certificações internas | Implementado | `src/data/certifications.js`, QA 7/7 | — |
| CAR-11 | Saves antigos preservados | Implementado | version 1/2, testes de carreira | — |
| CAR-12 | Migração versionada de saves | Parcial | legado version 1, mas sem migração explícita de formato | Criar migração documentada e teste |

## B. Campanha

| ID | Requisito | Estado | Evidência | Próxima ação |
|---|---|---|---|---|
| CAM-01 | ~60 fases | Parcial (42) | C1–C12 + F1–F20 + A/B | Adicionar C13–C30 |
| CAM-02 | Capítulos e progressão visual | Implementado | `CHAPTERS`, tela de fases | — |
| CAM-03 | Próxima missão recomendada | Implementado | `app.js` | — |
| CAM-04 | Dificuldade progressiva | Implementado | `recommendedDifficulty` | — |
| CAM-05 | Referência/alternativa/3 estrelas nas fases novas | Implementado | `tests/campaign2/3` | — |
| CAM-06 | Fases antigas reorganizadas por competência | Pendente | ordem atual por nível | Revisar `minLevel`/capítulos |
| CAM-07 | Avaliações de capítulo | Parcial | A8 e algumas fases | Criar avaliações por capítulo |
| CAM-08 | Conteúdo futuro não exibido como pronto | Implementado | portal/fases | — |

## C. Catálogo e taxonomia

| ID | Requisito | Estado | Evidência | Próxima ação |
|---|---|---|---|---|
| CAT-01 | Taxonomia 12 departamentos | Implementado | `src/data/taxonomy.js` | — |
| CAT-02 | Categorias/subcategorias/tags | Implementado | 167 itens classificados | — |
| CAT-03 | Aba Equipe separada | Implementado | `src/ui/app.js`, QA catálogo | — |
| CAT-04 | Catálogo contextual | Implementado | A/B, QA catálogo | — |
| CAT-05 | ~420 itens | Parcial (167) | `equipment.js` | Adicionar ~253 itens |
| CAT-06 | Variantes funcionais | Parcial (53 novas) | testes de capacidade | Continuar famílias |
| CAT-07 | Níveis tecnológicos | Implementado | `tier` | — |
| CAT-08 | Equipamentos por cargo | Pendente | catálogo ainda global fora de A/B | Implementar unlock por cargo |
| CAT-09 | Assets específicos | Pendente | 191 ícones; alguns reutilizados | Auditoria e arte nova |
| CAT-10 | Capas de fase | Pendente | — | Produzir 16:9 |
| CAT-11 | Equipe profissional ampliada | Implementado (17) | `equipment.js` | — |
| CAT-12 | Inspector de equipamento | Implementado | `src/ui/inspector.js`, QA 20/20 | — |

## D. Modos e mecânicas

| ID | Requisito | Estado | Evidência | Próxima ação |
|---|---|---|---|---|
| MOD-01 | Academia 20 | Implementado | `academy.js`, QA 14/14 | — |
| MOD-02 | SOS 20 | Implementado | `sos.js`, QA 14/14 | — |
| MOD-03 | Sandbox | Implementado | QA 12/12 | — |
| MOD-04 | Enciclopédia | Implementado | QA 28/28 | — |
| MOD-05 | Recordes/estatísticas | Implementado | `records.js`, QA 24/24 | — |
| MOD-06 | Monitoração visual de sinal | Pendente | — | Implementar telas com estado real |
| MOD-07 | Planta física 2D | Pendente | — | Criar cenários e integrar IDs |
| MOD-08 | Visita técnica | Pendente | — | Checklist por local |
| MOD-09 | Ensaio e imprevistos | Parcial | SOS tem falhas, mas não no evento | Integrar eventos ao ciclo |
| MOD-10 | Ciclo completo do evento | Pendente | — | Briefing→visita→plano→montagem→ensaio→operação→desmontagem |
| MOD-11 | Produtora/patrimônio/estoque | Pendente | — | Modelo e UI |
| MOD-12 | Contratos dinâmicos/agenda | Pendente | — | Gerador validado |
| MOD-13 | Logística/veículos/manutenção | Pendente | — | Tarefas separadas |
| MOD-14 | Presets/comparador | Pendente | — | UI e persistência |
| MOD-15 | Editor de fases | Pendente | — | Esquema declarativo + import/export |
| MOD-16 | Operação integrada (corte/GC/replay/áudio/PTZ) | Bloqueado | — | Contrato do motor de corte |
| MOD-17 | Internacionalização | Pendente | — | Extrair strings e locales |

## E. Motor

| ID | Requisito | Estado | Evidência | Próxima ação |
|---|---|---|---|---|
| MOT-01 | Separar programa e controle | Parcial | 11 tipos; controle ainda não modelado | Adicionar tipos de controle e exclusão do programa |
| MOT-02 | Roteamento interno | Pendente | — | Modelar matriz/crosspoint |
| MOT-03 | Áudio P10 | Pendente | — | Tipo de porta e testes |
| MOT-04 | Áudio amplificado | Pendente | — | Speakon/banana |
| MOT-05 | Intercom/tally | Pendente | — | Portas e roles |
| MOT-06 | Comprimento de cabo | Pendente | — | Limites por tecnologia |
| MOT-07 | Fibra | Pendente | — | Tipo e conversores |
| MOT-08 | PoE | Pendente | — | Porta/injetor |
| MOT-09 | NDI/Dante | Pendente | — | Protocolos e capacidades |
| MOT-10 | DMX | Pendente | — | Controle de iluminação |
| MOT-11 | Alimentação alternativa/redundância | Pendente | — | Nobreak/gerador com semântica |
| MOT-12 | Genlock/timecode | Pendente | — | Sincronismo |
| MOT-13 | Testes negativos de controle | Pendente | — | Garantir que controle não vira programa |

## F. Online/Supabase

| ID | Requisito | Estado | Evidência | Próxima ação |
|---|---|---|---|---|
| ONL-01 | Schema/migrations | Implementado local | `supabase/migrations/` | Aplicar em Supabase local |
| ONL-02 | RLS/políticas | Implementado local | migrations + testes estáticos | Testar com 2 usuários |
| ONL-03 | Auth OTP/serviços/UI | Implementado local | `src/services/`, `src/ui/online.js` | Configurar projeto + SMTP |
| ONL-04 | Sync/migração/conflito | Fundação | `sync.js`, `progress.js` | Validar dois navegadores |
| ONL-05 | Ranking validado | Fundação | view/função esqueleto | Embarcar motor e testar |
| ONL-06 | `submit-run` verificado | Pendente | retorna `engine_bundle_not_embedded` | Bundle do motor oficial |
| ONL-07 | Projeto hospedado/SMTP | Bloqueado | — | Credenciais/autorização |
| ONL-08 | Privacidade/LGPD | Documentado | `docs/online/security.md` | Implementar exportação/exclusão |
| ONL-09 | Modo visitante | Implementado | QA online 14/14 | — |

## G. Autonomia, QA e entrega

| ID | Requisito | Estado | Evidência | Próxima ação |
|---|---|---|---|---|
| AUT-01 | Supervisor existente | Parado | `tools/autonomy/` | Reativar com backlog novo |
| AUT-02 | Backlog reabastecido | Parcial (49 tarefas) | `backlog.json` | Adicionar tarefas da matriz |
| AUT-03 | Retomada real comprovada | Implementado antes | `autonomy-test.json` | Repetir com tarefa real |
| QA-01 | Testes Node | 214/214 | `npm test` | Manter verde |
| QA-02 | QA navegador | 294/294 | 16 QAs | Manter verde |
| QA-03 | Screenshots reais | Parcial | `homologacao/evidencias/` | Cobrir novas mecânicas |
| QA-04 | Portal atualizado | Implementado | `homologacao/index.html` | Adicionar novas áreas |
| QA-05 | Pacote/ZIP | Implementado | `release-homologacao/` | Regerar após cada lote |
| QA-06 | PR único | Implementado | PR #30 | Atualizar, sem merge |

## Leitura honesta

O jogo já é uma entrega grande e jogável (42 fases, 167 itens, 20 Academia, 20 SOS, inspector,
recordes e 9 certificações), mas **não** é a plataforma completa de ~60 fases, ~420 itens,
operação integrada e Supabase hospedado. As linhas **Pendente/Bloqueado** são o escopo real restante.
