# PR único — homologação consolidada do OnAirSimulator

## Resumo

Este PR consolida a homologação da branch `eddy/homologacao-expansao` em uma única entrega para revisão do Wesley. Ele substitui a apresentação fragmentada dos PRs #27 e #29, sem merge e sem alterar a `main` ou o site oficial.

## O que mudou

### 1. Carreira inicial e tutorial

- O primeiro contato agora é **A1 · Conhecendo a bancada**, não o fórum.
- A1–A8 ensinam câmera, energia, HDMI, áudio, conversores, captura, transmissão e avaliação prática.
- Instrutor contextual no checklist, com próximo passo, destaque no catálogo e feedback de erro.
- Promoção para **Operador de montagem** por competência ao concluir A1–A8.
- B1 (gravação local sem internet) e B2 (reunião híbrida) fazem a ponte para as produções.
- F1 só libera depois de B2.
- IDs antigos e saves preservados; `f0-tutorial` continua válido como A1.
- Dificuldade recomendada sobe com a campanha; treinamento fica travado.
- **10 certificações internas** por competência, com progresso e badge na carreira.
- Inspector técnico com portas, estado, conexões e ficha do modelo; painel de recordes com estrelas, fases, lucro, nível e certificações.

### 2. Campanha

- **60 fases jogáveis**: 8 A + 2 B + 20 F + 30 C (C1–C30).
- C1–C6: e-sports, aula magna, feira, show acústico, podcast com plateia e treinamento com encoder.
- C7-C12: telejornal com GC, festival com LED, unidade móvel, externa 4G, formatura com telão e podcast com IFB.
- C13-C30: documentário, cozinha, arena, congresso, casamento, comédia, telemedicina, aula remota, leilão, desfile, feira, Natal, campeonato, festival de inverno, ópera, eleição, formatura militar e final esportiva.
- **Operador de corte por competência:** além das fases, exige 80% de acertos em 8+ comandos no simulador de corte.
- Referência, alternativa, 3 estrelas, verba e `findProblem` nulo em todas.
- Próxima missão destacada na tela de fases.
- **Inspector técnico** e **painel de recordes** integrados.

### 3. Catálogo e Equipe

- Taxonomia em 12 departamentos, com categorias e subcategorias (`src/data/taxonomy.js`).
- **420 itens**: 415 selecionáveis, 398 no catálogo de equipamentos, 17 profissionais e 5 fixos.
- Aba **Equipe** separada dos equipamentos físicos.
- Catálogo **contextual** em A1–A8/B1–B2; completo em produção, Sandbox, Academia e SOS.
- 75 itens novos desde o catálogo original de 92 (45 nesta rodada) e 10 funções profissionais novas.
- **24 tipos de porta**, com programa, controle, fibra, NDI, Dante, PoE, DMX, tally, intercom, genlock e timecode separados.
- Enciclopédia com departamento, categoria, subcategoria, nível e capacidade.
- Capacidades anunciadas são validadas por portas reais.

### 4. Modos

- Academia: **20 exercícios**.
- SOS: **20 chamados** reproduzíveis.
- Sandbox, Enciclopédia, dificuldades e portal preservados/atualizados.

### 5. Fundação online (Supabase)

- Migrations/RLS, bundle do motor e `submit-run` validados no Supabase local; serviços, fallback visitante, UI e documentação.
- RLS testada com dois usuários/anon; OTP por código testado no Mailpit; `submit-run` aceita a referência e rejeita a bancada adulterada.
- **Não há projeto Supabase hospedado nem SMTP público neste PR.** XP/dinheiro/ranking oficiais e sync entre dispositivos seguem pendentes.

## Números reais

| Item | Quantidade |
|---|---|
| Itens | 420 |
| Selecionáveis | 162 |
| Catálogo de equipamentos | 398 |
| Profissionais | 17 |
| Departamentos | 12 |
| Fases | 60 |
| Academia | 20 |
| SOS | 20 |
| Certificações | 9 |
| Testes Node | 246/246 |
| QA navegador | 304/304 |

As metas de 60 fases e 420 itens foram atingidas e cobertas por testes de integridade, referências, alternativas e QA de navegador.

## Testes

- `npm test`: 246/246.
- QAs de navegador: carreira 36/36, operador 18/18, catálogo 22/22, campanha2 19/19, campanha3 18/18, jogo 18/18, portal 23/23, enciclopédia 28/28, academia 14/14, sandbox 12/12, SOS 14/14, esportes 8/8, certificações 7/7, inspector 20/20, recordes 24/24, monitoração 3/3, corte 6/6, online visitante 14/14.
- Supabase local: RLS_OK com dois usuários/anon; OTP por código no Mailpit; `submit-run` validou a referência (3 estrelas) e rejeitou a bancada adulterada.
- QA estático da documentação online: 100/100 (não substitui teste com Supabase real).
- Resoluções 1440×900 e 390×844; sem erros de console.

## O que NÃO está incluído

- Avaliações de capítulo e operação integrada (corte/GC/replay/áudio/PTZ na mesma sessão).
- Operação integrada de corte/GC/replay/áudio/PTZ na mesma sessão e avaliações de capítulo.
- Inspector frontal/traseiro, planta 2D, ensaio, imprevistos operacionais e ciclo completo.
- Integração real montagem × operação (corte, GC, replay, áudio, PTZ).
- Editor de fases, contratos dinâmicos, patrimônio, turmas e multiplayer.
- Supabase hospedado, OTP público, SMTP, sync real e ranking validado no servidor.
- Vídeos e capas de fase.

## Como revisar

1. Abra o jogo e jogue A1–A8; confira o instrutor, o erro e a promoção.
2. Jogue B1 (local) e B2 (híbrida).
3. Abra a tela de fases e confira as 60 fases, capítulos e próxima missão.
4. Abra o catálogo, alterne Equipamentos/Equipe e veja o catálogo contextual em A1.
5. Abra Academia (20), SOS (20), Sandbox e Enciclopédia.
6. Abra o portal em `homologacao/index.html` e confira inventário, fases, testes e limites.
7. Leia `RELATORIO-FINAL.md` e `docs/online/` para o que é local e o que depende de configuração externa.

## Relação com PRs anteriores

- PR #27: **fechado** como substituído por este PR #30, sem merge. O histórico e os commits foram preservados.
- PR #29: **fechado** sem merge. O conteúdo foi incorporado e evoluído aqui.
- PR #30: único PR aberto desta entrega consolidada.

Não fazer merge. A aprovação final é do Wesley.

## Pacote local

O ZIP de homologação é gerado localmente em `release-homologacao/OnAirSimulator-Homologacao.zip`
(15,9 MB, 425 entradas) e não é versionado. Ele inclui jogo, portal, docs, testes, migrations,
Edge Functions, serviços e relatório; não inclui credenciais, `server.port`, logs ou estado local do Supabase.
