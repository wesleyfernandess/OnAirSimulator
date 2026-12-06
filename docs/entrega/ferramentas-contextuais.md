# Ferramentas contextuais por etapa (AGENTE 2)

Data: 06/12/2026 · Repositório `OnAirSimulator` @ `73136e9` · Contrato `onair.context.tools/1`.

## Decisão

Planta, inspector, monitor de sinal, comparador, presets, cronômetro, ensaio, ciclo, checklist, relatório financeiro e avaliação deixam de ser entradas do menu principal e passam a aparecer **somente quando a etapa da produção pede**. O módulo não reimplementa nenhum desses recursos: ele apenas renderiza botões compactos e delega com `onAction(toolId, payload)`. A ponte com `extras.js`/módulos existentes é responsabilidade do orquestrador.

Nada é injetado em `.catlinks`. Os IDs legados (`bPlanta`, `bComparador`, `bSinal`, `bCiclo`, …) permanecem no DOM por compatibilidade com a homologação existente, conforme `docs/entrega/migracao-navegacao.md`.

## Arquivos entregues

| Arquivo | Papel |
|---|---|
| `src/ui/context-tools.js` | API, mapa etapa→ferramentas, resolução de etapa, delegação e persistência leve. |
| `src/ui/context-tools.css` | Visual flat/compacto com tokens de `src/ui/tokens.css`; 44px, foco visível, mobile. |
| `tests/context-tools.test.mjs` | 14 testes Node com DOM fictício (mapa, limite, delegação, storage, CSS, destroy). |
| `tests/e2e/qa_context_tools.py` | 32 verificações Playwright reais (clique por etapa, delegação, mobile 390, console limpo). |
| `homologacao/evidencias/context-tools-desktop.png` | Evidência desktop (etapa montagem). |
| `homologacao/evidencias/context-tools-mobile-390.png` | Evidência mobile 390px. |

## Mapa canônico

| Etapa (`data-stage`) | Ferramentas (ids, em ordem) | Rótulos | Origem sugerida para a ponte |
|---|---|---|---|
| `briefing` | `briefing`, `cronometro` | Briefing, Cronômetro | `app.js` (`#brief`), `timer-ui.js` |
| `planejamento` | `planta`, `comparador`, `presets` | Planta, Comparador, Presets | `plan.js`, `comparator.js`, presets de `plan.js` |
| `montagem` | `inspector`, `monitor`, `checklist` | Inspector, Monitor de sinal, Checklist | `inspector.js`, `signal-monitor.js`, checklist de `app.js` |
| `ensaio` | `ensaio`, `monitor`, `diagnostico` | Ensaio, Monitor de sinal, Diagnóstico | `rehearsal-panel.js`, `signal-monitor.js`, `sandbox.js` |
| `operacao` | `estacoes`, `replay`, `gc`, `direcao` | Estações, Replay, GC, Direção | `operacao/estacoes.html` + `replay-host.js` |
| `falhas` | `monitor`, `diagnostico` | Monitor de sinal, Diagnóstico | `signal-monitor.js`, `sandbox.js` |
| `encerramento` | `relatorio`, `avaliacao` | Relatório financeiro, Avaliação | `finance-ui.js`/`#report`, `assessments.js` |

**Limite de 3:** `operacao` é a única etapa com 4 ferramentas no mapa. O painel mostra `estações`, `replay`, `gc` e oferece um controle `Mais ferramentas (1)` que alterna para `direção` — nunca mais de três botões `[data-ct-tool]` visíveis ao mesmo tempo. `activeTools()` devolve exatamente o conjunto visível.

## API

```js
import { mountContextTools } from './src/ui/context-tools.js';

const api = mountContextTools({
  doc, win, host, phaseId, stepId, bench, onAction,
});
// api = { root, setStep(stepId, phaseId?), setBench(bench), activeTools(), destroy() }
```

