# Fundação híbrida 2D/3D — avaliação tecnológica e decisão (P2)

Data: 2026-12-06. Repositório: `OnAirSimulator` @ `73136e9`. Agente 3. **Sem commit/push.**
Nenhum arquivo fora da lista autorizada foi editado por este agente.

## 1. Restrições reais do projeto

- Site estático em GitHub Pages, **sem build**, módulos ES nativos.
- `index.html:27` aplica `default-src 'self'; script-src 'self' 'sha256-…'; …`.
  CDN externo é bloqueado; módulo local servido pelo mesmo origin é permitido.
- O motor de sinal (`src/engine/graph.js`) é puro e já é a autoridade sobre
  energia/atividade/ar. A camada 3D não pode reimplementar esse cálculo.
- `x/y` dos devices na bancada são **pixels do editor**, não metros
  (`src/data/venues.js:291-301`). A planta (`venues.js`) é a fonte de medidas.

## 2. Evidência coletada (comandos executados, não estimativa)

Registro npm consultado em 2026-12-06 (rede disponível):

```
npm view three license version dist.unpackedSize dist.tarball --json
  -> { "license": "MIT", "version": "0.187.0", "dist.unpackedSize": 21030536,
       "dist.tarball": "https://registry.npmjs.org/three/-/three-0.187.0.tgz" }
npm view @babylonjs/core license version dist.unpackedSize --json
  -> { "license": "Apache-2.0", "version": "9.38.1", "dist.unpackedSize": 74389927 }
```

`npm pack three@0.187.0` + `tar -xzf`, medido em disco:

| Arquivo real do pacote | Bytes |
|---|---:|
| `package/build/three.module.js` | 658.900 |
| `package/build/three.core.js` (importado pelo módulo) | 1.474.799 |
| `package/build/three.webgpu.js` | 1.350.894 |
| `package/build/three.webgpu.nodes.js` | 2.390.925 |
| `package/examples/jsm/loaders/GLTFLoader.js` | 119.861 |
| `package/examples/jsm/loaders/KTX2Loader.js` | 37.513 |
| `package/examples/jsm/loaders/DRACOLoader.js` | 19.155 |

Ou seja, **só o core WebGL do Three custaria ~2,03 MiB** sem nenhum loader, e
glTF/KTX2/Draco somam mais ~176 KiB **além** dos decodificadores externos
(`.wasm`/`.js` didáticos do Draco/KTX2, que também teriam de ser auto-hospedados).

Ambiente de QA medido: `node v22.23.4`, `playwright-python 3.14.9`, Chromium
headless com WebGL2 disponível (`getContext('webgl2')` retornou contexto;
`RENDERER = WebKit WebGL`, software SwiftShader).

## 3. Comparação

| Critério | Three.js 0.187.0 | Babylon.js 9.38.1 | WebGL2 puro |
|---|---|---|---|
| Licença | MIT | Apache-2.0 | Código próprio do repo (sem dependência nova) |
| Peso útil sem build | ~2,03 MiB só core | pacote descompactado 74,4 MB; exige tree-shaking | 0 byte de vendor |
| CSP `script-src 'self'` | OK se vendizado localmente | OK se vendizado localmente | OK (módulo local) |
| PBR / glTF / KTX2 / Draco | Sim, via addons (mais bytes) | Sim, nativo (mais bytes) | **Não** |
| WebGPU opcional | `three.webgpu.js` (+2,39 MiB nodes) | engine separado | Não |
| Fallback WebGL2 | Sim | Sim | Nativo; fallback 2D próprio |
| Custo de manutenção | Alto (atualização de vendor) | Alto | Baixo, porém matemática/shaders manuais |

## 4. Decisão: **WebGL2 puro** (zero dependências, zero bytes de vendor)

