# Auditoria restante e simulador — Arena Hub — 05/12/2026

## Estado real da auditoria

A integridade estrutural da base canônica permanece:

- 228 variantes catalogadas;
- 1.031 habilidades e 1.031 interpretações individuais;
- 1.731 efeitos e 5 condições estruturadas;
- 1.397 relações candidatas no grafo atual;
- 13 provedores de limpeza/remoção;
- 28 provedores de disrupção contra inimigos.

**Importante:** as relações do grafo continuam sendo candidatos rastreáveis. A quantidade de registros não equivale à quantidade de sinergias confirmadas em partida.

## Distribuição dos 1.395 candidatos

| Família | Quantidade | Situação |
|---|---:|---|
| Amplificação de dano | 736 | Exige revisão de par, alvo, classe, duração e condição |
| Janela de proteção/cura pós-custo | 237 | Exige confirmar ordem, destinatário e compensação do custo |
| Follow-up em janela defensiva | 89 | Exige confirmar janela e ordem de resolução |
| Supressão global de cura — conflito | 56 | Conflito potencial; não pontuar como sinergia positiva |
| Supressão global de defesa destrutível — conflito | 52 | Conflito potencial; pode atingir aliados |
| Suporte de chakra | 50 | Exige confirmar recurso, custo e destinatário |
| Interferência em habilidade inimiga | 36 | Conflito potencial de gatilho |
| Preparação por stun | 28 | Exige mesmo alvo, escopo de stun e duração |
| Payoff de counter de Chojuro (S) | 27 | Counters podem disputar a mesma ação |
| Suporte de imunidade | 20 | Compatibilidade depende do tipo de dano/efeito e duração |
| Setup por cooldown inimigo | 13 | Aumento, paralisia e cooldown de habilidade específica não são equivalentes |
| Terminação nomeada de habilidade inimiga | 12 | Interação temporal; não é sinergia positiva automática |
| Atraso de habilidade inimiga | 12 | Interação temporal; ordem ainda pendente |
| Substituição de habilidade inimiga | 12 | Interação temporal; não confundir com substituição do kit aliado |
| Conflito de follow-up defensivo/cura | 4 | Cura condicional do inimigo pode neutralizar parte do ataque |
| Conflito de gatilho em janela defensiva | 3 | Stun pode impedir a ação que acionaria o counter reativo |
| Conflito de lockout no follow-up inimigo | 4 | Exige validar o alvo e o gatilho |
| Punição de efeito benéfico | 2 | Supressão pode impedir o gatilho de punição |
| Follow-up após remoção de habilidade inimiga | 2 | Exige validar a janela de remoção |

### Correção de rastreabilidade aplicada

O gerador do grafo agora mantém dois campos distintos:
- `consumer_evidence`: contexto/evidência que originou o candidato;
- `consumer_effect_evidence`: efeito consumidor específico, vinculado à interpretação revisada.

Também registra tipo, alvo, gatilho, duração, valor, recurso, escopo e limitações do efeito consumidor quando disponíveis. Isso corrige a lacuna em que parte dos candidatos de amplificação carregava somente a descrição geral da habilidade e não apontava para o efeito exato que justificava o cruzamento.

A correção melhora a auditabilidade; não transforma os 736 pares de amplificação em relações manualmente confirmadas.

### Refinamento das quatro fontes de amplificação

O cruzamento agora explicita o componente de dano que cada provedor amplifica, em vez de tratar as quatro habilidades como um bônus genérico:

| Provedor | Pares candidatos | Componente | Escopo | Valor | Duração |
|---|---:|---|---|---:|---|
| Shizune — Poison Mist | 371 | Vulnerabilidade a dano não-Affliction | Não-Affliction | +10 | 1 turno após o gatilho |
| Tsuchi Kin — Unnerving Bells | 210 | Vulnerabilidade a dano não-Affliction | Melee | +5 | Permanente |
| Kakashi — Summoning: Ninja Dogs | 127 | Amplificação de dano | Chakra | +5 | 1 turno |
| Kurenai — Demonic Illusion: Tree Binding Death | 28 | Amplificação de dano | Mental | 2× dano | 2 turnos |

