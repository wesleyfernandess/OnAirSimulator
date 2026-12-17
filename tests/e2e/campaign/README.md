# Homologação da campanha (`tests/e2e/campaign`)

Ferramenta versionável da matriz de homologação do OnAirSimulator. Ela joga as
fases pela interface real (Playwright/Chromium) reaproveitando as primitivas de
`docs/homologacao/qa-matrix/qa_phase.py`, e acrescenta seleção, modos A/B/C,
variantes negativas, retomada e relatórios. **Não altera o jogo**: só lê dados
via Node (`file://`) e opera a UI no navegador.

Nada de espera fixa: cada passo espera uma **condição** (elemento visível, save
atualizado, resultado aberto) com timeout e diagnóstico (aviso, contagens, URL).
As interações usam os **Pointer Events reais** do jogo: equipamento arrastado do
catálogo para a bancada, card reposicionado pela alça e cabos ligados porta a
porta com `mouse.move/down/move/up`. O caminho de clique (clique-clique) também é
testado quando as pontas não cabem juntas na tela.

## Pré-requisitos

- Python 3.10+ e Node 18+.
- `pip install playwright && playwright install chromium`.
- Servidor estático não é obrigatório: o runner sobe `python -m http.server`
  na raiz do jogo quando a porta está fechada (e usa o que já estiver aberto).

## Arquivos

| Arquivo | Papel |
|---|---|
| `runner.py` | Executa um caso, um intervalo ou todas as fases; modos A/B/C, negativos, retomada e relatórios. |
| `modes.py` | Modos A (isolado), B (jogador real) e C (resistência) com pontuação exata. |
| `ui_driver.py` | Primitivas endurecidas da UI: esperas por condição, arrastos reais e checagem de cabos (NaN/salto). `open_phase` espera prontidão real (briefing encerrado, board/catálogo/controles e fixos do venue), não "ter card": venue vazio também monta. |
| `driver_cases.py` | Casos de teste do driver contra o jogo real: venue vazio, só tomada, só internet, infra completa, reload vazio e reload parcial (reusa o que existe e compra só o que falta). |
| `phase_matrix.py` | Lê os ids do próprio jogo (node, `file://`), define a matriz positiva e grava JSON com commit e fases configuradas. |
| `negative_cases.py` | Variantes E/F/G/O reutilizando o runner. |
| `examples/sample-result.json` | Resultado de exemplo para gerar os relatórios sem navegador. |

## Comandos reproduzíveis

Rodando da raiz do repositório (PowerShell):

```powershell
# uma fase (modo A, o padrão)
python tests/e2e/campaign/runner.py --phases f1-forum

# validação isolada com pontuação exata, servidor próprio na 8821
python tests/e2e/campaign/runner.py --phases f2-podcast c5-podcast-plateia --mode A --port 8821

# jogador real: carreira limpa, sem injetar XP/dinheiro; desbloqueia jogando
python tests/e2e/campaign/runner.py --phases f2-podcast --mode B --port 8821

# resistência: encaixes errados, reload e repetição do teste
python tests/e2e/campaign/runner.py --phases c5-podcast-plateia --mode C --port 8821

# um intervalo fechado, na ordem da matriz (ids, prefixo único ou índice 1..N)
python tests/e2e/campaign/runner.py --range f2-podcast f5-show

# todas as fases da matriz positiva
python tests/e2e/campaign/runner.py --all

# só os casos negativos de uma fase (E remove equipamento, F corta cabo,
# G tira energia, O estoura a verba)
python tests/e2e/campaign/runner.py --phases f1-forum --negative

# só algumas variantes
python tests/e2e/campaign/runner.py --phases f1-forum --negative --variants E O

# retomar de onde parou (checkpoint em campaign-result.json)
python tests/e2e/campaign/runner.py --all --resume

# reexecutar só o que falhou (mantém os aprovados do checkpoint)
python tests/e2e/campaign/runner.py --all --retry-failed

# matriz positiva em JSON, com commit e fases configuradas
python tests/e2e/campaign/phase_matrix.py
python tests/e2e/campaign/phase_matrix.py --exclude c17-casamento-externo c23-feira-agro

# regenerar JSON + HTML a partir de um resultado (sem navegador)
python tests/e2e/campaign/runner.py --report-only tests/e2e/campaign/examples/sample-result.json --out D:\qa\exemplo

# casos de teste do driver (venue vazio/tomada/internet/completo + reload vazio/parcial)
python tests/e2e/campaign/driver_cases.py
python tests/e2e/campaign/driver_cases.py --cases sem-infra reload-parcial
```