Escolhi WebGL2 puro como tecnologia principal. A necessidade de P2 é uma
**bancada esquemática** (caixas retangulares, portas, cabos, planta em metros),
não um pipeline de assets. Com CSP rígida, sem build e sem tree-shaking,
vendorizar 2 MiB de core Three (ou 74 MB do pacote Babylon) para desenhar
~40 caixas e ~60 linhas seria o maior download do jogo — que hoje roda sem
nenhuma dependência de runtime.

**Afirmação explícita: nenhuma biblioteca 3D foi vendida.**

- `vendor/3d/` **não existe** nesta entrega; nenhum arquivo de Three.js, Babylon
  ou addon foi copiado para o repositório.
- O renderizador é o código escrito em `src/ui/scene3d.js` (shaders GLSL ES 3.0,
  matrizes mat4 e desenho de triângulos/linhas).
- A licença aplicável ao novo código é a do repositório (todos os direitos
  reservados); nenhuma licença de terceiros foi incorporada.

A tentativa de obtenção via npm foi realizada de verdade (comandos acima); a
decisão de **não** vendorizar foi por evidência de tamanho/adequação, não por
falta de rede.

## 5. Contrato canônico (`src/data/scene-state.js`)

API pura e determinística — toda mutação devolve **novo estado**:

```
createSceneState({ bench, venue, catalog })
setDevicePose(state, uid, {x,y,z,rotationY})
setDevicePower(state, uid, on)
portWorldPosition(state, uid, portId)
linkEndpoints(state, from, to)
cableLength(state, cableId)          (+ cableCost, auxiliar)
syncFrom2D(state, bench)
to2DBench(state)
sceneSummary(state)                  (+ devicesOf, normalizeRef)
```

Invariantes verificadas por 24 testes:

1. Um uid = um equipamento. `devicesOf` deduplica bancada e planta; a planta em
   array reusa o uid do equipamento fixo já presente na bancada (`venue:…` só
   para itens que nela não existem).
2. Pose padrão vem da planta (x/z do piso, y de altura); `x/y` em pixels da
   bancada nunca são convertidos em metros.
3. Mover a **câmera 3D** (equipamento `camera`) altera distância entre portas,
   `cableLength` e `cableCost` (fórmula didática: custo da tabela `PORTS` +
   1 unidade por cada 10 m além de 5 m).
4. `portWorldPosition` usa o índice real da porta e a rotação Y; portas com
   sufixos diferentes não colidem.
5. `linkEndpoints` é determinístico, reaproveita o id do cabo da bancada quando
   as pontas coincidem e não cria ligação duplicada.
6. `sceneSummary` chama `computeActive`/`onAir` do motor: **o motor continua
   autoridade sobre sinal**. Tirar o cabo AC na 2D apaga a câmera na 3D.
7. `setDevicePower` espelha a bandeira `power` na bancada e suprime a emissão
   visual (`inAir`, `live`) na 3D. Não reescreve `computeActive`/`onAir` — a
   energia lógica continua vinda das portas/cabos do motor.
8. `to2DBench` preserva `x/y` em pixels e guarda a pose em `device.scene`
   (round-trip estável); não acrescenta nem remove equipamento.

## 6. Renderizador (`src/ui/scene3d.js`)

`mountScene3d({doc, win, host, state, profile})` devolve controladora com
`setView`, `select`, `setProfile`, `setState`, `setReducedMotion`, `orbit`,
`zoom`, `resize`, `render`, `screenPosition`, `pickAt`, `summary`,
`diagnostic` e `dispose`.

- Modos: `iso`, `top` (ortográficos), `perspective`, `inspect` (perspectiva com
  foco no selecionado).
- Seleção por clique no canvas (projeção da pose para a tela) **e** por lista.
- Órbita/zoom por ponteiro, roda e teclado; `prefers-reduced-motion` via
  `setReducedMotion` desliga o loop de animação.
