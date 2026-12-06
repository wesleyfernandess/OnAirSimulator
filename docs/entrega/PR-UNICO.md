# PR único — homologação consolidada do OnAirSimulator

## Resumo

Este PR consolida a homologação da branch `eddy/homologacao-expansao` em uma única entrega para revisão do Wesley. Ele substitui a apresentação fragmentada dos PRs #27 e #29, sem merge e sem alterar a `main` ou o site oficial.

## O que mudou

### 1. Carreira inicial e tutorial

- O primeiro contato agora é **A1 · Conhecendo a bancada**, não o fórum.
- A1–A8 ensinam câmera, energia, HDMI, áudio, conversores, captura, transmissão e avaliação prática.
- Instrutor contextual no checklist, com próximo passo, destaque no catálogo e feedback de erro.
- Promoção para **Operador de montagem** por competência ao concluir A1–A8.
- B1 (gravação local sem internet) e B2 (reunião híbrida) fazem a ponte para as produções.
- F1 só libera depois de B2.
- IDs antigos e saves preservados; `f0-tutorial` continua válido como A1.
- Dificuldade recomendada sobe com a campanha; treinamento fica travado.
- **10 certificações internas** por competência, com progresso e badge na carreira.
- Inspector técnico com portas, estado, conexões e ficha do modelo; painel de recordes com estrelas, fases, lucro, nível e certificações.

### 2. Campanha

- **61 fases jogáveis**: 8 A + 2 B + 20 F + 30 C (C1–C30).
- C1–C6: e-sports, aula magna, feira, show acústico, podcast com plateia e treinamento com encoder.
- C7-C12: telejornal com GC, festival com LED, unidade móvel, externa 4G, formatura com telão e podcast com IFB.
- C13-C31: documentário, cozinha, arena, congresso, casamento, comédia, telemedicina, aula remota, leilão, desfile, feira, Natal, campeonato, festival de inverno, ópera, eleição, formatura militar, final esportiva e estúdio remoto PTZ/NDI/PoE.
- **Operador de corte por competência:** além das fases, exige 80% de acertos em 8+ comandos no simulador de corte.
- Referência, alternativa, 3 estrelas, verba e `findProblem` nulo em todas.
- Próxima missão destacada na tela de fases.
- **Inspector técnico** e **painel de recordes** integrados.

### 3. Catálogo e Equipe

- Taxonomia em 12 departamentos, com categorias e subcategorias (`src/data/taxonomy.js`).
- **420 itens**: 415 selecionáveis, 398 no catálogo de equipamentos, 17 profissionais e 5 fixos.
- Aba **Equipe** separada dos equipamentos físicos.
- Catálogo **contextual** em A1–A8/B1–B2; completo em produção, Sandbox, Academia e SOS.
- **253 itens novos** em três módulos, além das 17 funções profissionais.
- **26 tipos de porta**, com programa, controle, fibra, NDI, Dante, PoE, phantom, controle PTZ, DMX, tally, intercom, genlock e timecode separados.
- Enciclopédia com departamento, categoria, subcategoria, nível e capacidade.
- Capacidades anunciadas são validadas por portas reais.

### 4. Modos

- Academia: **21 exercícios**.
- SOS: **20 chamados** reproduzíveis.
- Sandbox, Enciclopédia, dificuldades e portal preservados/atualizados.

### 5. Issues oficiais e operação

