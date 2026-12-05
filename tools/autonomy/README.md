# Autonomia local — OnAirSimulator

Este diretório implementa o supervisor externo que retoma o desenvolvimento quando uma sessão do agente termina. Ele não faz parte do jogo e não adiciona dependências ao site.

## O que foi validado

- CLI do Claude Code instalado: `2.1.296`.
- CLI do OpenCode instalado: `2.0.29`.
- **Claude Code falhou na autenticação** neste ambiente: `Invalid API key` no gateway `api.riega.live`.
- **OpenCode funcionou** de forma não interativa com o modelo atual (`opencode run --auto --model opencode-go/deepseek-v4.1-flash`).
- O loop do supervisor é provado com o agente mock (`test-supervisor.ps1`), sem consumir modelo.
- O supervisor também aceita o perfil Claude Code para quando a autenticação estiver válida.

## Perfis

- `config.example.json`: Claude Code (`claude -p`), com permissões limitadas a edição, leitura e comandos do projeto.
- `config.opencode.example.json`: OpenCode (`opencode run --auto`), executor real disponível agora.
- `config.json`: cópia local, **não versionada**.

## Uso

```powershell
cd tools\autonomy
Copy-Item config.opencode.example.json config.json
.\test-supervisor.ps1          # prova o loop com mock, sem modelo
.\start.ps1                    # inicia em background
.\status.ps1                   # estado, checkpoint, último log
.\stop.ps1                     # para após a sessão atual
.\stop.ps1 -Force              # interrompe agora (processo em árvore)
```

Sessão única em primeiro plano:

```powershell
.\supervisor.ps1 -ConfigPath .\config.json -Once
```

## Como funciona

1. Adquire `supervisor.lock.json` e recusa duas execuções simultâneas.
2. Lê `homologacao/checkpoint.json`; se `done`, encerra.
3. Lê o prompt de `resume-prompt.md`.
4. Executa o agente em um processo filho, com timeout por sessão.
5. Verifica se o checkpoint avançou (`updatedAt`).
6. Se o agente sair, inicia outra sessão até a janela, o máximo de sessões, o limite de falhas ou `STOP`.
7. Remove o lock no `finally` e grava `state.json`.

## Limites e segurança

- Janela padrão: 8 horas; máximo de 16 sessões; timeout de 60–90 minutos por sessão.
- `maxConsecutiveFailures` e `maxNoProgress` evitam loop infinito.
- `stop.ps1` cria `STOP`; `-Force` mata a árvore de processos.
- Logs, config local, lock, PID e state ficam fora do Git.
- O supervisor **não** usa `--dangerously-skip-permissions`.
- O perfil OpenCode usa `--auto` (autoaprovação do workspace). Use apenas na branch local de homologação.
- O supervisor não faz push, merge ou Pull Request; o prompt de retomada proíbe isso.
- Se o modelo estiver indisponível, a falha é registrada e o supervisor tenta de novo com backoff até o limite.

## Teste real do executor

Sem consumir uma tarefa de jogo, valide o executor:

```powershell
opencode run --auto --model opencode-go/deepseek-v4.1-flash --format json "Responda apenas: OK"
```

Se o Claude Code for necessário, valide antes:

```powershell
claude -p "Responda apenas: OK" --output-format text
```

Neste ambiente o segundo comando falhou por chave inválida; o primeiro retornou `OK`.

## O que o teste mock prova

O `test-supervisor.ps1` cria um checkpoint com `mockStep=0`, inicia o supervisor, o mock incrementa para `1`, o supervisor inicia **outra** sessão, o mock incrementa para `2` e marca `done`. O teste só passa se as duas sessões ocorrerem. Isso prova o mecanismo de continuidade do supervisor.

## Teste real (OpenCode)

Em 2026-12-05, o supervisor iniciou **duas sessões reais** do OpenCode em um diretório de teste isolado:

- sessão 1: `mockStep` 0 → 1;
- sessão 2: `mockStep` 1 → 2, `done=true`;
- a segunda sessão leu o checkpoint da primeira;
- nenhum arquivo do jogo foi alterado.

Evidência: `homologacao/evidencias/autonomy-test.json`.

O teste também expôs e corrigiu um bug do PowerShell 5.1: `ConvertFrom-Json` de um array virava um único argumento. O wrapper agora expande o array corretamente.

O Claude Code continua sem autenticação válida neste ambiente; o perfil OpenCode é o executor real validado.
