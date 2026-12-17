# Decisões reservadas ao Wesley

Cada item: problema, estado atual, alternativas, recomendação, evidência. Nada aqui foi ativado silenciosamente.

## 1. NDI como fluxo de rede x cabo próprio
- **Problema:** o contrato `docs/contratos/rede-ndi-dante.md` diz que NDI/Dante não são cabos: o cabo é RJ45 e o switch repassa o fluxo. O jogo modela NDI como porta/cabo próprio ponto a ponto (câmera → decoder), sem switch.
- **Estado atual:** `src/data/ports.js:96-107` tem `ndi` como porta conectável e `:166` como cabo de programa; `src/data/campaign-catalog-c31.js:40` dá saída `ndi` à PTZ e `:46,51` entrada `ndi` aos decoders; `src/data/solutions-c31.js:60,94` liga direto; `src/data/campaign-c31.js:107` exige `via cable: 'ndi'`.
- **Alternativas:**
  A) Manter como está e reescrever o contrato para "NDI é cabo lógico próprio" (menos realismo, zero risco).
  B) Alinhar ao contrato: portas `rj45` com metadado de fluxo `ndi`, referência passando pelo switch e check por fluxo. Exige novo suporte do motor a fluxo (hoje `via` só olha o tipo do cabo) e quebra `tests/campaign-c31.test.mjs`, `motor-expansion`, `ports-power` e possivelmente `catalog`.
  C) Modelo intermediário: NDI continua tipo próprio, mas a C31 exige que o caminho passe pelo switch (um cabo rj45 do switch ao decoder), sem mudar o tipo.
- **Recomendação técnica:** B é o correto de longo prazo; C é a correção mínima para a C31 ensinar switch sem refatorar o motor. A escolha muda o escopo e os testes, então é do Wesley.
- **Evidência:** relatório do agente 05 com caminho:linha acima; `PHYSICAL_CABLES` já exclui `ndi` (`src/data/ports.js:170`).

## 2. Ativação de `requires`
- **Problema:** `requires` existe nos dados da campanha, mas nenhum código de produção o lê; o desbloqueio é só por `minLevel`.
- **Alternativas:** ativar em `unlocked()` com fallback para saves antigos; ou remover o campo e a promessa dos docs.
- **Risco:** bloqueio permanente, ciclo, fase já concluída sem o requisito, incompatibilidade com saves existentes.
- **Recomendação:** implementar isolado atrás de uma flag e só ativar após decisão.

## 3. B1/B2 na campanha
- **Problema:** a campanha tem 47 fases (16 F + 31 C); B1/B2 existem noutro PR de formação. O teste antigo esperava 49.
- **Decisão:** incorporar B1/B2 ao #88 ou manter separado.

## 4. Curva de níveis (C7-C9)
- **Problema:** C7 (10), C8 (12), C9 (14) desbloqueiam antes de C6 (15). Toda a sequência é monotônica fora isso.
- **Alternativas:** renumerar para 15-18 e ajustar C10, ou reordenar, ou aceitar como conteúdo lateral.
- **Recomendação:** renumerar com cuidado; muda o que o jogador desbloqueia.

## 5. Rebalanceamento de verbas
- C31: verba 7.000 com referência de 4.071 (42% de folga).
- C16, C15, F12, C18: margem de 3-4% no Profissional.
- **Decisão:** quanto de folga é intencional em cada trilha.

## 6. Redundância de internet na C30 — RESOLVIDO TECNICAMENTE (não é mais decisão)
- **Problema:** o briefing promete link redundante, mas a fase não cobrava isso.
- **Solução aplicada:** `modem-bonding` ganhou o papel `bonding`; a C30 ganhou o requisito `backup`
  (`reach bonding min 1`), que só passa se o sinal de programa chegar ao roteador de bonding por cabo.
  O motor `reach` para destinos `internet`/`bonding` deixou de seedar sinal da bancada: exige cabo de
  programa vindo de equipamento ativo. A C31 (backup com 2 destinos de internet) e a C10 (4G) usam a
  mesma regra. Regressões em `tests/regressao-campanha-motor.test.mjs`; 47/47 fases passam na matriz UI.
- **Observação:** o ponto de internet do local continua na bancada como referência didática; o caminho
  redundante real é o bonding. Se o Wesley quiser dois caminhos de rede distintos, isso é a decisão de
  modelagem do item 1 (NDI/rede).
