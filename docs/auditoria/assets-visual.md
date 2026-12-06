# Auditoria visual de assets — 05/12/2026

Execução local: `python tools/assets/audit-visual.py`. Evidência: `homologacao/evidencias/contato-equipamentos.png`, dados: `docs/auditoria/assets-visual.json`.

## Resultado objetivo

- **420/420 itens** têm imagem resolvida em `assets/icons/` — nenhum `missing_images`.
- **61/61 capas** existem e têm exatamente **1280×720**; nenhum grupo de capas com hash perceptual repetido.
- **68 grupos de reutilização perceptual** e **70 grupos de arquivo byte-idêntico** entre equipamentos. Reutilização não é, por si, defeito: uma mesma família pode compartilhar desenho. O problema aparece quando famílias funcionalmente distintas usam a mesma arte.

## Famílias com reutilização mais crítica (observadas na folha de contato)

| Grupo | Itens de exemplo | Problema visual |
|---|---|---|
| 16 | `operador`, `cinegrafista`, `tecnico-audio`, `operador-replay`, `operador-gc`, `tecnico-video` | Um único retrato serve para personnel com funções diferentes; o inspector não consegue diferenciar a equipe. |
| 13 | `nobreak`, `gerador`, `local-tomada`, `nobreak-2kva`, `gerador-8` | Energia de inicialização, backup e distribuição aparecem como o mesmo caixa cinza. |
| 11 | `roteador`, `modem-4g`, `switch-rede-16/24/48`, `modem-bonding` | Rede principal, reserva e switches compartilham a mesma caixa. |
| 10 | `switch-rede`, `poe-injector`, `local-internet`, `switch-rede-5/7/10` | PoE e rede local indistinguíveis. |
| 9 | `interface`, `amp-fone`, `mesa-digital-12`, `conv-sdi-ndi`, `caixa-ativa-12` | Áudio com funções distintas (interface, amplificação, conversão) com mesma silhueta. |
| 8 | `tv-retorno`, `monitor-4k`, `projetor-5000`, `tela-projecao-6x4` | Monitor, projetor e telão usam o mesmo retângulo. |
| 8 | `rack-12u`, `tripe-estudio`, `slider-1m`, `rack-42u` | Estrutura e suporte misturados. |
| 8 | `cap-sdi`, `cap-hdmi`, `cap-hdmi-8`, `cap-sdi-8` | Capturadoras de entradas diferentes indistinguíveis. |
| 7 | `truss`, `tripe-palco`, `slider-2m-motor`, `carrinho-carga` | Cenografia e movimentação com a mesma arte. |

## Julgamento

O acervo é **coerente em estilo** (fundo escuro, laranja, perspectiva semelhante), mas a variedade é insuficiente para o nível de fidelidade exigido na missão. O inspetor profissional e a bancada perdem legibilidade quando um técnico de vídeo e um diretor têm o mesmo retrato, ou quando um nobreak e um gerador são o mesmo retângulo.

Não substituí nenhuma arte do acervo original: isso exigiria aprovação visual do Wesley e poderia quebrar a identidade. A auditoria entrega a evidência e a prioridade.

## Prioridade para produção de novas artes (quando autorizada)

1. Equipe (6 funções distintas).
2. Energia (tomada, nobreak, gerador, PoE, bateria V-mount).
3. Rede (switch, roteador, modem 4G, bonding, PoE injector).
4. Áudio (interface, mesa, amp, stagebox, IFB/intercom).
5. Switchers e matrizes por número de entradas.
6. Capturadoras e conversores.
7. Estrutura (tripe, monope, braço, truss, rack).
8. Veículos e iluminação.

Requisitos para qualquer arte nova: fundo transparente, mesma perspectiva, paleta do acervo, legível em 56 px, arquivo WebP otimizado, procedência registrada. Nenhuma arte gerada deve ser introduzida somente para eliminar fallback — ela precisa representar corretamente o equipamento.

## Limitação

Esta é uma auditoria visual automatizada + inspeção da folha de contato. Não houve revisão por designer nem teste de reconhecimento com operadores reais. Capas foram verificadas por dimensão e duplicação, não por qualidade estética individual.
