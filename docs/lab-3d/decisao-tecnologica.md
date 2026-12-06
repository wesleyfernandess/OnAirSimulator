# Decisão Tecnológica — Laboratório 3D Experimental (Marco 1)

**Status:** Experimental (separado de `main` e das entregas ao Wesley)  
**Branch:** `eddy/lab-3d-v2`  
**Data:** 2026-12-06

## 1. Revisão visual e comparação com referências

Referências avaliadas (sem cópia de assets proprietários):
- **PC Building Simulator 2**: leitura imediata de conectores, cabos roteados entre portas reais e feedback de energia/sinal por componente.
- **Satisfactory / visualização industrial**: silhuetas reconhecíveis à distância, contraste entre metal/plástico fosco/emissivos e leitura clara do fluxo funcional.
- **Produção virtual**: coerência entre posicionamento físico (em metros), enquadramento de câmera e saída de programa no monitor.

### Evolução aplicada neste marco
- **Pipeline WebGL2 dedicado no estúdio** ([src/ui/studio3d-gl.js](../../src/ui/studio3d-gl.js)): substitui o caminho padrão de pintura triângulo-a-triângulo em Canvas2D por lotes WebGL2 (`STATIC_DRAW` para sala/acústica/porta e `DYNAMIC_DRAW` para equipamentos/cabos/sombras de contato), reduzindo de **9.089 draw calls** (software 2D) para **3 draw calls reais (`gl.drawArrays`)** mantendo **16.528 triângulos**.
- **Geometria composta procedural**: 17 malhas únicas reaproveitadas nos 25 equipamentos (câmera com corpo/lente/visor/tally/base, tripé, microfone com braço articulado, mesa, cadeiras, painéis acústicos/difusor/nuvens/bass-traps, luzes key/fill, monitor com tela reativa à fonte de programa, switcher com t-bar/botões, mesa de som com faders/knobs, PC, rack 12U, réguas de energia, roteador e cabos curvos em catenária).
- **Iluminação e materiais aproximados**: shader GLSL ES 3.0 com luz principal quente (key), preenchimento frio (fill), especular Blinn-Phong parametrizado por rugosidade/metalicidade, Fresnel sutil, normal corrigida por `gl_FrontFacing`, emissivos controlados pelo estado lógico (`graph.js`) e discos de sombra de contato no piso.
- **Fallback automático preservado**: quando `WebGL2` não está disponível (ou falha na criação do contexto), o estúdio recua automaticamente para `canvas2d-software-3d` sem quebrar interação nem estado.

## 2. Comparação tecnológica com números medidos

Restrições do repositório: GitHub Pages estático, **sem build**, ES modules nativos e CSP `script-src 'self'` (sem CDN externo).

| Opção | Peso no repositório (sem build) | CSP `script-src 'self'` | Draw calls (estúdio) | FPS medido (SwiftShader desktop / 390 px) | Dependências externas |
|---|---:|---|---:|---|---|
| **WebGL2 puro (adotado)** | **157,3 KiB** (6 módulos próprios) | Nativo | **3** | **20,1 FPS / 60,4 FPS** | **0** |
| Three.js `0.187.0` (core) | ~2.083 KiB (`three.module.js` + `three.core.js`) + loaders glTF/KTX2/Draco | Exige vendor local | ~3–30 | Não vendizado neste marco | 1 (MIT) + decoders `.wasm` |
| Babylon.js `9.38.1` | ~74,4 MB descompactado (exige bundler/tree-shaking) | Incompatível sem build | — | Rejeitado | 1 (Apache-2.0) |

### Peso exato dos módulos 3D atuais em disco

| Arquivo | Tamanho (bytes) |
|---|---:|
| `src/data/scene-state.js` | 16.208 |
| `src/ui/scene3d.js` | 19.729 |
| `src/data/studio-layout.js` | 19.169 |
| `src/ui/studio3d.js` | 84.095 |
| `src/ui/studio3d-gl.js` | 12.430 |
| `src/ui/studio3d.css` | 5.675 |
| **Total do laboratório do estúdio + núcleo 3D** | **157.306 bytes (~153,6 KiB)** |

## 3. Decisão

**Manter WebGL2 puro (zero dependências)** para este marco do laboratório.

Justificativa empírica:
1. O gargalo anterior do estúdio não era ausência de biblioteca externa, e sim a rasterização por software triângulo-a-triângulo no Canvas2D (9.089 operações/quadro).
2. Com `studio3d-gl.js` (12,4 KiB), o estúdio caiu para **3 draw calls** por quadro, subiu de **13,0 FPS para 20,1 FPS** em desktop mesmo sob SwiftShader (CPU) e atingiu **60,4 FPS** em viewport 390 px, preservando **0 bytes de vendor** e CSP intacta.
3. Uma eventual adoção futura de Three.js vendizado localmente só se justificará quando houver decisão de produto para importar assets glTF/KTX2/Draco com PBR baseado em imagem (IBL/environment maps).

## 4. Limitações honestas (rótulo experimental mantido)

- **Sem PBR físico completo (IBL/GGX), sem glTF, KTX2, Draco ou WebGPU**: os materiais são aproximações paramétricas (cor, rugosidade, metalicidade, emissivo) sobre geometria procedural.
- **Sombras**: apenas discos de sombra de contato no piso; sem shadow mapping projetivo em tempo real.
- **Iluminação**: duas luzes direcionais (key/fill) + ambiente; sem iluminação global nem reflexão real.
- **FPS em headless**: medições feitas sob SwiftShader (rasterização Vulkan em CPU no Chromium headless); desktop com GPU dedicada deve ser medido separadamente antes de qualquer decisão de incorporação.
