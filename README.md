<div align="center">

# OnAirSimulator

**Treine produção ao vivo jogando: monte sua produção, conecte equipamentos e cabos e vá ao ar.**

🇧🇷 Português · [🇺🇸 English](README.en.md) · [🇪🇸 Español](README.es.md)

[![Jogar agora](https://img.shields.io/badge/▶_jogar_agora-GitHub_Pages-ffb21e?style=for-the-badge)](https://onairsimulator.com/)
[![Todos os direitos reservados](https://img.shields.io/badge/©-todos_os_direitos_reservados-2fcf63?style=for-the-badge)](LICENSE)
[![Mande sua ideia](https://img.shields.io/badge/💡_mande_sua_ideia-issues-4aa3ff?style=for-the-badge)](https://github.com/wesleyfernandess/OnAirSimulator/issues/new/choose)

</div>

---

## ▶ Jogar

| Modo | Link |
|---|---|
| **Montagem da produção** | https://onairsimulator.com/ |
| **Simulador de corte** | https://onairsimulator.com/simulador-corte/ |

Roda no navegador, no computador ou no celular. Não precisa instalar nada nem criar conta. O progresso fica salvo no seu navegador.

---

## 🎬 O que é

O OnAirSimulator é um jogo gratuito e de código aberto para quem quer aprender a **lógica de uma produção ao vivo**: eventos, lives, cultos, palestras e transmissões.

Muita gente começa no audiovisual sem entender o caminho do sinal: qual cabo usar, onde ligar cada coisa, por que a câmera não aparece no corte ou por que o microfone não chega na transmissão. Aqui você aprende fazendo, sem risco de derrubar um evento de verdade.

O jogo funciona como aquele **jogo dos canos**: cada cabo é um cano e o sinal é a água. Ela precisa sair das câmeras e dos microfones e chegar até a internet.

---

## 🕹️ Como funciona

### 1. Montagem da produção
1. **Leia o briefing.** Você recebe o pedido de um cliente com o roteiro do evento: cartela de abertura, apresentador com microfone sem fio, vídeos, palestrante com slides, 3 câmeras, áudio ambiente. Também vêm as condições do local, como quantas tomadas e onde fica o ponto de internet.
2. **Escolha os equipamentos.** O catálogo tem equipamentos genéricos: câmeras, lentes, conversores, placas de captura, mesa de corte, computador, notebook, microfones, receptor, interface de áudio, roteador, régua de energia, tripés e até o operador.
3. **Ligue os cabos.** Arraste de uma porta até outra, ou toque numa porta e depois na outra. Só encaixa **saída em entrada do mesmo tipo**. Errou? O jogo explica por quê, por exemplo: *"HDMI não liga em SDI. Use um conversor HDMI → SDI."*
4. **Cuide do que faz tudo funcionar.** Sem tomada o equipamento não liga. Microfone sem fio precisa de pilha e de receptor. Câmera de lente cambiável precisa de lente.
5. **Teste a transmissão.** O sinal corre pelos cabos até a internet. Se todos os itens do checklist passarem, você está **no ar**. O jogo mostra quanto custou o seu setup e compara com um setup de referência.

**Cores dos cabos**

| Cor | Tipo | Para que serve |
|---|---|---|
| 🟡 | SDI | Vídeo profissional, cabos longos |
| 🔵 | HDMI | Vídeo de câmeras e notebooks, distâncias curtas |
| 🟣 | XLR | Microfones e áudio balanceado |
| ⚪ | USB | Interfaces e capturas no computador |
| 🟢 | Rede | Internet e transmissão |
| 🔴 | Energia | Tomadas e réguas |
| 🟠 | PCIe | Placa de captura dentro do computador |
| 🌸 | RF | Microfone sem fio ↔ receptor |

### 2. Simulador de corte
Você é o operador do switcher. O diretor chama os comandos por voz: *"Prepara a 2… Corta!"*, *"Mixa"*, *"Entra GC"*. No meio do programa uma câmera perde o foco e você precisa sair dela rápido. No fim, o jogo mostra seus acertos, erros e tempo de reação. A voz do diretor é gravada em português, inglês e espanhol.

| Tecla | Ação |
|---|---|
| `1`–`5` | Coloca a câmera no preview |
| `Shift` + `1`–`5` | Corte direto no program |
| `Espaço` | CUT |
| `Enter` | AUTO (mix) |
| `G` | Entra/tira GC |
| `F` | Fade to black |

Funciona com **Stream Deck**: configure cada botão com a ação *Hotkey* apontando para essas teclas.

---

## 🌐 Idiomas

O jogo está em **português, inglês e espanhol**. Troque no seletor 🌐 no topo da tela; a escolha fica salva. No simulador de corte, o mesmo seletor troca a voz do diretor.

Outros idiomas (italiano, japonês…) podem entrar aos poucos. Achou uma tradução estranha ou quer pedir um idioma novo? Abra uma issue com o modelo **🌐 Tradução** e, nos termos técnicos, diga como a área chama no seu país.

## 💡 Mande sua ideia

O jogo cresce com a experiência de quem vive produção ao vivo. Você joga, e se tiver uma ideia, sugestão ou achar um problema, é só mandar. **Não precisa programar.**

Abra em **[Issues → New issue](https://github.com/wesleyfernandess/OnAirSimulator/issues/new/choose)** e escolha um modelo:

- 🎛️ **Novo equipamento:** um equipamento genérico (sem marca), com entradas, saídas, diária aproximada e o que ele ensina.
- 🎬 **Ideia de fase:** um evento que você já fez (podcast, culto, show, formatura…) com roteiro, local e o que precisa ir ao ar.
- 💡 **Sugestão:** qualquer ideia para deixar o jogo melhor ou mais divertido.
- 🐞 **Bug:** o que você fez, o que esperava e o que aconteceu. Um print ajuda muito.

Viu uma ideia de outra pessoa que você curtiu? Vote com 👍 e comente. As mais votadas entram primeiro no jogo.

Precisa de uma conta gratuita no GitHub para abrir uma issue. Mais detalhes no **[CONTRIBUTING.md](CONTRIBUTING.md)**.

---

## 🗺️ Roadmap

- [x] **v0.1:** Fase 1 "Fórum com palestra", montagem livre, custo do setup, simulador de corte
- [ ] **v0.2:** mais fases (podcast, culto, show), dicas progressivas, feedback dos jogadores
- [ ] **v0.3:** orçamento: pontos viram dinheiro da produtora, cada evento com verba, equipe paga, estrelas por eficiência, login e ranking
- [ ] **v0.4:** realismo: comprimento de cabo, phantom power, redundância (nobreak, internet de backup), falhas surpresa
- [ ] **v0.5:** integração: o que você montou vira as fontes do simulador de corte

---

## 📄 Licença

© Wesley Fernandes. Todos os direitos reservados ([LICENSE](LICENSE)). O código está aberto para consulta, mas a única versão oficial é a do link acima. Para usar o jogo em cursos ou treinamentos, fale com o autor. Equipamentos e preços do jogo são genéricos e fictícios. A voz do diretor e alguns ícones foram gerados com [ElevenLabs](https://elevenlabs.io).

Criado por [Wesley Fernandes](https://github.com/wesleyfernandess), com ideias da comunidade de produção ao vivo.
