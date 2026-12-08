# Validação do Sports Engine / Instant Replay (#59)

Árvore testada: `80c8bfb` (branch `eddy/pr-sports-replay`). Extração limpa do PR #33, sem estádio 3D, sem Three.js/WebGL, sem Supabase.

## Evidências executadas

- `node --test tests/sports-engine.test.mjs`: **14/14** determinismo, RNG, eventos, partida, buffer, câmeras, playlist e replay A/B.
- `qa_replay.py`: **4/4** (estrutura, ausência de imports proibidos, núcleo sem relógio/`Math.random`, suíte Node).
- Partida com semente 42 executada por 3000 ticks em duas instâncias: snapshots finais idênticos — **determinismo confirmado**.
- Buffer circular com `seconds:60, tickRate:30`: após 3000 pushes, `count=1800=capacity`, `oldestTick=1201`, `newestTick=3000`, 1.058.400 bytes alocados — **memória limitada e continuidade temporal preservada**.

## Funcionalidades preservadas do #33

Motor determinístico, câmeras virtuais 2D independentes, buffer de snapshots, IN/OUT fixado, jog/shuttle, slow motion, players A/B, playlist e retorno ao vivo. RenderizadorCanvas 2D plano.

## Recursos ausentes / limitações documentadas

- Sem estádio 3D e sem visuais 2.5D do PR #33 (decisão explícita).
- Playlist volátil em memória; ainda não persistida em save.
- Futebol 11×11 simplificado: sem impedimento, cartões, pênaltis ou faltas efetivas (`STATE_CODES` reserva `foul`).
- Painel usa `requestAnimationFrame` próprio: integrar com eventual loop da main para evitar dois relógios de simulação.
- Fontes esportivas ainda não alimentam efetivamente as estações operacionais; **não declarar integração operacional completa**.
- Sem validação de mobile além da ausência de dependências de renderização 3D.
