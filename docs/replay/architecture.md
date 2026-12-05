# Arquitetura — ONAIR · Sports Engine

Frente autônoma de simulação esportiva, câmeras virtuais e instant replay do OnAirSimulator.

## Isolamento

- Repositório: `wesleyfernandess/OnAirSimulator`
- Branch desta frente: `eddy/simulacao-replay`
- Base: commit `6051510` da branch `eddy/homologacao-expansao`
- Árvore de trabalho: `D:/DRIVE/IA/antigravity/OnAir/onair-simulacao-replay` (segunda árvore; a principal permanece com os agentes da homologação)
- Regras respeitadas: sem alteração na `main`, sem merge, sem PR concorrente, sem edição de `simulador-corte/index.html` ou de arquivos de outros agentes.

## Decisão arquitetural

A POC comparativa (ver `third-party-audit.md`) mostrou que `soccer-js` tem o motor mais reutilizável, mas o produto OnAirSimulator é **todos os direitos reservados**. Para evitar cópia de código e obrigações de atribuição sobre código de terceiros, o motor desta frente foi **reimplementado do zero**, adotando apenas os padrões validados na POC: timestep fixo, RNG com semente, estado por tick, eventos estruturados e projeção por câmera.

Nenhuma linha de código, sprite, fonte ou áudio dos repositórios pesquisados foi incorporada.

## Fluxo de dados

```
semente + cenário
   └─> Match.step()            (30 Hz, sem Math.random e sem relógio real)
         ├─> estado canônico (jogadores, bola, placar, relógio, eventos)
         ├─> writeSnapshot()   (Float32Array de 147 floats por tick)
         ├─> SnapshotRingBuffer (buffer circular, eventos fixados)
         └─> EventBus          (GOAL, SAVE, SHOT, PASS, FOUL, OUT, KICKOFF, MANUAL)
                └─> ReplayEngine (players A/B, IN/OUT, velocidade, seek, diretor)
                       ├─> renderCamera() × 4 (mesmo snapshot, 4 projeções)
                       └─> UI (timeline, preview, program, treinamento)
```

### Invariantes

1. **Uma única partida.** As quatro câmeras nunca simulam mundos diferentes.
2. **Mesmo tick em todos os ângulos.** Um gol existe numa posição temporal e é reconstruído pelas quatro transformações.
3. **Replay não pausa o ao vivo.** `ReplayEngine.step()` avança apenas os players; `Match.step()` continua no loop principal.
4. **Evento único.** O gol é emitido pelo motor e consumido por placar, timeline, eventos, replay e avaliação.
5. **Determinismo.** Mesma semente + mesmo cenário + mesmos ticks = mesmo estado.

## Estrutura

```
simulador-replay/
  index.html                 página de homologação jogável
  styles.css                 identidade grafite/laranja, 1920×1080 e 1366×768
  src/core/                  RNG e constantes do mundo
  src/world/match.js         estado canônico, IA, física, eventos, cenários
  src/events/event-bus.js    contrato comum de acontecimentos
  src/recording/             buffer circular e eventos fixados
  src/replay/                players A/B, timeline, velocidade, diretor
  src/cameras/               quatro câmeras e renderizador 2.5D
  src/training/              níveis e avaliação
  src/production/            switcher, GC, áudio e streaming simulados
  src/integrations/          camada comum de ações e adaptadores MOCK (vMix/OBS)
  integracoes.html           página de homologação dos adaptadores, sem conexão real
  src/ui/app.js              interface e loop principal
  src/ui/producao-app.js     página de produção integrada
  producao.html / producao.css  multiview, corte, GC, áudio e destino simulado
  tools/capture-evidence.py  screenshots e log de QA com Playwright
  evidencias/                capturas reais e qa-browser.json
tests/replay-*.test.mjs      suíte Node do motor e do replay
docs/replay/                 contratos, auditoria, QA e backlog
```

## Limites atuais (declarados, não disfarçados)

- Esporte implementado: futebol simplificado (11×11, goleiros, passes, finalizações, defesas, gols, saídas e bola fora). Impedimento, pênalti, cartões e substituições não implementados.
- Quatro câmeras virtuais; seis/oito fontes e fontes externas ainda não implementadas.
- Replay por reconstrução de estado; não há gravação ISO de mídia externa.
- Switcher, GC, áudio e streaming **simulados** estão implementados em `producao.html`, sobre a mesma partida; a incorporação dessa página ao portal principal ainda depende do agente integrador.
- Supabase e adaptadores vMix/OBS/NDI/SRT/RTMP permanecem como contratos futuros; nenhum destino real é contactado.
- Níveis 6 e 7 têm critérios avaliáveis; desbloqueio e certificação persistentes não implementados.

## Retomada

Estado persistido em `docs/replay/backlog.json` e no checkpoint da Eddy. Comandos:

```
node --test tests/replay-*.test.mjs
python -m http.server 8199 --bind 127.0.0.1
python simulador-replay/tools/capture-evidence.py
```
