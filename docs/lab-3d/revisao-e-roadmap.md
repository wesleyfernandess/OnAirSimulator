# Revisão Completa, Cobertura de Issues do GitHub e Roadmap Inovador — Laboratório 3D

**Status:** Experimental (isolado em `eddy/lab-3d-v2`, sem tocar em `main` nem PRs do Wesley)  
**Data:** 2026-12-06

## 1. Revisão dos 11 Critérios de Aceite da Missão

| # | Critério | Status | Evidência empírica |
|---|---|---|---|
| 1 | Ambiente 3D completo e coerente com equipamentos reconhecíveis | **Atendido** | Estúdio 3D com 25 equipamentos (17 malhas compostas), piso madeira procedural, painéis acústicos com ranhuras, tapete, fones, placa `ON AIR`, cabos rentes ao piso (`qa_studio3d.py` 27/27). |
| 2 | Navegação, seleção, posicionamento, rotação e inspeção | **Atendido** | Órbita/pan/zoom/teclado, clique no canvas e lista, X/Z/Yaw editáveis, inspeção frente/trás (`cam-01` com `corpo,visor,lente,tally,botoes,base`). |
| 3 | Portas e conexões com IDs reais refletidas na bancada 2D | **Atendido** | `tests/lab3d-sync.test.mjs` (9/9) valida `uid` e `portId` idênticos ao `CATALOG` sem inventário paralelo. |
| 4 | Energia e sinal sincronizados com o motor lógico (`graph.js`) | **Atendido** | Desligar `switcher-01` ou `regua-02` propaga via `graph.js`, apaga luz principal física no shader, placa `ON AIR` e cabos vivos. |
| 5 | Distância/cabo/custo recalculados ao mover equipamento | **Atendido** | `scene-state.js` recalcula comprimento (`1.45 m → 3.59 m` no QA) e custo didático exibido ao vivo no portal `lab-3d.html`. |
| 6 | Monitor exibindo a fonte correspondente | **Atendido** | `monitorScreenMaterial` segue `programOutput` (`graph.js`); troca `PGM: CAM 1 ↔ CAM 2` muda cor/rótulo no 3D em tempo real. |
| 7 | Save/reload preservando pose e conexões | **Atendido** | Verificado em `lab3d-sync.test.mjs` e em reload real de página no `qa_studio3d.py` (`x=2.6 z=1.9`). |
| 8 | Sports Engine 3D com 8 câmeras e replay determinístico | **Atendido** | `qa_stadium3d.py` (23/23): 8 câmeras com horizonte nivelado (CAM 3 e CAM 7 corrigidas), slow-motion 50%, troca de ângulo preservando tick/bola/placar, scorebug, áudio VU e streaming. |
| 9 | Fallback 2D funcional | **Atendido** | Estúdio (`canvas2d-software-3d`) e Estádio (`cameraFrame` 2D) testados com WebGL bloqueado e screenshots gravados. |
| 10 | Performance medida e documentada | **Atendido** | `docs/lab-3d/performance.md`: Estúdio 3 draw calls (20,1 FPS desktop / 60,4 FPS 390 px); Estádio 42–43 FPS laço ao vivo e 28,04 MB heap (-61,6% memória). |
| 11 | Nenhuma alteração na `main`, PRs Wesley ou site oficial | **Atendido** | Tudo isolado em `eddy/lab-3d-v2`, sem push/merge, tag `preservacao-laboratorio-3d-cc6ffe5` intacta, 2 worktrees. |

## 2. Mapa das Issues Abertas no GitHub vs Estado Atual

Consulta real via `gh issue list` e `gh pr list` em 2026-12-06:

