# OnAirSimulator: game de treino de produção ao vivo

Jogo web 2D para ensinar a **lógica de montagem da produção de um evento ao vivo** (a house mix): o jogador lê um briefing (roteiro do evento), escolhe equipamentos genéricos num catálogo e liga os cabos certos nas portas certas até o sinal de todas as fontes chegar na internet. Funciona como o "jogo dos canos": cada cabo é um cano, e o sinal (a água) tem que chegar ao destino.

Público: quem está começando em produção ao vivo e não tem a lógica do processo (SDI, HDMI, XLR, rede, energia, captura, onde liga o quê). Autor do conteúdo: Wesley (operador e instrutor de vMix). Nada de correria: estrutura bem feita, divertida e didática.

## Como rodar
- `npm run dev` (ou `python3 -m http.server 8080`) e abra http://localhost:8080. Os módulos ES não abrem via `file://`.
- `npm test` roda os testes do motor (Node 18+, sem dependências).
- Deploy: site estático no GitHub Pages do repositório, publicado em https://onairsimulator.com (versão oficial).

## Arquitetura (sem framework, sem build)
```
index.html              layout + CSS (identidade visual)
src/data/ports.js       tipos de porta/cabo: cor, custo, texto didático
src/data/equipment.js   catálogo genérico: portas, preço (diária), roles, descrição
src/data/roles.js       dicionário canônico dos roles usados por equipamentos e fases
src/data/briefings.js   fases: roteiro, notas e requisitos (mini-DSL)
src/data/solutions.js   solução de referência de cada fase (testes + custo de comparação)
src/engine/graph.js     motor puro: canConnect, computeActive, onAir, evaluate, bill
src/ui/app.js           bancada, cabos SVG, checklist, briefing, teste de transmissão
src/ui/icons.js         ícones SVG genéricos
tests/engine.test.mjs   testes do motor (node:test)
simulador-corte/        simulador de corte (o diretor dá os comandos) para integrar depois
```

### Regras do modelo
- Porta = `{ id, dir: 'in'|'out', type, req }`. Só liga **saída → entrada do mesmo tipo**, uma ligação por porta.
- `req: true` = entrada obrigatória para o equipamento funcionar (energia, pilha, lente). Um equipamento está **ativo** se todas as entradas obrigatórias recebem cabo de um equipamento ativo (ponto fixo).
- Tipos utilitários (`ac`, `pilha`, `lente`) só habilitam; não carregam sinal de programa.
- **No ar** = há caminho de sinal (cabos não utilitários) até um equipamento com role `internet`, passando só por equipamentos ativos. Todo equipamento repassa o sinal das entradas para as saídas.
- Requisitos de fase usam roles (`camera`, `mixer`, `slides`, `playback`, `mic`, `mic-wireless`, `mic-ambient`, `monitor`, `tripod`, `operator`, `internet`, `headphone`, `pa-feed`, `screen`, `encoder`, `projection`, `return-tv`, `mic-wired`, `mic-stand`) e os checks `reach`, `count`, `perRole`, `allActive`, `monitor` (com `role` opcional, ex. telão), `budget`, `fed` (sinal de microfone chegando no equipamento, ex. retorno nos fones) `via` (sinal passando por um tipo de cabo, ex. câmera longe por SDI), `shows` (o que a tela mostra: primeiro equipamento com role subindo pelo cabo, atravessando itens sem role como distribuidor) e `through` (só chega na internet passando por um role, ex. corte pelo encoder).
- O dicionário canônico de roles fica em `src/data/roles.js`. Todo role novo precisa ser documentado lá; `tests/catalog.test.mjs` falha se um equipamento usar role não documentado. Roles novos do lote v0.6: `camera-mirrorless`, `camera-cinema`, `camera-broadcast`, `camera-ptz`, `camera-pov`, `mic-lapel`, `mic-headset`, `mic-shotgun`, `mic-podium`, `mic-bodypack`, `recorder`, `prompter`, `graphics`, `replay`, `pa-speaker`, `stage-monitor`, `iem-tx`, `operator-replay`, `operator-gc`, `video-tech`, `coordinator`.
- Abstrações do motor: todo equipamento ativo repassa sinal das entradas para as saídas. GC, replay, PTZ, matriz e in-ear são representados por portas + roles; o motor valida o caminho, não o processamento interno (keying, slow motion, pan/tilt, crosspoint, phantom, PoE, NDI, Dante). O switcher com encoder integrado tem saída RJ45, mas não conta como `encoder` separado no check `through` — é proposital.
- Catálogo expandido (v0.6): 82 equipamentos, 77 selecionáveis, com busca por nome/descrição/categoria na lateral. A busca não altera a bancada nem as regras.
- Cada briefing tem `minLevel` (nível que libera a fase) e pode ter `venue` (equipamentos fixos do local, padrão tomada + internet). Referências de todas as fases em `REFERENCES` (`solutions.js`), e um teste garante que cada fase passa com a sua.
- Bancada salva por fase em `onair-bancada-<id>`; fase atual em `onair-fase-atual`.
- Toda fase precisa de uma solução de referência em `solutions.js` com teste passando.
- Preços são diárias fictícias de referência na moeda neutra do jogo (`$`). Pessoas (operador, cinegrafista, técnico de áudio) também têm custo.
- Cada briefing tem `budget` (verba) e `stars.efficiency`. Estrelas: 1 = no ar, 2 = dentro da verba, 3 = custo até referência × efficiency e nenhum erro de conexão (tipo errado ou saída com saída). Carreira (XP, nível, dinheiro) em `applyResult`, salva em `onair-carreira-v1`.

