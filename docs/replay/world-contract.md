# Contrato do mundo — estado canônico

Uma partida, um tick, um relógio. Unidades: metros (X comprimento, Y largura, Z altura), segundos e milissegundos.

## Estado exposto por `Match`

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `seed`, `scenario`, `matchId` | string | Identidade e reprodução da sessão |
| `tick` | inteiro | Contador de passos a 30 Hz |
| `simTimeMs`, `clockMs` | número | Tempo simulado e relógio esportivo |
| `period`, `state`, `restartTimer` | número/string | Período e estado (`kickoff`, `playing`, `goal`, `foul`, `ended`) |
| `players[22]` | objeto | `id`, `team`, `dir`, `role`, `x`, `y`, `z`, `vx`, `vy`, `heading`, `speed` |
| `ball` | objeto | `x`, `y`, `z`, `vx`, `vy`, `vz`, `possessor`, `lastTouch` |
| `score` | `{blue, orange}` | Placar derivado dos eventos `GOAL` |
| `stats` | objeto | Chutes, defesas, gols, passes, faltas, bolas fora |
| `bus.events` | array | Histórico de acontecimentos da sessão |

## Snapshot

`Float32Array` de 147 posições (`SNAPSHOT_STRIDE`):

| Offset | Conteúdo |
| --- | --- |
| `0..131` | 22 jogadores × 6 floats: `x, y, z, vx, vy, heading` |
| `132..139` | Bola: `x, y, z, vx, vy, vz, possessorIndex+1, lastTouchIndex+1` |
| `140..146` | Meta: `tick, clockMs, scoreBlue, scoreOrange, period, stateCode, restartTimer` |

`writeSnapshot()` e `restore()` permitem checkpoints. Restauração usa Float32, portanto a comparação bit a bit após retomada pode diferir em ~1e-6; testes usam tolerância de 0,01.

## Evento canônico

```json
{
  "id": "event-003",
  "matchId": "match-onair-2026",
  "type": "GOAL",
  "tick": 80,
  "timestampMs": 2666.66,
  "teamId": "blue",
  "playerId": "blue-11",
  "position": { "x": 52.5, "y": 1.1, "z": 0.2 },
  "score": { "blue": 1, "orange": 0 },
  "period": 1,
  "source": "engine"
}
```

Tipos: `KICKOFF`, `POSSESSION`, `PASS`, `SHOT`, `SAVE`, `GOAL`, `FOUL`, `OUT`, `MANUAL`.
Um mesmo gol é emitido uma única vez pelo `EventBus`; módulos leem o histórico em vez de criar eventos próprios.

Eventos manuais de replay acrescentam `inTick`, `outTick`, `name`, `cameraId`, `speed`, `notes` e `frameCount`.

## Determinismo

- PRNG próprio (`mulberry32`/FNV), semeado por `seed|scenario`.
- Proibido `Math.random()`, `Date.now()` e leitura de relógio real dentro do motor.
- Cenários: `auto`, `long-goal`, `save`, `counter`. Os três programados disparam ações exatas no tick 60 com ruído controlado.
- Testes: mesma semente produz snapshots e sequência de eventos idênticos; sementes diferentes divergem.

## Simplificações documentadas

- 11×11 com formações 1-4-4-2; IA por papéis (GK/DEF/MID/FWD) com perseguição, passe, chute e marcação.
- Física de bola com gravidade, quicada e atrito simples; sem rotação/spin.
- Sem impedimento, cartões, pênaltis, substituições ou var; fora de campo reinicia com posse para a equipe oposta ao último toque.
- Relógio corre continuamente; gols têm 2,2 s de comemoração antes do reinício.
