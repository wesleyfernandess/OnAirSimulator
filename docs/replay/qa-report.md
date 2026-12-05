# Relatório de QA — frente de replay

Data: 2026-12-05. Branch `eddy/simulacao-replay`, base `6051510`, commits de entrega `3befe73` (replay), `42de9fb` (produção integrada), `81c87cb` (adaptadores mock) e `6cd397b` (identidade visual canônica). Nenhuma alteração na `main`, nenhum merge e nenhum PR concorrente.

## Testes automatizados

Comando: `node --test tests/replay-*.test.mjs`

Resultado: **33/33 testes aprovados**, 0 falhas. `npm test` completo no repositório: **256/256 aprovados, 0 falhas** (o manifesto base desatualizado foi regenerado nesta árvore isolada; `tools/homologacao` não foi alterado na árvore principal).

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
- avaliação do nível 1 com ações reais;
- switcher (9 fontes, CUT/MIX/DSK/FTB), GC manual vs automático, áudio com mute e clipping simulado, streaming com falha e recuperação;
- nível 6 com ações reais de produção e replay;
- 30 minutos **simulados** (54.000 ticks): buffer estável em 1800 quadros/1034 KB, heap +2,9 MB, evento fixado sobrevive após expiração;
- adaptadores mock: conexão explícita, comandos permitidos, autorização, redaction de segredos e 15 ações comuns;
- progresso local (desbloqueio por nível, recorde e playlists com metadados compactos);
- exportação de vídeo pelo próprio navegador via `MediaRecorder` (1,2 s, 51 KB, validado por `ffprobe`);
- oito câmeras virtuais com o mesmo tick, áudio sintético sem arquivos e playlist com reordenar/renomear/remover.
- **Desempenho honesto:** 4 câmeras a 60 fps; modo de 8 câmeras com thumbnails mediu ~30 fps no Chromium headless — ainda abaixo da meta de 60 fps.

### Suíte completa do repositório

## QA de navegador

Servidor: `python -m http.server 8199` na árvore isolada.
Comando: `python simulador-replay/tools/capture-evidence.py` (Playwright + Chromium real).

Renderização de broadcast: estádio com arquibancadas e multidão determinística, mural publicitário, torres de iluminação, gramado com faixas e luz radial, redes nos gols, jogadores com pernas animadas, braços, cabeça/cabelo, sombra e rastro, bola com rastro. Câmeras com eixo de referência próprio (sem *roll*), plano geral simétrico, telecâmera que aumenta o enquadramento na zona de finalização, câmera lateral que acompanha a bola e bug de placar/pulso de replay sobre a imagem. Após otimização (multidão e letreiros reduzidos, corpo sem gradiente por quadro), a página de produção voltou a **60 fps**.

Identidade visual: as três páginas reutilizam os tokens canônicos do OnAirSimulator (`--bg #101215`, `--panel #171a1f`, `--card #1e2229`, `--line #2b3139`, `--ink #e9ecf1`, `--mute #8d96a3`, `--amb #ffb21e`, `--red #ec3b32`, `--grn #2fcf63`), Barlow/Barlow Condensed **hospedados localmente** e o logotipo oficial em `assets/brand/`. Não há requisição externa de fonte.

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
10. `09-producao-replay-no-ar.png` — replay no ar pelo switcher, mesmo estado.
11. `10-producao-gc-dsk.png` — DSK com grafismo sobre a composição.
12. `11-producao-falha-internet.png` — falha injetada e destino sem sinal.
13. `12-producao-recuperada-e-avaliada.png` — recuperação e nível 6 aprovado.
14. `13-producao-1366x768.png` — produção em resolução menor.
15. `qa-producao.json` — estados da produção e avaliação.
16. `14-integracoes-desconectado.png` — comando rejeitado antes da conexão explícita.
17. `15-integracoes-mock-conectado.png` — vMix/OBS mock conectados e comandos executados.
18. `16-integracoes-1366x768.png` — integrações em resolução menor.
19. `qa-integracoes.json` — estados dos adaptadores e da sessão.
20. `video-exportado-pelo-jogo.webm` — arquivo gerado pelo botão **Gravar** da própria interface.
21. `17-oito-cameras.png` — multiview ampliado para oito fontes.

Não há mockups: todas as imagens são capturas do HTML executado.

## QA da produção integrada

Comando: `python simulador-replay/tools/capture-production.py`, página `producao.html`.

- **0 erros de console e 0 exceções de página**;
- **60 fps** em 1920×1080 e 1366×768;
- replay A preparado, colocado no ar pelo switcher (CUT) com DSK e GC visíveis na composição;
- falha de internet injetada: destino simulado passou a `SEM SINAL · INTERNET` e nenhum frame foi entregue; recuperação restabeleceu a entrega;
- avaliação do nível 6 pela interface real: **100/100 APROVADO**.

## QA das integrações MOCK

Comando: `python simulador-replay/tools/capture-integrations.py`, página `integracoes.html`.

- **0 erros de console e 0 exceções de página**;
- antes da conexão, `GetInputs` foi rejeitado: `{"ok":false,"error":"adaptador desconectado"}`;
- após conexão explícita, `PreviewInput` e `ActiveInput` levaram o switcher a `cam-3`; `GetReplayEvents` e `GetSceneList` retornaram dados da sessão; `StartStreaming` iniciou o destino simulado;
- nenhum socket foi aberto e nenhuma credencial foi utilizada.

## Vídeos reais

Comando: `python simulador-replay/tools/capture-video.py` (Playwright grava WebM; ffmpeg converte para MP4).

| Arquivo | Duração | Conteúdo |
| --- | --- | --- |
| `video-gol-quatro-angulos.webm` / `.mp4` | 11,20 s | Gol ao vivo, replay a 50%, troca sincronizada por cam-2/3/4, retorno ao vivo sem interromper a partida |
| `video-producao-integrada.webm` / `.mp4` | 8,00 s | Replay no ar pelo switcher, DSK/GC, falha de internet, recuperação e retorno ao vivo |
| `video-exportado-pelo-jogo.webm` | 1,20 s | Exportação feita pelo botão **Gravar** da interface, sem Playwright |

## Pendências honestas

- Exportação de vídeo pelo jogo implementada via `MediaRecorder` (WebM); MP4 ainda depende de conversão externa.
- Teste prolongado de **30 minutos em tempo real** não executado; o equivalente simulado (54.000 ticks) passou com heap estável.
- Apenas os **mocks** de vMix/OBS foram homologados; adaptadores reais, NDI/SRT/RTMP, fontes externas e Supabase permanecem pendentes.
- Desbloqueio/certificação persistente dos níveis 6/7 pendente de integração com a carreira oficial.
- Restauração por snapshot tem diferença Float32 da ordem de 1e-6, documentada no contrato do mundo.
- `FreeLLMAPI` em `localhost:3001` estava indisponível durante a sessão; nenhum roteamento externo foi necessário.

## Comando de execução

```
python -m http.server 8199 --bind 127.0.0.1   # na raiz da árvore isolada
# abrir http://127.0.0.1:8199/simulador-replay/index.html?scenario=long-goal&seed=evidencia-01
```