## Orquestração com agentes
A sessão principal é a **orquestradora**: quebra cada pedido em tarefas, delega ao agente dono da área e integra o resultado. Ordem padrão de uma feature:

1. `catalogo-equipamentos`: dados de portas e equipamentos (o contrato de dados vem primeiro).
2. `motor-de-sinal`: regras novas no motor, sempre com teste.
3. `fases-e-briefings`: fases, requisitos, solução de referência e balanceamento.
4. `interface-e-arte`: UI, ícones, animação, mobile e acessibilidade.
5. `qa-playtest`: testes + jogar a fase no navegador e reportar.

Cada agente só edita os arquivos da sua área. Mudança que cruza áreas: a orquestradora divide em tarefas. Rode `npm test` antes de dar qualquer tarefa como pronta.

## Fluxo de contribuição
- Comunidade: só ideias, sugestões e bugs por issues (modelos em `.github/ISSUE_TEMPLATE/`).
- Código: Wesley e colaboradores convidados, sempre por pull request revisado pelo Wesley. Nada vai direto na `main`.
- Licença: todos os direitos reservados. Versão oficial só em https://onairsimulator.com.

## Roadmap
- **v0.1 (feito)**: Fase 1 "Fórum com palestra", montagem livre, custo só informativo, comparação com a referência, link para o simulador de corte.
- **v0.2 (em andamento)**: Fase 2 "Podcast com 2 câmeras" (retorno de fone) e Fase 3 "Culto com banda" (áudio da mesa do PA, telão, câmeras longe por SDI) tela inicial de fases e Fase 4 "Culto com estrutura completa" (encoder separado, projeção, TVs de retorno) (feito). Falta: Fase 5 (show com câmeras longe), dicas progressivas e link de feedback no resultado.
- **v0.3 (feito)**: orçamento. Verba por briefing, lucro da produtora, equipe paga, 1 a 3 estrelas, XP, nível e aba Carreira.
- **v0.4**: realismo. Comprimento de cabo (HDMI acima de ~10 m falha) com planta do local, phantom power, redundância (nobreak, internet 4G de backup), falha surpresa no teste.
- **v0.5**: integração. O setup montado define as fontes do simulador de corte e o jogador vai ao ar com o que montou.
- **v0.6 (lote 1, em revisão)**: catálogo de 82 equipamentos (45 novos), fases 5–10 (show, futsal, webinar, Câmara, telejornal, debate), dicionário de roles, busca no catálogo, testes de integridade e QA de navegador. Ver `docs/contratos/v0.6-expansao-catalogo-fases.md`.
- Depois: lotes 2–4 (áudio/intercom, broadcast/esportes, energia/projeção/iluminação), dificuldades, novos assets, capas de fase, enciclopédia, ranking online (precisa backend), modo professor para turmas.
