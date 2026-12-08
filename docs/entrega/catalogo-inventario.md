# Inventário operacional do catálogo profissional

Base confirmada pelos arquivos atuais (não pela contagem histórica de 420 itens):

| Origem | Equipamentos | Famílias |
|---|---|---|
| `origin/main` | 170 | catálogo oficial já incorporado |
| PR #58 (publicado) | 3 | Vídeo/Rede — switch PoE, PTZ NDI, decoder NDI |
| `equipment-extra-a.js` | 85 | Vídeo 79, Computadores 6 |
| `equipment-extra-b.js` | 84 | Áudio 52, Rede 18, Energia 14 |
| `equipment-extra-c.js` | 84 | Suporte e equipe 38, Iluminação 24, Vídeo 22 |
| PR #62 (publicado) | 52 | Áudio (extra-B) |

Restantes após #58 e #62: **198 equipamentos** (253 extra − 3 − 52).

## Classificação por família

| Família | Quantidade restante | Situação |
|---|---|---|
| Vídeo e broadcast | 79 + 22 | elegível; converter/matriz/câmeras, revisar portas |
| Computadores | 6 | elegível; dependência de slots/placa de expansão |
| Rede | 18 | elegível; PoE/switch/NDI já suportados pela main |
| Energia | 14 | elegível; nomes/compatibilidade a revisar |
| Suporte e equipe | 38 | elegível; muitos são acessórios — usar contrato de slots #50 quando apropriado |
| Iluminação | 24 | dependência de motor: DMX não existe na main |
| Áudio | publicado (52) | #62; itens com `phantom` ficaram de fora até evolução do motor |

## Regras aplicadas

- Nenhum ID alterado; saves e referências preservados.
- Portas apenas com tipos existentes em `PORTS`; `phantom` e `ctrl` exigem evolução do motor.
- Ícones de traço autorizados; quando o ícone específico não existe na main, usa-se o ícone genérico da família.
- Nenhum asset comercial copiado; nenhuma especificação de fabricante inventada.
- Nenhum sistema concorrente de PoE/NDI/Dante/DMX.
- Exercício PoE/NDI recuperado pelo #58 não foi duplicado.

## Próximos lotes

1. Rede + Energia (32 itens, dependências técnicas conhecidas).
2. Vídeo e broadcast (79 itens, lote por subfamília técnica).
3. Suportes/estrutura (38 itens, integração com slots).
4. Iluminação (24 itens, somente após contrato DMX no motor).
5. Computadores (6 itens, após contrato de placa de expansão).