- **12 issues auditadas** com matriz e aba no portal; nenhuma atribuída, encerrada ou mesclada.
- **Validadas:** #2, #4, #5, #10, #12, #16, #17, #20, #22, #23, #26 e #28 — com limitações documentadas (crosspoint interno do stagebox e integração hospedada).
- Formação: slides HTML/SVG por equipamento, 52 perguntas de quiz, briefing guiado que avança só após a ação correta e cronômetro pausado em briefing/carreira/fases — `qa_formacao.py` 49/49.
- Operação: `operacao/` lê a bancada, mostra somente fontes montadas, CUT/preview/program, áudio, GC, replay, tally e PTZ — `qa_operacao.py` 47/47. Estações progressivas por nível (Iniciação→Direção) com GC, áudio efetivo opcional, streaming simulado, PTZ e diretor — `qa_estacoes.py` 49/49.
- Produtora: contratos reproduzíveis, agenda com conflitos, patrimônio físico, equipe treinável, veículos/carregamento, manutenção e eventos simultâneos — `qa_gestao.py` 41/41. Modo Livre sem XP/dinheiro/estrelas/cartas.
- Planejamento: planta 2D, visita técnica, documentação automática, presets e comparador — `qa_planejamento.py` 42/42.
- Editor/treinamento: cenários declarativos, JSON validado, 7 templates e modelos de organização — `qa_editor.py` 31/31.
- Integrações preparadas: sessão compartilhada, fontes de navegador, adaptadores mock vMix/OBS, controles e gateway contratual — `qa_integracoes.py` 30/30.
- Replay: host e adaptador determinístico preservando a frente externa do PR #33 — `qa_replay_host.py` 19/19.
- Assets: arte própria para os 420 equipamentos, com 420 equipamentos usando o acervo original de artes, sem estilo divergente e zero fallbacks — `catalog-icons.test.mjs` e `qa_catalogo.py` 23/23.
- Desempenho: monitor adaptativo e medição real de 60 fps nas páginas principais — `qa_desempenho.py` 7/7.
- Competências: 10 avaliações de capítulo, cargos por competência, unlock de equipamentos e saves v1→v3 — `qa_competencias.py` 13/13.
- Capas: 61 imagens 16:9 no padrão do jogo — `qa_covers.py` 6/6.
- Monitor visual de sinal: PGM/PVW, energia e diagnóstico — `qa_sinal_visual.py` 19/19.
- Ciclo do evento: 17 etapas com evidências e supervisor configurado — `qa_ciclo.py` 30/30.
- i18n contratual: chaves `pt/en/es` em `strings.js`, `t()`/`tx()` e teste de vocabulário — `i18n-contract.test.mjs`.
- Produção integrada: 17 etapas de futebol/futsal executáveis em uma sessão local, com técnico/financeiro/competência — `qa_producao_integrada.py` 10/10; vMix/OBS reais continuam fora de escopo.
- Produção jogável: `production-play.js` executa as 17 etapas por ações do jogador, com evidência de módulos reais e `demo:false` — `qa_producao_jogavel.py` 6/6.
- Auditoria independente: `docs/auditoria/technical-audit.md` e `findings.json` (39 achados); correções de concorrência, ranking, saves, motor e integrações nesta branch.
- Acessibilidade/responsividade: design system `tokens.css`, 99/99 verificações em 11 resoluções e 7/7 em foco/Escape/alvos de toque.

### 6. Fundação online (Supabase)

- Migrations/RLS, bundle do motor e `submit-run` validados no Supabase local; serviços, fallback visitante, UI e documentação.
- RLS testada com dois usuários/anon; OTP por código testado no Mailpit; `submit-run` aceita a referência e rejeita a bancada adulterada.
- Anti-cheat reforçado: equipamento fixo fora do `venue` da fase é rejeitado (`unexpected_venue_equipment`) e `catalog_hash`/`phases_hash` da versão precisam bater com o bundle (`version_mismatch`; linhas legadas sem hash continuam válidas).
- Recompensas serializadas por `user_id` na migration `0005` (`SELECT ... FOR UPDATE` em `career_progress`), com idempotência por `run_id` e teste de duas partidas da mesma fase em `supabase/tests/security.sql`.
- Ranking separa custo técnico padronizado (`catalog-bill`) do resultado empresarial (`finance-closing`, ainda indisponível); nenhum resultado de `localStorage` é aceito como oficial.
- **Não há projeto Supabase hospedado nem SMTP público neste PR.** XP/dinheiro/ranking oficiais e sync entre dispositivos seguem pendentes de execução real; ver `docs/online/security.md` e `docs/online/rewards.md`.

## Números reais

