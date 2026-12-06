# P3 — Estúdio de podcast 3D (primeiro ambiente de referência)

Data: 2026-12-06 · Agente 4 · Repositório `OnAirSimulator` @ `73136e9` (sem commit/push).

## O que foi entregue

| Arquivo | Papel |
|---|---|
| `src/data/studio-layout.js` | Planta técnica pura: sala 6,2 × 5,2 × 2,85 m, 25 posicionamentos em metros, 20 portas de catálogo + fixos do local, porta real com vão, 15 tratamentos acústicos, 4 zonas de cabo, 4 pontos de energia, key/fill, patch de referência de 20 cabos. |
| `src/ui/studio3d.js` | Renderizador 3D em Canvas2D (projeção perspectiva, malhas compostas, sombreamento, sombras de contato), viewmodel puro, adaptador de `scene-state`, interação e API pública. |
| `src/ui/studio3d.css` | Chrome da ferramenta: barra, canvas, inspetor, responsivo até 390 px, `prefers-reduced-motion`. |
| `tests/studio3d.test.mjs` | 18 testes Node (layout, IDs canônicos, portas, âncoras, pose→comprimento, energia→sinal, sync 2D, serialização, scene-state injetado, malhas). |
| `tests/e2e/qa_studio3d.py` | 27 verificações Playwright com estado observável e 6 screenshots reais. |
| `homologacao/evidencias/studio3d-*.png` | Evidências: 4 vistas, inspeção da câmera e mobile 390. |

Dependências **por nome** (outros agentes): `src/data/scene-state.js` e `src/ui/scene3d.js`. O `scene3d.js` é o wrapper WebGL2 esquemático da bancada; este módulo é o ambiente detalhado de referência e **não duplica o estado dele**. O estado canônico é o objeto recebido em `mountStudio3d`.

## APIs públicas

### `src/data/studio-layout.js`

- `STUDIO_LAYOUT_CONTRACT = 'onair.studio.layout/1'`, `STUDIO_LAYOUT`, `STUDIO_ROOM`, `STUDIO_EQUIPMENT`, `STUDIO_DOORS`, `STUDIO_ACOUSTIC`, `STUDIO_CABLE_ZONES`, `STUDIO_POWER_POINTS`, `STUDIO_LIGHTS`, `STUDIO_REFERENCE_CABLES`.
- `studioBenchState(catalog)` → bancada 2D compatível com o motor (`devices`/`cables`) + `poses` em metros + `power`.
- `portsOf(uid)`, `portLocal(uid, portId)`, `portWorld(state, ref)`, `cableLength(state, cable)`, `studioTo2D(point)`, `findEquipment(uid)`.

Todos os equipamentos com sinal usam IDs canônicos do catálogo (`cam-fixa`, `mic-fio`, `mesa-som`, `switcher-encoder`, `monitor`, `pc`, `rack-12u`, `regua`, `painel-luz-60w`, `local-tomada`, `local-internet`, …). Mesa, cadeiras, braços de microfone, difusores e porta são estruturas com `catalogId: null` — nenhum ID inventado no catálogo.

### `src/ui/studio3d.js`

```js
const handle = mountStudio3d({ doc, win, host, state, catalog, layout,
  onAction, sceneState, autoload });
await handle.ready;
```

Métodos: `update`, `render`, `select`, `selectPort`, `connect`, `disconnect`, `move`, `rotate`, `setPose`, `setPower`, `togglePower`, `setView`, `inspect`, `zoom`, `save`, `load`, `project`, `ports`, `sync2D`, `getMetrics`, `getActions`, `getSnapshot`, `getState`, `getViewModel`, `destroy`.

`onAction` recebe `{ type, ...payload, at }`; tipos: `mount`, `select`, `port-pending`, `connect`, `connect-error`, `disconnect`, `move`, `rotate`, `power`, `view`, `inspect`, `zoom`, `save`, `load`. O mesmo objeto é publicado como `onair:studio3d` no `host`.

`getSnapshot()` devolve câmera, seleção, inspeção (com `parts`), poses, portas e suas conexões, cabos com comprimento/sinal, energia, fonte do monitor, métricas e ações recentes — sem tocar no DOM.

### Integração com `scene-state`

