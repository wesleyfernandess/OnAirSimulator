## O que muda para quem joga
<!-- Em 2 ou 3 frases: o que a pessoa vê de diferente no jogo. -->

## Checklist de homologação (antes de pedir revisão)
- [ ] `npm test` passa (o robô do GitHub também roda e mostra ✅ ou ❌ aqui no PR)
- [ ] Joguei no navegador **no computador e no celular (390 px)**, em **pt e en**
- [ ] A **Carreira não mudou** sem querer: XP, dinheiro, estrelas, cartas e bancadas salvas continuam iguais
- [ ] **Save antigo** continua abrindo (testei com uma carreira e bancada de antes da mudança)
- [ ] Nenhum texto visível direto no código (tudo em `src/i18n/strings.js` ou `{ pt, en, es }`), nada de "régie", moeda `$`
- [ ] Rodei os roteiros de QA em `tests/e2e/` que tocam nessa parte do jogo
- [ ] O PR trata de **um assunto só** e não traz arquivos de trabalho (prints, zips, relatórios, scripts locais)

## Como testar
<!-- Passo a passo para o revisor ver a mudança funcionando. -->
