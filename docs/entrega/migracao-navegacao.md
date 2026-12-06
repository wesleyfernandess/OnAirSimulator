# Migração da navegação — estágio atual

Data: 06/12/2026. Branch `eddy/homologacao-expansao`.

## Decisão

A navegação principal passa a ter **cinco áreas**: Carreira, Academia, Simuladores, Produtora e Modo Livre. Perfil, configurações, idioma, rankings e ajuda são elementos secundários.

Planta, inspector, monitor de sinal, comparador, presets, cronômetro, ensaio, ciclo, checklist, relatório financeiro e avaliação **não são mais entrada principal**: tornam-se ferramentas contextuais dentro da etapa da produção.

## Compatibilidade

Os IDs antigos (`bPlanta`, `bComparador`, `bEditor`, `bReplayHost`, `bSinal`, `bCompetencias`, `bCiclo`, `bProducaoJogavel`, `bProducao`, `bCapa`, `bEstacoes`, `bFontes`, `bHome`, `bSportsDemo`) permanecem no DOM por enquanto.

Motivo: 45 QAs de navegador e jornadas automatizadas dependem desses IDs. Escondê-los com `display:none` quebraria a homologação existente. A migração é feita em duas etapas:

1. A home e o mapa de áreas passam a ser a entrada principal; as ferramentas contextuais são exibidas por etapa.
2. Após a atualização dos QAs, os botões legados são removidos da UI principal e mantidos apenas como aliases internos.

Nenhuma funcionalidade foi apagada nesta mudança.

## Mapa de destinos

| Área | Conteúdo | IDs legados relacionados |
|---|---|---|
| Carreira | campanha, fases, progressão, cargos, competências, certificações, avaliações, resultados | `bFases`, `bCareer`, `bCompetencias` |
| Academia | tutorial, slides, quizzes, exercícios, SOS, enciclopédia | `bAcademy`, `bSos`, `bEncy` |
| Simuladores | corte, replay, GC, áudio, streaming, PTZ, direção, produções integradas | `bEstacoes`, `bReplayHost`, `bSportsDemo`, `bProducaoJogavel` |
| Produtora | contratos, agenda, equipe, patrimônio, estoque, veículos, manutenção, finanças | `bProducao`, `bCiclo` |
| Modo Livre | sandbox, editor, montagens personalizadas, presets, experimentação, ambientes | `bSandbox`, `bEditor`, `bPlanta` |

Ferramentas contextuais por etapa: briefing (briefing, cronômetro), planejamento (planta, comparador, presets), montagem (inspector, monitor, checklist), ensaio (ensaio, diagnóstico), operação (estações, replay, GC, direção), falhas (monitor, diagnóstico), encerramento (relatório, avaliação).

## Critério para a próxima etapa

A simplificação visual só estará completa quando os QAs passarem a navegar pelas cinco áreas e pelas ferramentas contextuais, sem depender dos botões legados. Até lá, a presença deles é compatibilidade — não nova organização.
