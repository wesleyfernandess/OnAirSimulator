# Ícones de equipamentos

Ícones ilustrados (estilo escuro com detalhe laranja), um arquivo por equipamento: **WebP 256×256, fundo transparente, sem texto e sem marca**.

```
assets/icons/<categoria>/<nome>.webp
```

Categorias: `video`, `tv`, `audio`, `sem-fio`, `hdmi`, `iluminacao`. A lista completa fica em [`index.json`](index.json).

## Como usar no catálogo
Em `src/data/equipment.js`, coloque o caminho sem a extensão no campo `img`:

```js
{ id: 'cam-fixa', ..., icon: 'camera', img: 'video/camcorder', ... }
```

Sem `img`, o jogo usa o ícone de traço de `src/ui/icons.js` (`icon`).

## Origem
Recortados das folhas de ícones criadas pelo Eddy Sangalli. As marcas foram apagadas (o "α" da câmera mirrorless e o logo da stage box digital).

## Faltando no estilo ilustrado
Ainda usam o ícone de traço: **computador torre, notebook, roteador, régua de energia, tomada, pilhas AA, operador e internet do local**.

## Regras para ícones novos
- Mesmo estilo das folhas atuais (vista 3/4, corpo escuro, detalhes laranja).
- Fundo transparente, sem texto, sem logo ou nome de marca.
- O nome do equipamento vem do código (o jogo vai ser trilíngue), nunca da imagem.
- Nome do arquivo em português, minúsculo e com hífen: `receptor-sem-fio-2ch.webp`.
