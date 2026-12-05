# ENTREGA CONSOLIDADA — ONAIR · Sports Engine

Frente autônoma de simulação esportiva, quatro câmeras sincronizadas, instant replay e produção audiovisual do OnAirSimulator.

**Branch:** `eddy/simulacao-replay` · **Base:** `6051510` (`eddy/homologacao-expansao`) · **Árvore isolada:** `D:/DRIVE/IA/antigravity/OnAir/onair-simulacao-replay`

Sem alteração na árvore principal, sem merge, sem PR e sem push.

## Como executar

```
cd D:/DRIVE/IA/antigravity/OnAir/onair-simulacao-replay
python -m http.server 8199 --bind 127.0.0.1
```

| Página | URL |
| --- | --- |
| Replay ISO | `http://127.0.0.1:8199/simulador-replay/index.html?scenario=long-goal&seed=evidencia-01` |
| Produção integrada | `http://127.0.0.1:8199/simulador-replay/producao.html` |
| Integrações MOCK | `http://127.0.0.1:8199/simulador-replay/integracoes.html` |

```
npm test                                      # 255/255
node --test tests/replay-*.test.mjs            # 32/32
python simulador-replay/tools/capture-evidence.py
python simulador-replay/tools/capture-production.py
python simulador-replay/tools/capture-integrations.py
python simulador-replay/tools/capture-video.py
```

## O que está entregue

1. **Motor canônico determinístico** — 22 jogadores com IA, bola, passes, chutes, defesas, gols, faltas, saídas, relógio compartilhado e quatro cenários com semente.
2. **Quatro câmeras reais** — projeção pinhole própria por câmera sobre o mesmo snapshot; plano geral, atrás dos dois gols e lateral móvel. Teste garante quatro projeções distintas no mesmo tick.
3. **Replay virtual** — buffer circular de 30–180 s em `Float32Array`, eventos fixados, timeline de quatro faixas, IN/OUT, jog/shuttle, 7 velocidades, players A/B independentes, playlist, comandos do diretor e retorno ao vivo sem pausar a partida.
4. **Produção integrada** — switcher de 9 fontes com CUT/MIX/DSK/FTB, GC manual/automático composto no programa, mesa de áudio simulada, streaming simulado com injeção e recuperação de falhas.
5. **Treinamento** — níveis 1 a 7 avaliados por ações reais; nível 6 aprovado 100/100; desbloqueio, recorde e playlists persistidos localmente.
6. **Exportação de vídeo pelo jogo** — botão **Gravar** usa `MediaRecorder` sobre o canvas do PROGRAM e baixa WebM.
7. **Adaptadores MOCK vMix/OBS** — camada comum de 15 ações, desativada por padrão, conexão explícita, comandos documentados, autorização e redaction de segredos. Nenhum socket real.
8. **Identidade visual canônica** — tokens, logo, Barlow/Barlow Condensed hospedados localmente (OFL-1.1 com licença integral), sem requisições externas.
9. **Auditoria de terceiros** — licenças e commits de todos os repositórios pesquisados; nenhum código externo copiado.
10. **Evidência** — 20 screenshots reais, `qa-*.json`, 2 vídeos de QA + 1 vídeo exportado pela interface.

## Evidência empírica

- `npm test`: **255/255 aprovados**.
- Suíte da frente: **32/32 aprovados**.
- Chromium: **0 erros de console**, **60 fps** em 1920×1080 e 1366×768.
- Troca de câmera com replay pausado preservou `tick 47` e `playhead 47.248999...` exatamente.
- 30 minutos **simulados** (54.000 ticks): buffer estável em 1800 quadros/1034 KB, heap +2,9 MB.
- Gol reproduzível em quatro ângulos no mesmo instante; nível 6: 100/100.

## Fora do escopo autonomous (pendente, não declarado como entregue)

- Adaptadores reais vMix/OBS, NDI/SRT/RTMP, MIDI/Stream Deck físicos e fontes externas — exigem instalação autorizada, credenciais e homologação com software real.
- Supabase/rankings oficiais — exigem projeto autorizado do agente principal.
- Teste de 30 minutos em tempo real (feito apenas o equivalente simulado).
- Certificação oficial e incorporação ao portal principal — decisão do agente integrador.

## Commits

`3befe73` motor/replay · `f5f7c31` docs · `42de9fb` produção · `5ac5151` docs · `81c87cb` integrações mock · `ffb4976` docs · `6cd397b` identidade visual · `8dee04e` docs · commits finais desta entrega consolidada.
