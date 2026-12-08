# Fechamento de campanha e catálogo — auditoria de entrega

**Frente A** · somente documentação e validação; nenhuma funcionalidade nova.
**Branch de entrega:** `eddy/pr-campaign-closure` · **base:** `origin/main` · **checkpoint:** `648d3be` ·
**árvore materializada:** `2aaa121` (`git archive`, em `C:/Users/eddyr/AppData/Local/Temp/opencode/closeup/a/`).
**Data da auditoria:** 2026-12-08. **Nenhum push, merge ou deploy foi feito.**

## 1. Contagens auditadas

| Item | Contagem conferida | Onde |
|---|---:|---|
| Fases registradas | **49** | `BRIEFINGS` na árvore `2aaa121` |
| F1–F7 | 7 | base `origin/main` |
| F8–F16 | 9 | base empilhada do #88 (#65/#72/#73) |
| B1–B2 | 2 | base `origin/main` |
| C1–C31 | 31 | 11 módulos consolidados pelo #88 |
| **Fases novas do #88 em relação a `origin/main`** | **40** | F8–F16 (9) + C1–C31 (31); `origin/main` tem apenas as 9 fases F1–F7/B1–B2 |
| Referências de solução | **49** | uma por fase, nas 3 dificuldades |
| Equipamentos únicos | **421** | `EQUIPMENT`/`CATALOG` na árvore `2aaa121` (PR #93) |
| Equipamentos duplicados | **0** | 421 entradas = 421 ids distintos = 421 chaves em `CATALOG` |
| `UPCOMING` | **0 entradas** | lista vazia na árvore fechada |

A soma pedida confere: 7 + 9 + 2 + 31 = **49**. Os 49 ids são distintos; a numeração C1–C31 é contínua e
nenhuma fase F ou B foi perdida. Dentro do #88, F8–F16 já vinham da base empilhada e C1–C31 dos módulos
isolados; o número **40** é o acréscimo líquido visto por quem parte da `origin/main`.

## 2. Evidência empírica

```
node --test tests/campaign-full-audit.test.mjs   # 5/5 ok
npm test                                          # 585/585 ok, 0 falhas (580 pré-existentes + 5 novos)
```

O arquivo novo `tests/campaign-full-audit.test.mjs` cobre **todas as 49 fases**, não só as 31 fases C:

1. registro único e contagens por grupo (F1–F7, F8–F16, B1–B2, C1–C31) e o acréscimo líquido de 40;
2. texto visível pt/en/es não vazio em título, cliente, resumo, rundown, notas, rótulos/dicas de requisitos
   e dificuldades, com `tx()` e `dataText()` resolvendo cada idioma e o motor recebendo o rótulo em pt;
3. referência jogável das 49 fases em fácil/normal/profissional (3 estrelas, dentro da verba, sem
   `findProblem`), com dispositivos e portas reais do catálogo e nenhuma porta reutilizada;
4. catálogo com 421 itens únicos, sem duplicatas, papéis de todos os requisitos disponíveis e dependências
   NDI/PoE/ctrl da C31 presentes;
5. `UPCOMING` sem fase jogável anunciada.

Estado dos PRs foi consultado somente para leitura via `gh pr view` / `gh pr list` (2026-12-08).

## 3. Fases jogáveis: prova por teste × interação real

- **Por teste automatizado: 49/49 fases.** Cada uma tem referência executável, aprovada nas três
  dificuldades, com equipamentos e portas do catálogo real. É prova de motor/dados, não de interface.
  As suítes pré-existentes de módulos C, F8–F16, i18n e catálogo complementam essa cobertura.
- **Por interação real (Playwright): 3/49 fases — C1, C15 e C31.** Relatório pré-existente
  `docs/entrega/qa-campaign-integrated.json` e capturas
  `homologacao/evidencias/campaign-integrated-{C1,C15,C31,fases}.png`: seleção da fase em `#fases`,
  botão “Testar transmissão” e leitura do modal, com “No ar!”, 3 linhas ok, 3 estrelas e registro de
  carreira. Houve **injeção de estado apenas na preparação** (XP 20.000 e bancada com a solução de
  referência); a seleção, o clique e a leitura do resultado foram interações reais, com 0 erros de console.
- **As outras 46 fases não têm registro de interação real nesta árvore.** Existem scripts `tests/e2e/`
  para vários módulos, mas não há relatório consolidado executado aqui; não os contamos como prova.

## 4. Catálogo consolidado (#93)

O inventário materializado tem **421 equipamentos únicos**; `EQUIPMENT`, `CATALOG` e os ids conferem um a um,
sem duplicatas. Todos os papéis exigidos pelos requisitos das 49 fases existem no catálogo. Os cinco itens
NDI/PoE e a porta `ctrl` exigidos pela C31 estão presentes. O arquivo `src/data/campaign-catalog-c31.js`
continua como ponte temporária (adiciona `ctrl` e complementos sem sobrescrever itens já publicados); ele só
deve ser removido quando o catálogo consolidado for integrado de fato — fora do escopo desta frente.

## 5. Coerência de `UPCOMING = []`

- **Fase jogável anunciada como futura: nenhuma.** As 49 fases estão em `BRIEFINGS` e nenhuma aparece em
  `UPCOMING`; o teste 5 verifica isso na árvore fechada.
- **Histórico:** os anúncios anteriores foram F2/F3/F4 (`eed5ac0`), F5 (`main`), F8 (`28097fa`,
  `origin/main`, `636e3aa`, `648d3be`), F14/F15 (pai de `1eae926`) e **F17-volei** (`7dd773d`). Cada um
  desapareceu quando a fase correspondente passou a ser jogável — exceto F17.
- **Exceção registrada (não corrigida aqui):** `f17-volei` era um anúncio legítimo de conteúdo **ainda não
  implementado** na base `7dd773d`; a integração `ec3095b` removeu a entrada e o comentário resultante afirma
  que F17 já seria selecionável, o que não é verdade — F17 não está em `BRIEFINGS` na árvore `2aaa121`.
  Portanto a regra “nenhum anúncio legítimo removido” **não se cumpre integralmente**: o teaser de F17 foi
  removido por uma justificativa que não se aplica a ele. Reintroduzi-lo seria mudança funcional e está fora
  desta frente; a decisão cabe ao produto.
- Fora desta árvore: `origin/main` ainda anuncia `f8-camara` como futura (legítimo lá, pois F8 não é jogável
  em `main`), e a linha do checkpoint `648d3be` mantém o mesmo anúncio embora F8 já seja jogável nessa linha.
  Nenhuma dessas linhas foi alterada.

## 6. PRs substituídos pelo #88

Todos os 14 abaixo estavam **CLOSED** na consulta de 2026-12-08; seus conteúdos e autores estão preservados
no histórico do commit consolidado (ver `docs/entrega/campanha-consolidada.md`).

| PR | Conteúdo | Branch | Estado em 2026-12-08 |
|---|---|---|---|
| #65 | F8–F10 | `eddy/pr-phases-f8-f10` | CLOSED |
| #72 | F11–F13 | `eddy/pr-phases-f11-f13-stacked` | CLOSED |
| #73 | F14–F16 | `eddy/pr-phases-f14-f16-stacked` | CLOSED |
| #75 | C1–C3 | `eddy/pr-campaign-c1-c3-stacked` | CLOSED |
| #76 | C4–C6 | `eddy/pr-campaign-c4-c6-stacked` | CLOSED |
| #78 | C7–C9 | `eddy/pr-campaign-c7-c9` | CLOSED |
| #79 | C10–C12 | `eddy/pr-campaign-c10-c12` | CLOSED |
| #80 | C13–C15 | `eddy/pr-campaign-c13-c15` | CLOSED |
| #81 | C16–C18 | `eddy/pr-campaign-c16-c18` | CLOSED |
| #82 | C19–C21 | `eddy/pr-campaign-c19-c21` | CLOSED |
| #83 | C22–C24 | `eddy/pr-campaign-c22-c24` | CLOSED |
| #84 | C25–C27 | `eddy/pr-campaign-c25-c27` | CLOSED |
| #85 | C28–C30 | `eddy/pr-campaign-c28-c30` | CLOSED |
| #86 | C31 | `eddy/pr-campaign-c31` | CLOSED |

Não estão nessa lista #74 (saves) nem #77 (browser sources): não foram substituídos pelo #88.

## 7. PRs que podem ser fechados após autorização

- **Nenhum dos 14 substituídos precisa ser fechado**: já estão CLOSED.
- **#88** (`eddy/pr-campaign-integrated`, OPEN/Draft) e **#93** (`eddy/pr-catalog-consolidated`, OPEN/Draft)
  são os únicos PRs em escopo ainda abertos. Podem ser fechados **após autorização do operador**, quando
  ele decidir aceitar o conteúdo consolidado (ou substituí-lo por um PR de integração em `main`).
  Esta frente não os fechou, não os mesclou e não fez push.
- Outros PRs abertos com escopo sobreposto (por exemplo #30, homologação consolidada) exigem decisão
  explícita do operador; não foram tocados.

## 8. Limitações

1. Entrega somente documental/testual: nenhum arquivo de motor, catálogo, fases, `index.html` ou branch
   alheia foi alterado; `main` permanece intacta e o branch local não foi publicado.
2. `origin/main` continua com 9 fases e `UPCOMING` anunciando `f8-camara`; #88/#93 ainda são Draft.
   Os números deste documento são da árvore materializada `2aaa121`, não de `main`.
3. Prova de interação real cobre 3 de 49 fases; as demais 46 são comprovadas apenas por teste automatizado.
   O relatório Playwright foi reutilizado, não reexecutado nesta frente.
4. Exceção `f17-volei` em `UPCOMING` (item 5): anúncio legítimo removido; não corrigido para não introduzir
   funcionalidade.
5. Ponte `campaign-catalog-c31.js` permanece enquanto #93 não for integrado de fato.
6. Na primeira execução de `npm test` sob carga concorrente houve 1 falha não reproduzida; as duas execuções
   seguintes e a execução final com a auditoria fecharam **585/585, 0 falhas**. Nenhuma mudança de código
   foi feita para “consertar” essa falha transiente (teste timing-sensitive não identificado).