Os gatilhos também são preservados:
- Poison Mist: o inimigo afetado precisa usar uma nova habilidade ofensiva durante a janela do veneno; o bônus não-Affliction passa a valer por 1 turno.
- Unnerving Bells: precisa ser usada um turno após Illusion Bell Needles.
- Summoning: Ninja Dogs: bônus Chakra durante 1 turno, junto do stun não-Mental.
- Tree Binding Death: depende do counter bem-sucedido da primeira habilidade Physical/Chakra usada em Kurenai ou aliado; o alvo counterado recebe o bônus Mental.

O grafo registra escopo, componente, valor/multiplicador, duração, gatilho e destinatários possíveis. Também guarda as classes da habilidade consumidora. Habilidades com classes mistas Affliction e não-Affliction continuam com ressalva: o candidato representa somente o componente compatível, não um bônus indiscriminado sobre todo o dano da habilidade.

O gerador distingue a menção a Illusion Bell Needles como pré-requisito temporal de Unnerving Bells, não como a habilidade que recebe o bônus Melee. A correspondência por nome não substitui a verificação da classe de dano. As ocorrências de classe `Melee*` são normalizadas para `Melee` antes do cruzamento; quatro candidatos adicionais passam a ser reconhecidos como compatíveis com o escopo. Por isso, a contagem correta de Unnerving Bells é 210, e a matriz total de amplificação é 738 candidatos.


## Índices táticos complementares

### Limpeza e remoção — 13 provedores

| Operação | Quantidade |
|---|---:|
| Remoção de habilidades Affliction de aliado | 4 |
| Remoção de efeitos ofensivos de aliado | 2 |
| Remoção de dano Affliction de aliado | 1 |
| Remoção de habilidades danosas de aliado | 1 |
| Limpeza de efeito negativo próprio | 1 |
| Remoção de habilidades Affliction próprias | 3 |
| Remoção de efeitos ofensivos próprios | 1 |

Essas operações permanecem separadas: remover uma habilidade não desfaz dano já recebido; remover dano Affliction não equivale a remover stun; limpeza self-only não é suporte a aliado.

### Disrupção inimiga — 28 provedores

| Operação | Quantidade |
|---|---:|
| Aumento de cooldown inimigo | 7 |
| Paralisia de cooldown inimigo | 3 |
| Supressão global de defesa destrutível | 1 |
| Supressão global de cura | 1 |
| Supressão de efeitos não-danosos inimigos | 2 |
| Redução de duração de habilidade inimiga | 1 |
| Penalidade de cooldown da habilidade counterada | 1 |
| Supressão de cura inimiga | 1 |
| Terminação condicional de habilidade inimiga | 1 |
| Aumento condicional de cooldown inimigo | 1 |
| Cancelamento de habilidade Delayed inimiga | 2 |
| Aumento de cooldown e atraso de habilidade | 1 |
| Remoção condicional de habilidade inimiga | 1 |
| Remoção de habilidade defensiva inimiga | 1 |
| Substituição de habilidade inimiga | 1 |
| Terminação de habilidade Delayed inimiga | 1 |
| Supressão condicional de efeitos benéficos | 1 |
| Supressão de efeitos benéficos inimigos | 1 |

A lista é um índice de operações revisadas, não uma prova de que cada provedor interrompe qualquer habilidade inimiga. Alvo, classe, gatilho e duração continuam obrigatórios.

## Major Update 2.1.4 — lacuna do roster

A coleta oficial contém oito variantes novas e 40 habilidades:
1. Edo Tensei Madara (S)
2. ET Susanoo Madara (S)
3. Edo Tensei Utakata (S)
4. Edo Tensei Han (S)
5. Edo Tensei Hizashi (S)
6. Shinobi Alliance Ay (S)
7. Shinobi Alliance Ohnoki (S)
8. Mitarashi Anko (S)

As 40 habilidades continuam em staging com status `pending_manual_interpretation`. Elas não entram na coleção canônica, no ranking de sinergias ou no simulador até receberem interpretação individual. A auditoria competitiva do roster 2.1.4 permanece incompleta por essa razão.

## Simulador — primeira etapa implementada

O Arena Hub agora tem uma área experimental com dois modos. A primeira medição automatizada encontrou **89 de 1.031 habilidades elegíveis** sem efeitos fora do escopo; as outras 942 ficam bloqueadas até o motor cobrir todas as suas mecânicas:

- **Manual — você vs. IA:** escolha uma habilidade por ninja, defina o alvo e ordene a fila de resolução.
- **Automático — IA vs. IA:** execute de 10 a 1.000 partidas com equipes fixas e compare estatísticas agregadas.

### Mecânicas reproduzidas nesta etapa

