# ONAIR · Sports Engine — frente de replay

Módulo independente do OnAirSimulator: partida de futebol simulada, quatro câmeras virtuais sincronizadas, buffer circular e instant replay com players A/B.

## Executar

Na raiz da árvore isolada:

```
python -m http.server 8199 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8199/simulador-replay/index.html`.

Parâmetros de URL: `?scenario=auto|long-goal|save|counter&seed=qualquer&buffer=30|60|120|180`.

Exemplo de QA: `?scenario=long-goal&seed=evidencia-01&buffer=60` — gol por volta do tick 80; clique no gol na lista de eventos, escolha 50% e Play.

## Testes

```
node --test tests/replay-*.test.mjs
python simulador-replay/tools/capture-evidence.py
```

## Estado

Implementado: motor determinístico, 22 jogadores com IA, bola, gols/defesas/faltas, quatro câmeras com projeção própria, buffer de estados, eventos fixados, timeline, IN/OUT, jog/shuttle, velocidade real, players A/B, comandos do diretor, níveis 1–5 e avaliação, interface em 1920×1080 e 1366×768.

Não implementado nesta frente: switcher integrado, GC, áudio, streaming, oito fontes, adaptadores externos, persistência Supabase, vídeo exportado. Ver `docs/replay/qa-report.md`.
