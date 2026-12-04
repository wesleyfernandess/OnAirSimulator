# OnAirSimulator

Game web para treinar produção ao vivo. Você recebe o briefing de um evento, monta a régie com equipamentos genéricos, liga os cabos certos nas portas certas e testa se o sinal chega no ar. Depois vai ao ar e corta seguindo os comandos do diretor.

- **Montagem** (`index.html`): briefing, catálogo de equipamentos, ligação de cabos (SDI, HDMI, XLR, USB, rede, energia), teste de transmissão e custo do setup.
- **Simulador de corte** (`simulador-corte/`): o diretor chama os comandos ("prepara a 2", "corta!"), câmeras perdem o foco e o jogo mede o seu tempo de reação.

Feito para quem está começando e ainda não tem a lógica do processo: onde liga o quê, qual cabo, por que o sinal não chega.

## Rodar local
```
npm run dev      # http://localhost:8080
npm test         # testes do motor
```
Precisa só de Python 3 (servidor local) e Node 18+ (testes). Sem dependências e sem build.

## Publicar no GitHub Pages
Settings → Pages → Deploy from a branch → `main` / raiz. O jogo fica em `https://<usuario>.github.io/OnAirSimulator/`.

## Como contribuir
Sugestões são muito bem-vindas, mesmo de quem não programa. Veja o [CONTRIBUTING.md](CONTRIBUTING.md). Os jeitos mais rápidos:
- **Sugerir equipamento**: abra uma issue "Novo equipamento".
- **Sugerir fase**: abra uma issue "Ideia de fase" com o briefing de um evento real (pode mudar os nomes).
- **Achou um erro**: abra uma issue "Bug".

## Desenvolvimento com Claude Code
O `CLAUDE.md` explica a arquitetura e o roadmap. Os agentes ficam em `.claude/agents/`: catálogo de equipamentos, motor de sinal, fases e briefings, interface e arte, e QA. Exemplo de pedido: *"Implementa a issue #12. Orquestre com os agentes e peça ao qa-playtest para jogar no final."*

## Licença
MIT. Preços e equipamentos do jogo são genéricos e fictícios.
