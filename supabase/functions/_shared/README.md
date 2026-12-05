# Bundle do motor oficial (gerado)

Esta pasta é gerada por `node tools/homologacao/build-edge-engine.mjs`.
Não edite os arquivos à mão: rode o script e versione o resultado.

Arquivos:
- `manifest.json`: SHA-256 de cada arquivo de origem em `src/`.
- `index.js`: ponto único de entrada (catálogo, fases, soluções e motor).
- `verify.js`: verificação de submissão compartilhada por Deno e Node.
- `data/` e `engine/`: cópias byte a byte dos módulos puros do jogo.

Versão do bundle: 1.0.0
Hash do bundle: 66902f29510c739b2809dffbde097666afa513c58b98140ae2d311bd0a75d6fc
