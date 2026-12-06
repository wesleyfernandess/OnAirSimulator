# Superprompt de referência — Laboratório 3D do OnAirSimulator

Uso: copiar este texto para outra ferramenta de IA/codificação. Não é uma missão de entrega ao Wesley; é desenvolvimento experimental separado.

---

# ONAIRSIMULATOR — LABORATÓRIO 3D EXPERIMENTAL (MISSÃO DE EVOLUÇÃO VISUAL)

## Objetivo

Evoluir a representação tridimensional do OnAirSimulator até atingir qualidade visual e interação suficientes para avaliação futura. Esta missão é **experimental e separada** das contribuições enviadas ao Wesley. O objetivo não é publicar 3D agora, nem substituir a bancada 2D estável, mas provar que montagem física, sinal lógico e operação audiovisual podem coexistir em um mesmo estado canônico.

## Estado atual do laboratório

- Repositório local: `D:\DRIVE\IA\antigravity\OnAir\OnAirSimulator`
- Branch de laboratório: `eddy/homologacao-expansao`
- HEAD com todo o trabalho 3D: `cc6ffe5`
- Tag de preservação (já publicada): `preservacao-laboratorio-3d-cc6ffe5`
- Worktree de replay preservado: `D:\DRIVE\IA\antigravity\OnAir\onair-simulacao-replay` @ `debdcff` (PR #33)

Arquivos experimentais já existentes:
- `src/data/scene-state.js` — estado canônico compartilhado 2D/3D (pose, energia, portas, comprimento, custo didático, serialização).
- `src/ui/scene3d.js` — renderer WebGL2 puro com 4 vistas, seleção, órbita, perfis e fallback 2D.
- `src/data/studio-layout.js` + `src/ui/studio3d.js` / `.css` — estúdio de podcast com 25 posicionamentos em metros, portas reais, energia, conexões, inspeção e sync 2D.
- `src/data/sports-3d-adapter.js` + `src/ui/stadium3d.js` / `.css` — estádio 3D sobre o Sports Engine, 8 câmeras, replay por reconstrução de estado, GC e fallback 2D.
- `integracao-replay/` — 14 módulos copiados do PR #33 com proveniência e hashes em `MANIFEST.md`.
- `src/data/sports-engine-bridge.js` — contrato `/2` com partida determinística.

Decisão tecnológica anterior, documentada em `docs/auditoria/avaliacao-3d.md`: **WebGL2 puro, zero dependências**. Three.js (~2,03 MiB de core) e Babylon.js (~74,4 MB) foram medidos e rejeitados por conflito com GitHub Pages sem build e CSP `script-src 'self'`. Revisar essa decisão somente com nova prova de conceito e medição.

Limitações conhecidas: sem PBR real, glTF, KTX2, Draco ou WebGPU; personagens são primitivas animadas por tick; iluminação aproximada; ~20 FPS no estúdio e 38–42 FPS no estádio em Chromium headless com renderizador de software.

## Regras absolutas

1. Não alterar `main`, PRs do Wesley, PR #30, PR #33 nem branches de integração.
2. Não fazer merge, force push, deploy, publicar site ou criar infraestrutura paga.
3. Não incluir nada deste laboratório em PRs destinados ao Wesley nesta rodada.
4. Manter no máximo dois diretórios/worktrees ativos.
5. Não apagar nem reverter a tag de preservação; todo experimento novo deve ser commitado em branch separada dentro do laboratório.
6. Preservar saves, motor lógico e o renderizador 2D como fallback funcional.
7. Nenhuma credencial, segredo ou asset de licença desconhecida.

## Missão

### 1. Revisão visual e tecnológica

- Compare a renderização atual com referências de direção visual (PC Building Simulator 2, Satisfactory, produção virtual, visualização industrial). Não copie assets proprietary.
- Decida se mantém WebGL2 puro ou adota biblioteca. Se adotar, vendore o módulo localmente (sem CDN, CSP intacta), registre licença, meça download, FPS, memória e compatibilidade.
- Documente a decisão com números reais. Não troque de motor apenas por preferência estética.

### 2. Contrato de cena único

- `scene-state.js` continua sendo a autoridade de posição, energia, portas e comprimento.
- Bancada 2D e cena 3D devem compartilhar o mesmo `uid` de equipamento e o mesmo `portId`.
- Mover câmera no 3D altera comprimento/custo no 2D; desligar no 2D apaga emissão no 3D; o motor (`graph.js`) continua decidindo sinal.
- Nenhuma lista de equipamentos paralela.

### 3. Estúdio de podcast de referência

Elevar o estúdio existente a um ambiente realmente convincente:
- sala com tratamento acústico, mesa, cadeiras, microfones com braço, câmeras em tripé, iluminação key/fill, monitor, switcher, mesa de áudio, computador, rack, régua e cabos;
- geometria composta (corpo, lente, base, botões, conectores), não caixas genéricas;
- materiais com rough/metal/plástico/vidro, sombras de contato, iluminação coerente;
- seleção por clique e lista; posicionamento e rotação; inspeção frente/trás; portas com ID; conexão origem→destino; energia; sinal; monitor exibindo fonte;
- vistas isométrica, superior, perspectiva e inspeção; `prefers-reduced-motion`;
- save/load via estado canônico; fallback 2D se WebGL falhar.

Critério: cada interação muda estado verificável. "Cena carregou" não é sucesso.

### 4. Estádio e Sports Engine visual

- Usar o bridge `/2` existente; não reimplementar motor, gols, placar ou eventos.
- Jogadores com proporção humana e animação por tick; bola sincronizada; 8 câmeras independentes sobre o mesmo mundo.
- Replay com IN/OUT, velocidade, troca de ângulo preservando tick/bola/placar, e retorno ao vivo sem interromper a partida.
- Multiview com resolução adaptativa: programa > preview > tiles.
- GC, tally, áudio e streaming simulados derivados da sessão real.
- Fallback para o renderizador 2D original.

### 5. Ambientes futuros (arquitetura, não quantidade)

Preparar componentes reutilizáveis para auditório, unidade móvel, show, congresso etc. Não desenvolver todos. Dois ambientes excelentes valem mais que dez medianos.

### 6. Performance e acessibilidade

- Orçamento inicial: 60 FPS desktop adequado, 30 FPS em hardware limitado, qualidade adaptativa em mobile.
- Medir draw calls, triângulos, texturas, FPS, frame time, memória e tempo de carga em máquina identificada.
- Usar instancing, LOD, frustum culling, reutilização de geometria/material, pool de objetos.
- Teclado, seleção por lista, feedback textual, alternativa ao arraste, redução de movimento, contraste e estados não cromáticos. 3D não pode ser barreira pedagógica.

### 7. Segurança e assets

- Validar tamanho/complexidade de modelos e texturas importadas; nunca executar código de cena; bloquear `javascript:` e URLs externas arbitrárias.
- Manifesto de assets com ID canônico, origem, licença, dimensões, pivô, orientação, materiais e LOD.
- Nenhum asset de terceiros sem licença verificada; preferir produção original.

## Evidências obrigatórias

- Screenshots reais do renderizador, desktop e 390 px.
- Vídeo curto (quando possível) mostrando: montagem física → conexão → sinal → câmera → corte → replay → falha → recuperação.
- Relatório de performance com números medidos, não estimados.
- Diff revisado confirmando que nada de 3D entrou em PRs de homologação.

## Critérios de aceite do próximo marco

1. Um ambiente 3D completo e coerente, com equipamentos reconhecíveis.
2. Navegação, seleção, posicionamento, rotação e inspeção funcionando.
3. Portas e conexões com IDs reais, refletidas na bancada 2D.
4. Energia e sinal sincronizados com o motor lógico.
5. Distância/cabo/custo recalculados ao mover equipamento.
6. Monitor exibindo a fonte correspondente.
7. Save/reload preservando pose e conexões.
8. Sports Engine 3D com mesma partida em múltiplas câmeras e replay determinístico.
9. Fallback 2D funcional.
10. Performance medida e documentada.
11. Nenhuma alteração na main, PRs Wesley ou site oficial.

## Tom da entrega

Não declare "3D pronto" enquanto a qualidade visual não impressionar. Mantenha o rótulo **experimental**. Entregue limitações honestas: geometria, animação, iluminação, FPS e ausência de PBR/glTF. Wesley decide quando incorporar; esta missão apenas prepara uma proposta visualmente convincente e tecnicamente consistente.
