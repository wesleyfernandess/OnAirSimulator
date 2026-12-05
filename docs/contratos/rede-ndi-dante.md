# Contrato (rascunho): rede, NDI e Dante

Decisão do Wesley (2026-12-05): NDI e Dante **não são cabos**. O cabo físico é o de rede (RJ45).
O jogo mostra **o que está passando** em cada cabo de rede (NDI, Dante, dados/internet, ou vários) e
**ensina a forma correta**: rede separada para NDI e para Dante, sem misturar com a internet da casa.
"A galera vai fazer de qualquer jeito; o jogo tem que ensinar o jeito certo."

## Ideia
- Equipamento com NDI ou Dante declara isso na porta de rede (ex. câmera PTZ com saída NDI na porta RJ45).
  Os tipos `ndi` e `dante` saem da lista de cabos para levar (já feito no PR 1).
- O motor calcula os **fluxos** de cada cabo de rede: `ndi`, `dante`, `dados` (internet/controle).
  O cabo mostra etiquetas pequenas (ex. "NDI · Dante") e a cor de cada fluxo.
- Switch de rede: repassa os fluxos entre as portas. Um switch que mistura NDI e internet funciona, mas gera aviso.
- **Dica na hora de colocar** um equipamento NDI ou Dante na bancada:
  "Para NDI, o ideal é uma rede só para vídeo: um switch dedicado, sem a internet do local misturada."
  (idem Dante para áudio).
- **Só aviso, nunca bloqueio** (decisão do Wesley): misturar dados, NDI e Dante no mesmo switch é permitido, porque
  pode ser a situação real da pessoa. O jogo apenas sinaliza o risco, sem tirar estrela e sem virar requisito:
  "Você está passando dados, NDI e Dante no mesmo switch. Pode funcionar, mas corre risco de travar ou picotar.
  O ideal é uma rede separada para cada um."
- PoE: energia pelo cabo de rede para a câmera PTZ; switch PoE alimenta, switch comum não.

## Onde entra
PR próprio "Rede: NDI, Dante e PoE", junto com a câmera PTZ da issue #22 (Pedro) e uma fase que ensine rede.
Depois do PR 2 (motor do Eddy), que já tem regras de rede que podem ser aproveitadas.
