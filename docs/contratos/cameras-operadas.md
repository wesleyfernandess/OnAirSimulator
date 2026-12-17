# Contrato: câmeras operadas (cinegrafista ou PTZ)

Origem: o Ary tirou o cinegrafista da Fase 1 e ganhou 3 estrelas. Regra do Wesley (2026-12-05):

> Se o briefing pede 3 câmeras sendo 1 móvel, o produtor escolhe: 3 câmeras operáveis + 1 cinegrafista
> (fica na móvel e mexe nas outras quando precisa), **ou** 3 PTZ + um controle na mão do operador do switcher.
> Só se o briefing disser "não quero PTZ" é que precisa de cinegrafista + câmeras operáveis. Do contrário, PTZ resolve.

## Dados da fase (fases-e-briefings)
- Campo novo no briefing: `cameras: { moving: N, noPtz?: true }`. `moving` = posições que precisam de alguém mexendo
  (seguir palestrante, plateia, ação). O roteiro diz isso em texto.
- Requisito novo usando o check `operated` (ex. "Câmera móvel com alguém operando"), com dica que faz pensar.

## Catálogo (catalogo-equipamentos)
- `controlador-ptz` "Controle de PTZ (joystick)": role `ptz-controller`, porta de rede (rj45, saída de controle) e AC.
  Barato perto de um cinegrafista. Texto ensina: o operador do switcher controla as PTZ por ele.
- `cam-ptz`: ganha uma **entrada** rj45 de controle (id novo, sem mudar os ids atuais). Texto atualizado (controle por rede).
- Cabo de rede de controle é o rj45 normal. `rj45` continua sendo programa no motor (rede), o que não atrapalha:
  a câmera já está no ar por SDI/HDMI.

## Motor (motor-de-sinal)
Check `{ type: 'operated', min: N, noPtz?: bool }` (ou lido de `briefing.cameras`), conta "posições operadas":
- cada `camera-operator` ativo na bancada vale 1;
- se `noPtz` não for true: cada `camera-ptz` ativa **controlada** vale 1. Controlada = existe um `ptz-controller` ativo
  ligado à câmera por caminho de cabos rj45 (direto ou passando por switch de rede ativo). PTZ sem controle não vale.
- passa se posições operadas ≥ N. `detail` n/N. `findProblem`: falta cinegrafista/controle → `missing` (role
  `camera-operator`, ou `ptz-controller` se houver PTZ na bancada); PTZ sem controle → `signal` apontando a PTZ.
- Mensagens novas do motor entram nos moldes `eng.*` (pt/en/es).

## Fases
- F1: "3 câmeras, 1 móvel (segue o palestrante e pega a plateia nas perguntas)": `moving: 1`. Referência continua
  com câmeras comuns + 1 cinegrafista (ou a mais barata das duas soluções, desde que cumpra). Rebalancear verba.
- Revisar F2–F7 com o mesmo critério (quantas posições móveis cada roteiro pede; `noPtz` só quando o cliente pedir).
- Teste: F1 sem cinegrafista e sem PTZ falha; F1 com 3 PTZ + controle passa; com `noPtz`, PTZ não conta.
- Textos novos em pt/en/es.

## Resultado (interface-e-arte), depois
- Aviso "item que nenhum requisito usa" no resultado, para ensinar a enxugar (ex. cinegrafista a mais).
