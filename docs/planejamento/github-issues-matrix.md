# Issues oficiais do GitHub — matriz de rastreabilidade

Auditoria: 2026-12-05, via `gh issue list` / `gh issue view` na conta `eddysangalli`.  
Repositório: https://github.com/wesleyfernandess/OnAirSimulator  
Branch de homologação: `eddy/homologacao-expansao` · PR único: #30 · sem merge.

Estados usados: **Pendente** (não implementado), **Parcial** (parte real, falta critério), **Implementado** (código + teste na homologação), **Validado** (código + teste + QA/evidência), **Aprovado Eddy/Wesley** e **Integrado main** (fora do escopo desta branch).

| Issue | Autor | Responsável | Tema | Estado na main | Estado na homologação | Tarefa local | Evidência |
|---|---|---|---|---|---|---|---|
| [#2](https://github.com/wesleyfernandess/OnAirSimulator/issues/2) | wesleyfernandess | — | Zonas, cards, cabos ortogonais, filtros | Pendente | Parcial: zonas, Organizar, filtros e snap; faltam abas/chicotes | ISS-002 / P2-027 | `src/ui/board.js`, `tests/e2e/qa_board.py` |
| [#4](https://github.com/wesleyfernandess/OnAirSimulator/issues/4) | wesleyfernandess | — | Ensaio, distância, phantom, redundância | Pendente | Parcial: ensaio de estabilidade, phantom, PoE, HDMI longo e contingência | ISS-004 / P2-028 | `src/data/rehearsal.js`, `qa_board.py` |
| [#5](https://github.com/wesleyfernandess/OnAirSimulator/issues/5) | wesleyfernandess | — | Operação derivada da montagem | Pendente | Validado: fontes, áudio, GC, replay, tally e PTZ; QA 47/47 | ISS-005 / P4-001 | `operacao/`, `tests/e2e/qa_operacao.py` |
| [#10](https://github.com/wesleyfernandess/OnAirSimulator/issues/10) | wesleyfernandess | — | PT/EN/ES | Pendente | Parcial: seletor, 60 fases EN/ES, F1-F20 completas; 12 equipamentos | ISS-010 / P2-031 | `tests/i18n-phases.test.mjs`, `qa_timer_lang.py` |
| [#12](https://github.com/wesleyfernandess/OnAirSimulator/issues/12) | wesleyfernandess | — | Cronômetro de montagem | Pendente | Validado: cronômetro, pausa oculta, reload e recorde; pausa em briefing pendente | ISS-012 / P2-027 | `tests/timer.test.mjs`, `qa_timer_lang.py` (10/10) |
| [#16](https://github.com/wesleyfernandess/OnAirSimulator/issues/16) | wesleyfernandess | — | Patrimônio, custos e fechamento | Pendente | Parcial: fechamento, loja, inventário e compra com saldo | ISS-016 / P2-029 | `tests/shop.test.mjs`, `qa_day_shop.py` |
| [#17](https://github.com/wesleyfernandess/OnAirSimulator/issues/17) | wesleyfernandess | — | Dia do evento, pedidos e satisfação | Pendente | Validado: relógio, agenda, 12 eventos, prazos, satisfação e resumo | ISS-017 / P2-028 | `tests/events.test.mjs`, `qa_day_shop.py` 45/45 |
| [#20](https://github.com/wesleyfernandess/OnAirSimulator/issues/20) | Pedrok12 | — | Erro explicado e dicas progressivas | Pendente | Validado: equipamento/porta/motivo/sugestão, dica longa e QA | ISS-020 / P2-027 | `qa_board.py` (34/34), `qa_carreira_inicial.py` (36/36) |
| [#22](https://github.com/wesleyfernandess/OnAirSimulator/issues/22) | Pedrok12 | — | PTZ com SDI, HDMI, NDI e PoE | Pendente | Parcial: equipamento+motor+academia; falta fase dedicada | ISS-022 / P2-007 | `tests/engine-ptz.test.mjs`, `tests/academy.test.mjs` |
| [#23](https://github.com/wesleyfernandess/OnAirSimulator/issues/23) | wesleyfernandess | — | Pontos de dobra, snap, organizar | Pendente | Parcial: Organizar, snap, seleção, alinhar/distribuir; faltam dobras | ISS-023 / P2-027 | `tests/selection.test.mjs`, `qa_board.py` 40/40 |
| [#26](https://github.com/wesleyfernandess/OnAirSimulator/issues/26) | eddysangalli | eddysangalli | Lote 1: 45 itens + F5–F10 | Integrado | Validado | P2-020..025 | `RELATORIO-FINAL.md`, `tests/campaign*.test.mjs` |
| [#28](https://github.com/wesleyfernandess/OnAirSimulator/issues/28) | eddysangalli | — | Áudio profissional, IFB, intercom, tally | Pendente | Parcial | ENG-028 / P2-007 | `src/data/equipment.js`, `tests/audio-pro.test.mjs` |

## Critérios por issue

### #2 — visual da bancada
- Zonas Palco → Régie → Saída, com exceções para retorno/comunicação.
- Cards compactos com portas nas bordas e estado ativo.
- Cabos ortogonais, filtros por família e legibilidade em 390 px.
- Aceite: F1, carreira inicial, desktop/mobile, screenshots e testes.

### #4 — ensaio e realismo
- Relógio de ensaio comprimido e estabilidade de sinal.
- Falhas: pilha, HDMI longo, notebook sem energia, internet, phantom, perda de sinal.
- Distância por briefing, limite por tecnologia (HDMI curto, SDI/fibra longo).
- Contingência real: nobreak, 4G, pilhas reserva; reserva parada não conta.
- Aceite: testes negativos sem contingência e positivos com contingência.

### #5 — operação
- Aba/página Operação com fontes derivadas da bancada.
- Multiview, preview, program, corte e comandos do roteiro.
- Fonte não montada não aparece; câmera sem energia some.
- Resultado operacional separado da montagem e sem prometer competência só por montar.
- Aceite: duas câmeras → duas fontes; quatro → quatro; sem notebook → sem slides.

### #10 — idioma
- Seletor PT/EN/ES, detecção por navegador, fallback inglês e persistência.
- Textos fora do código; `lang`, título e descrição.
- Conteúdo novo nasce com chaves traduzíveis.
- Aceite: F1, A1 e modos principais nos três idiomas; voz do diretor acompanha.

### #12 — cronômetro
- Início no primeiro equipamento após o briefing; pausa em aba oculta/briefing/carreira.
- Persistência por fase; melhor tempo; `timeLimit` no briefing.
- Tempo não vira recorde oficial enviado pelo cliente sem validação do servidor.
- Aceite: pausa, retomada, reload, reset e troca de fase.

### #16 — economia
- Locado paga diária; próprio paga desgaste.
- Loja/inventário, custos de operação e fechamento com receita, despesa, lucro e margem.
- Transações idempotentes no online; ranking técnico separado do resultado empresarial.
- Aceite: fechamento confere, caixa atualiza uma vez, save preservado.

### #17 — dia do evento
- Agenda, relógio comprimido, pausa e notificações.
- Perguntas, pedidos com prazo, aditivos, satisfação do cliente/equipe.
- Cada pedido tem consequência e resolução.
- Aceite: evento completo, pedido recusado/atendido, satisfação e resultado final.

### #20 — erros
- Identificar equipamento, portas, incompatibilidade, causa e correção.
- Destaque visual, dica contextual, dicas progressivas e histórico.
- Erro corrigido não bloqueia permanentemente a fase.
- Aceite: reproduzir o relato, corrigir e concluir sem perder a explicação.

### #22 — PTZ/NDI/PoE
- Câmera com AC **ou** PoE, 2 SDI, 1 HDMI, 1 NDI e controle.
- PoE é alimentação; RJ45/NDI é transporte; controle é separado; internet é outra coisa.
- Aceite: funciona com switch PoE, falha sem energia, NDI leva programa, tally/controle não.

### #23 — acabamento
- Pontos de dobra, agrupamento, snap, seleção múltipla, alinhar/distribuir e Organizar.
- Organizar não altera topologia, IDs ou saves.
- Selo de acabamento é informativo; não muda estrelas sem decisão de design.
- Aceite: conexões preservadas após organizar, undo e mobile.

### #26 — lote 1
- 45 itens, F5–F10, assets, testes, contratos e IDs preservados.
- Estado: implementado e validado na homologação; **não encerrar** antes do merge aprovado.

### #28 — áudio profissional
- P10, DI ativa/passiva, splitter, stagebox, amplificador, caixa passiva, retornos, IFB, intercom, beltpack, headset, tally.
- Phantom, níveis, auxiliares, link digital e roteamento por canal.
- Não declarar roteamento por canal se o motor não preservar entrada→saída.
- Decisões estruturais são propostas de homologação para o Wesley.

## Dependências
- #23 complementa #2; #17 depende de #12 e combina com #4; #5 depende do motor de #4; #22 e #28 compartilham portas/energia; #16 integra #17; #10 é transversal; #26 é auditoria.

## Regras de colaboração
- Não atribuir todas as issues, não remover responsáveis, não fechar issues e não fazer merge.
- Commits temáticos por issue permitem separar a integração depois.
- PR #30 continua sendo a referência; o site oficial não é alterado.
- Uma issue só é "resolvida" quando código, teste, uso real, evidência e limitações estiverem registrados.