- Os quatro tipos de chakra e custos específicos/aleatórios;
- Primeiro turno do primeiro jogador com 1 chakra;
- Geração seguinte baseada no número de ninjas vivos ao fim do próprio turno anterior;
- Uma habilidade por ninja em cada turno;
- Cooldown com bloqueio pelo número de turnos informado;
- Ordem configurável da fila no modo manual;
- Dano direto, perfurante e Affliction com distinção de defesa;
- Cura;
- Invulnerabilidade;
- Stun quando o escopo de classes está explícito;
- Redução de dano e defesa destrutível quando valor e duração estão estruturados;
- Geração de chakra com recurso identificado;
- Redução de cooldown de aliado quando o alvo está estruturado.

O valor inicial de vida padrão (100) é um parâmetro de cenário editável, não uma regra presumida do jogo.

### Mecânicas ainda fora do motor

- Habilidades Action, Control e Delayed;
- Dano contínuo e efeitos persistentes;
- Condições e gatilhos reativos;
- Counters e reflexão, inclusive disputa entre múltiplos counters;
- Cópia, cancelamento, terminação, substituição e supressão de habilidades;
- Alterações complexas de custo, roubo/remoção de chakra e recursos condicionais;
- Efeitos globais mistos, stacks, marcas e sequências internas;
- Interações que dependem da ordem de resolução não reproduzida.

Uma habilidade que contenha qualquer efeito fora do escopo fica indisponível na simulação. Não se aplica apenas a parte conveniente de um efeito composto.

### IA e estatísticas

A IA atual é heurística e prioriza dano direto, cura e proteção simples. O simulador registra:
- resultado, rodadas e sobreviventes;
- dano causado/recebido;
- habilidades usadas;
- chakra gasto;
- nocautes e habilidade associada à eliminação.

Taxas de vitória da IA atual são resultados de cenário simulado, não win rate do jogo nem evidência competitiva. Nenhuma equipe recebe o rótulo “validada em simulação” apenas por aparecer bem em um lote.

## Pendências que exigem partidas reais

O plano `plano-validacao-em-partida-2026-12-03.md` mantém 28 casos pendentes:
- P0: 10 interações de ordem, counter, stun, defesa e imunidade;
- P1: 10 interações de cooldown e recursos — incluindo sete casos diretamente ligados a cooldown;
- P2: 8 interações de marcas, supressão, atraso, cancelamento e substituição.

A simulação só poderá substituir uma verificação de partida quando o motor reproduzir a mecânica, o gatilho, a duração, o destinatário e a ordem envolvidos. Counters concorrentes, janelas temporais e efeitos ainda não implementados continuam exigindo partida real.

## Critério de conclusão

1. CI e publicação aprovados no commit atual.
2. Conferência manual da interface publicada em desktop e celular.
3. Expansão do motor por famílias de mecânica, cada uma acompanhada de testes de regressão.
4. Revisão individual das 40 habilidades novas da 2.1.4.
5. Execução e registro dos 28 cenários de partida.
6. Só então promover recomendações para “Validada em simulação” ou “Validada em partidas reais”, conforme a evidência correspondente.


## Atualização de auditoria — 06/12/2026

- O gerador de grafo foi corrigido para distinguir dano normal de dano Affliction mesmo quando ambos aparecem no mesmo trecho ou em efeitos compostos. A regra exclui apenas dano exclusivamente Affliction; não descarta a parcela normal de habilidades mistas.
- Contagem regenerada e validada: **1.395 relações candidatas**, das quais **738 amplificações de dano**. Poison Mist tem **372 pares**, preservando os componentes não-Affliction e excluindo os casos exclusivamente Affliction.
- A suíte completa do commit `82403a3` passou: grafo, Montador, descoberta/ranking, simulador e fila da Major Update 2.1.4.
- O simulador passou de 140 para **290/1.031 habilidades (28,13%)** após suporte inicial a execução por limite de vida e morte instantânea explicitamente documentadas. A normalização segura de duração liberou 137 habilidades simples de invulnerabilidade (self/ally), elevando a cobertura para 290/1.031 (28,13%). Permanecem bloqueadas a morte condicional vinculada, imunidade à morte condicional e efeitos que terminam quando o usuário morre.
- As 40 habilidades da Major Update 2.1.4 continuam em revisão individual; os 28 cenários de validação em partidas reais continuam pendentes.


