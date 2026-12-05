# Carreira inicial — Assistente de montagem (P0)

Objetivo: substituir o começo “tutorial + Fórum” por uma sequência de 8 tarefas curtas e interativas. O jogador começa como assistente, aprende um conceito por etapa e só então recebe a promoção para Operador de montagem.

## Regras

- Preservar o ID `f0-tutorial` e todos os IDs existentes.
- Fases iniciais usam apenas equipamentos do catálogo atual.
- Cada etapa tem objetivo, ação esperada, validação pelo motor, feedback de erro e de sucesso.
- As etapas 01–05 não exigem internet; a 06–07 introduzem captura e transmissão; a 08 é uma avaliação prática.
- O catálogo pode ser contextual nas primeiras etapas (mostrar só o necessário), mas o Sandbox continua com o catálogo completo.
- Erros de treinamento não punem a carreira.
- A promoção para Operador de montagem acontece ao concluir a etapa 08 (não por XP).
- F1–F16 permanecem com IDs e saves; a ordem visual e os capítulos podem mudar.

## As 8 etapas

| # | ID | Título | Conceito | Validação |
|---|---|---|---|---|
| 01 | `f0-tutorial` | Conhecendo a bancada | Câmera, monitor, tripé e energia | câmera e monitor ativos, tripé na câmera |
| 02 | `f0-02-energia` | Ligando a câmera | Entrada AC, saída da tomada | câmera ativa |
| 03 | `f0-03-imagem` | Minha primeira imagem | HDMI câmera → monitor | `shows` monitor ← câmera |
| 04 | `f0-04-audio` | Meu primeiro áudio | Microfone → mesa de som | `fed` mesa de som |
| 05 | `f0-05-conversor` | Entradas, saídas e conversores | SDI/HDMI e conversão | monitor mostrando câmera via conversor |
| 06 | `f0-06-captura` | Capturando a câmera | Captura HDMI → USB no computador | computador ativo e caminho da câmera |
| 07 | `f0-07-transmissao` | Primeira transmissão | Computador → internet | `reach` câmera e mixer |
| 08 | `f0-08-avaliacao` | Avaliação do assistente | Montagem simples completa | câmera, mixer, monitor, tripé, tudo ativo e verba |

## Estado

Implementado e validado em 2026-12-05. A1–A8 estão em `src/data/intro.js`; a promoção e o desbloqueio
por competência ficam em `src/data/career.js`; o instrutor e o catálogo contextual ficam em `src/ui/app.js`.
O QA `tests/e2e/qa_carreira_inicial.py` cobre 36 verificações, do primeiro passo à promoção.

## Capítulo seguinte

- **B1 · Gravando um podcast** (`b1-gravacao`): gravação local sem internet, distribuidor, monitor e dois gravadores.
- **B2 · Reunião híbrida** (`b2-reuniao`): câmera e microfone no computador, TV da sala e transmissão.
- F1 só libera depois de B2. B1/B2 estão em `src/data/operator.js` e no QA `tests/e2e/qa_operador.py`.

## Promoção

- Antes da etapa 08: **Assistente de montagem**.
- Depois da etapa 08: **Operador de montagem**.
- Cargos seguintes continuam por competência/nível, mas nenhum cargo operacional é liberado apenas por XP de montagem.

## Integração visual

- Capítulo “Assistente de montagem” antes de “Fundamentos”.
- Cartões A1–A8 na tela de fases.
- Instrutor/coach contextual na primeira etapa, destacando catálogo, portas e erros.
- Portal lista as 8 etapas e o estado de conclusão.
- F1–F20 e C1–C6 continuam visíveis nos capítulos seguintes.

## Critérios de aceite

- `npm test` verde com referência e alternativa de cada etapa.
- QA de navegador com carreira vazia: primeira instrução, primeira conexão, erro, sucesso, avanço, promoção e próxima missão.
- Etapas 01–05 concluíveis sem internet.
- Saves antigos não são apagados.
- Nenhuma fase existente perde ID.
- F1 não é mais o primeiro contato do jogador.

## Fora deste lote

- 60 fases completas (a campanha tem 36).
- Novas capacidades de motor (P10, alto-falante, controle, Dante, NDI).
- Inspector, planta física, ensaio e operação integrada.
- Capas e vídeos.
- PR para o Wesley: só depois da homologação do Eddy, em um PR único consolidado.
