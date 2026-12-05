# RELATÓRIO FINAL — Homologação OnAirSimulator

Data: 2026-12-05  
Branch: `eddy/homologacao-expansao`  
Baseline: `a1bfbaa` (branch do PR #27)  
Repositório: `D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator`

## 1. O que foi entregue

### Carreira inicial de verdade

- O jogo começa em **A1 · Conhecendo a bancada**, não no fórum.
- Oito etapas curtas: A1 câmera/monitor/energia, A2 ligar a câmera, A3 primeira imagem HDMI, A4 primeiro áudio, A5 conversores, A6 captura USB, A7 primeira transmissão e A8 avaliação prática.
- Instrutor contextual no checklist: mostra o próximo passo, destaca o equipamento no catálogo e explica o erro.
- Erros de treinamento não punem a carreira de forma permanente.
- A promoção para **Operador de montagem** acontece ao concluir A1–A8, por competência, não por XP.
- O tutorial antigo (`f0-tutorial`) foi preservado como A1; IDs e saves antigos continuam válidos.
- O fórum (F1) só abre depois da avaliação A8 e das produções B1–B2.

### Capítulo Operador de montagem

- **B1 · Gravando um podcast**: produção local sem internet; ensina distribuidor, monitor, gravador de vídeo e gravador de áudio.
- **B2 · Reunião híbrida**: câmera e microfone no computador, TV da sala, monitor do operador e transmissão.
- B1/B2 são fases guiadas, com dificuldade Fácil e instrutor.

### Campanha maior e mais bem organizada

- **36 fases jogáveis**: 8 do primeiro dia + 2 de operador + 20 de produção + 6 novas C1–C6.
- Novas fases: e-sports com game feed/POV, aula magna com telão, feira de negócios, show acústico, podcast ao vivo com plateia e treinamento corporativo com encoder separado.
- Próxima missão destacada na tela de fases.
- Dificuldade recomendada sobe com a campanha: treinamento travado, Fácil até nível 3, Normal até 16, Profissional a partir de 17.
- F1–F20 preservadas; IDs antigos intactos.

### Catálogo profissional

- Fonte única de taxonomia em `src/data/taxonomy.js`: **12 departamentos**, categorias e subcategorias.
- **122 itens**: 117 selecionáveis, 100 no catálogo de equipamentos, 17 profissionais e 5 fixos do local.
- Todos os itens recebem `department`, `category`, `subcategory`, `kind`, `tier`, `capacity`, `rank` e `tags`.
- Aba **Equipe** separada da bancada física.
- Catálogo **contextual** em A1–A8 e B1–B2: só mostra o que a fase pode usar. Sandbox, Academia, SOS e fases de produção mantêm o catálogo completo.
- 20 variantes funcionais novas (switcher SDI 16, captura 8× HDMI/SDI, distribuidores, mesa 48 canais, switch 24 portas, nobreak, gerador, projetor, painel LED, processadora, slider, grua, truss, rack, cases etc.).
- 10 funções profissionais novas na aba Equipe.
- A enciclopédia exibe departamento, categoria, subcategoria, nível e capacidade.

### Modos

- **Academia:** 20 exercícios (6 originais preservados + 14 novos).
- **SOS:** 20 chamados reproduzíveis, com categorias e correção validada.
- **Sandbox:** preservado, catálogo completo, sem carreira.
- **Enciclopédia:** integrada ao catálogo, com taxonomia e portas.
- **Dificuldades:** Fácil/Normal/Profissional, com recomendação por fase e travas no treinamento.

### Fundação online (Supabase)

- Migrations versionadas, RLS, view pública de ranking e esqueletos de Edge Functions.
- Serviços `client`, `auth`, `progress`, `storage`, `sync` e `rankings`, com fila/debounce, revisão otimista, migração explícita e fallback visitante.
- UI de conta/OTP (sem fingir login quando não configurado), aviso de visitante, status de sincronização e rankings com estado vazio.
- **Não há projeto Supabase hospedado, SMTP ou credenciais nesta entrega.** Login público, envio real de e-mail, sincronização entre dispositivos e ranking seguro não são declarados como validados.
- Detalhes em `docs/online/` e `supabase/`.

## 2. Números reais

| Item | Quantidade |
|---|---|
| Equipamentos/itens | **122** |
| Selecionáveis | **117** |
| Catálogo de equipamentos (sem equipe) | **100** |
| Profissionais | **17** |
| Departamentos | **12** |
| Fases jogáveis | **36** |
| Fases do primeiro dia | **8** |
| Fases de operador | **2** |
| Fases de produção | **26** |
| Exercícios da Academia | **20** |
| Chamados SOS | **20** |
| Ícones | **191** |
| Testes Node | **195/195** |
| Verificações de navegador | **224/224** |

A meta de ~60 fases e ~400 itens **não foi atingida**; o relatório não infla esses números. O backlog em `homologacao/backlog.json` contém as tarefas concretas para continuar.

## 3. Testes executados

| Teste | Resultado |
|---|---|
| `npm test` | **195/195** |
| QA carreira inicial (`qa_carreira_inicial.py`) | **36/36** |
| QA operador (`qa_operador.py`) | **18/18** |
| QA catálogo (`qa_catalogo.py`) | **22/22** |
| QA campanha C1–C6 (`qa_campaign2.py`) | **19/19** |
| QA jogo (`qa_lote1.py`) | **18/18** |
| QA portal (`qa_portal.py`) | **21/21** |
| QA enciclopédia (`qa_encyclopedia.py`) | **28/28** |
| QA Academia (`qa_academy.py`) | **14/14** |
| QA Sandbox (`qa_sandbox.py`) | **12/12** |
| QA SOS (`qa_sos.py`) | **14/14** |
| QA esportes (`qa_sports.py`) | **8/8** |
| QA online visitante (`qa_online.py`) | **14/14** |
| QA documentos online (`qa_online_docs.py`) | **100/100** (estático, sem Supabase real) |

Resoluções verificadas: 1440×900 e 390×844. Sem erros de console.

## 4. Evidências visuais

- Carreira inicial: `homologacao/evidencias/carreira-inicial-*.png`.
- Operador B1/B2: `homologacao/evidencias/operador-*.png`.
- Catálogo/taxonomia/Equipe: `homologacao/evidencias/catalogo-*.png`, `portal-inventario.png`.
- Campanha C1–C6: `homologacao/evidencias/campanha2-*.png`.
- Academia/SOS atualizados: `academia-*.png`, `sos-*.png`.
- Portal e mobile: `portal-*.png`.
- Esportes: `sports-*.png`.

## 5. O que ainda NÃO foi entregue

- Campanha de ~60 fases (existem 36).
- Biblioteca de ~400 itens (existem 122).
- Inspector frontal/traseiro, planta física 2D, ensaio, imprevistos operacionais e ciclo completo de produção.
- Integração real montagem × operação (corte, GC, replay, áudio, PTZ).
- Editor de fases, contratos dinâmicos, patrimônio, turmas e multiplayer.
- Supabase hospedado, OTP público com SMTP, sincronização real entre dois navegadores e rankings validados no servidor.
- Vídeos de demonstração e capas de fase.

## 6. Como abrir

```powershell
cd D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator
.\ABRIR-ONAIR-HOMOLOGACAO.bat
```

Ou:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\INICIAR-ONAIR-HOMOLOGACAO.ps1
```

Pacote local:

```text
release-homologacao/OnAirSimulator-Homologacao.zip
```

## 7. Estado dos PRs e da main

- PR #27: fechado como substituído pelo PR #30; sem merge.
- PR #29: fechado sem merge.
- **PR #30:** único PR aberto, consolidado contra a `main`, sem merge.
- Nenhuma alteração foi feita na `main` ou no site oficial.

## 8. Próximo passo

1. Revisar o jogo e o portal localmente.
2. Validar a fundação online em um projeto Supabase autorizado (local ou hospedado), com SMTP de teste.
3. Continuar o backlog: P2-004 (campanha ~60), P2-005 (biblioteca ~400), P2-006 (assets), P2-007 (motor), P2-009 (inspector/planta/operação) e ONLINE-005.
4. Apresentar o PR único ao Wesley somente depois da revisão do Eddy.

**Nenhum merge foi realizado. A `main` e o site oficial permanecem intactos.**
