# Auditoria final de assets (2026-12-06)

- Equipamentos: 420
- Com arte dedicada/original: 420
- Com fallback de ícone: 0
- Artes indexadas: 191
- Artes ausentes ou fora do índice: 0
- Artes reutilizadas entre variantes da mesma família: 70

## Padrão adotado

- 100% dos equipamentos usam artes do acervo original (mesmo molde, luz, perspectiva e paleta escura/laranja).
- Nenhuma arte gerada com estilo diferente foi mantida no catálogo.
- O mapeamento determinístico está em `src/data/equipment-art.js`.
- Variantes visualmente próximas compartilham a mesma arte da família, sem inventar desenho fora do padrão.

## Reutilizações mais frequentes

| Arte | Itens |
|---|---:|
| `equipe/operador` | 16 |
| `energia/tomada-parede` | 13 |
| `rede/roteador` | 11 |
| `rede/ponto-de-rede` | 10 |
| `audio/interface-audio` | 9 |
| `video/placa-captura-pcie` | 8 |
| `iluminacao/torre-elevacao` | 8 |
| `audio/mesa-digital-48ch` | 7 |
| `video/monitor-campo` | 7 |
| `iluminacao/truss` | 7 |
| `iluminacao/tripe-iluminacao` | 7 |
| `computadores/computador` | 6 |
| `energia/pilhas-aa` | 6 |
| `energia/regua-energia` | 6 |
| `audio/matriz-audio` | 6 |
| `tv/monitor-multiview` | 6 |
| `hdmi/monitor-multiview-hdmi` | 6 |
| `hdmi/monitor-campo-hdmi` | 6 |
| `audio/di-box` | 6 |
| `audio/caixa-passiva` | 6 |

## Limitações

- Algumas famílias (energia, rede, equipe) têm poucas artes originais e por isso repetem a imagem entre variantes.
- Nenhuma arte licenciada de terceiros foi adicionada nesta rodada.
