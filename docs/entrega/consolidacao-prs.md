# Consolidação e reorganização dos PRs abertos

Estado verificado em 08/12: **51 PRs abertos** no GitHub (`gh pr list --state open --limit 200`), checkpoint `f72b8c9`, árvore combinada `4993543`, 507/507 Node. Contagens antigas baseadas no limite padrão de 30 resultados do CLI não foram usadas.

Regra adotada: **um PR = uma funcionalidade ou conjunto coerente de funcionalidades relacionadas**. A granularidade dos commits permanece fina e a autoria é preservada; o que se reduz é a quantidade de contribuições que o Wesley precisa revisar.

## Campanha — prioridade máxima

| PR original | Funcionalidade | Ação | PR consolidado |
|---|---|---|---|
| #65, #72, #73 | F8–F16 | consolidar | PR único de campanha |
| #75, #76 | C1–C6 | consolidar | PR único de campanha |
| #78–#86 | C7–C31 | consolidar | PR único de campanha |

**Destino:** `eddy/pr-campaign-integrated` (em preparação pelo agente A). Deve entregar F8–F16 + C1–C31 registradas, visíveis, selecionáveis, jogáveis e concluíveis — não apenas módulos importáveis. Dependências: catálogo (#58/#62/#63) e motor (#41/#67). Os PRs originais não serão fechados sem autorização; passarão a referenciar o substituto.

## Catálogo

| PR original | Ação recomendada |
|---|---|
| #58, #62, #63 | consolidar em **um** PR de catálogo complementar (421 entradas exclusivas) |
| #69 | manter independente — contrato de slots, não é conteúdo de catálogo |

Preservar IDs, portas, ícones, i18n e compatibilidade com #50. Nenhum equipamento já incorporado deve reaparecer.

## Bancada e organização

| PR original | Ação recomendada |
|---|---|
| #45, #51, #52 | consolidar em **um** PR de organização espacial (seleção, guias, snap, alinhamento, grade/linha/coluna) |
| #53 | manter independente — grupos recolhíveis têm estado e undo/redo próprios |
| #50 | manter independente — slots são contrato estrutural |
| #39, #42, #43, #46, #47, #48 | manter independentes — funcionalidades distintas (zoom, a11y, inspector, cabos, diagnóstico, sandbox) |

## Formação e carreira

| PR original | Ação recomendada |
|---|---|
| #54, #55 | manter independentes — Academia e SOS são experiências separadas |
| #56 | manter — hub único; base de integração |
| #57, #60, #64 | manter independentes — tutorial, slides/quizzes e B1–B2 |
| #61, #68 | avaliar consolidação em "progressão e carreira" quando a integração jogável estiver pronta |

Não criar PR gigantesco de formação.

## Motor, segurança e dados

| PR original | Ação recomendada |
|---|---|
| #41, #67 | candidato a consolidação em "motor técnico: energia/PoE/rede" |
| #70, #74 | candidato a consolidação em "segurança de entradas e integridade de dados" |
| #66 | manter — contrato de sessão operacional |

Alterações em `graph.js`, `ports.js` e `app.js` continuam coordenadas centralmente.

## Operação e replay

| PR original | Ação recomendada |
|---|---|
| #59 | manter — Sports Engine 2D e Replay |
| #71, #77 | avaliar consolidação com #59 em "operação esportiva integrada" |
| #87 | fundir com a frente de planejamento da quinta onda (um PR funcional com interface) |

Nenhum contrato isolado deve ser apresentado como estação concluída.

## Produtora e fundação online

- Produtora: um PR por grande sistema (patrimônio/loja, contratos/agenda, equipe/logística, financeiro/manutenção) + um PR de interface integrada.
- Fundação online: Draft único e independente, offline-first, sem hospedagem, SMTP ou credenciais.

## Execução

1. Agente A consolida campanha e publica SHA testado.
2. Orquestrador atualiza #30 por áreas, marca PRs substituídos e registra checkpoint.
3. Consolidações seguintes conforme as entregas da quinta onda chegarem.
4. Nenhum PR antigo é fechado sem autorização; apenas referenciado como substituído.
