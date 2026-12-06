# Matriz de compatibilidade entre PRs publicados

Base comum: `main@8523b0b`. Cada PR foi testado isoladamente na árvore exata do commit publicado.

## Arquivos compartilhados

| Arquivo | PRs que o modificam | Risco | Ordem recomendada |
|---|---|---|---|
| `src/ui/app.js` | #39, #40, #42 | hunks diferentes, mas mesmo arquivo; integração simultânea pode conflitar | #41 → #40 → #42 → #39 |
| `index.html` | #39, #42 | insertion points próximos no head | #42 → #39 |
| `src/i18n/strings.js` | #39 | chaves `bench.zoom.*`; baixo risco | qualquer ordem |

## Combinações representativas recomendadas para teste após merge pelo Wesley

1. #39 + #42 — zoom e acessibilidade: verificar foco nos novos botões e arrasto com zoom.
2. #40 + #42 — saves migrados e foco em modais: verificar carreira e briefing.
3. #41 + #40 — motor e saves: verificar que nenhuma fase antiga muda de resultado.

Não foi criada branch gigantesca para resolver incompatibilidades; os PRs são independentes e a ordem acima minimiza conflitos.

## Bloqueio local encontrado

Extração do Inspector 2D (`eddy/pr-inspector-2d`, commit local `4b065a2`) parou no teste oficial de i18n: o módulo contém cerca de 25 textos visíveis em português fora do dicionário oficial. Publicá-lo exigiria traduzir cada string para pt/en/es e adicionar chaves ao `strings.js` da main. A branch foi mantida apenas localmente, sem PR, para não reintroduzir arquitetura de tradução concorrente.
