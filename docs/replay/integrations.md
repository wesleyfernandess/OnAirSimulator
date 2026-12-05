# Integrações — contrato e estado real

## Modo virtual (implementado)

Toda a produção acontece no navegador: partida → quatro câmeras → replay A/B → preview/program. É o único modo homologado nesta frente.

## Produção integrada no navegador (implementada)

A página `producao.html` demonstra a cadeia completa sobre a mesma partida: `Match → câmeras → switcher (9 fontes) → GC/áudio → programa → encoder simulado → destino simulado`. Inclui CUT/MIX/DSK/FTB, placar manual ou automático, faders com medidores, injeção de falhas (perda de frames, encoder, internet, fonte) e recuperação. **Nenhum destino real é contactado**: o “streaming” é uma simulação de estado, não uma transmissão.

## Adaptadores MOCK implementados

`integracoes.html` homologa uma camada comum de 15 ações (`CameraSelect`, `MarkIn`, `MarkOut`, `ReplayPlay`, `ReplayStop`, `ReplayLive`, `ReplaySpeed`, `Jog`, `Shuttle`, `PlayerA`, `PlayerB`, `Cut`, `Mix`, `GraphicsShow`, `GraphicsHide`) e adaptadores `VmixMock` / `ObsMock`.

Regras verificadas por teste: adaptadores começam **desconectados**; comandos antes da conexão falham; apenas comandos documentados são aceitos; autorização explícita pode restringir comandos; logs redacionam `password`, `token`, `secret` e `key`. Nenhum socket é aberto: o destino é apenas um rótulo (`vmix://mock-local`, `obs://mock-local`).

**Isso não é homologação de vMix ou OBS reais.** É apenas a camada de comandos e estados, pronta para um adaptador real autorizado no futuro.

## Modo conectado (contrato futuro, não implementado)

O simulador poderá fornecer uma sessão com fontes nomeadas, sem iniciar uma partida por página:

```
/feeds/cam-1  /feeds/cam-2  /feeds/cam-3  /feeds/cam-4
/feeds/replay-a  /feeds/replay-b  /feeds/program  /feeds/graphics
```

Contrato mínimo de sessão (proposto): `sessionId`, `seed`, `tick`, `clockMs`, `sources[]`, `activeSource`, `events[]`.

| Plataforma | Integração prevista | Estado nesta entrega |
| --- | --- | --- |
| vMix | HTTP/TCP API, inputs, preview/program, replay | **Mock implementado e testado**; API real não homologada. |
| OBS Studio | OBS WebSocket (cenas, transições, replay buffer) | **Mock implementado e testado**; API real não homologada. |
| CasparCG | AMCP playback e templates | **Não implementada**. |
| FlowCG | Eventos esportivos genéricos | **Não implementada**; nenhum código/credencial copiado. |
| Stream Deck / MIDI | Ações comuns (`CameraSelect`, `MarkIn`, `MarkOut`, `ReplayPlay`, ...) | Camada comum de 15 ações implementada e testada; hardware/perfil de dispositivo pendente. |
| NDI / SRT / RTMP | Gateway local auxiliar | **Não implementado**; navegador sozinho não fornece NDI nativo. |
| Supabase | Progresso, resultados, sementes | **Não implementado** nesta frente; reutilizar a camada do agente principal quando integrada. |

## Segurança (aplicável quando implementado)

- Integrações desativadas por padrão e conexão explícita.
- Identificação do destino e autorização de comandos.
- Nenhuma credencial no código; segredos apenas por variáveis de ambiente/vault.
- Logs sem segredos, sem descoberta invasiva de rede e sem transmissão pública automática.
- Separar comandos de treinamento de comandos capazes de iniciar/interromper transmissão real.

## Regra de honestidade

Nenhuma plataforma externa pode ser declarada homologada com base em mock. Quando um adaptador real for testado, atualizar esta tabela com comando, data, versão do software e evidência.