- Nova medição após normalização literal de invulnerabilidade: **281 suportadas, 741 bloqueadas (27,26%)**. Foram liberadas 137 habilidades cujo alvo era self/ally, sem escopo de classe e cuja duração em turnos estava explícita na evidência/revisão. Escopos específicos e invulnerabilidade sobre inimigos continuam bloqueados.


- A extensão da auditoria para redução plana do dano causado liberou mais **4 habilidades**: Cursed Seal Sasuke — Corrupt Chidori; Jiraiya (S) — Jiraya's Rasengan; Masked Man — Chain Assault; Shinobi Alliance Kiba (S) — Tornado Fang. Reduções percentuais continuam bloqueadas, pois não podem ser tratadas como valores fixos.
- Cobertura após essa rodada: **285/1.031 (27,64%)**, com **746 bloqueadas**. CI completa aprovada no commit `8f5e03cb`.


- A auditoria de escopos de stun liberou **5 habilidades**: Enhanced Garouga, Master Shadow Imitation, Frog Kata Kick, Mind Invasion e Jiongu Deadly Embrace. O motor diferencia stun total, não-Mental, Physical/Chakra, Physical/Mental e ofensivo. Natural Energy Assault e Mind Body Disturbance continuam bloqueadas: a primeira mistura atordoamento com remoção/roubo de chakra; a segunda exige dano aleatório em outro inimigo e bypass de invulnerabilidade.
- Cobertura atual: **290/1.031 (28,13%)**, com **741 bloqueadas**. A suíte completa passou no commit `f0184f07`.
- A decomposição revisada de Mind Body Disturbance acrescentou dois candidatos de amplificação mental ao grafo: Shizune — Poison Mist e Kurenai — Demonic Illusion: Tree Binding Death. Eles permanecem candidatos, não combos confirmados, porque dependem de o inimigo aleatório ser o mesmo inimigo afetado/counterado.
- Grafo atualizado: **1.397 relações candidatas**, incluindo **738 relações de amplificação**; Poison Mist 372 e Kurenai 29.

## Atualização de auditoria — 07/12/2026

### Ciclo de vida e encerramento por morte

- O motor agora registra a origem (\`sourceId\`) e a habilidade criadora (\`sourceAbilityId\`/\`abilityId\`) nos estados persistentes usados pela simulação: marcas, stacks, stuns, bônus preparados, efeitos reativos, imunidade à morte, supressões, substituições, custo adicional, dano atrasado e estados de habilidade.
- Regras revisadas de \`effect_termination\` por morte só são elegíveis quando a mesma habilidade também cria um estado persistente rastreável. Uma regra de encerramento isolada não é suficiente para liberar a habilidade.
- Quando a origem morre por dano ou execução instantânea, o motor remove somente estados associados à combinação daquela origem e daquela habilidade. Estados de outras origens no mesmo alvo são preservados.
- Estados escalares passaram a manter contribuições por origem para invulnerabilidade, redução de dano recebido, escudo e redução do dano causado. Expiração e destruição de escudo atualizam também o registro de origem, evitando que um efeito destruído reapareça durante a limpeza posterior.
- O dano atrasado e os estados de desbloqueio de habilidade também guardam a origem. A fila de dano atrasado continua resolvendo no início do próximo turno da equipe-alvo; o teste respeita essa janela.
- A auditoria encontrou **9 registros de ciclo de vida**: 8 regras de encerramento por morte e 1 caso de persistência após morte. A persistência continua inelegível e não é confundida com encerramento.
- Os 8 kits completos ainda não foram promovidos: suas outras mecânicas (por exemplo, dano ao longo do tempo, remoções, imunidades condicionais e efeitos compostos) ainda precisam de suporte e testes próprios. A validação isolada da regra de morte não autoriza promover a habilidade inteira.
- Regressões adicionadas: duas origens aplicando marcas ao mesmo alvo; remoção seletiva dos estados escalares; preservação de escudo preexistente; escudo destruído não reaparece; remoção de dano atrasado pendente; e encerramento de desbloqueio temporário na morte da origem.
- Validação JavaScript/dados semânticos e coleta oficial passaram no commit \`8e7d10b\`. A coleta atualizou depois o snapshot oficial por automação; a implantação Pages correspondente está sendo verificada separadamente.
- **Cobertura do simulador permanece em 290/1.031 (28,13%)**. Esta rodada melhorou a fidelidade do ciclo de vida, mas não promoveu habilidades completas nem aumentou artificialmente a cobertura.
