# Roadmap da expansão (pós-lote 1)

Este roadmap organiza o caminho até ~137 equipamentos e ~30 fases sem transformar o primeiro PR num monólito. Cada lote é um PR independente, revisado pelo Wesley, com `npm test` e QA de navegador.

## Estado após o lote 1

- 82 equipamentos cadastrados (77 selecionáveis).
- 10 fases completas.
- 191 ícones reutilizados; nenhum asset novo.
- 91 testes Node + 13 verificações de navegador.
- Busca no catálogo.
- Dificuldades, capas, enciclopédia, novos assets e multiplayer ainda não implementados.

## Lotes propostos

### Lote 2 — Áudio, comunicação e retorno (15 equipamentos, 3 fases)

- Stageboxes, snakes, DI boxes, splitters de áudio, intercom com e sem fio, tally, IFB, sistemas in-ear, amplificadores e monitores.
- Fases: entrevista de estúdio, leilão ao vivo e congresso com tradução.
- Dependência: decidir se intercom/tally entram como `count` (equipamento de apoio) ou se o motor ganha um check de comunicação. Não fingir que o áudio de intercom é programa.
- Critério: toda fase com referência, 3 estrelas e verba; nenhum cabo de programa em porta de controle.

### Lote 3 — Broadcast, SDI e produção remota (20 equipamentos, 4 fases)

- Distribuidores/matrizes SDI, conversores de fibra, CCU, câmeras de estúdio, switchers broadcast, unidades móveis, encoders/decoders profissionais.
- Fases: vôlei, basquete, futebol regional e unidade móvel.
- Dependência: comprimento de cabo e redundância continuam fora do motor; as fases não podem exigir o que não é validável.
- Critério: 4 câmeras longe por SDI, áudio de PA, monitoração e encoder separado; alternativas HDMI + conversor documentadas.

### Lote 4 — Energia, projeção, LED e iluminação (15 equipamentos, 5 fases)

- Nobreak, gerador, distribuição de energia, projetores, telas, painéis LED, processadoras, DMX e acessórios de iluminação.
- Fases: formatura, casamento, festival, espetáculo escolar e programa de auditório.
- Dependência: DMX e LED não são tipos de sinal do motor. Ou entram como `count`/role didático, ou o lote espera uma extensão do motor. Não criar portas fictícias.
- Critério: nenhuma fase exige iluminação funcional se o motor só valida presença/alimentação.

### Lote 5 — TV, replay e grandes produções (10 equipamentos, 5 fases)

- Replay avançado, GC, playout, automação, apuração, reportagem externa e grande final.
- Fases: apuração eleitoral, reportagem externa, programa de auditório, telejornal avançado e grande final esportiva.
- Dependência: replay/GC continuam como abstração de caminho + role; não prometer slow motion ou composição.
- Critério: encoder separado, retorno de programa, 4+ fontes e equipe.

### Lote 6 — Experiência, carreira e dificuldades

- Filtros por conexão/categoria, capítulos, capas ilustradas, enciclopédia, busca com atalhos, acessibilidade.
- Dificuldades fácil/normal/profissional com modificadores de verba, requisitos e dicas.
- Balanceamento de XP/dinheiro e prevenção de farming.
- i18n: IDs independentes de idioma; textos novos preparados para pt/en/es.
- Dependência: alinhar com as issues #2 (visual da bancada) e #23 (organização da fiação) antes de mexer em `app.js`/`index.html` de novo.

### Lote 7 — Assets e identidade visual

- Inventariar os 191 ícones e as lacunas reais.
- Novos ícones WebP 256×256, fundo transparente, sem marca/texto, no padrão atual.
- Capas 16:9 por cenário, consistentes com a identidade escura + laranja.
- Não substituir a biblioteca atual em massa; substituir só o que estiver inadequado.

### Lote 8 — Preparação para multiplayer

- Não implementar backend agora.
- Garantir IDs estáveis, estado serializável, motor puro e separação entre dados e UI.
- Definir contrato futuro de sala/sessão, autoridade do servidor e sincronização de bancada.
- Só iniciar quando o jogo single-player estiver estável e o Wesley aprovar a direção.

## Metas

| Métrica | Hoje | Meta |
|---|---|---|
| Equipamentos cadastrados | 82 | ~137 |
| Fases | 10 | ~30 |
| Dificuldades | 1 | 3 |
| Assets novos | 0 | conforme lacunas |
| Cobertura de testes | 91 Node + 13 browser | manter 100% verde a cada lote |

## Portões de qualidade (todo lote)

- `npm test` verde.
- QA Playwright em desktop e 390 px.
- Nenhum ID antigo alterado.
- Nenhuma dependência nova sem justificativa.
- Referência de cada fase passa com 3 estrelas e dentro da verba.
- Testes negativos para conexões erradas e caminhos indevidos.
- Documentação e checkpoint atualizados.
- PR pequeno, revisado pelo Wesley; sem merge pelo colaborador.