| Item | Quantidade |
|---|---|
| Itens | 420 |
| Selecionáveis | 162 |
| Catálogo de equipamentos | 398 |
| Profissionais | 17 |
| Departamentos | 12 |
| Fases | 61 |
| Academia | 20 |
| SOS | 20 |
| Certificações | 10 |
| Testes Node | 906/906 + 1 skip |
| QA navegador | 1190/1190 |

As metas de 61 fases e 420 itens foram atingidas e cobertas por testes de integridade, referências, alternativas e QA de navegador.

## Testes

- `npm test`: 906/906 + 1 skip.
- QAs de navegador: carreira 36/36, operador 18/18, catálogo 23/23, campanha2 19/19, campanha3 18/18, jogo 18/18, portal 27/27, enciclopédia 28/28, academia 14/14, sandbox 12/12, SOS 14/14, esportes 8/8, certificações 7/7, inspector 20/20, recordes 24/24, monitoração 3/3, corte 6/6, bancada 40/40, operação 47/47, cronômetro/idioma 12/12, dia/loja 49/49, financeiro 8/8, online visitante 14/14.
- Supabase local: RLS_OK com dois usuários/anon; OTP por código no Mailpit; `submit-run` validou a referência (3 estrelas) e rejeitou a bancada adulterada.
- QA estático da documentação online: 100/100 (não substitui teste com Supabase real).
- Resoluções 1440×900 e 390×844; sem erros de console.

## O que NÃO está incluído

- Conexões reais com vMix/OBS, NDI/SRT/RTMP e gateway em execução: exigem software instalado, rede e autorização; apenas mocks/contratos estão homologados.
- Supabase hospedado, OTP público com SMTP, sync real entre dispositivos e ranking com dados oficiais: dependem de projeto autorizado.
- Futsal/outros esportes além da frente de futebol do PR #33, teste real de 30 minutos, playtest humano e certificação oficial.
- Crosspoint interno do stagebox, turmas autenticadas e vídeos/capas de fase.

## Como revisar

1. Abra o jogo e jogue A1–A8; confira o instrutor, o erro e a promoção.
2. Jogue B1 (local) e B2 (híbrida).
3. Abra a tela de fases e confira as 61 fases, capítulos e próxima missão.
4. Abra o catálogo, alterne Equipamentos/Equipe e veja o catálogo contextual em A1.
5. Abra Academia (20), SOS (20), Sandbox e Enciclopédia.
6. Abra o portal em `homologacao/index.html` e confira inventário, fases, testes e limites.
7. Leia `RELATORIO-FINAL.md` e `docs/online/` para o que é local e o que depende de configuração externa.

## Relação com PRs anteriores

- PR #27: **fechado** como substituído por este PR #30, sem merge. O histórico e os commits foram preservados.
- PR #29: **fechado** sem merge. O conteúdo foi incorporado e evoluído aqui.
- PR #30: homologação consolidada do Eddy, aberto, sem merge.
- PR #31: catálogo integrado pelo Wesley a partir de `feat/eddy-1-catalogo`; não alterado por nossos agentes.
- PR #33: frente de replay/simulação esportiva de `eddy/simulacao-replay`, preservada e não mesclada.

Não fazer merge. A aprovação final é do Wesley.

## Pacote local

O ZIP de homologação é gerado localmente em `release-homologacao/OnAirSimulator-Homologacao.zip`
(15,9 MB, 425 entradas) e não é versionado. Ele inclui jogo, portal, docs, testes, migrations,
Edge Functions, serviços e relatório; não inclui credenciais, `server.port`, logs ou estado local do Supabase.

- Home redesenhada com 11 ações e modo demonstração; Sports Engine do PR #33 integrado localmente (sem merge), com 8 câmeras e replay efetivo; crosspoint e redundância funcionais; migration 0006 executada em Supabase local com concorrência real.

- Navegação reorganizada em cinco áreas; catálogo da A1 mostra 4 equipamentos sem launchers; ferramentas contextuais por etapa.
- Base 3D híbrida em WebGL2 sem dependências, com estado canônico compartilhado; estúdio de podcast e estádio esportivo em homologação experimental, com fallback 2D.