O custo da bancada (`bench_bill`) importa `src/data/briefings.js` antes de ler o
catálogo, do mesmo jeito que o jogo: `briefings.js` carrega os apêndices de
catálogo (ex. `campaign-catalog-c31.js`) por efeito colateral. Uma lista manual
(`equipment.js` + `graph.js`) esqueceria esses itens e o custo sairia errado para
fases que os usam; o script ainda falha alto se a bancada tiver tipo fora do
catálogo construído.

`negative_cases.py` também roda sozinho e delega ao runner:

```powershell
python tests/e2e/campaign/negative_cases.py --phases f1-forum --variants E O
python tests/e2e/campaign/negative_cases.py --all --out D:\qa\negativos
```

## Flags principais

| Flag | Efeito |
|---|---|
| `--root REPO` | Raiz do jogo (padrão: a raiz deste repositório, achada pelo próprio script). |
| `--port 8807` | Porta do servidor estático (padrão 8807; para reusar o servidor de outro agente use `--port 8813`). |
| `--xp N` | XP inicial da carreira. Sem a flag: 9000 ou o mínimo que desbloqueia as fases escolhidas. |
| `--phases ID...` / `--range DE ATÉ` / `--all` | Seleção (mutuamente exclusivas). |
| `--mode A` / `B` / `C` | Modo dos casos positivos (padrão `A`; ver abaixo). `--negative` ignora o modo. |
| `--negative` | Troca o caso positivo pelas variantes negativas. |
| `--variants E F G O` | Variantes negativas a rodar (padrão: todas). |
| `--resume` | Mantém o checkpoint e roda só o que falta. |
| `--retry-failed` | Mantém os aprovados e reexecuta ausentes/falhas. |
| `--out DIR` | Pasta de saída (fora do Git). |
| `--headed` | Chromium com janela. |
| `--no-serve` | Não sobe servidor; exige a porta já servindo. |

## Modos dos casos positivos (`--mode`)

| Modo | Perfil | O que o caso exige |
|---|---|---|
| `A` (padrão) | preparado: XP injetado, dinheiro não | Atalho registrado no resultado. Quando a referência é elegível (custo dela dentro da verba): **3 estrelas, mistakes=0, checklist completo, custo dentro da verba e da folga da 3ª estrela**; XP e dinheiro conferidos no save da carreira (`applyResult`). Também testa catálogo por **arrasto real e por clique**, move um card conectado (cabos continuam ligados, sem NaN, porta acompanha o card) e confere todas as pontas dos cabos. |
| `B` | jogador real: carreira limpa, nada injetado (`--xp` é ignorado) | Fases anteriores são jogadas pela UI até a alvo desbloquear (o tutorial de carreira nova é encerrado pelo botão Sair); cada fase jogada também precisa de 3 estrelas. A alvo passa pelas mesmas exigências do modo A. |
| `C` | preparado (como A) | Resistência: monta a referência, tenta encaixes errados (saída-saída e tipo incompatível) e exige recusa + contador de erros; recarrega a página e exige bancada, cabos e errors persistidos; repete o teste e exige mesma nota, sem recompensa dobrada (XP/dinheiro iguais, `plays` +1). |

O resultado JSON registra `mode`, `shortcut` (perfil e atalho), `interactions`
(arrasto/clique), `drag.card` (deltas do card e da porta, erro máximo dos cabos),
`wires` e `problems` (lista do que falhou na pontuação exata).

## Semântica dos negativos

O caso negativo parte da montagem de referência completa e aplica uma
perturbação pelo handler real da UI:

| Variante | Perturbação | PASS quando |
|---|---|---|
| `E` | remove um equipamento obrigatório | checklist incompleto ou teste sem "No ar" |
| `F` | desconecta um cabo essencial | checklist incompleto ou teste sem "No ar" |
| `G` | remove todos os cabos AC | checklist incompleto ou teste sem "No ar" |
| `O` | adiciona equipamentos até passar da verba | `#tot.over` e requisito falhando |

Se o jogo aprovar a bancada quebrada, o caso sai `FAIL` (buraco de validação),
não `PASS`.

## Onde ficam as saídas (fora do Git)

Padrão: `%TEMP%\onair-qa-campaign` (use `--out` para escolher). Nada disso deve
ser commitado:

- `campaign-result.json` — checkpoint e relatório de dados (alimenta `--resume`).
- `campaign-report.html` — relatório simples de leitura.
- `<fase>[-<variante>].png` / `-falha.png` — screenshots por caso.
- `phase-matrix.json` — inventário/matriz positiva (`phase_matrix.py`).

Só as **saídas** usam `%TEMP%`. Os scripts acham a raiz do jogo e o executor
base a partir do próprio arquivo (`Path(__file__)`), então funcionam de qualquer
diretório de trabalho.
