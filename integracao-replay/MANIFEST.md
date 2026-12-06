# Composição local reversível — Sports Engine (PR #33)

Registro de proveniência da cópia local do motor esportivo da frente
`eddy/simulacao-replay`, lida **somente leitura** da árvore
`D:/DRIVE/IA/antigravity/OnAir/onair-simulacao-replay` no commit `debdcff`.

- **Origem:** `origin/eddy/simulacao-replay` — PR
  https://github.com/wesleyfernandess/OnAirSimulator/pull/33
- **Commit de origem:** `debdcff` (`feat(scope): oito fontes, audio sintetico e playlist completa`)
- **Base da frente:** `6051510` (`eddy/homologacao-expansao`)
- **Autoria:** Wesley Fernandes e colaboradores do OnAirSimulator.
- **Licença:** todos os direitos reservados (`LICENSE` do repositório). A cópia
  é para **homologação/exibição local**, sem publicação, redistribuição ou
  alteração da licença.
- **Destino:** `integracao-replay/src/` na branch `eddy/homologacao-expansao`
  (`b6eeaae`). Nenhum merge, checkout, commit ou push foi feito pela frente.

## Árvore copiada

A hierarquia relativa foi preservada (`core/`, `world/`, `cameras/`,
`recording/`, `replay/`, `events/`, `production/`, `audio/`, `training/`),
portanto **todos os imports relativos permaneceram idênticos aos da origem**.
Não houve alteração de lógica: cada arquivo recebeu apenas um cabeçalho de
proveniência (5 linhas de comentário).

| Arquivo | SHA-256 do blob `debdcff` | SHA-256 do arquivo local (com cabeçalho) |
| --- | --- | --- |
| `src/core/constants.js` | `bc3f481556d4ba3d952757d72dd627db5c6fa7dcc87717c87be7eef47c2c3901` | `102026aedaccfbffe683e4f727ce058da497e761c3cbe74557794380f164788a` |
| `src/core/rng.js` | `93bbf4ec9505c14a5da6ae60b578834d11eee5565478445968bba669338fbf98` | `570b7e4f7c7d8b0e551bdc2ee84bb70bb104214bd64c667708f0f030f587fb6b` |
| `src/world/match.js` | `77ace20705f294325cbff2a1895522f4e3a9586b81fb74616c1367dd8733ae65` | `1131f735fd4263093e5f9e7b7e3d5bf7def9ebea90d1f21fd868d4e4462a1701` |
| `src/cameras/cameras.js` | `e5b483a027f61dfcdc92b6e20ba8a6aa40b9503dee5e80996bd4ca5748a3fa8c` | `18a330ab6b05fc1499fa7f5b15d5d3eda74b5d1ee82af2d9401a40a744c42082` |
| `src/cameras/renderer.js` | `d4d16e6b03cf0454bdbe72723d379dbcac219cc13d2bbebf9658424a31a59d93` | `c9352e45616e93db6b261936b17c5a5be72a99850d098c41168c8e377ef35ec7` |
| `src/replay/replay-engine.js` | `846ee4da3565ca2589c69b5d787722e5db22441331c32ee73bfeeb4adbb19153` | `949646f2204f66afe73bb3ab2a9c7044098a23e088ddad34510f344f84484392` |
| `src/recording/ring-buffer.js` | `a3863c38668f4c3f72aa9f165fc9a0fd4472e2ad0c71a233457ab3b16c6e52e4` | `956848cdcc59eadf3960d26783a483f3ce6dc5349bf00ebb775e4cf158ed9f01` |
| `src/events/event-bus.js` | `82214b0a8e69c40b7ab8da6588b91023c355a60c53de4e4f76483ef00c9d7265` | `e5e7ded7664c0c9660544dd52c3d57057ec11d2f2b96a8607fa8a4674bf9cbed` |
| `src/production/switcher.js` | `076e5bd7d7372cd1e894da9f10a75d4e0508707148276850b96a82b6edda250f` | `b300480a8123054291a0e72a56416e077d620d0afe5170b693973aeddc7f1bd3` |
| `src/production/graphics.js` | `a91701d89757e23688d6a3d010a32f6e57f6b85718fb1a9e29efd30194be6a12` | `be335f64728c89fb2ad1d563f60521422e9fb59a8f491c1caf809c0d934ff677` |
| `src/production/audio.js` | `d9db2784f2b444029542e0a8655dd9de9806be7f868870ae7badb44ae1554f64` | `62b8f16743c831a2d740a7784626dd29b754eb71cf9059b9eb1efd11bd8ad93f` |
| `src/production/streaming.js` | `ad4c806a081aeda9bb058844efe804838d88976df35d61e097eee8d40c765cec` | `ddf0ba79adb8d787eba2107e4b0baf673bd43d91f92cb63eed8b7043ce06134c` |
| `src/audio/synth.js` | `fc998ba710fbd34da3fc40880d306d1afb738b853460dc042a1c6276ac4e5599` | `adabf504553fb1030f2024ca0be45352b2913e11dcea470913f69db8d86c8d3d` |
| `src/training/levels.js` | `5343139202e6e4f79a7a83ced01d2b1209a0fa80a6641cfb9c029f8356bec7e1` | `0941dcaf630b1dda9255a247e80175e9351532ee04e9a15bd3896e9e8d2f289c` |

## Reversibilidade

Para desfazer a composição local, remover **apenas** os arquivos deste
manifesto (mais os quatro arquivos de integração listados em
`docs/entrega/integracao-replay-local.md`). Nada fora dessa lista foi tocado;
`index.html`, `app.js`, `extras.js`, `supabase/` e o worktree da PR #33
permanecem intactos.
