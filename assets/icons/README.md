# Ícones de equipamentos

Ícones ilustrados (estilo escuro com detalhe laranja), um arquivo por equipamento: **WebP 256×256, fundo transparente, sem texto e sem marca**.

```
assets/icons/<categoria>/<nome>.webp
```

Categorias: `video`, `tv`, `audio`, `sem-fio`, `hdmi`, `iluminacao`, `computadores`, `rede`, `energia`, `equipe`. A lista completa fica em [`index.json`](index.json).

## Como usar no catálogo
Em `src/data/equipment.js`, coloque o caminho sem a extensão no campo `img`:

```js
{ id: 'cam-fixa', ..., icon: 'camera', img: 'video/camcorder', ... }
```

Sem `img`, o jogo usa o ícone de traço de `src/ui/icons.js` (`icon`).

## Origem
- Folhas de ícones criadas pelo Eddy Sangalli (vídeo, TV, áudio, sem fio, HDMI, iluminação). As marcas foram apagadas (o "α" da câmera mirrorless e o logo da stage box digital).
- `computadores/`, `rede/`, `energia/` e `equipe/`: gerados com ElevenLabs (modelo gpt-image-2) usando ícones das folhas como referência de estilo. Gerados no plano gratuito: uso não comercial, com crédito ao ElevenLabs.

## Regras para ícones novos
- Mesmo estilo das folhas atuais (vista 3/4, corpo escuro, detalhes laranja).
- Fundo transparente, sem texto, sem logo ou nome de marca.
- O nome do equipamento vem do código (o jogo vai ser trilíngue), nunca da imagem.
- Nome do arquivo em português, minúsculo e com hífen: `receptor-sem-fio-2ch.webp`.
