# Redesign da Home — AGENTE 1 (Home/UI)

Entrega isolada, **sem integração no app**: a ponte com `index.html`/`src/ui/app.js`
e com o modo demo do Sports Engine é feita pelo orquestrador.

## Arquivos entregues

| Arquivo | Papel |
| --- | --- |
| `src/ui/home.js` | Módulo com API pública `mountHome()`; nenhum efeito no DOM na importação. |
| `src/ui/home.css` | Design system escoped em `.oah`, responsivo 320–2560 px, sem gradientes/neon/glass. |
| `tests/e2e/qa_home.py` | QA Playwright: monta por `page.evaluate` e valida por cliques reais. |
| `homologacao/evidencias/home-{desktop,mobile-390,mobile-320}.png` | Capturas. |
| `homologacao/evidencias/home-qa-results.json` | Relatório legível das verificações. |

Não foram editados `index.html`, `src/ui/app.js`, `src/ui/extras.js`, testes Node,
worktrees nem a branch principal. Nenhum commit/push foi feito.

## API pública

```js
import { mountHome, ACTION_IDS, METRICS } from './src/ui/home.js';

const home = mountHome({
  doc, win, host, storage,
  onStart,   // () => void  — "Começar treinamento"
  onDemo,    // () => void  — card "Demonstração"
  onModule,  // (id, detail) => void — 11 ações; detail = { id, source:'home', lang, root, ... }
  lang       // opcional: 'pt' | 'en' | 'es'
});
// home.root        -> elemento #onair-home (o próprio host, quando fornecido)
// home.destroy()   -> remove listeners, limpa o conteúdo e retira o <link> do CSS;
//                     preserva o host quando ele foi fornecido
// home.setLanguage('en') -> normaliza, persiste em storage, redesenha textos e
//                     notifica via evento `onair:lang`
```

`ACTION_IDS` (11): `career-continue`, `career-new`, `free`, `academy`, `operation`,
`sandbox`, `sos`, `encyclopedia`, `profile`, `settings`, `language`.
`onStart`/`onDemo` são chamados sem argumentos. `onModule('language', detail)` é
disparado ao abrir o seletor e ao escolher PT/EN/ES (`detail.event === 'open'`
na abertura); as demais ações usam o id da lista acima.

## Conteúdo e comportamento

- Wordmark real de `assets/brand/logo.svg` (com `logo-mark.svg` em ≤640 px),
  tagline “Da primeira conexão ao vivo.” e credo “Aprenda. Monte. Opere. Evolua.”.
- Entrada prioriza o primeiro sucesso: CTA âmbar “Começar treinamento” → `onStart()`;
  ações de carreira/livre/academia logo abaixo; operação, sandbox, SOS,
  enciclopédia, perfil e configurações ficam no `<details>` “Ferramentas”.
- Cartão de demonstração com rótulo explícito “Demonstração”, sem `<form>`,
  sem `<input>` e sem recompensa: `onDemo()` apenas chama o modo demo do
  Sports Engine, ligado pelo orquestrador.
- Métricas: `METRICS = { phases: 61, items: 420, stations: 7 }`, conferidas no QA
  contra `homologacao/data.json` (`counts.phases`, `counts.equipment`) e
  `src/ui/operation-stations.js` (`STATIONS.length`).
- Idioma: textos já existentes vêm de `src/i18n/index.js` via `t()`; textos novos
  ficam **uma única vez** por idioma no mapa `HOME_COPY` de `home.js`. O módulo
  reage ao evento global `onair:lang` para acompanhar o seletor do app.
- Acessibilidade: foco visível com `--focus`, alvos ≥44 px, contraste AA,
  ícones SVG de `icons.js` (sem emojis), `aria-label`/`aria-pressed` e
  `prefers-reduced-motion`.

## Validação empírica

- `python tests/e2e/qa_home.py` → **33/33 verificações OK** (estável em execuções
  repetidas). Usa `homologacao/server.port` ou `QA_PORT`; sobe um `http.server`
  temporário se a porta não responder e tem retry para reinícios do servidor
  compartilhado. Nenhuma edição em `index.html`/`app.js`.
- Cobertura do QA: API e root no host, CSS injetado, wordmark carregado, tagline
  e credo exatos, 11 ações, drawer Ferramentas, CTA e demo por cliques com
  contadores de callback, ausência de login/recompensa, métricas contra fontes
  reais, 11 callbacks `onModule`, PT/EN/ES por cliques e por `setLanguage()`,
  ausência de overflow em 320/390/768/1440/2560 px, alvos ≥44 px em 390 px,
  `destroy()`, console limpo e capturas salvas.
- `npm test` → 813/815 na última execução (a contagem varia conforme outros
  agentes acrescentam testes na árvore compartilhada). A única falha é
  pré-existente e fora desta área: `edge-engine.test.mjs` acusa
  `manifest.json desatualizado` no bundle
  `supabase/functions/_shared`. Nenhum arquivo dessa cadeia foi tocado por este
  agente; não foi regenerado para não invadir a área de outro agente.

## Limitações / mãos do orquestrador

1. A home **não está montada no app**: `mountHome` precisa ser chamado pelo
   orquestrador com um host visível e os três callbacks ligados aos módulos reais.
2. `onDemo()` ainda não aponta para o modo demo do Sports Engine; a hipótese é
   apenas o contrato do callback (o agente responsável pela ponte deve ligá-lo).
3. Como os arquivos de i18n estavam fora do escopo, os 20 textos inéditos vivem
   no mapa `HOME_COPY`; migrá-los para `src/i18n/strings.js` é uma limpeza
   opcional, sem duplicação hoje.
4. As métricas são constantes com fonte declarada, não um `fetch` em tempo real;
   se `data.json` mudar, o QA sinaliza a divergência.
5. Com `host` fornecido, `destroy()` limpa o conteúdo mas mantém o elemento
   host (inclusive o id `#onair-home`) — contrato dos outros módulos da casa.
