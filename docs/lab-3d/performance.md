# Relatório de Performance — Laboratório 3D (Estúdio + Estádio)

**Status:** Experimental  
**Branch:** `eddy/lab-3d-v2`  
**Data:** 2026-12-06

## 1. Ambiente de medição (máquina identificada)

- **CPU:** 13th Gen Intel(R) Core(TM) i7-13650HX (14 núcleos físicos / 20 threads)
- **RAM:** 63,7 GB
- **SO:** Windows
- **Navegador:** Chromium `159.0.8154.6` (Playwright headless)
- **Renderizador WebGL:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` — **rasterizador por software em CPU** (sem aceleração de GPU dedicada no headless).

## 2. Estúdio de Podcast (`src/ui/studio3d.js` + `src/ui/studio3d-gl.js`)

Cena: 25 posicionamentos em metros, 20 cabos de referência, 16.528 triângulos totais (17 malhas únicas reaproveitadas nos 25 equipamentos). Medição em 60 quadros consecutivos via `requestAnimationFrame`:

| Cenário | Viewport | Renderizador | Triângulos | Draw calls | FPS real (wall) | Render médio | Render p95 | Carga total | Heap JS |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| Desktop WebGL2 | 1440×900 | `webgl2` | 16.528 | **3** (+80 ops HUD) | **20,1 FPS** | 24,70 ms | 27,50 ms | 171,6 ms | 15,35 MB |
| Mobile WebGL2 | 390×844 | `webgl2` | 16.528 | **3** (+79 ops HUD) | **60,4 FPS** | 5,93 ms | 6,60 ms | 164,0 ms | 15,35 MB |
| Desktop Fallback 2D | 1440×900 | `canvas2d-software-3d` | 16.528 | 9.089 | 13,0 FPS | 21,09 ms | 31,60 ms | 109,0 ms | 17,36 MB |

## 3. Estádio 3D + Sports Engine `/2` (`src/ui/stadium3d.js` + `src/data/sports-3d-adapter.js`)

Cena: campo completo com faixas, meia-lua, bandeirinhas, arquibancadas com cobertura, 3.000 pontos de torcida escalados por distância, 22 jogadores articulados (com goleiros distintos e sombra de contato) + árbitro + bola, renderizados simultaneamente em **10 viewports (Programa 960×540 + Preview 480×270 + 8 tiles 320×180)** no desktop (e **480×270 / 320×180 / 160×90** no mobile). Geometria por câmera: `8.106` vértices estáticos (`2.702` triângulos) + `3.000` pontos de torcida + `17.508` vértices dinâmicos (`5.836` triângulos) = **8.538 triângulos + 3.000 pontos** em **3 draw calls por viewport** (`30` draw calls/quadro para todas as 10 telas). Medição em 45 ticks consecutivos:

| Cenário | Viewport | Renderizador | FPS real (wall) | Render médio (10 telas) | Render p95 | Carga total | Heap JS |
|---|---|---|---:|---:|---:|---:|---:|
| Desktop WebGL (10 telas) | 1440×900 | `webgl` | **30,8 FPS** (**42–43 FPS** no laço ao vivo) | 29,38 ms | 33,10 ms | 171,5 ms | **28,04 MB** |
| Mobile WebGL (10 telas) | 390×844 | `webgl` | **46,0 FPS** | 19,79 ms | 22,40 ms | 115,7 ms | 48,07 MB |
| Desktop Fallback 2D | 1440×900 | `2d` (`cameraFrame`) | **36,0 FPS** | 4,43 ms | 6,50 ms | 73,0 ms | 9,54 MB |

> **Ganho medido após otimização de buffer reutilizável + upload único em modo live + escalonamento de tiles no laço ao vivo:** Heap JS em desktop caiu de **73,05 MB para 28,04 MB (-61,6%)**, FPS em laço ao vivo subiu de **31 para 42–43 FPS** (+39%) e mobile 390 px subiu de **37,0 para 46,0 FPS** (+24%).

## 4. Acessibilidade, segurança e arquitetura reutilizável

- **Acessibilidade:**
  - `prefers-reduced-motion: reduce` para o loop do estúdio (`0 → 0` quadros ociosos).
  - Estúdio: seleção por lista, edição numérica de X/Z/Yaw sem arraste, inspeção frente/trás por botão e feedback textual de energia/sinal/monitor.
  - Estádio: atalhos de teclado (`1`–`8` preview, `Espaço` corte, `R` replay no ar, `L` voltar ao vivo, `G` GC), tally não cromático (texto `PROGRAM`/`PREVIEW`), áudio PGM em dBFS e status de streaming.
- **Kit reutilizável de ambientes futuros:** `src/data/venue-kit-3d.js` (`auditorio`, `unidade-movel`, `show`, `congresso`) plugado diretamente em `scene-state.js` e `CATALOG`.
- **Segurança e manifesto de assets:** `src/data/assets3d-manifest.js` registra 19 assets procedurais originais com licença verificada, dimensões, pivô, orientação, materiais e LOD; bloqueia `javascript:`, `data:`, URLs externas arbitrárias, path traversal, payloads executáveis e excesso de complexidade/textura.

## 5. Evidências visuais (capturas reais e vídeo)

### Estúdio de Podcast
- Desktop isométrica (WebGL2): [studio3d-view-iso.png](evidencias/studio3d-view-iso.png)
- Desktop perspectiva (WebGL2): [studio3d-view-perspective.png](evidencias/studio3d-view-perspective.png)
- Desktop planta superior (WebGL2): [studio3d-view-top.png](evidencias/studio3d-view-top.png)
- Desktop vista frontal (WebGL2): [studio3d-view-front.png](evidencias/studio3d-view-front.png)
- Inspeção de câmera `cam-01`: [studio3d-inspecao-cam01.png](evidencias/studio3d-inspecao-cam01.png)
- Mobile 390 px (sem overflow): [studio3d-mobile-390.png](evidencias/studio3d-mobile-390.png)
- Fallback 2D (WebGL2 indisponível): [studio3d-fallback-2d.png](evidencias/studio3d-fallback-2d.png)

### Estádio 3D + Sports Engine
- Desktop multiview (8 câmeras corretas + PGM/PVW + GC + Áudio VU + Streaming): [stadium3d-desktop.png](evidencias/stadium3d-desktop.png)
- Replay no ar (CAM 3 corrigida + slow motion + placar histórico): [stadium3d-replay.png](evidencias/stadium3d-replay.png)
- Mobile 390 px (sem overflow horizontal): [stadium3d-mobile-390.png](evidencias/stadium3d-mobile-390.png)
- Fallback 2D (`cameraFrame` original): [stadium3d-fallback-2d.png](evidencias/stadium3d-fallback-2d.png)

### Vídeo demonstrativo real (Chromium headless)
- Fluxo completo (Estúdio: piso madeira/luzes/ON AIR → seleção → perspectiva → corte de energia/falha → recuperação; Estádio: 8 câmeras corrigidas → scorebug → corte → replay 0,5x → troca de ângulo → retorno ao vivo): [lab3d-demo-fluxo.webm](evidencias/lab3d-demo-fluxo.webm) (~3,14 MiB)

## 6. Limitações honestas (rótulo experimental mantido)

- Medições em desktop headless foram feitas sob **SwiftShader (Vulkan em CPU)**; confirmar meta de 60 FPS em desktop com GPU dedicada real antes de incorporar.
- Sem PBR físico completo (IBL/GGX), sem glTF/KTX2/Draco ou WebGPU; geometria procedural com materiais paramétricos e sombras de contato simples (sem shadow maps projetivos).
- No Estádio 3D, a cópia de 10 viewports via `drawImage` a partir do canvas WebGL compartilhado responde por parte do heap (73 MB) e tempo de frame; mover para framebuffer único ou tiles com taxa reduzida (15 Hz nos tiles ociosos) é a próxima otimização natural.
