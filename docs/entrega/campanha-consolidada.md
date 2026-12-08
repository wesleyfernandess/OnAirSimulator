# Campanha consolidada — uma funcionalidade, um PR

**Branch de entrega:** `eddy/pr-campaign-integrated` · **Base:** `eddy/pr-phases-f14-f16-stacked` (`7dd773d`)
**Regra do Wesley:** um PR = uma funcionalidade coerente. A fragmentação anterior em 11 PRs de campanha
foi substituída por esta entrega única; os commits e autores originais continuam no histórico como pais
do commit de integração e seus SHAs estão registrados abaixo.

## O que entra neste PR

- **Fases F8–F16** já presentes na base empilhada (#65/#72/#73) — preservadas.
- **Campanha C1–C31 inteira** (11 módulos), registrada em `BRIEFINGS` e `REFERENCES`, visível e jogável em `#fases`.
- **Dependência jogável da C31** (`src/data/campaign-catalog-c31.js`): cinco equipamentos NDI/PoE e a porta
  `ctrl` da mesa SDI, com o mesmo contrato dos módulos de catálogo expansionistas.
- **Testes**: 11 suítes de módulo adaptadas ao estado integrado + `tests/campaign-integrated.test.mjs`.
- **QA Playwright** real da interface: `tests/e2e/qa_campaign_integrated.py` e
  `docs/entrega/qa-campaign-integrated.json`.

## PRs originais substituídos (não mesclar separadamente)

| PR | Conteúdo | Branch de origem | SHA integrado |
|---|---|---|---|
| #65 | F8–F10 | `eddy/pr-phases-f8-f10` (já na base) | — |
| #72 | F11–F13 | `eddy/pr-phases-f11-f13-stacked` (já na base) | — |
| #73 | F14–F16 (topo da base) | `eddy/pr-phases-f14-f16-stacked` | `7dd773d` |
| #75 | C1–C3 | `eddy/pr-campaign-c1-c3` | `6e9eb1c` |
| #76 | C4–C6 | `eddy/pr-campaign-c4-c6` | `3f156c7` |
| #78 | C7–C9 | `eddy/pr-campaign-c7-c9` | `ab9ce89` |
| #79 | C10–C12 | `eddy/pr-campaign-c10-c12` | `22cfb27` |
| #80 | C13–C15 | `eddy/pr-campaign-c13-c15` | `632c318` |
| #81 | C16–C18 | `eddy/pr-campaign-c16-c18` | `f622227` |
| #82 | C19–C21 | `eddy/pr-campaign-c19-c21` | `3306503` |
| #83 | C22–C24 | `eddy/pr-campaign-c22-c24` | `74b4598` |
| #84 | C25–C27 | `eddy/pr-campaign-c25-c27` | `d2e3d6` |
| #85 | C28–C30 | `eddy/pr-campaign-c28-c30` | `395354d` |
| #86 | C31 | `eddy/pr-campaign-c31` | `1eeca56` |

Ordem recomendada de leitura/jogo: F1–F16 → C1 → C2 → … → C31 (`requires` encadeia C1→C2→…→C31;
`minLevel` sobe gradualmente). O jogador precisa de XP suficiente para desbloquear as fases altas; o QA
injeta XP apenas para preparar o teste (ver abaixo).

## Decisões de integração

1. **Registro único.** Apêndices no fim de `briefings.js` e `solutions.js` importam os 11 módulos e fazem
   `BRIEFINGS.push(...)` / `Object.assign(REFERENCES, ...)`. Nenhum arquivo de motor, `app.js`, `ports.js`,
   `index.html` ou branch alheia foi alterado. `UPCOMING` passou a `[]`: f17-volei e todas as C são jogáveis,
   e anunciar a mesma fase que já pode ser selecionada era uma contradição na tela de fases. Testes que
   esperavam `['f17-volei']` ou `['f8-camara']` foram atualizados para a lista vazia.
2. **Rótulos únicos no mapa reverso de `engmsg.js`.** 310 rótulos de requisitos que repetiam um `pt` já
   registrado por F1–F16, pelo catálogo ou por módulos anteriores receberam o prefixo da fase (`C7 · `,
   `C15 · `, …) nas três línguas **na fonte do módulo**, não no teste. Nenhuma colisão envolvendo C resta no
   mapa pt → `{pt,en,es}`; `dataText()` continua devolvendo o texto da fase em pt/en/es. A revisão também
   corrigiu 51 textos em EN/ES que diziam "control room" / "sala de control" onde o PT dizia "house mix":
   agora "house mix" aparece nas três línguas. Nenhum texto visível traz `$` seguido de dígito.
3. **C31 jogável de verdade.** Os itens `cam-ptz-ndi`, `conv-ndi-hdmi`, `conv-ndi-hdmi-4`,
   `switch-rede-poe-8`, `switch-rede-12` e a porta `out-ctrl` entram pelo módulo de compatibilidade
   importado antes das fases; `PORTS.ctrl`, `CONTROL` e `PHYSICAL_CABLES` recebem o contrato da fonte.
   A referência PoE e a alternativa AC passam com o catálogo real (não com fixture de teste).
4. **Saves antigos.** Nenhuma chave de localStorage mudou: bancada `onair-bancada-<id>`, carreira
   `onair-carreira-v1`, fase atual `onair-fase-atual`. Bancada sem `difficulty` cai em Normal e carreira
   sem `cards`/`version` recebe os padrões via `savedDifficulty`/`cardsOf`/`applyResult`.
5. **Proveniência.** O commit consolidado é feito com `git commit-tree` tendo como pais a base e a ponta
   dos 11 branches de módulo, preservando todos os commits e autores originais no histórico; este documento
   e a mensagem do commit listam os SHAs.

## Limitações conhecidas

- `campaign-catalog-c31.js` é uma ponte temporária: quando o PR de catálogo que leva esses cinco itens e a
  porta `ctrl` para `equipment.js`/`ports.js` for integrado, o arquivo deve ser removido. Ele não altera
  `ports.js` (fora de escopo nesta onda).
- Os rótulos com prefixo `C<n> · ` são uma mudança visual intencional; os ids dos requisitos e as regras
  do mini-DSL não mudaram.
- `UPCOMING` vazio é definitivo enquanto não houver conteúdo jogável novo; fases futuras devem entrar
  primeiro em `BRIEFINGS` e só depois ser anunciadas.

## Evidência empírica

### Testes
```
npm test
# tests 302 · pass 302 · fail 0 · skipped 0   (Node v22.23.4)
```
Inclui `campaign-integrated.test.mjs`: 31 fases C + F8–F16 com registro único, referência aprovada em
fácil/normal/profissional (3 estrelas, sem `findProblem`), catálogo real da C31, rótulos únicos e
`dataText()` correto em pt/en/es, `UPCOMING` vazio e saves antigos preservados.

### QA Playwright (interface real)
```
python -m http.server 8098        # servindo a árvore integrada
QA_PORT=8098 python tests/e2e/qa_campaign_integrated.py
# OK C1 | No ar! | 3 linhas ok | 20 dispositivos
# OK C15 | No ar! | 3 linhas ok | 44 dispositivos
# OK C31 | No ar! | 3 linhas ok | 18 dispositivos
# QA INTEGRADA: OK | erros de console: 0
```
**Separação honesta:** houve **injeção de estado apenas na preparação** (XP 20.000 para desbloquear as
amostras e bancada carregada com a solução de referência de cada fase). A seleção da fase em `#fases`, o
botão “Testar transmissão” e a leitura do modal de resultado foram **interações reais** via Playwright;
cada amostra terminou com “No ar!”, 3 estrelas e registro de carreira gravado. O relatório
`docs/entrega/qa-campaign-integrated.json` e as capturas `homologacao/evidencias/campaign-integrated-*.png`
foram gerados pela execução acima.

**SHAs testados:** base `7dd773d`; módulos C `6e9eb1c`, `3f156c7`, `ab9ce89`, `22cfb27`, `632c318`,
`f622227`, `3306503`, `74b4598`, `d2e3d6`, `395354d`, `1eeca56`. SHA final do commit consolidado: ver
`git rev-parse eddy/pr-campaign-integrated` na entrega (não foi feito push).