- `doc` / `win`: injetados para teste; o padrão é `globalThis.document` / `globalThis.window`. O módulo adiciona um `<link>` para o CSS uma única vez, se o host já não o tiver incluído.
- `host`: elemento onde o painel é montado (`root.id = 'onair-context-tools'`).
- `stepId`: passo do ciclo (`src/data/event-cycle.js`) ou nome da etapa. Tem precedência sobre `phaseId`.
- `phaseId`: fase do jogo (`f1-forum` etc.). Usado apenas como fallback; um `phaseId` de campanha **não** identifica a etapa sozinho.
- `bench`: referência à bancada atual; nunca é clonada nem gravada.
- `onAction(toolId, payload)`: chamado no clique. `payload` = `{ phaseId, stepId, stage, bench, source, tool: { id, label, module } }`.
- `setStep(stepId, phaseId?)`: troca a etapa, zera a paginação quando a etapa muda, atualiza o rótulo e persiste. O seletor interno de etapas usa o mesmo método.
- `setBench(bench)`: troca a referência usada no próximo `payload`.
- `activeTools()`: cópia dos ids visíveis (≤3).
- `destroy()`: remove o painel, desafixa os handlers e encerra a delegação.

### Resolução da etapa

`STEP_TO_STAGE` é explícito: `briefing` → briefing; `visita`, `planejamento`, `selecao`, `equipe`, `materiais`, `transporte` → planejamento; `montagem`, `configuracao` → montagem; `ensaio` → ensaio; `operacao` → operação; `falhas` → falhas; `encerramento`, `desmontagem`, `conferencia`, `fechamento-financeiro`, `avaliacao` → encerramento. A normalização aceita acentos, caixa e hífen/underscore. Se nada resolver, usa a etapa persistida e, na falta dela, `briefing`. Um `stepId` desconhecido não apaga a etapa atual.

### Persistência

Chave `onair-ferramentas-contexto-v1`, valor `{"phaseId":…,"stepId":…,"stage":…}`. Somente a etapa atual: nenhuma bancada, cabo, score ou estado pesado é gravado. Leitura e escrita são opcionais e protegidas por `try/catch`.

### Visual e acessibilidade

Tokens: `--surface`, `--surface-2`, `--border`, `--text`, `--text-muted`, `--accent`, `--focus`, `--control-h`, `--radius-*`, `--space-*`, `--font-ui/--font-cond`, todos com fallback para homologação isolada. Painel `role="region"` com `aria-label="Ferramentas desta etapa"`, título visível, seletor com `aria-pressed`, lista `role="group"`, status `aria-live="polite"`, botões `type="button"` com `aria-label` e `min-height: var(--control-h)` (44px). Sem ícones decorativos, sem gradiente, sem sombra. Em ≤520px a lista vira uma coluna e tudo mantém 44px.

## Validação empírica

```
node --test tests/context-tools.test.mjs     # 14/14 OK
python tests/e2e/qa_context_tools.py         # 32/32 OK
npm test                                     # 888/889 OK, 1 skip preexistente, 0 falhas
```

O QA importa o módulo de verdade no navegador (`await import('/src/ui/context-tools.js')`), monta em host isolado com `onAction` espiado, percorre as sete etapas por clique, confirma o paginador de operação, a delegação com payload, a persistência leve, o mobile 390 e o console limpo. Screenshots gerados em `homologacao/evidencias/context-tools-*.png`.

## Limitações e próximos passos do orquestrador

1. **Ponte não inclusa aqui.** Este agente não edita `extras.js`, `app.js` nem `index.html`. O orquestrador deve ligar `onAction` aos módulos da tabela acima (abrir o módulo existente via `openModule` ou equivalente) e chamar `api.setStep(...)` quando o passo do ciclo mudar.
2. **`phaseId` sozinho não basta.** Fases de campanha (`f1-forum`, `f6-futsal`, …) não carregam etapa; sem `stepId`, o painel usa a etapa persistida ou `briefing`.
3. **Seletor interno.** Os sete botões de etapa servem para troca contextual/teste dentro do painel; não são o menu principal e não substituem o ciclo canônico.
4. **Operação paginada.** GC e Direção exigem um clique em `Mais ferramentas` para cumprir o limite de três; não há perda de ferramenta.
5. **IDs legados intactos.** Botões antigos continuam no DOM até a atualização dos QAs de navegação; este módulo não os remove nem esconde.
