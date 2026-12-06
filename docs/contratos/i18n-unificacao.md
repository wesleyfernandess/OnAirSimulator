# Contrato de unificação i18n (proposta ao Wesley)

## Estado atual

- Homologação (`eddy/homologacao-expansao`): `src/i18n/index.js` com `t(lang, chave, vars)`, `tx()`, `STORAGE_KEY = 'onair-lang'`, `strings.js` com 152 chaves achatadas + dicionários aninhados.
- Main (`8523b0b`, PR #38): `src/i18n/i18n.js` com `t(chave, vars)`, storage `onair-idioma-v1`, `strings.js` com 336 chaves; zero chaves em comum com a versão da homologação.

São dois sistemas concorrentes. A auditoria classificou isso como decisão de produto/risco de integração (A08/C13), não como falha de tradução.

## Adaptador entregue nesta rodada

`src/i18n/index.js` agora:

1. Aceita `t('pt','chave',vars)` e `t('chave',vars)`.
2. Lê `onair-lang` **ou** `onair-idioma-v1`.
3. Grava os dois storages na troca de idioma.

Isso permite que componentes escritos para qualquer uma das duas API funcionem na homologação sem duplicar traduções. Teste de regressão: `tests/i18n-contract.test.mjs`.

## Equivalência de chaves (medida, não estimada)

Comparação feita com `git show origin/main:src/i18n/strings.js` contra `src/i18n/strings.js`; dados em `docs/auditoria/i18n-equivalencias.json`.

- Homologação: **152 chaves**. Main: **336 chaves**.
- Interseção literal de nomes: **0**.
- Equivalências por tradução idêntica em PT/EN/ES: **15 pares** (11 mapeamentos unívocos).
- Exemplos: `app.brief → ui.actions.briefing`, `cat.title → ui.nav.catalog`, `lang.label → ui.language.label`, `eng.busy → erro.ocupada`, `act.close → ui.actions.close`.

`src/i18n/aliases.js` implementa esses 11 aliases como redirecionamento puro — nenhuma string é duplicada. `t()` resolve o alias antes de consultar o dicionário.

## Proposta de etapas complementares (PRs menores, sem decidir por Wesley)

1. Adotar `t(chave, vars)` como assinatura pública canônica; manter `t(lang, chave, vars)` como aliases depreciado por uma versão.
2. Escolher `onair-idioma-v1` como storage canônico e migrar `onair-lang` com leitura dupla por mais uma versão.
3. Mesclar os dicionários: namespace `app.*` (main) + `ui.*`/`errors.*` (homologação), com aliases para as chaves equivalentes ("Fases", "Testar", "Recomeçar", "Idioma", "porta ocupada").
4. Ligar `localizeEquipment`, `localizePhase` e `localizeError` na renderização; hoje catálogo e erros seguem em PT mesmo em EN/ES.
5. Teste de cobertura por tela (home, bancada, briefing, operação, conta), não apenas paridade de chaves.

## Limite honesto

A unificação completa **não** foi feita nesta branch: isso exigiria incorporar o `strings.js` da main e decidir qual dicionário é oficial. Nenhuma tradução da main foi apagada ou sobrescrita, e nenhum merge foi realizado.
