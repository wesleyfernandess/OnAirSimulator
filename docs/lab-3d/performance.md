# Relatório de Performance — Laboratório 3D (Estúdio de Podcast)

**Status:** Experimental  
**Branch:** `eddy/lab-3d-v2`  
**Data:** 2026-12-06

## 1. Ambiente de medição (máquina identificada)

- **CPU:** 13th Gen Intel(R) Core(TM) i7-13650HX (14 núcleos físicos / 20 threads)
- **RAM:** 63,7 GB
- **SO:** Windows
- **Navegador:** Chromium `159.0.8154.6` (Playwright headless)
- **Renderizador WebGL:** `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` — **rasterizador por software em CPU** (sem aceleração de GPU dedicada no headless).
- **Cena medida:** Estúdio de Podcast (`estudio-podcast-a`), 25 posicionamentos em metros, 20 cabos de referência, 16.528 triângulos totais.

## 2. Resultados medidos (60 quadros consecutivos via `requestAnimationFrame`)

| Cenário | Viewport | Renderizador | Triângulos | Draw calls | FPS real (wall) | Render médio | Render p95 | Carga total | Heap JS |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| Desktop WebGL2 | 1440×900 | `webgl2` | 16.528 | **3** (+80 ops HUD) | **20,1 FPS** | 24,70 ms | 27,50 ms | 171,6 ms | 15,35 MB |
| Mobile WebGL2 | 390×844 | `webgl2` | 16.528 | **3** (+79 ops HUD) | **60,4 FPS** | 5,93 ms | 6,60 ms | 164,0 ms | 15,35 MB |
| Desktop Fallback 2D | 1440×900 | `canvas2d-software-3d` | 16.528 | 9.089 | 13,0 FPS | 21,09 ms | 31,60 ms | 109,0 ms | 17,36 MB |

## 3. Reutilização de geometria e otimizações ativas

- **Reaproveitamento de malha:** 25 dispositivos instanciados a partir de **17 malhas únicas** (`7.852` triângulos de geometria única de equipamentos).
- **Batching WebGL2:**
  - Lote 1 (`STATIC_DRAW`): sala, porta, tratamento acústico e zonas de cabo — enviado uma única vez à GPU.
  - Lote 2 (`DYNAMIC_DRAW`): equipamentos e cabos curvos — reenviado apenas quando o estado muda (`pose`, `power`, `signal`, `selected`).
  - Lote 3 (`DYNAMIC_DRAW`): discos de sombra de contato no piso.
- **Acessibilidade e redução de movimento:**
  - `prefers-reduced-motion: reduce` interrompe o laço contínuo de `requestAnimationFrame` (`0 → 0` quadros ociosos, verificado no QA E2E).
  - Seleção por lista lateral, coordenadas X/Z/Yaw editáveis sem arraste, inspeção frente/trás por botão e feedback textual de energia/sinal/fonte do monitor.

## 4. Evidências visuais (screenshots reais)

Todas as capturas foram geradas pelo Chromium real sobre o renderizador ativo:

- Desktop isométrica (WebGL2): [studio3d-view-iso.png](evidencias/studio3d-view-iso.png)
- Desktop perspectiva (WebGL2): [studio3d-view-perspective.png](evidencias/studio3d-view-perspective.png)
- Desktop planta superior (WebGL2): [studio3d-view-top.png](evidencias/studio3d-view-top.png)
- Desktop vista frontal (WebGL2): [studio3d-view-front.png](evidencias/studio3d-view-front.png)
- Inspeção de câmera `cam-01` (corpo/lente/visor/portas): [studio3d-inspecao-cam01.png](evidencias/studio3d-inspecao-cam01.png)
- Mobile 390 px (WebGL2, sem overflow horizontal): [studio3d-mobile-390.png](evidencias/studio3d-mobile-390.png)
- Desktop fallback 2D (WebGL2 indisponível): [studio3d-fallback-2d.png](evidencias/studio3d-fallback-2d.png)

## 5. Limitações e próximos passos

- Os **20,1 FPS** em desktop 1440×900 são limitados por preenchimento de pixels do **SwiftShader em CPU** (note que o mesmo número de 16.528 triângulos e 3 draw calls roda a **60,4 FPS** em 390×844). Falta medir em navegador com GPU de hardware habilitada para confirmar a meta de 60 FPS em desktop.
- O overlay 2D de rótulos/portas sobre o canvas WebGL2 ainda executa ~80 operações de texto/círculo por quadro; mover marcadores estáticos para cache ou LOD por distância reduzirá custo de CPU em cenas maiores.
- Texturas procedurais/PBR, instancing por matriz na GPU (`drawArraysInstanced`) e LOD por distância ficam planejados para o próximo marco junto ao estádio 3D.