O adaptador usa as funções **por nome** quando o módulo é injetado em `sceneState` (ou `window.OnAirSceneState`): `getPose`, `setDevicePose`, `linkEndpoints`, `setDevicePower`, `serialize*`, `hydrate*`. Como a API do outro agente é imutável, cada retorno é aplicado com `Object.assign` **dentro do mesmo objeto `state`** — a referência do host nunca é trocada e nenhum inventário paralelo é criado. `bench` continua sendo a autoridade de sinal; `links`/`poses`/`power` são extensões 3D canônicas. Sem o módulo, o adaptador lê `state.poses/cables/power` diretamente e o QA continua verde.

## MVP funcional (validado)

- Sala retangular com piso, paredes (com vão de porta), tratamento acústico, difusor, nuvens de teto e armadilhas de grave; porta com folha, moldura, dobradiças e maçaneta.
- Equipamentos com composição de geometrias: câmera com corpo/visor/lente/foco/tally/botões/base; tripé com cabeça, coluna, 3 pernas e pés; microfone com corpo/grela/conector e braço articulado; mesa de corte com tela, botões e T-bar; mesa de áudio com faders, knobs, LEDs e XLR; monitor com moldura/tela/suporte; PC com malha e portas; rack 12U com 12 U, ventilação e LEDs; régua com tomadas; luz com difusor e yoke; roteador com antenas.
- Navegação: órbita (arraste), deslocamento (botão direito/Shift), zoom (roda), vistas isométrica/planta/frente/perspectiva, inspeção frente/trás com isolamento do objeto.
- Seleção por clique na cena e por lista; edição de X/Z/Yaw por campos e setas; rotação; comprimento de cada cabo recalculado a partir das âncoras de porta.
- Portas com IDs no inspetor e marcadores 3D coloridos por tipo; conexão origem→destino com validação do motor (`canConnect`); desconexão; energia liga/desliga e apaga sinal; monitor mostra a fonte do programa do switcher; pontos percorrem cabos vivos.
- Salvar/recuperar via `localStorage` (`onair-studio3d-v1`) usando serialização do estado; `prefers-reduced-motion` desliga o laço de animação; layout responsivo em 390 px.

## Performance preliminar (Chromium headless, 1440×900)

| Métrica | Valor observado |
|---|---|
| Triângulos da cena | 14.128 (com cabos) |
| Draw calls por quadro | ~7.138 após descarte de triângulos subpixel |
| FPS | ~20 no renderizador software (abaixo do alvo de 60) |
| `prefers-reduced-motion` | 0 quadros de animação; render sob demanda |
| Console | limpo (27/27 QA) |

O renderizador usa Canvas2D com aproximação Blinn–Phong de metalness/roughness, não PBR físico. WebGL2 está disponível no navegador de teste, mas não é usado por este ambiente detalhado.

## Limitações e pendente

1. **Performance**: ~20 FPS em software; o próximo passo é agrupar faces por material ou migrar as malhas para o wrapper WebGL2 de `scene3d.js` mantendo o mesmo viewmodel.
2. **Sem gizmo de arraste 3D**: posicionamento é por campos numéricos/setas; não há manipulador de translação/rotação com mouse sobre o objeto.
3. **Sem importação de assets glTF/texturas PBR**: geometria é procedural; materiais são aproximações.
4. **Cabos não colidem** com mesa/pessoas e não têm emenda em T; o comprimento é geometria real entre portas com 8% de folga, sem validação de raio de curvatura nem limite por tecnologia (MOT-06).
5. **Iluminação é direcional estática**: key/fill são posicionados na planta, mas não há sombras projetadas dos objetos nem cálculo de fotometria/DMX.
6. **Integração na aplicação**: este agente não editou `index.html`/`app.js`; a abertura da ferramenta dentro do jogo depende da orquestradora. O QA usa um harness de mesmo origin com `page.route`.
7. **Acessibilidade do canvas**: o canvas tem `aria-label`, navegação por teclado e inspetor DOM; não há leitor de cena para leitores de tela além da lista de equipamentos.

## Validação executada

- `node --test tests/studio3d.test.mjs` → **18/18**.
- `npm test` → **906 pass, 0 fail, 1 skip** (skip pré-existente).
- `python tests/e2e/qa_studio3d.py` → **27/27**, console limpo.
- Screenshots reais em `homologacao/evidencias/studio3d-view-{iso,top,front,perspective}.png`, `studio3d-inspecao-cam01.png`, `studio3d-mobile-390.png`.
