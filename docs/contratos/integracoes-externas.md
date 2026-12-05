# Contrato P4/P5: integrações externas preparadas e simuladas

Escopo: **preparar contratos, mocks e páginas de saída sem conectar a software real**.
Nada aqui abre socket, servidor, WebSocket, HID, porta serial, OBS, vMix, Stream Deck,
MIDI ou credencial. `vMixAdapter` e `obsAdapter` são **mocks**; o gateway é
**contract-only**; `testHardware()` é uma recusa auditável. O código é evidência,
não promessa de integração.

## Arquivos (todos novos; nenhum arquivo protegido foi alterado)

| Arquivo | Papel |
| --- | --- |
| `src/integrations/session-bus.js` | Contrato de fonte/sessão/estado/evento/comando/tally; `SessionBus`, `projectSession`, `resolveSourceId`, `deriveOutputState` |
| `src/integrations/adapters.js` | `createAdapter('vmix'|'obs')` em MOCK, esqueleto de transporte, sanitização de credenciais |
| `src/integrations/controllers.js` | Perfil universal, `mapCommand`, `detectConflict`, `exportProfile`, `importProfile`, `testSimulated`, `testHardware` |
| `src/integrations/gateway-contract.js` | Gateway local opcional: loopback, auth, sessão, comandos, logs, reconexão, permissões |
| `operacao/fontes.html` / `.js` / `.css` | Páginas de saída individuais e GC transparente |
| `tests/integrations.test.mjs` | 21 testes Node sem DOM/rede |
| `tests/e2e/qa_integracoes.py` | 30 verificações Playwright, incluindo duas abas e mobile |

## 1. Sessão compartilhada e limitação do Browser Source

`onair.integrations.session-bus/1` define envelopes com `protocol`, `sessionId`,
`source`, `origin`, `type`, `payload`, `at`, `seq`. Papéis:

- **source** — `id`, `label`, `kind`, `output`, `available`, `transparent`;
- **session** — `id`, `origin`, `contract`, `createdBy`, `started`;
- **state** — `sessionId`, `source`, `program`, `preview`, `sources`, `tally`, `gc`, `clockMs`, `revision`, `at`;
- **event** — `seq`, `type`, `at`, `source`, `payload`;
- **command** — `id`, `type`, `source`, `at`, `payload`;
- **tally** — `program`, `preview`, `mode`, `official`, `at`;
- **heartbeat** — `source`, `sessionId`, `at`.

Transporte escolhido em tempo de execução:

1. `BroadcastChannel` **somente se houver `channelFactory` e a origem for http(s) explícita**;
2. fallback `localStorage` + evento `storage` (também só na mesma origem);
3. caso contrário, `mode: 'isolated'`: o chamador vê seu próprio estado local, mas
   **nada é publicado nem lido** de outras abas.

A API é injetável (`channelFactory`, `storage`, `eventTarget`, `now`) para que o Node
teste sem DOM. Mensagens com `sessionId` diferente ou `origin` diferente são
descartadas mesmo que um transporte as entregue.

> **Limitação explícita — não presunção:** um Browser Source do OBS/vMix **não
> compartilha contexto automaticamente**. HTML customizado, `file://`,
> `about:blank`, iframes opacos e origens diferentes ficam isolados. Para haver
> sincronização, o navegador incorporado precisa abrir a **mesma origem http(s)**
> da sessão (`http://127.0.0.1:8080`, por exemplo) e entrar no mesmo `sessionId`.
> `isShareableOrigin('file://…') === false` e o teste “Browser Source …” cobre isso.

`projectSession(session, output)` converte a sessão das estações em snapshot
**somente leitura**, sem chamar `dispatch`, sem iniciar relógio e sem criar partida.
`deriveOutputState(state, output)` resolve `cam1..cam4`, `replayA/B`, `program`,
`preview` e `gc` e devolve `tally`, `gc.text` e `transparent`.

### Publicador (ponte opcional)

As páginas protegidas (`estacoes.js`, `index.html`, `app.js`) **não foram editadas**.
Para que uma saída receba a sessão viva, um publicador autorizado deve difundir o
snapshot; o QA injeta esta ponte em `window.OnAirStations.session` e a documentação
a mantém como hook explícito:

```js
const m = await import('/src/integrations/session-bus.js');
const bus = m.createSessionBus({ sessionId: window.OnAirStations.session.id, source: 'controller' });
setInterval(() => bus.publishState(m.projectSession(window.OnAirStations.session)), 250);
```

Sem essa ponte, `operacao/fontes.html` abre em modo de espera e mostra
`AGUARDANDO SESSÃO`. Isto é intencional: a página de saída nunca cria nem reinicia
uma partida (`OnAirIntegrations.startedSession === false`).

## 2. Saídas individuais

`operacao/fontes.html?source=cam1|cam2|cam3|cam4|replayA|replayB|program|preview|gc`.
O parâmetro inválido cai em `program`. `?session=<id>` sobrepõe o ID persistido em
`localStorage['onair-integrations-session']`. A página expõe
`window.OnAirIntegrations = { bus, publishState, projectSession, deriveOutputState, describe, state, view, outputSources, startedSession }`.

