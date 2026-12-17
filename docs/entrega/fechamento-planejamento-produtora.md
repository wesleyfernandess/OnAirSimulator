# Fechamento — Planejamento e Produtora (Frente C)

**Escopo:** validação documental e QA. Nenhuma funcionalidade nova, nenhuma alteração em `app.js`, nenhum push/merge/deploy.

| Item | Valor |
|---|---|
| Árvore testada | `2aaa12122a5834db565106a1b15029e9e456660e` (`integra`) |
| Base da branch de entrega | `origin/main` @ `8523b0bd4af7b0808474dd9f73b0ec959ae40ba4` |
| Branch de entrega | `eddy/pr-journey-validation` (criada por plumbing/`mkpr`, sem checkout e sem push) |
| PRs em Draft | #89 planejamento na interface, #90 produtora, #87 módulo isolado |
| Arquivos novos entregues | `tests/e2e/qa_journey_empresa.py`, `docs/entrega/fechamento-planejamento-produtora.md` |

---

## 1. Consolidação documental: #87 → #89

O #87 ("Planejamento técnico — módulo isolado") **não precisa de PR novo**: seu contrato de dados foi incorporado integralmente ao #89 ("Planejamento tecnico integrado ao hub"), que acrescenta a interface. Evidências:

| Evidência | Resultado |
|---|---|
| Blob de `src/data/technical-planning.js` em `origin/eddy/pr-technical-planning` | `114dd0583996b5b5afd57a15215f5aaac5ff1938` |
| Blob do mesmo arquivo em `origin/eddy/pr-planning-ui` (#89) | `114dd0583996b5b5afd57a15215f5aaac5ff1938` — **idêntico** |
| Blob do mesmo arquivo em `2aaa121` | `114dd0583996b5b5afd57a15215f5aaac5ff1938` — **idêntico** |
| `git diff --name-status #87 #89` | `A src/ui/planning-panel.js`; `M src/ui/app.js` (+1 linha: `import './planning-panel.js';`); `M src/i18n/strings.js`; `A tests/planning-panel.test.mjs`, `A tests/e2e/qa_planning_panel.py`; `D docs/planejamento/planejamento-tecnico.md` |
| Interface registrada no hub | `planning-panel.js` importa `floorPlan`, `technicalVisit`, `validateVisit`, `planSummary` de `../data/technical-planning.js` e registra `id: 'planning'` em `onairFormationModules`, sem launcher próprio |
| i18n | 23 chaves `planning.*` em pt/en/es presentes em `2aaa121` |

Conclusão: planta, visita técnica, materiais/cabos e observações do #87 estão no #89 **com** a interface. O único conteúdo do #87 que não seguiu para o #89 foi o documento `docs/planejamento/planejamento-tecnico.md` (a documentação canônica do módulo isolado); o código e os testes seguiram. Não foi criado PR de módulo isolado.

O #90 adiciona `src/data/production-company.js` (patrimônio, loja, contratos/agenda, equipe, logística, manutenção e financeiro) como módulo puro. `2aaa121` integra #89 (#87 embutido) + #90 + ciclo de produção + fundação online.

---

## 2. Jornada empresarial — o que é integração real e o que não é

Execução: `tests/e2e/qa_journey_empresa.py` contra a árvore `2aaa121` servida por HTTP, navegador Chromium headless, 42 verificações (14 `ui`, 24 `módulo`, 4 `limitação`), 42/42 OK, zero erros de console/página. Evidência completa: `homologacao/evidencias/qa_journey_empresa.json` + screenshot `homologacao/evidencias/qa_journey_empresa-ui.png`.

| Etapa pedida | Via real | Evidência |
|---|---|---|
| Abrir produtora | **LIMITAÇÃO** | Nenhum botão/launcher/entrada de hub contém "produtora"; `onairFormationModules` = `["b1","planning"]`. `app.js` importa `planning-panel.js`, mas **não** importa `production-company.js`. |
| Aceitar contrato | Módulo (sem UI) | `CTR-001` → `EVT-001`; `offered → accepted`, booking `planned`, agenda 1. |
| Planejar | **UI real** | Hub `#bFormacao` → `button[data-formation="planning"]` → `#planningPanel`: planta com 11 zonas, visita com 9 pontos, 23 materiais derivados da bancada, cabos e observações. |
| Consultar patrimônio | Módulo (sem UI) | `assetSummary`: 0 → 2 unidades (1 própria, 1 locada, valor 2400). |
| Comprar / alugar | Módulo (sem UI) | `cam-fixa` $2400 (8× diária $300); `monitor` $120 (2× $60); saldo 20000 → 17480. |
| Reservar | Módulo (sem UI) | `AST-001` fica `available=false`, `reservedBy=EVT-001`. |
| Alocar equipe | Módulo (sem UI) | `PRF-001` (camera, $300/dia) vira `busy` e entra em `booking.resources.crew`. |
| Transporte | Módulo (sem UI) | `carro` `VEI-001`; carga 6 kg / 0,5 m³ / 1 passageiro; custo $99,80; veículo `reservedBy=EVT-001`. |
| Montagem | **UI real** | Bancada semeada com a solução de referência F1: 23 dispositivos, 26 cabos em `#wires`. |
| Validar | **UI real** + módulo | `#bTest` → `#result.show` com título "No ar!"; no módulo, `prepared → running`, 4 h de uso registradas. |
| Concluir | Módulo (sem UI) | `completeBooking`: booking e contrato `done`, `applied=true`. |
| Receita/despesas | Módulo (sem UI) | Receita $2000; despesas $549,80 (desgaste $30 + equipe $300 + transporte $99,80 + locação já paga $120); resultado $1450,20; saldo 17480 → 19050,20 (delta $1570,20, sem recobrar a locação); relatório pt com 4 linhas, sem `NaN`. |
| Liberar recursos | Módulo (sem UI) | Equipamento, profissional e veículo voltam a disponíveis; `detectConflicts = 0`. |

**Não houve simulação de conclusão.** A jornada completa **pela interface não existe** nesta árvore: 10 etapas empresariais rodam no módulo puro dentro do navegador e estão rotuladas como tal na evidência. O painel de planejamento deriva da bancada e dos briefings; não consome estado da produtora (patrimônio, contratos ou financeiro). A integração entre as duas frentes é apenas documental/narativa, não de estado.

---

## 3. Testes negativos (resultados reais)

| Cenário | Resultado observado |
|---|---|
| Saldo insuficiente | `buyAsset` com saldo 0 → `ok=false`, `reason=insufficient-funds`, custo $2400, saldo inalterado. |
| Equipamento indisponível | Unidade já reservada → `ok=false`, `reason=asset-unavailable`. |
| Reserva duplicada | Mesmo `bookingId` → `ok=true`, `already=true`, ledger inalterado (idempotência); outro `bookingId` → recusado. |
| Equipe indisponível | Profissional `training` em `assignResources` → `reason=crew-unavailable`. |
| Evento simultâneo | Intervalo 11h–13h sobrepondo 10h–14h com o mesmo ativo → `reason=resource-conflict`, agenda inalterada; eventos encostados não conflitam. |
| Veículo incompatível | Carga 1200 kg vs carro 350 kg → `reason=insufficient-vehicle`, `chooseVehicle` retorna `null`. |
| Contrato duplicado | Segundo `acceptContract` → `reason=wrong-status`. |
| Pagamento duplicado | Mesma `reference` de compra → `reason=duplicate-charge`, saldo inalterado. |
| Fechamento duplicado | Segundo `completeBooking` → `reason=duplicate-close`, `applied=false`. |
| Cancelamento | **LIMITAÇÃO:** `cancelContract`, `cancelBooking`, `cancelEvent`, `cancelReservation` não existem na API pública do módulo. |
| Manutenção | `scheduleService(markUnavailable)` deixa a unidade indisponível e bloqueia `reserveAsset` (`asset-unavailable`) e `assignResources` (`resource-conflict`); `repairAsset` custa $600 e libera; `inspectAsset` registra inspeção; `simulateFailure(random=0)` com desgaste de 40 h falha a unidade. **LIMITAÇÃO:** `acceptContract` **não** bloqueia unidade em preventiva (`ok=true`) — `resourceConflicts` usa `ignoreId=''` e trata `reservedBy=''` como reserva própria. |
| Save interrompido | Estado parcial normalizado sem mutar a entrada e sem `NaN` (`balance=0`, 2 unidades); `restoreCompany(null)` recuperável. **LIMITAÇÃO:** string JSON truncada lança em `JSON.parse`; o módulo normaliza objetos, não recupera escrita parcial. |

---

## 4. Evidências e reprodução

Comandos executados somente em `C:/Users/eddyr/AppData/Local/Temp/opencode/closeup/c/` (cópia materializada de `2aaa121`, sem tocar na árvore de trabalho do repositório):

```powershell
git archive --format=zip -o tree-2aaa121.zip 2aaa121   # expandido em closeup/c
npm test                                              # 1ª execução: 579/580 (ver nota)
npm test                                              # 2ª execução: 580/580, 0 falhas
python -m http.server 8123 --bind 127.0.0.1
$env:QA_PORT='8123'; python tests/e2e/qa_journey_empresa.py   # 42/42
```

- Logs: `npm-test.log`, `npm-test-rerun.log`, `qa-journey.log`, `qa-journey-final.log` (fora do repositório).
- Evidência estruturada: `homologacao/evidencias/qa_journey_empresa.json` (tree, navegador, data, contagens por via, todas as verificações e limitações).
- Screenshot: `homologacao/evidencias/qa_journey_empresa-ui.png`.

**Nota sobre `npm test`:** a primeira execução falhou apenas no teste de desempenho de roteamento F4 (`roteamento lento: 211.3 ms`, limite 150 ms em `tests/route.test.mjs:112`); todas as asserções funcionais passaram. A segunda execução passou 580/580 em 30,2 s. Trata-se de limite de tempo sensível ao ambiente, não de regressão funcional; nenhum teste foi alterado.

---

## 5. Limitações consolidadas (declaradas, não simuladas)

1. **Produtora sem interface** — o módulo do #90 não é importado por `app.js` nem registrado no hub; "abrir produtora" não é possível pela UI. Toda a jornada empresarial, exceto planejamento/montagem/validação, foi validada no módulo puro.
2. **Sem integração de estado entre planejamento e produtora** — a planta e a lista de materiais vêm da bancada; não há consumo de patrimônio, reservas ou financeiro da produtora.
3. **Cancelamento ausente** — não há API de cancelamento de contrato, agendamento ou reserva no módulo; apenas liberação explícita de recurso (`releaseAsset`/`releaseCrew`/`returnToStock`) e fechamento.
4. **Preventiva não bloqueia aceite de contrato** — defeito real em `resourceConflicts` quando `ignoreId` e `reservedBy` são ambos `''`; a reserva e a alocação bloqueiam corretamente, o aceite não.
5. **Save interrompido** — normalização tolera objeto parcial, mas não recupera JSON truncado; não há escrita transacional/atomicidade no módulo.
6. **Planta esquemática** — derivada da bancada, com comprimentos estimados (`estimated: true`); não é medição comercial (limitação já declarada no #87).
7. **Probabilidade de falha arredondada a 2 casas** — desgaste pequeno pode resultar em probabilidade `0` após `round2`.

Nenhuma dessas limitações foi contornada com dados falsos ou conclusão simulada. Nenhuma branch alheia, `main` ou `app.js` foi alterada. Nenhum push foi realizado.