- Perfis: `economico` (DPR ≤ 1), `equilibrado` (≤ 1,5), `alto` (≤ 2).
- Fallback: sem `WebGL2RenderingContext` ou `getContext('webgl2')` falhando,
  usa canvas 2D com a mesma planta e legenda explícita "fallback 2D".
  `forceFallback: true` é um hook de teste (documentado no QA).
- Não importa `app.js`, não injeta `<script>`, não altera CSP e não faz
  requisição de rede.

## 7. Orçamento de performance inicial

| Item | Meta inicial | Medido no QA |
|---|---|---|
| Canvas desktop (viewport 1440×900) | ≤ 1440×360 px CSS | 1440×340 px, 1440×340 px reais (DPR 1) |
| Frame (CPU de desenho) | < 16 ms | **0,5–0,9 ms** em duas execuções, com 4 equipamentos / 2 cabos |
| Cena de referência | 60 equipamentos / 80 cabos, < 8 ms/frame | **não estressada** (ver limites) |
| Mobile 390 px | canvas visível, largura ≤ 390 | 390×340 px, vistas acessíveis |
| Download de runtime | 0 byte extra; só 2 módulos locais | nenhuma requisição externa |
| Memória GPU | 1 programa, 1 VAO, buffers transitórios por draw | conforme implementação |

O número de 0,9 ms é uma medição real em cena pequena com renderizador de
software; **não** é evidência de desempenho para 60 equipamentos. O perfil
`alto` não aumentou o DPR no Chromium de teste (devicePixelRatio = 1), então o
teto de 2× não foi exercitado.

## 8. Validação executada

```
node --test tests/scene-state.test.mjs
  -> 24 testes, 24 ok, 0 falhas

python tests/e2e/qa_scene3d.py
  -> 24/24 verificações OK (canvas, 4 vistas, seleção por lista e por clique,
     perfis, órbita/zoom, fallback 2D, pose→comprimento, energia 2D→3D,
     frame < 16 ms, mobile 390, zero erros de console)
```

Evidências (PNG reais, inspecionadas visualmente):
`homologacao/evidencias/scene3d-desktop.png`,
`homologacao/evidencias/scene3d-fallback.png`,
`homologacao/evidencias/scene3d-mobile-390.png`.

O harness de QA serve uma página mínima com `script-src 'self'` e **não** carrega
`index.html`/`app.js`, provando que o módulo é autônomo.

## 9. Limitações honestas

- **Sem PBR, glTF, KTX2, Draco, WebGPU.** Shading é só cor plana com transparência
  para estado de energia/sinal. Para assets 3D reais será preciso vendizar módulo
  específico em `vendor/3d/` com arquivo de licença e atualizar este documento.
- Sem curvas de cabo, sombras, texturas, physically-based lighting ou picking por
  raycasting de malha (o picking usa distância em tela até o centro projetado).
- `cableCost` é uma métrica didática da camada 3D; **não** altera `bill()` nem o
  orçamento do jogo. Integração de custo/distância com a verba é trabalho do
  orquestrador/área de motor.
- A bandeira `power` é um override de visualização/representação, não uma porta
  do motor; desligar logicamente continua sendo feito removendo o cabo de AC.
- Não houve teste de estresse com dezenas de equipamentos nem playtest humano.
- A integração com a UI existente (`app.js`) **não foi feita** nesta tarefa por
  restrição de arquivos: a gancho de integração é `mountScene3d` +
  `syncFrom2D`/`to2DBench`.

## 10. Arquivos entregues

- `src/data/scene-state.js` — estado canônico puro.
- `src/ui/scene3d.js` — wrapper de renderização WebGL2 + fallback 2D.
- `tests/scene-state.test.mjs` — 24 testes de contrato.
- `tests/e2e/qa_scene3d.py` — 24 verificações reais de navegador.
- `homologacao/evidencias/scene3d-{desktop,fallback,mobile-390}.png`.
- `docs/auditoria/avaliacao-3d.md` — este documento.

 `vendor/3d/` permanece inexistente de propósito.
