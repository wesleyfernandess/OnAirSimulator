# Validação — Campanha F8–F10 (#65)

## Auditoria

Homologação: F1–F16 em `briefings.js`, C1–C31 em `campaign2–7.js`. Main: F1–F7; B1–B2 publicadas no #64. Extraídas agora: F8, F9 e F10. Restam F11–F16 (6) e C1–C31 (31).

## Evidências

| Verificação | Resultado |
|---|---|
| `npm test` isolado | 167/167 |
| `npm test` combinado (`587a4c1`, 22 PRs) | 259/259 |
| `qa_phases_f8_f10.py` isolado / combinado | 12/12 / 12/12 |
| Montagem real da F8 pela UI | 18 cabos ligados, 12/12 requisitos aprovados |
| Desktop e mobile | cards e briefing visíveis |
| `qa_career_onboarding.py` | 8/8 sem regressão |
| Testes negativos | sem energia e sem câmeras obrigatórias não aprovam |
| Dificuldades | fácil, normal e profissional com a referência no ar |

Capturas: `homologacao-evidencias-f8f10-fases.png`, `homologacao-evidencias-f8f10-montagem.png`, `homologacao-evidencias-f8f10-mobile.png` (geradas no ambiente temporário do QA). Servidores 62024–62031 encerrados explicitamente.

## Notas de integração

- Fases e referências entram por módulos próprios; `briefings.js` e `solutions.js` recebem apenas import no fim, fora das regiões do #64.
- Rótulos idênticos a fases antigas foram renomeados para evitar colisão no mapa reverso de `engmsg.js`.
- `UPCOMING` agora anuncia F11, sem duplicar fase jogável.
