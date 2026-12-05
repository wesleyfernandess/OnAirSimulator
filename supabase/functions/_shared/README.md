# Bundle do motor oficial (gerado)

Esta pasta é gerada por `node tools/homologacao/build-edge-engine.mjs`.
Não edite os arquivos à mão: rode o script e versione o resultado.

Arquivos:
- `manifest.json`: SHA-256 de cada arquivo de origem em `src/`.
- `index.js`: ponto único de entrada (catálogo, fases, soluções e motor).
- `verify.js`: verificação de submissão compartilhada por Deno e Node.
- `data/` e `engine/`: cópias byte a byte dos módulos puros do jogo.

Versão do bundle: 1.0.0
Hash do bundle: ef09b2e0d8ba97bf3af071b55477b1de8cceed64ba881baf1fa56211fe7a5491
