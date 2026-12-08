# Fechamento de defeitos conhecidos

Correções aplicadas na árvore final, sem nova funcionalidade.

## Corrigidos

| Defeito | Correção | Evidência |
|---|---|---|
| `CameraSelect` criava `camera:cam-N` fora da bancada | Seleção só aceita câmera presente e disponível em `sources()`; `toStationCommand()` devolve `null` para fonte fantasma | teste de regressão em `tests/replay-station.test.mjs` |
| RJ45 desconectado não afetava `streamHealth` | Sessão guarda `bench`/`catalog`; health verifica cabo físico até `local-internet` e marca `rj45-disconnected` com `status: fail` | teste de desconexão em `tests/operation-session.test.mjs` |
| Microfone com fio desconectado continuava ativo | `audioSourcesFor` exige cabo e marca `reason: 'Microfone sem cabo'`; `micCount` cai para zero | teste de desconexão em `tests/operation-session.test.mjs` |
| Referências órfãs `f17/f18/f19/f20` em carreira/avaliações/certificações | Substituídas por fases existentes (`c25`, `c30`, `f6-futsal`, `c26`, `c31`), sem criar fase nova | `npm test` na branch de carreira |
| Supabase D11 | Migration 0007 concede `EXECUTE` de `is_valid_bench`/`is_valid_state`, eliminando falha `42501` em inserts legítimos | documentado em `fechamento-supabase.md` |

## Decisões documentadas (sem alteração arbitrária)

- **C10**: a homologação exige apenas `net4g` (`reach internet min 1`); **não** há requisito de redundância física. Não foi introduzido requisito novo — a limitação está registrada.
- **Produtora**: a homologação tem UI (`src/ui/production.js`), mas ela depende de módulos não incorporados ao #90 e cria launcher próprio. Mantida como contrato puro/Draft; nenhuma das nove etapas é apresentada como acessível ao jogador.
- **Supabase D12**: `register-game-version.mjs` gera hash de 64 caracteres incompatível com a coluna; o script não pertence ao #92. Registrado para decisão do Wesley, sem correção unilateral.
- **Cobertura de campanha**: 49 fases auditadas por motor; C1/C15/C31 com QA de interface. As demais permanecem classificadas como teste de motor, não interação real.