- `program` / `preview` mostram a fonte resolvida e o tally da sessão;
- `camN` e `replayA/B` funcionam como monitors independentes da **mesma** sessão;
- `gc` é **overlay transparente**: `body.transparent`, sem fundo/moldura/nav;
  quando o GC está fora do ar não desenha texto; quando entra no ar desenha só a tarja.
  O overlay também aparece na saída `program` quando o GC da sessão está no ar.

## 3. Adaptadores MOCK (vMix / OBS)

`createAdapter(kind, config)` começa com `connected: false` e `mode: 'mock'`.
Toda operação antes de `connect()` devolve `{ ok:false, reason, connected:false }`.

`connect({ local:true, authorized:true })` é a **única** forma de aceitar comandos;
ela apenas muda o estado interno e registra o evento — **nenhuma conexão real é
aberta**. `config` passa por `redactSecrets`: `service_role`, `password`, `token`,
`api_key`, `credential`, `authorization`, `cookie` etc. viram `[REDACTED]` e
`status().config`/`status().redactedKeys` nunca expõem valores.

API: `listInputs`, `listScenes`, `setPreview`, `cut`, `transition`, `setRecording`,
`setStreaming`, `replay('mark'|'play'|'return'|'list')`, `status`, `command`,
`disconnect`, `log`.

Esqueleto de transporte (somente documentação; `realConnection: false`):

- vMix — HTTP `127.0.0.1:8088/api/` e TCP `127.0.0.1:8099`;
- OBS — WebSocket v5 local `ws://127.0.0.1:4455`.

Uma integração real exigiria autorização explícita do operador, credenciais fora do
repositório (variáveis de ambiente), tratamento de reconexão e testes against o
software real. Nada disso está implementado ou autorizado neste lote.

## 4. Controladores

Perfil `{ version:1, name, bindings:[{ device, code, command, label? }] }`.
Dispositivos: `keyboard`, `streamdeck`, `midi`, `gamepad`, `jog`, `shuttle`.
Comandos universais: `cut`, `take`, `preview:set/next/previous`, `replay:mark/play/return`,
`gc:in/out`, `record:toggle`, `stream:toggle`, `audio:mute`, `ptz:zoom-in/out`,
`tally:sync`, `ping`.

- `mapCommand(profile, binding, { force })` — valida e aplica; conflito exige `force`;
- `detectConflict` — mesma combinação `device:code` já ocupada;
- `exportProfile` / `importProfile` — JSON determinístico, versão 1, até 128 bindings,
  sem duplicatas e sem campos arbitrários;
- `testSimulated` — resolve `device+code` para comando, `hardwareTouched:false`;
- `testHardware` — sempre `{ ok:false, mode:'unavailable', hardwareTouched:false }`,
  mesmo com `authorized:true`. É um contrato de recusa, não um driver.

## 5. Gateway local opcional

`createGatewayContract(options)` descreve (sem executar) um gateway que deve:

- escutar **somente em loopback** (`127.0.0.0/8`, `localhost`, `::1`); `0.0.0.0` e IPs
  de rede são rejeitados;
- nascer `enabled:false`, `transport:'contract-only'`, `serverStarted:false`;
- autenticar por `ONAIR_GATEWAY_TOKEN` (apenas o **nome** da variável é guardado);
- isolar sessões e negar herança de contexto a Browser Source (`allowCrossOrigin:false`);
- aceitar somente `SESSION_COMMANDS`, exigir permissão `write:command` e rejeitar
  payload com credenciais;
- registrar logs com redação de segredos e retenção limitada;
- reconectar com backoff exponencial limitado (`reconnectDelay` devolve `null`
  após `maxAttempts`).

`describeGateway()` é seguro para exibição/log. Nenhum servidor é iniciado por
este pacote; expor o gateway publicamente não é suportado.

## 6. Verificação empírica

```
node --test tests/integrations.test.mjs   # 21/21
npm test                                  # 651/651 no momento da validação
                                          # (546 no início + 21 desta suíte + suítes paralelas)
python tests/e2e/qa_integracoes.py        # 30/30 (QA_PORT ou homologacao/server.port)
```

O QA cobre: fontes por aba, sincronização entre duas abas, GC transparente dentro/fora
do ar, heartbeat/peers, isolamento de origem `file://`, adaptadores desconectados e
conectados em mock, perfis e conflitos, gateway contrato, ponte com a sessão viva das
estações, 390 px sem rolagem horizontal e console limpo.

## 7. Limitações e não-promessas

- Mocks **não são integração real**: nenhum comando chega a vMix/OBS; estados são
  locais e reconstruídos no adaptador.
- BroadcastChannel/localStorage são transportes de **uma única origem**; não
  atravessam domínios, não funcionam em `file://` e não são canal de produção.
- A página de saída não recebe eventos de hardware; controladores só simulam.
- O gateway não existe como processo; é apenas um contrato auditável.
- Nenhuma credencial, `service_role` ou segredo é gravado em código, log ou snapshot.
- Esta camada não altera pontuação, carreira, bancada, motor, i18n, Supabase nem
  a interface protegida do jogo.
