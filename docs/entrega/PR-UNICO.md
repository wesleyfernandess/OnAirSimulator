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
- **253 itens novos** em três módulos, além das 17 funções profissionais.
- **26 tipos de porta**, com programa, controle, fibra, NDI, Dante, PoE, phantom, controle PTZ, DMX, tally, intercom, genlock e timecode separados.
- Enciclopédia com departamento, categoria, subcategoria, nível e capacidade.
- Capacidades anunciadas são validadas por portas reais.

### 4. Modos

- Academia: **20 exercícios**.
- SOS: **20 chamados** reproduzíveis.
- Sandbox, Enciclopédia, dificuldades e portal preservados/atualizados.

### 5. Issues oficiais e operação

- **12 issues auditadas** com matriz e aba no portal; nenhuma atribuída, encerrada ou mesclada.
- **Validadas:** #12 cronômetro, #20 erros explicados/dicas e #26 auditoria do lote 1.
- **Parciais com código real:** #2/#23 zonas/Organizar/snap/filtros, #5 Operação com fontes da bancada, #10 infraestrutura PT/EN/ES + seletor, #16 fechamento financeiro, #17 eventos, #22 PTZ AC/PoE/NDI/controle, #28 P10/phantom/amplificação/IFB/intercom/tally.
- **Limitações mantidas:** dobras de cabo, relógio visual, loja visual, tradução integral, ensaio temporizado, GC/replay/áudio na operação, canal de stagebox e academia/fase PTZ.
- Operação: `operacao/` lê a bancada, mostra somente fontes montadas, CUT/preview/program e comandos do rundown; 19/19 no QA.

### 6. Fundação online (Supabase)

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
| Certificações | 10 |
| Testes Node | 348/348 |
| QA navegador | 381/381 |

As metas de 60 fases e 420 itens foram atingidas e cobertas por testes de integridade, referências, alternativas e QA de navegador.

## Testes

- `npm test`: 348/348.
- QAs de navegador: carreira 36/36, operador 18/18, catálogo 22/22, campanha2 19/19, campanha3 18/18, jogo 18/18, portal 27/27, enciclopédia 28/28, academia 14/14, sandbox 12/12, SOS 14/14, esportes 8/8, certificações 7/7, inspector 20/20, recordes 24/24, monitoração 3/3, corte 6/6, bancada 36/36, operação 19/19, cronômetro/idioma 10/10, financeiro 8/8, online visitante 14/14.
- Supabase local: RLS_OK com dois usuários/anon; OTP por código no Mailpit; `submit-run` validou a referência (3 estrelas) e rejeitou a bancada adulterada.
- QA estático da documentação online: 100/100 (não substitui teste com Supabase real).
- Resoluções 1440×900 e 390×844; sem erros de console.

## O que NÃO está incluído

- Avaliações de capítulo, GC/replay/áudio/PTZ dentro da Operação e ensaio temporizado.
- Inspector frontal/traseiro, planta 2D, imprevistos operacionais e ciclo completo.
- Tradução integral de 420 itens/60 fases, loja visual, dobras de cabo e relógio visual do dia.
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
