# Checkpoint: expansão do catálogo e fases (issue #26)

Atualizado em 2026-12-05. Este arquivo existe para uma nova sessão retomar o trabalho lendo apenas o repositório.

## Estado

- Repositório: `https://github.com/wesleyfernandess/OnAirSimulator`
- Diretório: `D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator`
- Branch: `feat/expansao-catalogo-fases`
- Base: `a0fd8cf` (`main` no início do lote)
- Issue do lote 1: `#26`, atribuída a `eddysangalli`
- Issue do lote 2: `#28` (especificação; não iniciar antes do merge do #27)
- Pull request: **#27** — https://github.com/wesleyfernandess/OnAirSimulator/pull/27
- Merge: **não realizado** (e não deve ser feito pelo colaborador)
- Último commit de código do lote: `9ed78c9` (auditoria incorporada; histórico completo em `git log`)

## Commits do lote

| Commit | Conteúdo |
|---|---|
| `bfd8946` | 45 equipamentos + fases 5–10 + referências |
| `761b0ec` | `src/data/roles.js` + `tests/catalog.test.mjs` |
| `166b012` | busca no catálogo + `tests/e2e/qa_lote1.py` |

O commit seguinte deve conter este contrato e o checkpoint.

## Validado

- `npm test`: **95/95**.
- `tests/e2e/qa_lote1.py`: **14/14** no Chromium, 1440×900 e 390×844.
- F5–F10: referência passa em todos os requisitos, custo dentro da verba, 3 estrelas e `findProblem` nulo.
- F9/F10: monitor ligado direto na saída do PC; distribuidor alimenta encoder/TV/teleprompter.
- Catálogo: IDs únicos, portas válidas, roles documentados, ícones existentes no índice e no disco.
- Compatibilidade: IDs antigos preservados; F1–F4 intactas.

## Arquivos alterados

- `src/data/equipment.js` (+45 equipamentos)
- `src/data/briefings.js` (+6 fases, `UPCOMING` atualizado)
- `src/data/solutions.js` (+6 referências)
- `src/data/roles.js` (novo)
- `tests/catalog.test.mjs` (novo)
- `tests/e2e/qa_lote1.py` (novo)
- `index.html` (campo de busca e CSS local)
- `src/ui/app.js` (filtro do catálogo)
- `docs/contratos/v0.6-expansao-catalogo-fases.md` (novo)
- `docs/contratos/expansao-catalogo-fases-checkpoint.md` (este arquivo)
- `CLAUDE.md` (roles, abstrações e roadmap do lote)

## Próxima ação concreta

1. Aguardar a revisão do Wesley no PR #27; responder comentários e corrigir somente o que for do lote 1.
2. Se o PR for aprovado e mesclado: atualizar a `main`, atribuir a issue #28 a `eddysangalli`, criar branch nova e iniciar o lote 2.
3. Antes de implementar o lote 2, obter decisão do Wesley sobre P10, porta de alto-falante, intercom/tally e stagebox digital.
4. **Não fazer merge e não abrir PR concorrente enquanto o #27 estiver aberto.**

## Backlog dos próximos lotes (não iniciar antes da revisão do PR)

- Lote 2: áudio profissional, comunicação e retorno; 15 equipamentos e 5 fases (entrevista, podcast com 4 participantes, leilão, congresso e casamento). Intercom/tally/Dante dependem de decisão do Wesley.
- Lote 3: broadcast/SDI e esportes; 15 equipamentos e 5 fases (vôlei, basquete, futebol regional, kart e unidade móvel).
- Lote 4: energia, projeção/LED e iluminação; 15 equipamentos e 5 fases (formatura, espetáculo escolar, festival, programa de auditório e premiação).
- Lote 5: TV e grandes produções; 10 equipamentos e 5 fases (apuração, reportagem externa, telejornal avançado, futebol profissional e grande final).
- Dificuldades fácil/normal/profissional: depende de decisão de UI e persistência.
- Novos assets: inventariar lacunas; manter WebP 256×256, fundo transparente, sem marca/texto.
- Capas de fase, enciclopédia de equipamentos, filtros por conexão e organização por capítulos: alinhar com as issues #2 e #23.
- Preparação para multiplayer: manter IDs estáveis e estado serializável; não implementar backend neste ciclo.

## Limitações conhecidas

- O motor não simula processamento interno (GC, replay, PTZ, matriz, phantom, PoE, NDI, Dante, distância de cabo).
- `receptor-iem` usa o tipo RF para o retorno; é uma abstração didática documentada.
- O catálogo cresceu para 77 itens; a busca resolve a navegação básica, mas filtros por conexão/categoria ainda são backlog.
- Nenhum novo asset foi criado neste lote; os 45 itens reutilizam os 191 ícones existentes.
