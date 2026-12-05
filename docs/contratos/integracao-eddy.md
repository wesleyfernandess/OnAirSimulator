# Contrato: integração do trabalho do Eddy (PR #30)

O Eddy testou e o trabalho está valendo. A orquestradora traz para a `main` em **PRs pequenos**,
seguindo o processo do CLAUDE.md (contrato → catálogo → motor → fases → interface → QA), sem quebrar o jogo
de quem já está jogando. Fonte: branch `eddy/homologacao-expansao`. Cada commit leva o crédito
`Co-Authored-By: Eddy Sangalli <eddyrodrigues@outlook.com>`.

## Ordem dos PRs
| # | PR | Áreas | Status |
|---|---|---|---|
| 1 | Catálogo novo: portas, taxonomia, roles, equipamentos e aba Equipe | catálogo → motor (se precisar) → interface → QA | próximo |
| 2 | Dificuldades (Fácil, Normal, Profissional): motor, dados e seletor | motor → fases → interface → QA | em andamento |
| 3 | Fases F5–F7 (show, futsal, webinar) | fases → QA | em andamento |
| 4 | Fases F8–F16, em lotes de 3 | fases → QA | |
| 5 | Esportes F17–F20 e campanha C1–C12, em lotes de 3 | fases → QA | |
| 6 | Tela inicial com **Modo Carreira** e **Modo Livre**; tutorial A1–A8, B1–B2 e promoção de cargo na Carreira | fases → motor → interface → QA | decidido (ver abaixo) |
| 7 | Enciclopédia e inspetor | interface → QA | |
| 8 | Academia | fases → interface → QA | |
| 9 | SOS | fases → interface → QA | |
| 10 | Sandbox | interface → QA | |
| 11 | Simulador de replay esportivo (PR #33 do Eddy): partida, 4 câmeras, replay, produção | módulo próprio (`simulador-replay/`) → QA | depois do 10; sem zip, vídeos e evidências no repo |
| — | Online (Supabase: login, sincronização, ranking) | fica na branch do Eddy | **conversa à parte: segurança e LGPD** |

## Regras para cada PR
- Só o que aquele PR precisa; nada de arquivos de outros PRs "de carona".
- Fica fora do repositório do jogo: `tools/autonomy/`, scripts `.bat`/`.ps1`, `homologacao/`, `RELATORIO-FINAL.md`,
  `docs/entrega/`, evidências PNG. São ferramentas de trabalho do Eddy.
- Textos: "house mix", nunca "régie"; moeda `$`; equipamentos genéricos.
- Saves de quem já joga continuam valendo (chaves `onair-*`, IDs de fase existentes, Fase 1 aberta).
- `npm test` e e2e existentes passando; e2e novos do Eddy entram junto com a feature que testam.
- CLAUDE.md atualizado quando a feature mudar regra do modelo ou o roadmap.
- O #30 fica aberto como referência e é fechado (com agradecimento) quando o último PR entrar.

## Decisão: Modo Carreira e Modo Livre (Wesley, 2026-12-05)
- A tela inicial pergunta o modo. A pessoa escolhe.
- **Modo Carreira:** começa pelo tutorial (A1–A8), passa por B1–B2 e segue para as produções (F1…). Pontua: estrelas, XP,
  nível, dinheiro, cartas de ajuda, promoção de cargo. É o caminho "pesado" de crescimento e aprendizado.
- **Modo Livre:** todas as fases abertas, joga à vontade, **sem pontuar nada** (sem XP, dinheiro, estrelas salvas nem cartas).
  O teste de transmissão e as dicas continuam funcionando. O Sandbox do Eddy (bancada livre) entra aqui quando chegar o PR dele.
- Quem já joga hoje: o progresso atual (fases, estrelas, XP) fica na Carreira; o tutorial aparece como recomendado, sem
  trancar as fases já liberadas.

## Decisão: tutorial com vídeos e briefing guiado (Wesley, 2026-12-05)
- Cada etapa do tutorial (A1–A8) ensina **a base de um equipamento**: switcher, placa de captura USB, placa PCIe, câmera,
  interface de áudio, mesa de som, monitor de retorno… como funciona, o que entra, o que sai.
- **Vídeo curto em motion** por equipamento, feito depois com Remotion. No jogo, cada etapa já nasce com o espaço do vídeo
  (`video: null` nos dados) e mostra "vídeo em breve" até ele existir. Vídeo leve (WebM/MP4 curto) ou link não listado.
- **Briefing guiado**: dentro da etapa, o instrutor (o "coach" que o Eddy fez) conduz passo a passo:
  "aqui você vai precisar disso", "agora liga a saída do corte no monitor de retorno", destacando a porta e o equipamento.
  O jogador faz cada ligação; o passo seguinte só aparece quando a anterior está certa.

## Ajuste: slides em vez de vídeo, e quiz (Wesley, 2026-12-05)
- A explicação de cada equipamento pode ser **slides** (3 a 5 quadros) em vez de vídeo: feitos no próprio jogo
  (HTML/SVG, leves, sem servidor), com o desenho do equipamento, o que entra, o que sai e um exemplo de ligação.
  Vídeo em motion (Remotion) fica opcional para depois.
- **Quiz** para checar se a pessoa está aprendendo: perguntas curtas de múltipla escolha ao fim de cada etapa do
  tutorial e quizzes periódicos na Carreira, revisando o que já foi visto (ex. "qual cabo leva o sinal 25 m?").
  Errar mostra a explicação; o quiz não trava o jogo.
