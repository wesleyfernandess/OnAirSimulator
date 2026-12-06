# Auditoria — segurança local (CSP, XSS, importação, saves, números)

Data: 2026-12-06. Agente 4. Escopo respeitado: **nenhuma edição** em `index.html`,
`src/**`, migrations ou functions. Os testes rodaram contra APIs reais do repositório e
contra o app real servido localmente em Playwright/Chromium.

## 1. CSP em GitHub Pages: viável via `<meta>`, parcial por natureza

GitHub Pages **não permite cabeçalhos HTTP customizados** (não há suporte a `_headers`
nem `.htaccess` no Pages). Portanto, para o site estático atual, a única opção aplicável
sem mudar de hospedagem é `<meta http-equiv="Content-Security-Policy">` no `<head>`.
Ela é suportada pelo navegador (**viável**) mas não substitui um cabeçalho HTTP.

Trecho recomendado (calculado do único `<script>` inline de `index.html`; **não aplicado**
aqui porque `index.html` está fora do escopo):

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-NcsVPgSXca7FWkoVAmcYt/VkOsE/Ysrh9t8oCcvjYt4='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'none'">
```

Por que esse formato:

- `script-src 'self' 'sha256-...'` mantém o script de painéis recolhidos (linhas 30–31)
  sem `'unsafe-inline'`, e deixa os módulos `type="module"` carregarem.
- `style-src 'unsafe-inline'` é necessário: há 9 blocos `<style>` e os módulos de UI
  injetam CSS via `style.textContent`; isso é uma **concessão documentada**, não um
  erro de configuração.
- `font-src https://fonts.gstatic.com` e `style-src ... fonts.googleapis.com` cobrem
  o Google Fonts já usado no `<head>`.
- `connect-src` com `https://*.supabase.co`/`wss://*.supabase.co` cobre o backend
  quando for ativado; em QA local é preciso uma variante com
  `http://127.0.0.1:54321 ws://127.0.0.1:54321` (e `localhost`), gerada no build/deploy,
  não uma policy única para os dois ambientes.

### O que a meta CSP **não** consegue proteger

- `frame-ancestors`, `sandbox`, `report-uri` e `report-to` são **ignorados** em meta tag.
  Prova local: página com `frame-ancestors 'none'` em `<meta>` ainda ficou acessível
  dentro de um `<iframe>` (`frameAccessible: true`). Para anti-clickjacking real é
  necessário cabeçalho HTTP (Cloudflare na frente do Pages, ou outra hospedagem).
- Não cobre respostas que não são HTML do documento (downloads, PDFs, recursos
  servidos comheaders próprios) nem abas/contextos navegados depois.
- Só passa a valer depois que o parser encontra a tag; conteúdo processado antes dela
  não é retroativamente protegido. Um cabeçalho HTTP vale desde o primeiro byte.
- Não define HSTS, `X-Content-Type-Options`, `Referrer-Policy` etc.; cada um exige
  cabeçalho próprio.
- Não impede injeção de HTML **antes** da policy se o servidor devolver markup
  malicioso, nem substitui escaping no cliente.
- Ferramentas que medem apenas cabeçalhos continuarão reportando "sem CSP" mesmo com a
  meta tag presente.
- A força da policy depende da allowlist: `connect-src` com wildcard de domínio e
  `style-src 'unsafe-inline'` são concessões conscientes.

Status: **viável e recomendado**, mas **não aplicado** — depende de autorização para
editar `index.html`. Cabeçalho HTTP de verdade depende de autorização de infraestrutura
(Cloudflare/hosting) e de credenciais de quem administra o domínio.

## 2. Evidência Playwright real

Comando:

```
$env:ONAIR_SECURITY_PLAYWRIGHT='1'; node --test tests/security-local.test.mjs
```

Resultado: `6 pass, 0 fail`. O teste sobe um servidor HTTP estático efêmero, serve uma
página sintética com CSP estrita e o `index.html` real, e imprime:

```
PLAYWRIGHT_RESULTS={"allowed":true,"inlineRan":false,"handlerRan":false,"probe":"local-ok","blocked":["Executing inline script violates ... script-src 'self' ...","Loading the script 'http://127.0.0.1:1/evil.js' violates ... script-src 'self' ...","Executing inline event handler violates ... script-src 'self' ..."],"frameAccessible":true,"pwned":false,"appBoard":true}
```

Leitura: o script local permitido carregou; script inline, `onerror` inline e script
externo foram bloqueados pelo navegador; o iframe ignorou `frame-ancestors` em meta; um
save hostil em `localStorage` (`role` e `type` com `<img src=x onerror=...>`) não
executou código, e o app real continuou montando a bancada.

Sem a variável de ambiente, o mesmo teste é **pulado** e `npm test` permanece rápido e
sem dependência de navegador.

## 3. Achados

| ID | Classificação | Área | Evidência | Estado / responsável |
|---|---|---|---|---|
| S-01 | verificado | XSS na importação | `scenarioFromJson()` recusou `<img ... onerror>` em `title`, `javascript:` em `events` e `__proto__`; JSON quebrado devolve `ok:false` sem lançar | fechado na camada de importação (`src/data/scenario-schema.js`) |
| S-02 | verificado | XSS via save local | save v2 hostil em `onair-carreira-v1` e bancada hostil em `onair-bancada-f1-forum`: `window.__pwned` permaneceu `false` no Chromium | fechado no teste; depende de manter `esc()` nos renderizadores |
| S-03 | verificado | números não finitos na importação/save | `budget: Infinity` e `efficiency: NaN` recusados pelo schema; `migrateSave({xp: Infinity})` → `0`; nuvem com `xp: Infinity` não destrói o save local | fechado |
| S-04 | FIXED | números não finitos no motor | `applyResult` agora usa `finiteNumber()` para stars/profit/xp/money; teste de regressão em `tests/engine-integrity.test.mjs` | corrigido pelo orquestrador após integração |
| S-05 | **lacuna aberta** | referências inexistentes no motor puro | `bill()` com cabos ligados a uids fantasmas cobra `gear 300 + cable 10` (total 310) sem validar as pontas; o schema de importação bloqueia esse estado | risco baixo em produção (o caminho de importação valida), mas merece endurecimento no motor — fora do escopo |
| S-06 | FIXED | CSP parcial aplicada | `index.html` contém meta CSP com hash correto do script inline (LF servido); QAs de app seguem verdes | — |
| S-07 | informativo | cabeçalhos HTTP | Pages não aceita headers customizados; anti-clickjacking/reporting via meta é impossível | depende de autorização de infraestrutura + credenciais de domínio |

Nada aqui foi declarado "corrigido" sem execução real. S-04 e S-05 são lacunas
**documentadas com teste que registra o comportamento atual**, não correções.

## 4. Comandos e arquivos

```
node --test tests/security-local.test.mjs
$env:ONAIR_SECURITY_PLAYWRIGHT='1'; node --test tests/security-local.test.mjs
```

Arquivo entregue: `tests/security-local.test.mjs`. Ele exporta `CSP_RECOMMENDED` e
`CSP_META_TAG` para reuso por quem for aplicar a meta tag. APIs reais importadas:
`src/data/scenario-schema.js`, `src/data/saves.js`, `src/engine/graph.js`,
`src/ui/board.js`, além do próprio `index.html` servido ao navegador.

## 5. Autoria das mudanças deste agente

Além do teste novo, dois fixtures de teste SQL precisaram ser ajustados para a 0006
(`supabase/tests/security.sql` e `supabase/tests/rewards.sql`: `legacy = true` na
versão sem hashes). Veja `docs/auditoria/banco-local.md`, item 3. Nenhum outro arquivo
de código foi alterado por este agente.
