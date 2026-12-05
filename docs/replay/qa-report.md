# Relatório de QA — frente de replay

Data: 2026-12-05. Branch `eddy/simulacao-replay`, base `6051510`, commit de entrega `3befe73`. Nenhuma alteração na `main`, nenhum merge e nenhum PR concorrente.

## Testes automatizados

Comando: `node --test tests/replay-*.test.mjs`

Resultado: **18/18 testes aprovados**, 0 falhas.

Cobertura:
- determinismo com mesma semente e divergência com sementes diferentes;
- snapshot/restauração com tolerância Float32 de 0,01;
- gol único com posição, tick, timestamp e placar;
- defesa registrada sem gol;
- event bus com assinantes e emissão única;
- quatro projeções distintas no mesmo tick;
- buffer circular, expiração, eventos fixados;
- velocidade real do playhead (300 ms a 50% = 4,5 quadros);
- independência dos players A/B;
- IN/OUT, quadro a quadro, retorno ao vivo;
- comandos do diretor vinculados ao estado;
- avaliação do nível 1 com ações reais.

### Suíte completa do repositório

`npm test` na árvore isolada: **241 testes, 240 aprovados, 1 falha preexistente**. A falha é `edge-engine.test.mjs` — `manifest.json desatualizado: rode node tools/homologacao/build-edge-engine.mjs` — presente no commit base `6051510` e fora da área desta frente (nenhum arquivo de `tools/homologacao` foi alterado aqui). Registrada para o agente principal; os 18 testes desta frente passam.

## QA de navegador

Servidor: `python -m http.server 8199` na árvore isolada.
Comando: `python simulador-replay/tools/capture-evidence.py` (Playwright + Chromium real).

Resultado:
- **0 erros de console** (`console_errors: []`);
- **60 fps** em 1920×1080 e 1366×768 com quatro câmeras simultâneas;
- buffer 60 s = 1800 quadros / 1.034 KB exibidos;
- placar, relógio, eventos, timeline, preview e program atualizados;
- troca para `cam-3` com replay pausado preservou **exatamente** `tick 47` e `playhead 47.248999...` (antes e depois idênticos);
- avaliação do nível 1: **100/100 APROVADO**.

## Evidências reais (`simulador-replay/evidencias/`)

1. `01-partida-e-gol.png` — partida e quatro câmeras no instante do gol.
2. `02-replay-a-50-cam1.png` — replay a 50% no player A, câmera 1.
3. `03-replay-cam3-mesmo-instante.png` — mesmo lance pela câmera 3.
4. `04-marcacao-in-out.png` — marcação dos últimos 10 s.
5. `05-player-b-cam2.png` — player B na câmera 2 com velocidade diferente.
6. `06-diretor-retorno-vivo.png` — comando do diretor e retorno ao vivo.
7. `07-avaliacao-nivel1.png` — resultado da avaliação.
8. `08-1366x768.png` — compatibilidade em resolução menor.
9. `qa-browser.json` — estados capturados, erros de console e FPS.

Não há mockups: todas as imagens são capturas do HTML executado.

## Pendências honestas

- Não há vídeo exportado: as capturas são estáticas; o script de QA pode ser estendido para gravar com Playwright.
- Níveis 6/7, switcher, GC, áudio, streaming, Supabase e adaptadores externos não implementados nesta frente.
- Teste prolongado de 30 minutos ainda não executado.
- Restauração por snapshot tem diferença Float32 da ordem de 1e-6, documentada no contrato do mundo.
- `FreeLLMAPI` em `localhost:3001` estava indisponível durante a sessão; nenhum roteamento externo foi necessário.

## Comando de execução

```
python -m http.server 8199 --bind 127.0.0.1   # na raiz da árvore isolada
# abrir http://127.0.0.1:8199/simulador-replay/index.html?scenario=long-goal&seed=evidencia-01
```
