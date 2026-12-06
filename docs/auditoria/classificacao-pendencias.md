# Classificação correta das pendências

Data: 05/12/2026. Esta tabela corrige a afirmação anterior de que "a maior parte depende de autorização externa". Publicar é diferente de homologar localmente.

| Pendência | Classe | Por que não depende (ou depende) de autorização | Status local |
|---|---|---|---|
| Merge na `main` | Aprovação do Wesley | Wesley revisa e integra por PRs menores | Não feito; PR #30 aberto |
| Publicação em onairsimulator.com | Aprovação do Wesley | Deploy é decisão dele | Não feito |
| Home redesign | Executável imediatamente | É código/CSS na branch de homologação | Em execução (Agente 1) |
| Modo demo `?demo=production` | Executável imediatamente | Pode ser rota local sem login nem recompensa | A integrar |
| Design system | Executável imediatamente | Tokens CSS já iniciados; falta consolidar componentes | Parcial (`tokens.css`) |
| Sports Engine local | Executável em ambiente local | Worktree `onair-simulacao-replay` já existe; composição reversível não é merge | Em execução (Agente 3) |
| Replay com imagens | Executável em ambiente local | Renderizador do PR #33 pode ser copiado para árvore auxiliar | Em execução (Agente 3) |
| Partida substituta | Executável após integração local | Só some quando a partida real estiver disponível na homologação | A integrar |
| Crosspoint efetivo | Executável imediatamente | Lógica pura do motor, testável sem externo | Em execução (Agente 2) |
| Redundância funcional | Executável imediatamente | Estado de link é simulação local | Em execução (Agente 2) |
| Distância/formatos/áudio/energia/protocolos | Executável imediatamente | Perfis didáticos, sem hardware | Em execução (Agente 2) |
| Migration 0006 em banco | Executável em ambiente local | Docker + Supabase CLI disponíveis | Em execução (Agente 4) |
| RLS/RPC/concorrência | Executável em ambiente local | Banco local; não precisa de projeto hospedado | Em execução (Agente 4) |
| CSP compatível com Pages | Executável imediatamente | `<meta http-equiv>` é local; só não equivale a header de servidor | Em execução (Agente 4) |
| Supply chain (Actions/CDN) | Executável imediatamente | Pin SHA/SRI é alteração de arquivo, não infraestrutura paga | Pendente |
| Internacionalização | Executável imediatamente | Aliases e dicionário podem ser preparados sem decidir nome comercial | Adaptador + 11 aliases entregues |
| Assets/capas | Executável imediatamente | Auditoria local já feita; produção de novas artes exige aprovação visual de estilo | Auditoria entregue; artes novas pendentes |
| Teste de 30 minutos | Executável em ambiente local | Tempo real no navegador local, sem autorização | Em execução (Agente 5) |
| Core Web Vitals | Executável imediatamente | Lighthouse/Playwright locais | Em execução (Agente 5) |
| Vazamentos | Executável imediatamente | Instrumentação local | Em execução (Agente 5) |
| Testes superficiais | Executável imediatamente | Substituir asserções de existência por comportamento | 2 arquivos corrigidos; demais pendentes |
| Gateway local | Executável imediatamente | Loopback, desligado por padrão, sem conexão pública | Pendente |
| Fontes de navegador reais | Executável em ambiente local | BroadcastChannel/storage entre abas locais | Pendente |
| Adaptadores vMix/OBS | Dependente de instalação técnica | Transporte contra servidor local é possível; "software real" exige vMix/OBS | Parcial: mocks |
| Supabase hospedado | Credenciais externas | Exige projeto autorizado e chaves | Bloqueado |
| SMTP público | Credenciais externas | Exige provedor e credenciais | Bloqueado |
| Playtest com pessoas | Avaliação humana | Agent não substitui usuário real | Bloqueado; roteiro pronto |
| Certificação reconhecida | Decisão comercial | Depende de avaliação externa/reconhecimento | Bloqueado |
| Pagamentos/planos | Decisão comercial | Wesley não decidiu monetização | Não implementado |

## Regra aplicada

Uma tarefa só é classificada como bloqueada quando existe **impedimento técnico reproduzido** ou necessidade real de credencial/aprovação. "Não pode ser publicada agora" não é bloqueio para desenvolvimento e homologação locais.

## Evidências já produzidas nesta rodada

- Folha de contato dos 420 itens e auditoria de reutilização de artes.
- Mapa de equivalência i18n (152 × 336 chaves, 15 equivalências).
- Aliases de i18n e compatibilidade de assinatura/storage.
- Testes funcionais substituindo asserções de existência em `planning` e `replay-host`.

## Atualização após execução das frentes

Concluídas localmente: home, demo, Sports Engine local, crosspoint, redundância, migration 0006, CSP parcial, 11 aliases i18n, auditoria visual e vazamento de `producao-jogavel`. Em aberto por técnica (não por autorização): CLS 0,6064, artes novas, gateway, transporte real contra servidor local, fontes de navegador automáticas, substituição integral de testes superficiais. Continuam dependentes de Wesley: merge, deploy, playtest humano; de credenciais: Supabase hospedado/SMTP.

## Reorganização (06/12)

Concluído localmente: inventário completo de navegação, cinco áreas, 18 launchers removidos do catálogo, ferramentas contextuais por etapa, home IA, fundação 3D WebGL2, estádio e estúdio de podcast. 907 testes (906 pass, 1 skip) e 1190 verificações. Os ambientes 3D são experimentais: não substituem a bancada 2D estável e não usam PBR/glTF real (decisão documentada em `avaliacao-3d.md`).
