# Catálogo, taxonomia e Equipe — estado da homologação

## O que mudou

O catálogo deixou de ser uma lista plana de seis categorias. A fonte de verdade da organização agora é
`src/data/taxonomy.js`, com 12 departamentos, categorias e subcategorias. Cada item de `equipment.js`
recebe, no carregamento, os campos:

- `department`
- `category`
- `subcategory`
- `kind` (`equipment`, `professional`, `support`, `consumable`, `fixed`)
- `tier` (`Básico`, `Intermediário`, `Profissional`, `Avançado`, `Broadcast`, `Infraestrutura`)
- `rank` (1–5; 0 para infraestrutura fixa)
- `capacity`
- `tags`

O campo legado `cat` foi preservado para saves, enciclopédia e testes antigos. Nenhum ID, porta, preço,
role ou requisito de fase foi renomeado.

## Departamentos

1. Vídeo e Broadcast
2. Áudio e Sonorização
3. Comunicação e Controle
4. Informática
5. Rede e Transmissão
6. Projeção e Exibição
7. Iluminação
8. Energia
9. Suportes e Movimentação
10. Estrutura e Logística
11. Cabos e Conectores
12. Equipe profissional

Departamentos sem itens implementados não aparecem na interface do jogo. O portal mostra a árvore completa
e o inventário real.

## Interface

- O catálogo tem duas abas: **Equipamentos** e **Equipe**.
- Profissionais não aparecem misturados aos equipamentos físicos.
- Os itens são agrupados por departamento e categoria, com nível e capacidade.
- O catálogo é **contextual** no primeiro dia (A1–A8) e nas fases guiadas (B1–B2): mostra apenas os
  equipamentos que aparecem na referência ou na alternativa da fase. Sandbox, Academia, SOS e fases de
  produção continuam com o catálogo completo.
- A busca continua global dentro da aba ativa.

## Variantes funcionais adicionadas nesta etapa

- Mesa de corte 16× SDI.
- Placa de captura PCIe 8× HDMI.
- Distribuidor HDMI 1 → 8.
- Mesa digital 48 canais.
- Switch de rede 16 portas.
- Nobreak 1 kVA (valida o caminho elétrico; autonomia de bateria ainda não é simulada).
- Projetor portátil.
- Painel LED modular.
- Rack 12U e case para rack.
- Gerador portátil, distribuidor SDI 1 → 8, captura PCIe 8× SDI, switch de rede 24 portas.
- Slider, grua, suporte de monitor, truss, tela de projeção e processadora LED.
- Dez funções profissionais novas na aba Equipe.

Total atual: **122 itens**, sendo **117 selecionáveis**, **5 fixos do local** e **17 profissionais**.
Isso está longe da meta de biblioteca de ~400 itens; a taxonomia e o inventário estão prontos para crescer.

## Equipe profissional

A aba Equipe agora cobre 17 funções, incluindo assistente, montador, cinegrafista, operador PTZ, operador de corte,
replay, GC, VT, streaming, técnicos de áudio, vídeo, iluminação, rede e broadcast, produtor, diretor e coordenador.
Nenhum profissional aparece misturado aos equipamentos físicos.

## O que ainda falta para a biblioteca completa

- Novas famílias que exigem motor: intercom, tally, fibra, NDI, Dante, PoE, DMX, genlock e timecode.
- Assets específicos para variantes e profissionais (hoje alguns usam ícone de traço).
- Revisão visual dos assets existentes apontados na auditoria.
- Catálogo progressivo por cargo (hoje o recorte é por fase; o Sandbox mantém tudo).
- Meta de ~400 itens, com capacidades reais e sem variantes cosméticas.

## Testes

- `tests/catalog.test.mjs`: taxonomia válida, capacidade real das variantes, IDs e referências.
- `tests/e2e/qa_catalogo.py`: abas, departamentos, busca, Equipe separada, catálogo contextual e mobile.
- `tests/e2e/qa_portal.py`: inventário, filtros por departamento/tipo e resumo.

## Regra para novos itens

Um item novo só entra se tiver consequência técnica: porta, capacidade, custo, aplicação ou operação
diferente. Não criar variantes apenas cosméticas. Se a capacidade não for validada pelo motor, o texto
deve dizer o que é e o que não é simulado.
