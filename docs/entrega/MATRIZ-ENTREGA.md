# Matriz de entrega — o que está pronto, o que é fundação e o que falta

Atualizado em 2026-12-05. Esta matriz evita confundir implementação, fundação técnica e intenção futura.

| Frente | Estado real | Evidência |
|---|---|---|
| Carreira inicial A1–A8 | Implementado e jogável | `src/data/intro.js`, `qa_carreira_inicial.py` |
| Instrutor contextual e erro de treinamento | Implementado | `src/ui/app.js`, `qa_carreira_inicial.py` |
| Promoção para Operador de montagem | Implementado por competência (A1–A8) | `src/data/career.js`, `tests/career.test.mjs` |
| B1 gravação local | Implementado e jogável | `src/data/operator.js`, `qa_operador.py` |
| B2 reunião híbrida | Implementado e jogável | `src/data/operator.js`, `qa_operador.py` |
| Campanha F1–F20 | Implementado e jogável | `src/data/briefings.js` |
| Campanha C1–C6 | Implementado e jogável | `src/data/campaign2.js`, `qa_campaign2.py` |
| Campanha C7–C12 | Implementado e jogável | `src/data/campaign3.js`, `qa_campaign3.py` |
| Catálogo de 420 itens | Implementado (167 + 253 em três lotes) | `src/data/equipment.js`, `equipment-extra-a/b/c.js` |
| Taxonomia 12 departamentos | Implementado | `src/data/taxonomy.js` |
| Aba Equipe | Implementado | `src/ui/app.js`, `qa_catalogo.py` |
| Catálogo contextual | Implementado em A1–A8/B1–B2 | `src/ui/app.js`, `qa_catalogo.py` |
| Variantes funcionais | Implementado (20 novas na primeira rodada; +30 em integração) | `src/data/equipment.js`, `tests/catalog.test.mjs` |
| Academia 21 exercícios | Implementado | `src/data/academy.js`, `qa_academy.py` |
| SOS 20 chamados | Implementado | `src/data/sos.js`, `qa_sos.py` |
| Sandbox | Implementado | `qa_sandbox.py` |
| Enciclopédia | Implementado | `qa_encyclopedia.py` |
| Dificuldade progressiva | Implementado | `src/data/briefings.js`, `qa_carreira_inicial.py` |
| Certificações internas | Implementado nesta rodada | `src/data/certifications.js`, `qa_certifications.py` |
| Inspector de equipamento | Implementado e testado | `src/ui/inspector.js`, `qa_inspector.py` |
| Recordes/estatísticas | Implementado e testado | `src/ui/records.js`, `qa_records.py` |
| Fundação online local | Implementado como fundação | `supabase/`, `src/services/`, `docs/online/`, `qa_online.py` |
| Supabase hospedado/OTP/SMTP | Bloqueado por projeto externo | `docs/online/qa-plan.md` |
| Sync real entre dois navegadores | Não validado | `docs/online/qa-plan.md` |
| Ranking seguro no servidor | Não validado | `supabase/functions/submit-run/` |
| Inspector frontal/traseiro completo | Em integração | `src/ui/inspector.js` |
| Planta física 2D | Não implementado | backlog P2-009 |
| Ensaio/imprevistos operacionais | Não implementado | backlog P2-009 |
| Integração montagem × operação | Bloqueada por contrato | P4-001 |
| Editor de fases | Não implementado | backlog |
| Patrimônio/contratos/turmas/multiplayer | Não implementado | backlog |
| 61 fases | Implementado | `homologacao/checkpoint.json`, testes |
| 420 itens | Implementado | `homologacao/checkpoint.json`, `catalog-expansion.test.mjs` |
| Vídeos/capas | Não produzidos | backlog |

## Regra de leitura

- **Implementado:** existe código, teste e QA real.
- **Fundação:** existe código/schema/UI, mas depende de configuração externa e não foi validado de ponta a ponta.
- **Bloqueado:** depende de decisão, contrato ou conta externa.
- **Não implementado:** ainda não existe; está no backlog.

Não transformar “fundação” em “pronto” sem evidência de execução real.
