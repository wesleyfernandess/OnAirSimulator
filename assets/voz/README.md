# Voz do diretor

Falas do diretor do simulador de corte, uma por arquivo, em `assets/voz/<idioma>/<fala>.mp3` (`pt`, `en`, `es`).

| Arquivo | Fala (pt) |
|---|---|
| `stand` | Atenção, estúdio. Vamos ao ar. |
| `fadeup` | Abre o fade. |
| `prep1`…`prep5` | Prepara a 1…5, \<nome da câmera\>. |
| `cut` | Corta! |
| `mix` | Mixa. |
| `gcon` / `gcoff` | Entra GC. / Tira GC. |
| `fault1`…`fault4` | A 1…4 perdeu o foco! Sai dela! |
| `back1`…`back4` | Câmera 1…4 liberada. |
| `ftb` | Fade to black. Valeu, pessoal! |

Se um arquivo não carregar, o simulador usa a voz do navegador para aquela fala.

## Origem
Geradas com [ElevenLabs](https://elevenlabs.io) (modelo eleven_v4), uma gravação contínua por idioma, cortada nas pausas:
- pt: voz "Evian – Confident & Clear"
- en: voz "Ashton – Confident, Clear, Calm"
- es: voz "Victor México"

Geradas no plano gratuito: uso não comercial, com crédito ao ElevenLabs. Para uso comercial, gere de novo com um plano pago.
