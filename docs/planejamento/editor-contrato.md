# P6 — Editor declarativo de fases, treinamento e organizações

Frente isolada, sem commit/push. Nenhum arquivo da raiz (`app.js`, `index.html`, `extras.js`), motor, intro/quiz, operação, gestão, planejamento, i18n ou Supabase foi alterado.

## Arquivos entregues

| Arquivo | Papel |
|---|---|
| `src/data/scenario-schema.js` | Schema `SCHEMA_VERSION`, `validateScenario`, `toBriefing`, `fromBriefing`, `materializeReference`, `scenarioFromJson`, `sampleScenario` |
| `src/ui/editor.js` | `mountEditor({doc, win, storage, host, onTest, initial})`, `mountSampleEditor`, chaves `onair-editor-v1` / `onair-editor-test-v1` |
| `src/data/training.js` | `TRAINING_TEMPLATES` (7 perfis), `getTrainingTemplate`, `validateTrainingTemplate`, `catalogFor`, `proceduresFor`, `trainingScenario`, `trainingPlan` |
| `src/data/organizations.js` | 9 entidades locais, papéis owner/instructor/trainee/admin, `can(scope, role)` e CRUD imutável |
| `tests/editor.test.mjs` | 31 testes Node (`node:test`) |
| `tests/e2e/qa_editor.py` | 31 verificações Playwright (desktop + mobile + console) |
| `docs/planejamento/editor-contrato.md` | Este contrato |

## 1. Schema declarativo

Um cenário é **somente dado** (JSON). `validateScenario(scenario)` devolve `{ ok, errors, scenario }`, com `scenario` sendo uma cópia sanitizada quando válido.

Campos obrigatórios:

```
{
  schemaVersion: 1, id, title, client, summary, location, chapter, minLevel,
  budget, difficulty, allowedEquipment[], venue[], requirements[],
  events: [[horário, título, descrição]], failures[],
  reference: { devices, cables }, alternatives: [{ id, label, state }],
  assessment: { efficiency, mistakes, passScore, competencies[] }
}
```

- `requirements[].check` usa somente os checks existentes do motor: `reach`, `count`, `perRole`, `allActive`, `monitor`, `budget`, `fed`, `via`, `shows`, `through`, `channel`. Roles vêm de `src/data/roles.js`; cabos de `src/data/ports.js`; equipamentos de `src/data/equipment.js`.
- `reference` e `alternatives[].state` são estados serializáveis da bancada: só ligam saída → entrada do mesmo tipo, porta única por cabo, uids únicos e tipos existentes no catálogo.
- Segurança: recusa funções, símbolos, bigint, `undefined`, `NaN/Infinity`, protótipos/proxies, getters, `__proto__`, `constructor`, `prototype` e padrões de código em texto (`function(`, `=>`, `eval(`, `new Function(`, `<script`, `javascript:`, `window.`, `document.`, `localStorage.`, `onerror=`). Nenhuma avaliação de string por `eval`/`Function`.
- `toBriefing(scenario)` devolve briefing compatível com `evaluate`/`stars`/`findProblem` (lança erro se inválido). `fromBriefing(phase, options)` converte uma fase real, incluindo a referência de `solutions.js`, para cenário editável. Referências alternativas inválidas são descartadas na conversão (caso real: f18/f19).
- `materializeReference(reference)` devolve o `state` da bancada (`devices`, `cables`, `seq`, `mistakes: 0`, `routes`, `selected`) sem compartilhar objetos com o cenário.

## 2. Editor UI

`mountEditor` cria `#onair-editor` em `host` (ou `document.body`), com abas **Cenário / Requisitos / Referência / Avaliação**, validação a cada `input`/`change`, e API:

```
{ root, getValue, setValue, validate, preview, exportJson, importJson,
  save, load, testScenario, setTab, tab, lastPreview, unmount }
```

- Salvamento local: `onair-editor-v1`. Sessão de teste: `onair-editor-test-v1`. Nenhum acesso direto a `onair-carreira-v1`.
- Prévia: converte para briefing, materializa a referência e chama `evaluate`, `bill`, `stars` (com `refCost = custo da referência`) e `findProblem`. Mostra requisitos aprovados, estrelas, custo/verba e diagnóstico.
- `testScenario()` devolve `{ scenario, briefing, reference, preview, noCareer: true }`, chama `onTest(payload)` se fornecido e grava só a sessão isolada. **A bancada real só abre se o host passar `onTest`** — esta frente não altera `app.js`/`index.html` para ligar o botão à bancada existente.
- `doc`, `win` e `storage` são injetáveis; o QA usa o navegador real com `localStorage`.

## 3. Treinamento personalizado

`TRAINING_TEMPLATES`: `produtora`, `unidade-movel`, `estudio`, `emissora`, `escola`, `igreja`, `centro-eventos`. Cada um traz catálogo próprio (ids do catálogo canônico), procedimentos com passos, competências e fases-molde. `trainingScenario(templateId, phase)` mantém os equipamentos da referência dentro do catálogo do template para não gerar montagem injogável. Sem API externa, login, serviço pago ou créditos.

## 4. Organizações (modelos puros)

Entidades: `organizations`, `organization_members`, `organization_roles`, `private_catalogs`, `training_scenarios`, `assessments`, `assessment_runs`, `training_assignments`, `competency_results`. Estado criado por `newOrganizationState()`; funções não mutam a entrada.

Papéis: `owner` (tudo), `admin` (tudo exceto `org.delete`), `instructor` (gestão de cenários, avaliações, atribuições e competências), `trainee` (leitura, submissão de runs). `can(scope, role)` e `canUser(state, userId, scope, organizationId)` decidam permissão no modelo — não no DOM. Ciclo: criar organização → membros → catálogo privado → cenário → avaliação → run (trainee) → correção (instructor) → atribuição → competência (0–5). Sem SQL, Supabase, cobrança ou créditos.

## 5. Validação executada

| Comando | Resultado |
|---|---|
| `node --test tests/editor.test.mjs` | 31/31 (`node:test`, sem dependências) |
| `npm test` | 651/651 no estado verificado (baseline 552 + 31 desta frente + testes de frentes paralelas) |
| `python tests/e2e/qa_editor.py` | 31/31 (desktop + 390 px + console limpo) |

A QA usa `homologacao/server.port` quando disponível; se não houver servidor, sobe um `http.server` temporário na mesma porta e o encerra ao final. A página é um harness mínimo servido pelo Playwright — `index.html`/`app.js` não são carregados, para manter o console limpo e isolar a carreira. Evidências: `homologacao/evidencias/editor-desktop.png` e `editor-mobile.png`.

## 6. Limitações declaradas

1. O editor **não está ligado ao menu de `index.html`** (fora do escopo desta frente): o host deve montá-lo com `mountEditor` e passar `onTest` para abrir a bancada. Sem esse callback, "Testar cenário" entrega o payload e grava a sessão isolada, sem trocar de tela.
2. `reference`/`alternatives` descrevem montagens; o editor não cria novas soluções automaticamente — se a referência não passar no motor, a prévia mostra o diagnosticado por `findProblem`.
3. Modelos de organizações são locais e em memória; a persistência em `localStorage`/backend e a interface de turmas ficam para uma frente de integração. Nenhuma autenticação é implementada aqui.
4. Dificuldade do cenário segue `DIFFICULTIES` existente (`facil`/`normal`/`profissional`); o modificador é aplicado pelo host via `applyDifficulty` se desejar.
