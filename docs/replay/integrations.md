# Integrações — contrato e estado real

## Modo virtual (implementado)

Toda a produção acontece no navegador: partida → quatro câmeras → replay A/B → preview/program. É o único modo homologado nesta frente.

## Produção integrada no navegador (implementada)

A página `producao.html` demonstra a cadeia completa sobre a mesma partida: `Match → câmeras → switcher (9 fontes) → GC/áudio → programa → encoder simulado → destino simulado`. Inclui CUT/MIX/DSK/FTB, placar manual ou automático, faders com medidores, injeção de falhas (perda de frames, encoder, internet, fonte) e recuperação. **Nenhum destino real é contactado**: o “streaming” é uma simulação de estado, não uma transmissão.

## Modo conectado (contrato futuro, não implementado)

O simulador poderá fornecer uma sessão com fontes nomeadas, sem iniciar uma partida por página:

```
/feeds/cam-1  /feeds/cam-2  /feeds/cam-3  /feeds/cam-4
/feeds/replay-a  /feeds/replay-b  /feeds/program  /feeds/graphics
```

Contrato mínimo de sessão (proposto): `sessionId`, `seed`, `tick`, `clockMs`, `sources[]`, `activeSource`, `events[]`.

| Plataforma | Integração prevista | Estado nesta entrega |
| --- | --- | --- |
| vMix | HTTP/TCP API, inputs, preview/program, replay | **Não implementada**. Nenhum mock foi testado. |
| OBS Studio | OBS WebSocket (cenas, transições, replay buffer) | **Não implementada**. |
| CasparCG | AMCP playback e templates | **Não implementada**. |
| FlowCG | Eventos esportivos genéricos | **Não implementada**; nenhum código/credencial copiado. |
| Stream Deck / MIDI | Ações comuns (`CameraSelect`, `MarkIn`, `MarkOut`, `ReplayPlay`, ...) | Apenas teclado implementado; MIDI e Stream Deck pendentes. |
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
