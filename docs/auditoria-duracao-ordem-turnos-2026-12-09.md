# Auditoria de duração por ordem de turno — 2026-12-09

## Falha identificada

O motor tratava várias durações de 1 turno como se ambas as equipes agissem na mesma ordem relativa. Como a equipe 0 age primeiro, uma proteção ou condição aplicada pela equipe 1 era registrada com expiração no round corrente. Ao iniciar o round seguinte, o estado era removido antes de a equipe 0 agir.

O problema atingia tanto estados aplicados ao próprio usuário/aliado quanto estados aplicados ao inimigo. A lógica anterior cobria apenas parte dos efeitos direcionados à equipe 0.

## Correção

Foi centralizada a regra em `effectUntil(state, sourceSide, targetUnit, turns)`:

- Efeitos aplicados pela equipe 0 contam a janela a partir do round atual, pois a equipe 1 ainda agirá nesse round.
- Efeitos aplicados pela equipe 1 recebem o deslocamento de um round, pois a equipe 0 já agiu quando a equipe 1 aplica o efeito.
- O ajuste independe de o alvo ser aliado ou inimigo.

A regra agora é usada nos estados temporários de imunidade a efeitos, invulnerabilidade, stun, redução de dano, defesa destrutível, marcas, stacks reativos, supressão, dano contínuo/reativo, dano preparado, imunidade a dano/morte, desbloqueios e estados de habilidade com pré-requisitos. O agendamento de dano atrasado e as substituições baseadas em turno próprio continuam usando seus próprios contadores, pois representam eventos diferentes.

## Testes de regressão

Foram adicionados cenários que reproduzem a ordem real da partida:

1. Imunidade a efeitos aplicada pela equipe 1 continua ativa contra a próxima ação da equipe 0, mas não bloqueia dano.
2. Invulnerabilidade ofensiva aplicada pela equipe 1 ao próprio usuário bloqueia a próxima ofensiva.
3. Redução de dano aplicada pela equipe 1 continua ativa contra o próximo ataque.
4. Marca de 1 turno aplicada pela equipe 1 permanece até a próxima ação da equipe 0.
5. Estado de habilidade que habilita um pré-requisito permanece disponível no próximo turno próprio da equipe 1.
6. Stun e marca de um turno aplicados pela equipe 1 permanecem ativos durante a próxima ação da equipe 0.
7. Defesa destrutível e redução plana de dano aplicadas pela equipe 1 protegem contra o ataque seguinte da equipe 0.

Os testes anteriores de counters reativos continuam cobrindo armadilhas ofensivas e proteção de aliados aplicadas pelo segundo jogador.

## Validação automatizada

- `testar-simulador` passou com os novos cenários.
- Auditoria autônoma: 14/14 verificações aprovadas no commit `13e15eb3` para os cenários de imunidade, invulnerabilidade, redução de dano e marca.
- Os cinco cenários de regressão, incluindo o estado de habilidade com pré-requisito, passaram em `testar-simulador` no commit `da0e63be`.
- Auditoria autônoma: **14/14 verificações aprovadas** no commit `1dab6fca`, incluindo os cenários adicionais de stun, marca, defesa destrutível e redução de dano.
- Coleta oficial: aprovada para o mesmo commit.
- O snapshot subsequente `17c20676` está em publicação Pages; o deploy ainda precisa ser confirmado.

## Limite

A correção resolve o cálculo de duração em relação à ordem das equipes; não transforma efeitos condicionais ou compostos ainda não suportados em mecânicas simuláveis. A elegibilidade continua dependendo de interpretação revisada e do filtro `abilitySupport`.
