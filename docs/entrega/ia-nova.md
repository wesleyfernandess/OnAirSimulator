# Entrega — Nova Arquitetura de Informação e home reescrita

Data: 06/12/2026. Agente 1 (Home/IA/QA). Baseline `73136e9`.
Auditoria completa em `docs/auditoria/navegacao.md` / `.json`.

## 1. O que mudou

A entrada do produto passa a ter **cinco áreas principais** e nada dezenas de
botões. Ferramentas que antes competiam por espaço no menu (`planta`,
`inspector`, `monitor de sinal`, `comparador`, `presets`, `cronômetro`, `ensaio`,
`ciclo`, `checklist`, `relatório`, `avaliação`) são **contextuais dentro das
áreas**; nenhuma foi apagada. Perfil, configurações, idioma, rankings e ajuda
são secundários no topo.

```
OnAirSimulator (home)
├── logo
├── [secundários] Perfil · Configurações · Rankings · Ajuda · Idioma (PT/EN/ES)
├── destaque: "Da primeira conexão ao vivo."
│             "Sua próxima produção começa aqui."
├── 5 cards
│   ├── Carreira     → CTA "Continuar carreira" (onStart) + area:carreira
│   ├── Academia     → area:academia
│   ├── Simuladores  → area:simuladores
│   ├── Produtora    → area:produtora
│   └── Modo Livre   → area:livre
├── próximos objetivos (3) + progresso lido de onair-carreira-v1
├── demonstração rotulada (onDemo, sem login/recompensa)
└── métricas reais (61 fases / 420 itens / 7 estações)
```

Mapa completo de destino de cada botão antigo: `docs/auditoria/navegacao.md`,
seção 5; versão machine-readable em `docs/auditoria/navegacao.json`.

## 2. Arquivos entregues

| Arquivo | Papel |
|---|---|
| `src/ui/home.js` | Home reescrita; módulo puro até `mountHome()`. |
| `src/ui/home.css` | Dark/laranja, flat, compacto, sem gradientes/neon/glass; 320–2560 px. |
| `tests/e2e/qa_home_ia.py` | QA Playwright com 39 verificações por cliques reais. |
| `homologacao/evidencias/home-ia-{320,390,768,1440}.png` | Capturas das 4 larguras. |
| `docs/auditoria/navegacao.md` / `.json` | Matrizes ANTES/DEPOIS com as 10 perguntas por elemento. |
| `docs/entrega/ia-nova.md` | Este documento. |

Não editados: `index.html`, `src/ui/app.js`, `src/ui/extras.js`, testes Node,
worktrees, `main`. Nenhum commit/push.

## 3. API pública (mantida)

```js
import { mountHome, ACTION_IDS, METRICS } from './src/ui/home.js';

const home = mountHome({
  doc, win, host, storage,
  onStart,   // () => void — CTA "Continuar carreira"
  onDemo,    // () => void — demo opcional rotulada
  onModule,  // (id, detail) => void — 5 áreas + 5 secundários
  lang       // 'pt' | 'en' | 'es'
});
// home.root; home.destroy(); home.setLanguage('en')
```

- `root` / `destroy` / `setLanguage`: **inalterados**. `destroy()` preserva o
  host quando ele foi fornecido e remove o `<link>` do CSS.
- `METRICS = { phases: 61, items: 420, stations: 7 }`: inalterado e conferido
  contra `homologacao/data.json` e `STATIONS`.
- `ACTION_IDS` (12): `area:carreira`, `area:academia`, `area:simuladores`,
  `area:produtora`, `area:livre`, `secondary:perfil`, `secondary:config`,
  `secondary:idioma`, `secondary:ranking`, `secondary:ajuda`,
  `career-continue`, `demo`. (Antes eram 11 IDs legados.)
- Exportações novas: `AREA_IDS`, `SECONDARY_IDS`, `LEGACY_ACTION_IDS`.
- `onModule(id, detail)` recebe `detail = { id, source:'home', lang, root, ...extra }`.
  O CTA usa `via:'start'`; o idioma usa `event:'open' | 'select'`.
- **Compatibilidade:** os IDs antigos só são emitidos quando o callback é o
  roteador nomeado `routeHomeAction` de `extras.js`. Assim a ponte atual
  (`bFases`, `bAcademy`, `bEstacoes`, `bSandbox`, `bCareer`, `bOnline`) continua
  funcionando, enquanto integrações novas recebem apenas os IDs canônicos.

## 4. Contagens

| Item | Antes | Depois |
|---|---:|---:|
| Ações planas na home | 11 | 0 |
| Cards de área | 0 | 5 |
| Acessos secundários | 2 (perfil/config) | 5 |
| Ferramentas no menu principal da home | 6 | 0 |
| Elementos de navegação auditados | 78 ids/grupos (56 linhas) | 10 entradas canônicas |
| Exportações de actions | 11 | 12 (+3 listas auxiliares) |
| Verificações de QA | 33 (`qa_home.py`) | 39 (`qa_home_ia.py`) |
| Capturas | 3 | 4 |

## 5. Validação empírica

- `node --check src/ui/home.js` → **OK**.
- `python tests/e2e/qa_home_ia.py` → **39/39 verificações OK**, console limpo.
- Cobertura: API/root/host/CSS, wordmark, duas frases de destaque, 5 cards,
  ausência de drawer/ferramentas como menu, 5 secundários com `aria-label`,
  CTA por clique (`onStart` + `area:carreira`), demo rotulada por clique,
  ausência de login/form, 3 objetivos, métricas contra fontes reais, 5 áreas
  por clique, 4 secundários por clique, idioma PT/EN/ES por clique e por API,
  alias legado apenas para `routeHomeAction`, `destroy()`, ausência de overflow
  em 320/390/768/1440/2560 px, alvos ≥44 px em 390 px e 4 capturas.
- `npm test` **não foi executado** nesta entrega: a suíte Node é compartilhada
  e pode estar ocupada por outros agentes; nenhum teste Node foi editado.

## 6. Limitações / mãos do orquestrador

1. A integração (`extras.js`) continua com `routeHomeAction`; por isso
   `area:produtora` e `secondary:ajuda` ainda não abrem módulo no app atual —
   não existem aliases legados equivalentes. O caminho está emitido e documentado;
   falta ligar `area:produtora` → `bProducao` e `secondary:ajuda` → `bReport`.
2. Dois QAs de terceiros precisam de atualização pelo orquestrador/responsável:
   `qa_home.py` (33 checagens) espera 11 `data-action` legados e um
   `<details>Ferramentas`; `qa_home_integrado.py` espera o texto
   “Começar treinamento” e `[data-action="academy"]`. Ambos foram **supersedidos**
   por `qa_home_ia.py` e não foram editados aqui (fora do escopo). Não é falha
   de código, é mudança de contrato; as integrações reais (`extras.js`) seguem
   funcionando via aliases.
3. Os botões legados permanecem no DOM do app para não quebrar as QAs de
   navegação existentes; a simplificação visual completa depende de atracar
   essas QAs às cinco áreas (segunda etapa de `docs/entrega/migracao-navegacao.md`).
4. Os textos inéditos da home vivem no mapa `HOME_COPY` de `home.js` (uma vez
   por idioma). Migrá-los para `src/i18n/strings.js` é limpeza opcional, fora
   do escopo autorizado.
5. `onDemo()` segue sendo apenas o contrato do callback; a ponte para a demo
   esportiva é feita pelo orquestrador (hoje `extras.js` já liga a
   `mountSportsDemo`).
