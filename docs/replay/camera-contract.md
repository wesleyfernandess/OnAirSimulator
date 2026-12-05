# Contrato das câmeras virtuais

Quatro câmeras observam o **mesmo snapshot**. Nenhuma é recorte de outra imagem.

| ID | Nome | Posição (m) | Alvo | FOV | Comportamento |
| --- | --- | --- | --- | --- | --- |
| `cam-1` | Principal | `(0, -80, 48)` | centro, leve seguimento da bola | 34° | Plano geral ISO |
| `cam-2` | Gol direito | `(80, 2, 9.5)` | `(28, 0, 1)` | 54° | Atrás do gol direito |
| `cam-3` | Gol esquerdo | `(-80, -2, 9.5)` | `(-28, 0, 1)` | 54° | Atrás do gol esquerdo |
| `cam-4` | Lateral móvel | `(x=bola, -52, 17)` | bola | 54° | Acompanhamento automático |
| `cam-5` | Tática | `(0, -22, 72)` | centro | 30° | Leitura da formação |
| `cam-6` | Corner direito | `(56, -38, 9)` | `(42, -8, 1)` | 48° | Diagonal sobre a área direita |
| `cam-7` | Corner esquerdo | `(-56, 38, 9)` | `(-42, 8, 1)` | 48° | Diagonal sobre a área esquerda |
| `cam-8` | Aérea | `(0, 0.1, 96)` | centro | 42° | Análise de posicionamento |

As quatro primeiras são obrigatórias; as demais ampliam a sessão para seis ou oito fontes. O botão **4/8 câmeras** alterna o multiview sem criar novas partidas.

Cada câmera possui: `id`, `label`, `name`, `kind`, `description`, `fov`, `zoom`, `pos`, `target`, `follow`.

## Transformação

Modelo pinhole com base ortonormal construída por `lookAt`:

```
forward = normalize(target - pos)
right   = normalize(cross(forward, (0,0,1)))
up      = normalize(cross(right, forward))
depth   = dot(point - pos, forward)
focal   = (altura/2) / tan(fov/2)
sx      = largura/2 + dot(point-pos, right) / depth * focal
sy      = altura/2 - dot(point-pos, up) / depth * focal
```

Pontos com `depth <= 0.25 m` são descartados. O tamanho projetado de um objeto é `focal * tamanho_metros / depth`.

## Renderização

`renderCamera(ctx, camera, snapshot, options)` desenha, nesta ordem: fundo, campo preenchido, linhas (retângulo, meio-campo, círculo central, áreas, marcadores, traves), 22 jogadores com sombra e número, bola com sombra, barra superior com `LABEL + timecode` e indicadores `LIVE` ou `REPLAY`.

A representação é 2.5D estilizada: o mundo é 3D, os atletas são *billboards*. É aceitável como primeiro marco; não se afirma ser um motor 3D completo.

## Sincronização

- `cameraState(camera, snapshot, width, height)` recebe o snapshot do tick atual.
- Ao trocar de câmera, `ReplayEngine` altera apenas `cameraId`; `playhead` e `tickFor()` permanecem os mesmos.
- Evidência: em `evidencias/qa-browser.json`, antes e depois da troca para `cam-3`, `tick = 47` e `playhead = 47.248999...` idênticos.
- Teste automatizado confirma quatro projeções distintas para o mesmo tick e o mesmo `meta.tick` em todas.

## Expansão e desempenho

- Lista `CAMERAS` é extensível; `getCamera(id)` resolve qualquer câmera registrada.
- thumbs renderizam em resolução reduzida; apenas preview/program usam o tamanho completo.
- Meta measure: 60 fps em Chromium headless, 1920×1080 e 1366×768, quatro câmeras simultâneas (ver `qa-report.md`).
- Seis a oito fontes e fontes reais externas permanecem como contrato futuro; não são declaradas como implementadas.
