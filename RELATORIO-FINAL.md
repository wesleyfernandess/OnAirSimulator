# RELATÓRIO FINAL — Homologação OnAirSimulator

Data: 2026-12-05  
Branch: `eddy/homologacao-expansao`  
Baseline: `a1bfbaa` (branch do PR #27)  
Repositório: `D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator`

## 1. O que foi entregue

### Carreira inicial de verdade

- O jogo começa em **A1 · Conhecendo a bancada**, não no fórum.
- Oito etapas curtas: A1 câmera/monitor/energia, A2 ligar a câmera, A3 primeira imagem HDMI, A4 primeiro áudio, A5 conversores, A6 captura USB, A7 primeira transmissão e A8 avaliação prática.
- Instrutor contextual no checklist: mostra o próximo passo, destaca o equipamento no catálogo e explica o erro.
- Erros de treinamento não punem a carreira de forma permanente.
- A promoção para **Operador de montagem** acontece ao concluir A1–A8, por competência, não por XP.
- O tutorial antigo (`f0-tutorial`) foi preservado como A1; IDs e saves antigos continuam válidos.
- O fórum (F1) só abre depois da avaliação A8 e das produções B1–B2.

### Capítulo Operador de montagem

- **B1 · Gravando um podcast**: produção local sem internet; ensina distribuidor, monitor, gravador de vídeo e gravador de áudio.
- **B2 · Reunião híbrida**: câmera e microfone no computador, TV da sala, monitor do operador e transmissão.
- B1/B2 são fases guiadas, com dificuldade Fácil e instrutor.
- **Certificações internas:** 10 competências (montagem básica, operador, fundamentos de live, áudio, vídeo broadcast, esportes, redundância, produções profissionais, broadcast avançado e temporada completa), com progresso e badge na carreira.

### Campanha maior e mais bem organizada

- **61 fases jogáveis**: 8 do primeiro dia + 2 de operador + 20 de produção + 30 de campanha (C1–C30).
- Campanha C1–C12: e-sports, aula magna, feira, show acústico, podcast com plateia, treinamento com encoder, telejornal com GC, festival com LED, unidade móvel, externa 4G, formatura com telão e podcast com IFB.
- Campanha C13–C30: documentário em campo, cozinha ao vivo, arena de e-sports, congresso híbrido, casamento externo, comédia, telemedicina, aula remota, leilão de arte, desfile, feira agro, culto de Natal, final de campeonato, festival de inverno, ópera com legendas, apuração eleitoral, formatura militar e final esportiva.
- **Inspector técnico** por equipamento: portas agrupadas, estado ativo/inativo, conexões e ficha do modelo.
- **Recordes e certificações:** estrelas, fases, lucro, nível, certificações e próximos marcos.
- Próxima missão destacada na tela de fases.
- Dificuldade recomendada sobe com a campanha: treinamento travado, Fácil até nível 3, Normal até 16, Profissional a partir de 17.
- F1–F20 preservadas; IDs antigos intactos.

### Catálogo profissional

- Fonte única de taxonomia em `src/data/taxonomy.js`: **12 departamentos**, categorias e subcategorias.
- **420 itens**: 415 selecionáveis, 398 no catálogo de equipamentos, 17 profissionais e 5 fixos do local.
- Todos os itens recebem `department`, `category`, `subcategory`, `kind`, `tier`, `capacity`, `rank` e `tags`.
- Aba **Equipe** separada da bancada física.
- Catálogo **contextual** em A1–A8 e B1–B2: só mostra o que a fase pode usar. Sandbox, Academia, SOS e fases de produção mantêm o catálogo completo.
- **253 itens novos** em três módulos (`equipment-extra-a/b/c.js`): câmeras, lentes, switchers, gravadores, conversores, monitores, projetores e computadores; microfones, mesas, stageboxes, caixas, retornos, switches, modems, nobreaks e geradores; tripés, gimbais, racks, trusses, softboxes, PARs, moving heads, controladores DMX e telas.
- **26 tipos de porta**, separando programa de controle: P10, Speakon, fibra, NDI, Dante, PoE, phantom, controle PTZ, DMX, tally, intercom, genlock, timecode, Thunderbolt e USB-C.
- 10 funções profissionais novas na aba Equipe.
- A enciclopédia exibe departamento, categoria, subcategoria, nível e capacidade.

### Issues oficiais do GitHub

- **12 issues auditadas** via `gh`, com matriz em `docs/planejamento/github-issues-matrix.md` e aba própria no portal.
- **Validadas na homologação:** #2, #4, #5, #10, #12, #16, #17, #20, #22, #23, #26 e #28 — com limitações documentadas (crosspoint interno do stagebox e integração hospedada).
- Nenhuma issue foi atribuída, encerrada ou mesclada por esta entrega.

### Modos

- **Academia:** 21 exercícios (6 originais preservados + 14 novos).
- **SOS:** 20 chamados reproduzíveis, com categorias e correção validada.
- **Sandbox:** preservado, catálogo completo, sem carreira.
- **Enciclopédia:** integrada ao catálogo, com taxonomia e portas.
- **Dificuldades:** Fácil/Normal/Profissional, com recomendação por fase e travas no treinamento.
- **Formação:** slides HTML/SVG por equipamento, 52 perguntas de quiz, briefing guiado que valida cada ação e cronômetro pausado em modais.
- **Operação por níveis:** sete estações compartilhando sessão (corte, replay, GC, áudio, streaming, PTZ e diretor), de Iniciação a Direção.
- **Produtora:** contratos com semente reproduzível, agenda com conflitos, patrimônio físico, equipe, logística, manutenção e eventos simultâneos.
- **Assets:** arte própria para os 420 equipamentos (todas do acervo original, sem estilo divergente), índice atualizado e zero itens com fallback genérico.
- **Capas:** 61 capas 16:9 no mesmo padrão visual, com contato sheet de revisão.
- **Competências:** avaliações por capítulo, cargos por competência, unlock de equipamentos e migração versionada de saves.
- **Monitor visual:** painel de sinal com PGM/PVW, energia e problema real do motor.
- **Ciclo do evento:** 17 etapas integráveis, do briefing ao fechamento financeiro; supervisor com config pronta.
- **i18n contratual:** `strings.js` com pt/en/es lado a lado, `t()`/`tx()` e testes de chave, placeholder e vocabulário.
- **Produção integrada:** demonstração real de futebol/futsal com 17 etapas, contrato → visita → patrimônio/equipe → transporte → montagem → ensaio → operação → replay → falhas → fechamento → avaliação; 10/10 no QA, sem declarar vMix/OBS reais.
- **Produção jogável:** mesmo percurso executado pelo jogador, com ações reais e evidência `demo:false` — `qa_producao_jogavel.py` 6/6 e 17/17 etapas por cliques.
- **Auditoria e segurança:** 39 achados classificados; recompensas serializadas por usuário, ranking separado por modo/dificuldade/versão, modos de treino sem recompensa, hashes obrigatórios em versões novas e saves migrados no bootstrap.
- **Qualidade visual e acessibilidade:** design system com tokens, 11 resoluções × 3 idiomas sem overflow (99/99), foco preso em modais e alvos de toque ≥44px (7/7).
- **House mix:** terminologia padronizada em toda a interface e nos dados editados.
- **Planejamento:** planta 2D, visita técnica com consequências, documentação automática (SVG/JSON/CSV/HTML), 8 presets e comparador de soluções.
- **Editor:** cenários declarativos validados, import/export JSON e treinamentos personalizados sem código arbitrário.
- **Integrações:** sessão compartilhada, saídas de browser, adaptadores vMix/OBS em mock, perfis de controle e contrato de gateway local.
- **Replay:** host que preserva a frente externa (PR #33), adaptador determinístico e auditoria clara entre mocks e motor real.

### Fundação online (Supabase)

- Migrations versionadas, RLS, view pública de ranking e esqueletos de Edge Functions.
- Serviços `client`, `auth`, `progress`, `storage`, `sync` e `rankings`, com fila/debounce, revisão otimista, migração explícita e fallback visitante.
- UI de conta/OTP (sem fingir login quando não configurado), aviso de visitante, status de sincronização e rankings com estado vazio.
- **Supabase local validado:** migrations aplicadas, RLS com dois usuários/anon, OTP por código no Mailpit e `submit-run` com o motor oficial (referência `verified:true`; adulterada `rejected`).
- **Não há projeto Supabase hospedado nem SMTP público.** OTP público, sincronização entre dispositivos, XP/dinheiro/ranking oficiais e deploy de produção permanecem pendentes.
- Detalhes em `docs/online/` e `supabase/`.

## 2. Números reais

| Item | Quantidade |
|---|---|
| Equipamentos/itens | **420** |
| Selecionáveis | **415** |
| Catálogo de equipamentos (sem equipe) | **398** |
| Profissionais | **17** |
| Departamentos | **12** |
| Fases jogáveis | **61** |
| Fases do primeiro dia | **8** |
| Fases de operador | **2** |
| Fases de produção | **50** |
| Exercícios da Academia | **21** |
| Chamados SOS | **20** |
| Certificações internas | **10** |
| Ícones | **191** |
| Testes Node | **906/906 + 1 skip** |
| Verificações de navegador | **1190/1190** |

As metas de **61 fases** e **420 itens** foram atingidas com referências, alternativas, testes de integridade e QA de navegador. O backlog em `homologacao/backlog.json` mantém o que ainda falta em operação integrada, avaliações de capítulo, online hospedado e conteúdo avançado.

## 3. Testes executados

| Teste | Resultado |
|---|---|
| `npm test` | **906/906 + 1 skip** |
| QA carreira inicial (`qa_carreira_inicial.py`) | **36/36** |
| QA operador (`qa_operador.py`) | **18/18** |
| QA catálogo (`qa_catalogo.py`) | **23/23** |
| QA campanha C1–C6 (`qa_campaign2.py`) | **19/19** |
| QA jogo (`qa_lote1.py`) | **18/18** |
| QA portal (`qa_portal.py`) | **27/27** |
| QA bancada/erros (`qa_board.py`) | **40/40** |
| QA operação (`qa_operacao.py`) | **47/47** |
| QA cronômetro/idioma (`qa_timer_lang.py`) | **12/12** |
| QA dia do evento/loja (`qa_day_shop.py`) | **49/49** |
| QA financeiro (`qa_finance.py`) | **8/8** |
| QA enciclopédia (`qa_encyclopedia.py`) | **28/28** |
| QA Academia (`qa_academy.py`) | **14/14** |
| QA Sandbox (`qa_sandbox.py`) | **12/12** |
| QA SOS (`qa_sos.py`) | **14/14** |
| QA esportes (`qa_sports.py`) | **8/8** |
| QA campanha C7–C12 (`qa_campaign3.py`) | **18/18** |
| QA certificações (`qa_certifications.py`) | **7/7** |
| QA inspector (`qa_inspector.py`) | **20/20** |
| QA recordes (`qa_records.py`) | **24/24** |
| QA online visitante (`qa_online.py`) | **14/14** |
| QA documentos online (`qa_online_docs.py`) | **100/100** (estático) |
| QA monitoração (`qa_monitor.py`) | **3/3** |
| QA teste de corte (`qa_corte.py`) | **6/6** |
| RLS local Supabase (`supabase/tests/rls.sql`) | **RLS_OK** (2 usuários + anon) |
| OTP local Supabase | **VERIFY_OK** (código no Mailpit) |
| `start-run`/`submit-run` local | **verified:true** na referência; **rejected** na adulterada |

Resoluções verificadas: 1440×900 e 390×844. Sem erros de console.

## 4. Evidências visuais

- Carreira inicial: `homologacao/evidencias/carreira-inicial-*.png`.
- Operador B1/B2: `homologacao/evidencias/operador-*.png`.
- Catálogo/taxonomia/Equipe: `homologacao/evidencias/catalogo-*.png`, `portal-inventario.png`.
- Campanha C1–C6: `homologacao/evidencias/campanha2-*.png`.
- Academia/SOS atualizados: `academia-*.png`, `sos-*.png`.
- Portal e mobile: `portal-*.png`.
- Esportes: `sports-*.png`.

## 5. O que ainda NÃO foi entregue


- Conexões reais com vMix/OBS, NDI/SRT/RTMP e gateway em execução: exigem software instalado, acesso à rede e autorização explícita; apenas mocks/contratos foram homologados.
- Supabase hospedado, OTP público com SMTP, sync real entre dispositivos e ranking com dados oficiais: dependem de projeto autorizado.
- Futsal e demais esportes além da frente de futebol existente, teste real de 30 minutos, playtest humano e certificação oficial.
- Crosspoint interno do stagebox, turmas com autenticação e vídeos/capas de fase.

## 6. Como abrir

```powershell
cd D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator
.\ABRIR-ONAIR-HOMOLOGACAO.bat
```

Ou:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\INICIAR-ONAIR-HOMOLOGACAO.ps1
```

Pacote local:

```text
release-homologacao/OnAirSimulator-Homologacao.zip
```

## 7. Estado dos PRs e da main

- PR #27: fechado como substituído pelo PR #30; sem merge.
- PR #29: fechado sem merge.
- **PR #30:** nosso PR de homologação consolidada, aberto, sem merge; referência para o Wesley.
- **PR #31:** catálogo do Eddy integrado pelo Wesley na `main` (`feat/eddy-1-catalogo`); não foi alterado por nossos agentes.
- **PR #33:** frente de replay/simulação esportiva (`eddy/simulacao-replay`) apontando para nossa branch; preservada e não mesclada.
- Nenhuma alteração foi feita na `main`, nas branches `feat/eddy-*` ou no site oficial.

## 8. Próximo passo

1. Revisar o jogo e o portal localmente.
2. Validar a fundação online em um projeto Supabase autorizado (local ou hospedado), com SMTP de teste.
3. Continuar as issues parciais: dobras/chicotes (#23), relógio visual e loja (#16/#17), tradução integral (#10), ensaio temporizado (#4), GC/replay/áudio na operação (#5), academia/fase PTZ (#22) e canal de stagebox (#28).
4. Apresentar o PR único ao Wesley somente depois da revisão do Eddy.

**Nenhum merge foi realizado. A `main` e o site oficial permanecem intactos.**

- Home redesenhada com 11 ações e modo demonstração; Sports Engine do PR #33 integrado localmente (sem merge), com 8 câmeras e replay efetivo; crosspoint e redundância funcionais; migration 0006 executada em Supabase local com concorrência real.

- Navegação reorganizada em cinco áreas; catálogo da A1 mostra 4 equipamentos sem launchers; ferramentas contextuais por etapa.
- Base 3D híbrida em WebGL2 sem dependências, com estado canônico compartilhado; estúdio de podcast e estádio esportivo em homologação experimental, com fallback 2D.
