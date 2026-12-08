# Validação funcional combinada (materializada)

Diferente do `merge-tree`, esta verificação materializou a árvore resultante de
#41 → #40 → #42 → #43 → #49 em diretório temporário e executou testes reais.

## Resultados

- `npm test`: **166/166**, 0 falhas.
- QA integrado com servidor local: `qa_a11y_focus` **6/6**, `qa_inspector_2d` **5/5**, `qa_timer_local` **4/4**.
- Console limpo; servidor temporário encerrado explicitamente.

## Correções decorrentes

- PR #44 marcado como **substituído** por #49 na descrição (não fechado sem autorização).
- PR #45 recebeu commit não destrutivo `f9cc647` ancorado em pontos estáveis; `merge-tree` agora integra #41→#40→#42→#43→#49→#45 sem conflito.
- QA do #45 reexecutado: **5/5**; servidor 61962 encerrado.

Conclusão: compatibilidade textual e funcional comprovadas para o núcleo de PRs que compartilham `app.js`, `index.html` e `strings.js`.

## Frente de organização profissional (07/12)

Árvore combinada materializada: `4f5ff6b` (10 PRs: #41→#40→#42→#43→#45→#49→#50→#51→#52→#53). `merge-tree` sem conflito.

- `npm test`: **194/194**, 0 falhas.
- QA: slots 5/5, seleção 5/5, cronômetro 4/4, inspector 5/5, a11y 6/6, magnetismo 9/9, organização 9/9, grupos 12/12 — **55/55**.
- Servidores temporários 61971–61984 encerrados explicitamente.
- Consistência do motor: todos os consumidores de `app.js` usam `evaluateWithSlots`; Inspector expande acessórios via `onairSlotEffects`; testes cobrem remoção, duplicidade, transferência e saves.

## Formação (07/12)

Árvore combinada `b626004` (12 PRs, #39–#55 exceto #44 substituído). `merge-tree` sem conflito.

- `npm test`: **207/207**, 0 falhas.
- QA: slots 5/5, seleção 5/5, cronômetro 4/4, inspector 5/5, a11y 6/6, magnetismo 9/9, organização 9/9, grupos 12/12, academia 12/12, SOS 11/11 — **78/78**.
- Servidor temporário 61991 encerrado explicitamente.
- Academia e SOS restauram a bancada da campanha ao sair; avaliação usa estado expandido por `onairSlotEffects` quando #50 está instalado.

## Navegação de formação (07/12)

Árvore combinada `d039050` (13 PRs). `merge-tree` sem conflito.

- `npm test`: **207/207**.
- QA: 11 suítes, **86/86** verificações, incluindo hub 8/8, Academia 12/12 e SOS 11/11 acessados pelo menu único.
- Servidor temporário 61994 encerrado.
- Regra arquitetural registrada: nova funcionalidade de formação se registra no hub; nenhum botão permanente adicional.

## Tutorial e hub (07/12)

Árvore combinada `ff2c8fc` (14 PRs). `merge-tree` sem conflito.

- `npm test`: **212/212**.
- QA: tutorial 10/10, hub 8/8, Academia 12/12, SOS 11/11, demais suítes verde.
- Hub passou a descobrir o tutorial e a ocultar seu launcher legado (commits `20982a6`, `4e36d4e`).
- Servidor temporário 61998 encerrado.

## Catálogo e replay (07/12)

Árvore combinada `148ec60` (16 PRs), sem conflito. `npm test`: **229/229**.

- Catálogo: 165/165 e 5/5 QA; replay: 176/176 e 4/4 QA.
- O exercício PoE/NDI da Academia foi recuperado e validado por cabos reais; #54 passa a aceitar 21 exercícios quando #58 está instalado.
- Nenhum merge, force push ou alteração na main.

## Formação recuperada (07/12)

Árvore combinada `126733d` (17 PRs), sem conflito. `npm test`: **238/238**. QA: slides 15/15, quizzes 19/19, Academia 12/12, tutorial 10/10, hub 8/8, replay 4/4. Servidor 62010 encerrado.
