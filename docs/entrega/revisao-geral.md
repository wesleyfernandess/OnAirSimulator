# Revisão geral da entrega modular — 06/12/2026

Estado consultado no GitHub: `origin/main` ainda em `8523b0b`; nenhum dos PRs #39–#46 foi mesclado; PR #30 e #33 continuam abertos; 9 issues abertas. Nenhuma issue foi fechada sem autorização.

## O que foi entregue

| PR | Escopo | Testes no SHA publicado |
|---|---|---|
| #39 | Zoom/pan e enquadramento da bancada | 162/162 + 15/15 QA |
| #40 | Migração versionada de saves | 165/165 |
| #41 | Alimentação elétrica fora de sinal de programa | 163/163 |
| #42 | Foco em modais, Escape e alvos 44px | 162/162 + 6/6 QA |
| #43 | Inspector técnico 2D com i18n oficial | 162/162 + 5/5 QA |
| #44 | Cronômetro e recorde local | 162/162 + 4/4 QA |
| #45 | Seleção múltipla, alinhamento, snap | 162/162 + 5/5 QA |
| #46 | Dobras, chicote e etiquetas de cabos | 162/162 + 6/6 QA |

Todos isolados, baseados na main, sem 3D, ferramentas internas ou credenciais. SHA testado = publicado em cada um. PR #30 é o índice central; laboratório 3D preservado na tag `preservacao-laboratorio-3d-cc6ffe5`.

## Cobertura das issues abertas

| Issue | Situação |
|---|---|
| #23 — acabamento da bancada | Parcialmente coberta por #39, #45 e #46; ainda falta etiquetamento funcional por cabo e roteamento visual real |
| #12 — cronômetro | Coberta por #44 (sem bônus de XP aplicado) |
| #2 — visual da bancada | Parcialmente coberta por #39, #42 e #46 |
| #22 — equipamento | Parcialmente coberta por #43 (inspector) |
| #4 — ensaio/redundância | PR #41 resolve só a separação energia/programa; redundância funcional segue na matriz |
| #5 — operação derivada da montagem | Ainda não publicada |
| #16 — economia da produtora | Ainda não publicada |
| #17 — dia do evento | Ainda não publicada |
| #10 — tradução | Já incorporada oficialmente por #37/#38; #40/#43/#44/#45/#46 só adicionam chaves novas |

Referências `Refs #n` foram adicionadas às descrições dos PRs. Nenhuma issue foi encerrada.

## O que ficou áspero

1. **Compatibilidade entre PRs**: `app.js`, `index.html` e `strings.js` são tocados por vários PRs. Ordem recomendada: #41 → #40 → #42 → #43 → #44 → #45 → #39 → #46. Matriz em `pr-compatibility.md`.
2. **PR #46 é visual**: dobras persistem como metadados, mas o traçado do SVG oficial ainda não é recalculado. Não é roteamento de cabo completo.
3. **PR #44 não concede bônus de tempo**: dados e recorde existem; aplicar XP exigiria decisão de balanceamento.
4. **PR #33 é não aditivo**: 284 arquivos, +8.905/−46.399 contra sua base; precisa de extração limpa do Sports Engine 2D, sem arrastar a mega expansão.
5. **i18n ainda tem dois contratos na homologação**; os PRs publicados usam somente o oficial da main, mas a migração completa das 152 chaves antigas segue pendente.
6. **CLS 0,6064** medido na homologação; tentativa de reserva de altura piorou LCP e foi revertida.
7. **Licenças de assets**: vozes e 4 categorias de ícones são de plano gratuito com uso não comercial; decisão do Wesley necessária.
8. **Unidades restantes da matriz**: 29 das 37 ainda sem PR/Draft.

## Ideias inovadoras viáveis sem novo escopo

1. **Rastreador de sinal (Signal Trace)** — **implementado no PR #47** — clicar num equipamento e ver, no motor, o caminho da fonte até a internet, com o ponto exato de interrupção. Reutiliza `computeActive`/`sourcesOf`; alto valor didático e baixo acoplamento.
2. **Receitas de montagem** — presets por categoria de evento (podcast, culto, show) que aplicam equipamentos e cabos válidos no cenário. Diferente de "resposta pronta": gera uma bancada inicial editável.
3. **Modo Showcase** — sequência automática e rotulada para apresentação pública: montagem → sinal → corte → falha → recuperação, sem login nem recompensa.
4. **Cronômetro com fantasma** — comparar o tempo do jogador com uma execução de referência do mesmo cenário, sem transformar em ranking competitivo.
5. **Tally físico/lógico** — sobrepor Program/Preview no card do equipamento e no monitor de sinal, tornando a operação legível na bancada.
6. **Diagnóstico por linguagem natural** — transformar `findProblem()` em texto didático com três níveis de dica, reaproveitando quizzes/slides.

Prioridade sugerida: Signal Trace e Receitas (Issue #5/#4), depois Showcase, Tally e diagnóstico por dicas.

## Bloqueios externos reais

Aprovação/merge do Wesley, credenciais de Supabase hospedado, SMTP, playtest humano, licenciamento de assets e hardware/vMix/OBS. Todo o resto é executável localmente e deve continuar sendo processado.
