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
- Tipos de controle (`dmx`, `tally`, `intercom`, `genlock`, `timecode`) também não são programa: o motor usa `carriesProgram(type)` de `ports.js`. NDI e Dante não são cabos: passam pelo cabo de rede (`docs/contratos/rede-ndi-dante.md`).
- Equipamentos com roles só de passagem (`converter`, `capture`, `distributor` = `TRANSPARENT_ROLES`) não viram fonte no check `shows`.
- Catálogo: departamentos, categorias e nível em `src/data/taxonomy.js` (`classify()`), roles documentados em `src/data/roles.js`; profissionais têm `kind: 'professional'` e aparecem na aba Equipe.
- **No ar** = há caminho de sinal (cabos não utilitários) até um equipamento com role `internet`, passando só por equipamentos ativos. Todo equipamento repassa o sinal das entradas para as saídas.
- Requisitos de fase usam roles (`camera`, `mixer`, `slides`, `playback`, `mic`, `mic-wireless`, `mic-ambient`, `monitor`, `tripod`, `operator`, `internet`, `headphone`, `pa-feed`, `screen`, `encoder`, `projection`, `return-tv`, `mic-wired`, `mic-stand`) e os checks `reach`, `count`, `perRole`, `allActive`, `monitor` (com `role` opcional, ex. telão), `budget`, `fed` (sinal de microfone chegando no equipamento, ex. retorno nos fones) `via` (sinal passando por um tipo de cabo, ex. câmera longe por SDI), `shows` (o que a tela mostra: primeiro equipamento com role subindo pelo cabo, atravessando itens sem role como distribuidor) `through` (só chega na internet passando por um role, ex. corte pelo encoder) `bypass` (continua no ar com um role desligado, ex. câmera ao vivo no corte sem depender do replay) e `operated` (posições de câmera móvel cobertas por cinegrafista ou por PTZ ligada a um controle; o briefing diz `cameras: { moving, noPtz }`).
- Cada briefing tem `minLevel` (nível que libera a fase) e pode ter `venue` (equipamentos fixos do local, padrão tomada + internet). Referências de todas as fases em `REFERENCES` (`solutions.js`), e um teste garante que cada fase passa com a sua.
- Bancada salva por fase em `onair-bancada-<id>`; fase atual em `onair-fase-atual`.
- Dificuldade (Fácil, Normal, Profissional) em `DIFFICULTIES` (`briefings.js`): `applyDifficulty(briefing, perfil)` gera a fase ajustada (verba, folga da 3ª estrela, erros tolerados, dicas) sem duplicar fases. Salva no campo `difficulty` da bancada; save antigo cai na Normal. A carreira conta o lucro pela verba Normal.
- Toda fase precisa de uma solução de referência em `solutions.js` com teste passando.
- Preços são diárias fictícias de referência na moeda neutra do jogo (`$`). Pessoas (operador, cinegrafista, técnico de áudio) também têm custo.
- Cada briefing tem `budget` (verba) e `stars.efficiency`. Estrelas: 1 = no ar, 2 = dentro da verba, 3 = custo até referência × efficiency e nenhum erro de conexão (tipo errado ou saída com saída). Carreira (XP, nível, dinheiro) em `applyResult`, salva em `onair-carreira-v1`.

### Idiomas (i18n)
- Jogo em pt (padrão), en e es; lista única `LANGS` em `src/i18n/i18n.js`. Contrato: `docs/contratos/i18n.md`; vocabulário: `docs/contratos/i18n-vocabulario.md`.
- **Nenhum texto visível direto no código.** Interface: chave em `src/i18n/strings.js` (`{ pt, en, es }`) e `t('chave', vars)`. Dados: campo `{ pt, en, es }` lido com `tx()`. pt e en obrigatórios; fallback idioma → en → pt.
- `tests/i18n.test.mjs` audita o código e falha se achar texto fora do i18n.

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
- **v0.2 (em andamento)**: Fase 2 "Podcast com 2 câmeras" (retorno de fone) e Fase 3 "Culto com banda" (áudio da mesa do PA, telão, câmeras longe por SDI) tela inicial de fases e Fase 4 "Culto com estrutura completa" (encoder separado, projeção, TVs de retorno) (feito). Depois: cartas de ajuda, botão Reportar, catálogo e dificuldades do Eddy, Fases 5 a 7 (show, futsal com replay, webinar) (feito). Integração do restante do Eddy em `docs/contratos/integracao-eddy.md`.
- **v0.3 (feito)**: orçamento. Verba por briefing, lucro da produtora, equipe paga, 1 a 3 estrelas, XP, nível e aba Carreira.
- **v0.4**: realismo. Comprimento de cabo (HDMI acima de ~10 m falha) com planta do local, phantom power, redundância (nobreak, internet 4G de backup), falha surpresa no teste.
- **v0.5**: integração. O setup montado define as fontes do simulador de corte e o jogador vai ao ar com o que montou.
- Depois: modelos específicos de equipamento, ranking online (precisa backend), modo professor para turmas.
