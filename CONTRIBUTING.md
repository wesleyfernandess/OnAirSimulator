# Como contribuir com o OnAirSimulator

Valeu por querer ajudar! O jogo é feito por gente de produção ao vivo para gente de produção ao vivo.

## Sem programar
Abra uma issue usando um dos modelos:
- **Novo equipamento**: nome genérico (sem marca), entradas e saídas, diária aproximada e o que ele ensina.
- **Ideia de fase**: o briefing de um evento: roteiro, local, o que precisa ir ao ar e qual conceito novo a fase ensina.
- **Bug**: o que você fez, o que esperava e o que aconteceu (print ajuda muito).

## Programando
1. Faça um fork e crie uma branch: `git checkout -b fase-podcast`.
2. Rode `npm run dev` para jogar e `npm test` para os testes.
3. Mexa só no que a sua mudança precisa:
   - equipamentos e portas: `src/data/equipment.js`, `src/data/ports.js`
   - regras de conexão e sinal: `src/engine/graph.js` (com teste em `tests/`)
   - fases: `src/data/briefings.js` + solução de referência em `src/data/solutions.js`
   - interface: `index.html`, `src/ui/`
4. Abra o pull request explicando o que muda para quem joga.

## Combinados
- Equipamentos são **genéricos**: nada de marca ou modelo por enquanto.
- Toda fase nova vem com uma solução de referência e um teste provando que ela passa.
- Nunca mude o `id` de uma porta ou equipamento que já existe (quebra o progresso salvo dos jogadores).
- Textos em português, falando com quem está começando.
- HTML, CSS e JS puros: sem framework e sem build.