| Issue | Título | Situação nos PRs / Laboratório 3D | O que falta para fechar |
|---|---|---|---|
| **#2** | Visual da bancada: zonas, portas em abas, cabos retos e ícones | Coberta parcialmente pelos PRs #39, #43, #45, #46 | Revisão/merge pelo Wesley na `main`. |
| **#4** | Ensaio com imprevistos: sinal estável, distância de cabo e redundância | Motor separado no PR #41 + rastreador no PR #47 + **Simulador de Imprevistos & Cadeia de Sinal 3D** em `lab-3d.html` | Integrar regras de degradação por comprimento máximo de HDMI/SDI no motor principal quando o Wesley aprovar. |
| **#5** | Aba Operação: ir ao ar cortando o que você montou | Protótipo completo no Estádio 3D + barra `PGM: CAM 1/2` + placa `ON AIR` no `lab-3d.html` | Conectar a aba Operação do jogo principal à bancada montada pelo jogador. |
| **#10** | Tradução do jogo (`pt · en · es`) com seletor de idioma | Seletor funcional `PT / EN / ES` implementado no portal `lab-3d.html` | Criar dicionário completo i18n para fases, catálogo e UI principal (`index.html`). |
| **#12** | Cronômetro de tempo de montagem | Implementado no PR #44 (`eddy/pr-assembly-timer`) | Revisão/merge do PR #44. |
| **#16** | Economia da produtora (próprio x locado, custos) | Custo didático de cabos por distância já calculado em `scene-state.js` e exibido no portal 3D | Modelo de caixa/aluguel/manutenção por evento na camada de carreira. |
| **#17** | Dia do evento com perguntas, pedidos e imprevistos | Simulador de 3 imprevistos reais (queda de régua, roteador, switcher) rodando no `lab-3d.html` | Integrar linha do tempo de pedidos do cliente com pontuação de SLA. |
| **#22** | `[Equipamento]` (issue aberta sem corpo detalhado) | Catálogo expandido no PR #30 + 19 assets no manifesto 3D | Confirmar com Wesley qual equipamento específico ele deseja adicionar. |
| **#23** | Acabamento da bancada: organizar fiação e posição | PRs #45 (seleção/alinhamento) e #46 (dobras/chicote/etiquetas) + cabos rentes ao piso no 3D | Revisão/merge dos PRs #45 e #46. |

## 3. Ideias Inovadoras de Alto Impacto (Próxima Onda)

1. **Modo "Dia do Evento 3D" (Montagem → Ensaio → Ao Vivo no mesmo espaço):** o jogador monta o estúdio ou estádio em 2D/3D, roda o ensaio com imprevistos (cabo solto, disjuntor desarmado, queda de link) e então entra na mesa de corte cortando as câmeras que **ele mesmo posicionou** (se colocou a câmera atrás de um pilar ou sem AC, o corte vai pro ar preto!).
2. **Termografia Elétrica & Mapa de Calor de Carga (VA) em 3D:** botão de visão "Raio-X Elétrico" no shader WebGL2 que colore réguas e cabos AC de verde → âmbar → vermelho conforme a carga em VA se aproxima do limite do disjuntor (1100 VA / 1800 VA), ensinando dimensionamento elétrico visualmente.
3. **Exportação de Rider Técnico & Lista de Cabos (PDF/JSON):** com um clique no estúdio 3D, gerar o mapa de patch real (`origem:porta → destino:porta · tipo · comprimento exato em metros · custo`), pronto para uso em aula técnica ou produção real.
4. **Modo Celular "Diretor de Corte / Tally Remoto":** usar o layout mobile 390 px já validado para transformar o celular em uma mesa de corte/tally conectada via WebRTC/BroadcastChannel a uma tela desktop rodando o estúdio/estádio 3D.
5. **WebGL2 PBR Opcional / glTF Lazy-Loaded (futuro):** manter o núcleo zero-dependências como padrão instantâneo e permitir carregar um pacote opcional de assets glTF/KTX2 validado por `assets3d-manifest.js` apenas para máquinas com GPU dedicada detectada.
6. **Cooperação Multi-Operador em Sala de Aula:** 3 papéis simultâneos no mesmo estádio 3D (Diretor de Corte, Operador de Replay IN/OUT e Técnico de Áudio/Streaming) reagindo aos mesmos eventos determinísticos do Sports Engine `/2`.

## 4. O que ficou honestamente para trás (limitações abertas)

- Sem PBR baseado em imagem (IBL/GGX), sem glTF/KTX2/Draco ou WebGPU; todo o visual é WebGL2/WebGL procedural.
- Sem shadow mapping projetivo em tempo real (apenas discos de sombra de contato + oclusão ambiente procedural).
- Falta validação de FPS em **GPU dedicada real** e em **celular físico** (todas as medições atuais foram em Chromium headless com SwiftShader em CPU).
- As issues #10 (tradução completa do jogo principal), #16 (economia própria x locada completa) e #22 (equipamento específico) pertencem ao app principal fora do escopo isolado do Laboratório 3D e não foram tocadas na `main` por respeito estrito às regras de isolamento.
