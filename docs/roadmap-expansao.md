# Roadmap da expansão (pós-lote 1)

Este roadmap organiza o caminho até **137 equipamentos** e **30 fases** sem transformar o primeiro PR num monólito. Cada lote é um PR independente, revisado pelo Wesley, com `npm test` e QA de navegador.

## Estado após o lote 1 (PR #27)

- 82 equipamentos cadastrados (77 selecionáveis).
- 10 fases completas.
- 191 ícones reutilizados; nenhum asset novo.
- **95 testes Node + 14 verificações de navegador**.
- Busca no catálogo.
- Dificuldades, capas, enciclopédia, novos assets e multiplayer ainda não implementados.

## Distribuição dos lotes

| Lote | Tema | Equipamentos novos | Fases novas |
|---|---|---:|---:|
| 1 | Catálogo base + fases 5–10 (PR #27) | 45 | 6 |
| 2 | Áudio profissional, comunicação e retorno | 15 | 5 |
| 3 | Broadcast, SDI e esportes | 15 | 5 |
| 4 | Energia, projeção, LED e iluminação | 15 | 5 |
| 5 | Televisão e grandes produções | 10 | 5 |
| **Total** | — | **100** | **26** |
| **Consolidado** | — | **137** | **30** |

As quantidades são metas de conteúdo, não obrigação de inflar. Item que o motor não consegue representar sem ensinar errado fica fora do catálogo ou entra como abstração didática explicitamente documentada.

> As metas por lote são **teto, não cota**. Se o lote 2 entregar 4–6 itens sem extensões, os lotes 3–5 ou uma extensão aprovada pelo Wesley precisam compensar para chegar a 137. O total realista sem extensões é menor.

## Lote 2 — Áudio, comunicação e retorno (15 candidatos, 5 fases)

**Meta de 15 candidatos; a triagem independente mostra 4–6 implementáveis sem mudar o motor.** Mesa 48 e amp de fones 8 foram cortados por duplicação; IFB reusa a cadeia do in-ear. O restante exige decisão do Wesley sobre P10, alto-falante, snake digital ou canal de controle. Não será inflado com itens decorativos.

### Fases

1. Entrevista de estúdio.
2. Podcast com quatro participantes.
3. Leilão ao vivo.
4. Congresso com múltiplos retornos.
5. Cerimônia de casamento.

Cada fase precisa de um conceito próprio: entrevista (lapela + IFB), podcast (4 microfones + 4 retornos + gravação), leilão (sem fio + PA + GC), congresso (stagebox + múltiplos retornos) e casamento (sem fio + ambiente + gravação).

### Triagem técnica dos candidatos

**Implementável sem mudar o motor (áudio de programa):**

- Splitter de microfone (1 XLR → 2 XLR).
- Distribuidor de áudio (1 XLR → 4 XLR).
- Stagebox analógico (8 XLR → 8 XLR, abstração de snake).
- IFB (XLR → RF → receptor com fone, áudio de programa).
- Amplificador de fones 8 canais (XLR → 8 fones).
- Mesa digital de 48 canais (XLR/USB), se não duplicar a de 32.

**Depende de extensão localizada no motor (decisão do Wesley):**

- DI box ativa/passiva: precisa de porta de instrumento P10; modelar como XLR→XLR ensinaria errado.
- Amplificador de potência + caixa passiva: precisa de porta de alto-falante; XLR não representa potência.
- Stagebox digital: precisa de link digital/snake; RJ45 não é Dante.
- Sistema de retorno pessoal com mixagem individual: precisa de múltiplas auxiliares reais.

**Depende de decisão estrutural (não implementar sem alinhamento):**

- Central de intercom, beltpack e headset de comunicação: são canal de controle/comunicação, não programa.
- Tally: é sinal de controle, não vídeo.
- Tradução simultânea: exige canais e roteamento que o motor não modela.

### Assets

Inventário inicial: a maioria dos candidatos já tem ícone em `assets/icons/audio`, `sem-fio` e `tv` (DI box, distribuidor, stagebox, amplificador, caixa passiva, in-ear, intercom, beltpack, headset, tally, talkback). Lacunas prováveis: splitter de microfone dedicado, IFB e variantes ativa/passiva de DI. Não gerar asset antes de o equipamento ser aprovado tecnicamente.

### Critério de aceite do lote 2

- Nenhum sinal de comunicação ou controle trafegando como áudio de programa.
- Toda fase com referência, 3 estrelas, verba e `findProblem` nulo.
- Alternativas válidas testadas.
- Nenhum ID antigo alterado.
- Se o motor precisar de P10/alto-falante/controle, o contrato vem antes da implementação e o Wesley aprova.

## Lote 3 — Broadcast, SDI e esportes (15 equipamentos, 5 fases)

- Distribuidores/matrizes SDI, conversores de fibra, CCU, câmeras de estúdio, switchers broadcast, unidades móveis, encoders/decoders profissionais.
- Fases: vôlei, basquete, futebol regional, kart e unidade móvel de TV.
- Dependência: comprimento de cabo e redundância continuam fora do motor; as fases não podem exigir o que não é validável.
- Critério: 4 câmeras longe por SDI, áudio de PA, monitoração e encoder separado; alternativas HDMI + conversor documentadas.

## Lote 4 — Energia, projeção, LED e iluminação (15 equipamentos, 5 fases)

- Nobreak, gerador, distribuição de energia, projetores, telas, painéis LED, processadoras, DMX e acessórios de iluminação.
- Fases: formatura, espetáculo escolar, festival musical, programa de auditório e premiação de fim de ano.
- Dependência: DMX e LED não são tipos de sinal do motor. Ou entram como `count`/role didático, ou o lote espera uma extensão do motor. Não criar portas fictícias.
- Critério: nenhuma fase exige iluminação funcional se o motor só valida presença/alimentação.

## Lote 5 — TV, replay e grandes produções (10 equipamentos, 5 fases)

- Replay avançado, GC, playout, automação, apuração, reportagem externa e grande final.
- Fases: apuração eleitoral, reportagem externa, telejornal avançado, futebol profissional e grande final esportiva.
- Dependência: replay/GC continuam como abstração de caminho + role; não prometer slow motion ou composição.
- Critério: encoder separado, retorno de programa, 4+ fontes e equipe.

## Lote 6 — Experiência, carreira e dificuldades

- Filtros por conexão/categoria, capítulos, capas ilustradas, enciclopédia, busca com atalhos, acessibilidade.
- Dificuldades fácil/normal/profissional com modificadores de verba, requisitos e dicas.
- Balanceamento de XP/dinheiro e prevenção de farming.
- i18n: IDs independentes de idioma; textos novos preparados para pt/en/es.
- Dependência: alinhar com as issues #2 (visual da bancada) e #23 (organização da fiação) antes de mexer em `app.js`/`index.html` de novo.

## Lote 7 — Assets e identidade visual

- Inventariar os 191 ícones e as lacunas reais.
- Novos ícones WebP 256×256, fundo transparente, sem marca/texto, no padrão atual.
- Capas 16:9 por cenário, consistentes com a identidade escura + laranja.
- Não substituir a biblioteca atual em massa; substituir só o que estiver inadequado.

## Lote 8 — Preparação para multiplayer

- Não implementar backend agora.
- Garantir IDs estáveis, estado serializável, motor puro e separação entre dados e UI.
- Definir contrato futuro de sala/sessão, autoridade do servidor e sincronização de bancada.
- Só iniciar quando o jogo single-player estiver estável e o Wesley aprovar a direção.

## Metas

| Métrica | Hoje | Meta |
|---|---|---|
| Equipamentos cadastrados | 82 | 137 |
| Fases | 10 | 30 |
| Dificuldades | 1 | 3 |
| Assets novos | 0 | conforme lacunas |
| Cobertura de testes | 95 Node + 14 browser | manter 100% verde a cada lote |

## Portões de qualidade (todo lote)

- `npm test` verde.
- QA Playwright em desktop e 390 px.
- Nenhum ID antigo alterado.
- Nenhuma dependência nova sem justificativa.
- Referência de cada fase passa com 3 estrelas e dentro da verba.
- Testes negativos para conexões erradas e caminhos indevidos.
- Documentação e checkpoint atualizados.
- PR pequeno, revisado pelo Wesley; sem merge pelo colaborador.
- Planejamento de lote não conta como funcionalidade implementada.
