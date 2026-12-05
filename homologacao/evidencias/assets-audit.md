# Auditoria de assets e ícones — P2-006

- Projeto: OnAirSimulator
- Branch: `eddy/homologacao-expansao`
- Escopo: catálogo completo de **420 itens** (`src/data/equipment.js` + `equipment-extra-a/b/c.js`)
- Prova automatizada: `tests/catalog-icons.test.mjs` (6 testes, `node --test`)
- Regra da tarefa: apenas auditoria. Nenhum equipamento, fase, motor, preço, porta ou role foi alterado.

## Contagem real

| Métrica | Valor |
| --- | --- |
| Itens no catálogo | 420 |
| Itens com arte específica (`img`) | 91 |
| Itens com ícone genérico (sem `img`) | 329 |
| Arquivos `.webp` distintos usados pelo catálogo | 67 |
| Entradas em `assets/icons/index.json` | 191 |
| Arquivos `.webp` no disco | 191 |
| Artes do índice não usadas pelo catálogo | 124 |
| **Arquivos ausentes (referência quebrada)** | **0** |
| Índice e disco divergentes (fantasma/órfão) | 0 |
| Chaves de ícone inexistentes no mapa | 0 (após correção abaixo) |

## O que o teste prova

1. Os 420 ids são únicos e o conjunto auditado é o catálogo inteiro.
2. Toda chave em `icon` existe em `ICONS` (`src/ui/icons.js`), tem desenho SVG não vazio e `icon(nome)`
   realmente usa esse desenho — ou seja, nenhum item cai no fallback silencioso `conv`.
3. Todo `img` está declarado em `assets/icons/index.json` e segue o padrão `<categoria>/<nome>`.
4. Todo `img` tem `.webp` real, não vazio, no disco — lista de ausentes é vazia.
5. `index.json` e disco são espelhados: nenhuma arte listada sem arquivo, nenhum arquivo fora do índice.
6. Item sem `img` não declara arte e usa um ícone genérico válido; o fallback `conv` existe.

## Divergência encontrada e corrigida (só UI)

15 itens referenciavam chaves que **não existiam** em `src/ui/icons.js` e renderizavam o ícone de
conversor por fallback: `switch`, `speaker` e `headphone`. Foram adicionados os três desenhos
(traço 24×24, mesmo estilo) e o mapa passou a ser exportado como `ICONS` para auditoria.
Nada de dado de jogo mudou — apenas o desenho do ícone.

- `switch` (1): `switch-hdmi`
- `speaker` (12): `caixa-ativa`, `caixa-ativa-10`, `caixa-ativa-12`, `caixa-ativa-15`, `caixa-ativa-18`,
  `caixa-passiva`, `subwoofer`, `subwoofer-18`, `amp-palco`, `amp-palco-4`, `monitor-palco`,
  `monitor-palco-15`
- `headphone` (2): `sistema-in-ear-4`, `fone-broadcast`

## Famílias que ainda reutilizam arte específica

São 16 arquivos de arte reaproveitados por 40 itens (91 itens usam só 67 arquivos). Os casos que a
acepção original do P2-006 citava continuam pendentes de arte própria — **não foram inventadas artes**:

| Arte | Itens que a usam | Reutilização enganosa? |
| --- | --- | --- |
| `equipe/operador` | operador, cinegrafista, tecnico-audio, operador-replay, operador-gc, tecnico-video, coordenador | **Sim** — 7 funções com a mesma figura |
| `computadores/computador` | pc, pc-encoder, pc-projecao, workstation | Parcial (mesma família) |
| `audio/interface-audio` | interface, amp-fone, interface-8 | Parcial |
| `video/placa-captura-pcie` | cap-sdi, cap-hdmi | Parcial |
| `video/switcher-video-hdmi` | switcher, switcher-encoder | Parcial |
| `video/monitor-profissional` | monitor, monitor-sdi | Parcial |
| `computadores/notebook` | notebook, notebook-producao | Parcial |
| `audio/mic-condensador` | mic-amb, mic-pulpito | Parcial |
| `rede/roteador` | roteador, modem-4g | Parcial |
| `video/tripe-profissional` | tripe, **monope** | **Sim** — monopé com arte de tripé |
| `video/camera-cinema` | cam-mirrorless-pro, cam-cinema | **Sim** — mirrorless com arte de cinema |
| `video/switcher-profissional-sdi` | switcher-sdi, switcher-hibrido | Parcial |
| `audio/mesa-digital-16ch` | mesa-digital-16, **local-mesa-pa** | **Sim** — mesa do local com arte de mesa de 16ch |
| `hdmi/encoder-streaming` | encoder-hdmi, encoder-sdi | Parcial |
| `rede/ponto-de-rede` | switch-rede, **local-internet** | **Sim** — ponto de rede com arte de internet |
| `energia/tomada-parede` | local-tomada, local-tomada-palco | Aceitável (mesma função) |

## Cobertura de arte por departamento

| Departamento | Itens | Com arte |
| --- | --- | --- |
| video | 221 | 32 |
| audio | 79 | 28 |
| rede | 32 | 7 |
| energia | 23 | 4 |
| equipe | 17 | 7 |
| informatica | 12 | 5 |
| estrutura | 12 | 0 |
| suportes | 9 | 4 |
| comunicacao | 7 | 2 |
| projecao | 6 | 2 |
| iluminacao | 2 | 0 |

## Ícones genéricos em uso (329 itens sem arte)

`conv` 59, `camera` 37, `monitor` 33, `strip` 24, `card` 22, `globe` 19, `switcher` 18, `mic` 16,
`battery` 14, `mixer` 13, `pc` 13, `person` 10, `lens` 10, `speaker` 9, `outlet` 6, `router` 5,
`receiver` 5, `sandbox` 5, `tripod` 4, `iface` 4, `headphone` 2, `laptop` 1.
Total de chaves no mapa: 37 (34 anteriores + 3 corrigidas).

## Pendências registradas (fora do escopo desta auditoria)

- P2-026 tem o mesmo título e escopo de P2-006 no backlog; precisa ser reconciliada (duplicidade).
- Criar arte própria para: 7 funções de equipe, monopé, mirrorless-pro vs cinema, mesa do local,
  internet local e departamentos `estrutura` (12 itens) e `iluminacao` (2 itens) sem nenhuma arte.
- Não houve captura de tela: a tarefa proíbe screenshots inventados e não houve QA visual de navegador.
