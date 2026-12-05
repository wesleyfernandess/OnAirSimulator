# Auditoria de terceiros — frente de replay

Data: 2026-12-05. Dados obtidos da API oficial do GitHub e por execução real dos candidatos. O produto OnAirSimulator é **todos os direitos reservados**, portanto qualquer incorporação de código externo exige licença compatível e atribuição.

## Repositórios analisados

| Repositório | Commit analisado | Licença (SPDX) | Uso nesta frente | Resultado |
| --- | --- | --- | --- | --- |
| `google-research/football` | `3d9e754` | Apache-2.0 | Referência conceitual | **Não incorporado**: componentes nativos/Python, projeto arquivado, inviável no navegador sem gateway. Apache-2.0 exigiria avisos e atribuição. |
| `haeretici/soccer-js` | `38970e0` | MIT | Referência arquitetural da POC | **Nenhum código copiado**. Padrões validados e reimplementados do zero. Se houvesse cópia, seria obrigatório incluir o aviso de copyright de Thiago Campos Viana. |
| `cfpperche/2d-soccer-ai` | `aae021c` | MIT | Referência de produto/HUD | **Nenhum código copiado**. Replay está desligado por `REPLAYS_ENABLED = false` neste commit. |
| `santisiri/fobal-simulator` | `c88eaf8` | **Sem LICENSE** (API retornou 404) | Nenhum | **Bloqueado**: ausência de licença = todos os direitos reservados. Não pode ser reutilizado. |
| `aloproducao2/castdeck-local` | `56550b3` | AGPL-3.0 | Referência operacional conceitual | **Bloqueado para reutilização de código**: copyleft de rede incompatível com produto proprietário. Apenas ideias gerais (buffer, IN/OUT, jog) foram consideradas. |
| Barlow / Barlow Condensed (Google Fonts) | v13 (arquivos `woff2` baixados em 2026-12-05) | OFL-1.1 | Identidade visual canônica do OnAirSimulator | **Incorporado com licença compatível**: seis arquivos em `simulador-replay/assets/fonts/` e aviso integral em `OFL-Barlow.txt`. Sem modificação das fontes. |

As fontes são hospedadas localmente para que as páginas funcionem sem rede externa e não gerem requisições a terceiros — requisito de segurança e de identidade visual. O logotipo e ícones são os assets oficiais do próprio repositório (`assets/brand/`), portanto não são terceiros.

### Referências visuais consultadas na segunda passada

Busca por uma apresentação mais próxima de transmissão real encontrou `haeretici/soccer-js` (cache offscreen do gramado, ordenação por profundidade), `modelence/open-soccer` (telecâmera broadcast com suavização e paralaxe) e `acherm/fifacher` (apresentação broadcast procedural, estádio e multidão gerados em código). Foram aproveitados **apenas os princípios** — cache mental de cena, eixo de câmera estável, enquadramento por ação e estádio procedural. Nenhum arquivo, sprite, shader ou trecho de código desses projetos foi incorporado; portanto nenhuma obrigação de licença adicional é assumida.

## Evidência da POC (executada em `C:/Users/eddyr/AppData/Local/Temp/opencode/onair-poc`)

### soccer-js @ `38970e0`

- `npm install` (14 pacotes), `npm run build` (exit 0), `npm test` (43 suítes, exit 0), `npm run test:headless` (exit 0).
- Batch real: `frames=3199 scoreA=1 scoreB=0`, `fouls=4`, `freeKicks=4`.
- Determinismo verificado por hash: mesma semente 42 produziu o mesmo hash em execuções A/B; semente 43 produziu hash diferente — tanto em batch quanto por tick.
- Três canvases independentes renderizaram o **mesmo tick 40** com três hashes de imagem diferentes (`orthographic`, `topdown`, `isometric`), provando que múltiplos renderizadores sobre um estado compartilhado são viáveis.
- Limitação: projeção/câmera são globais; câmeras simultâneas distintas exigem refatoração.

### 2d-soccer-ai @ `aae021c`

- Servidor real HTTP 200 (56.699 bytes), Chromium via Playwright, 360 frames stepados sem erros de console.
- Partida instrumentada: placar chegou a 2:4; 92 toasts (GOL, FALTA, DEFESA, TIRO DE META...).
- `replayBuf` com 180 frames (~3 s) existe, mas `REPLAYS_ENABLED = false` — replay não executa.
- 14 usos de `Math.random()`, sem API de seed: duas execuções idênticas divergiram.
- Falha real ao tentar executar em Node: `ReferenceError: location is not defined`.
- Único request HTTP observado: `/`; sem assets externos.

## Decisão

Adotar o **padrão** de motor desacoplado e determinístico de `soccer-js` como referência, e o padrão de HUD/anel de 2d-soccer-ai como inspiração de produto, mas **implementar um motor original**. Isso preserva a licença do produto, evita atribuição obrigatória e atende ao requisito de quatro câmeras simultâneas com transformações independentes — algo que nenhum dos dois entregava pronto.

## Obrigações

- Nenhuma dependência de runtime externa foi adicionada. O módulo usa apenas JavaScript do navegador e `node:test` nos testes.
- Ferramenta de QA: Playwright/Chromium instalado no ambiente, usado somente para gerar evidência; não é dependência do produto.
- Fontes e áudio: sistema/procedural; nenhum asset de terceiros versionado nesta frente.
- Se no futuro algum código MIT for incorporado, atualizar esta tabela com o aviso integral de copyright e o arquivo de licença correspondente.
