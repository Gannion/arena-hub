# Validação das pendências semânticas — 03/12/2026

## Resultado da inspeção do repositório

Foi localizado o gerador real: `scripts/gerar-grafo-sinergias.mjs` (376 linhas), acompanhado por `scripts/testar-grafo-sinergias.mjs` (407 linhas), validadores de interpretações/sinergias e auditoria de cobertura. O workflow oficial é `.github/workflows/coleta-dados-oficiais.yml`.

A tentativa de execução local nesta sessão não foi possível porque o ambiente de execução não conseguiu resolver `github.com` para clonar o repositório. A validação de execução foi conferida pelo GitHub Actions: workflow **Coletar dados oficiais do jogo**, execução **#263**, commit `74e779a4e15b4666cf6b03cbf1651e3328f574e2`, conclusão **success**. As etapas de validação, geração/testes do grafo, coleta e publicação do snapshot terminaram com sucesso. Isso comprova a execução no CI, não uma execução local nesta sessão.

## O que está implementado e validado

- Gerador determinístico de candidatos com evidência literal, IDs de habilidade/variante, justificativa, ressalvas e status `requires_manual_pair_review`.
- Aplicação de overrides do Major Update 2.1.4 ao grafo, sem sobrescrever descrições históricas.
- Testes de integridade, evidência, separação de variantes e casos positivos/negativos para stun, amplificação, janela defensiva, counter/reflexão, imunidade, cooldown e interferência.
- Índices separados de remoção de efeitos e de disrupção inimiga, com testes de vínculo à interpretação de origem.
- As relações heurísticas permanecem candidatas; não são promovidas automaticamente a regras curadas.

## Pendências reais identificadas

### M2 — revisão semântica dos pares

1. Revisar manualmente os **34 candidatos** de payoff de counter/reflexão. O código distingue counter de reflexão e tem regressões, mas ainda exige confirmar classe, alvo, duração, destino e se o payoff é acionado por counter/reflexão de qualquer aliado ou apenas pelo kit consumidor.
2. Revisar os **36 candidatos** de interferência em habilidade inimiga. Confirmar a ordem de resolução e se o cancelamento/encerramento impede ou ocorre depois do gatilho reativo.
3. Cruzar os **27 utilitários** de disrupção com consumidores compatíveis. O índice está validado, mas não equivale a uma matriz completa de pares revisados.
4. A limpeza possui **13 utilitários estruturados** (8 para aliado/modo aliado e 5 self-only), mas o grafo atual ainda registra zero pares específicos de `cleanse_support`. É preciso testar consumidores por tipo de efeito e destinatário, sem tratar remoção de Affliction como limpeza de stun, marca ou dano já recebido.
5. Auditar falsos negativos e descartes por subtipo. Os testes atuais cobrem casos selecionados, não demonstram que todos os pares elegíveis foram examinados.

### M3/M4 — análise de equipes e recomendador

6. Testar diversidade e estabilidade das três composições em coleções pequenas, médias e grandes.
7. Validar as análises de cada dupla e a síntese do trio em combinações reais; conferir conflitos de alvo, classe, duração, custo, ordem e dependências entre kits.
8. Executar validação competitiva controlada. A própria documentação deixa claro que candidatos e cobertura não predizem vitória.
9. Confirmar ponta a ponta que sugestões usam apenas personagens desbloqueados e preservam versões normais e (S), incluindo missões/requisitos de obtenção.

### M5 — simulador (bloqueado por dados incompletos)

10. Resolver ou manter explicitamente desconhecidos os **7 cooldowns ausentes**: Umino Iruka — Concealed Attack; Tsunade (S) — Network Healing; Yahiko (S) — Final Command; Shinobi Alliance Bee (S) — Fatal Sting; Young Nagato (S) — Wind Style: Air Bullets; Young Konan (S) — Winding Paper Shuriken; Hanzo of the Salamander (S) — Explosive Tag Wrap.
11. Estruturar duração semântica (**472/1.728** registros têm duração estruturada), gatilho (**347/1.728**), valor/quantidade (**600/1.728**), recurso (**119/1.728**) e classes afetadas (**0 estruturadas**). Ausência não pode ser convertida em zero ou em comportamento presumido.
12. Documentar e testar a ordem de resolução para efeitos simultâneos, counter, reflexão, bypass, dano Affliction, remoção, cooldown, stacks e efeitos atrasados.
13. Só então implementar simulação determinística; quando faltar evidência, retornar não simulável/indeterminado.

## Divergência de contagem que precisa ser eliminada

Documentos de auditoria anteriores e a issue #1 ainda citam o snapshot de **4.244** candidatos. O histórico mais recente do roadmap registra **4.105**, e a atualização seguinte descreve **4.093**; o último commit da branch apresenta **4.105** no registro de execução. A contagem oficial deve ser recalculada diretamente do arquivo vigente `data/relacoes-sinergias-candidatas.json` e sincronizada em todos os documentos. Não usar números históricos como estado atual.

## Critério para declarar esta etapa concluída

- Todos os pares elegíveis revisados ou explicitamente descartados com motivo.
- Contagens derivadas do snapshot vigente e reproduzíveis.
- Casos positivos e negativos cobrindo cada subtipo, com evidência literal.
- M2/M3/M4 testados sem confundir candidatos com sinergias confirmadas.
- M5 continua bloqueado até completar os dados semânticos e a ordem de resolução.


## Atualização após cruzamento adicional — 03/12/2026

O gerador foi expandido e o snapshot foi regenerado pelo workflow oficial. Estado atual:
- **4.228 candidatos**, 229 variantes, 1.031 habilidades e 1.031 interpretações revisadas.
- **152 variantes consumidoras** com pelo menos um candidato.
- Counter/reflexão: 27 candidatos após excluir sete provedores com alvo fixo incompatível com Chojuro (S).
- Interferência Delayed: 36 candidatos; terminação Action/Control nomeada: 12.
- Preparação por cooldown inimigo: 13 candidatos (11 para Silent Dual Sword Rampage e 2 para Lightning Rain).
- Conflito de invulnerabilidade subsequente de Kushina: 4.
- Follow-up após remoção de habilidades aliadas aplicadas ao inimigo por Dust Implode: 2.
- Supressão global de cura por Hanzo: 56; supressão global de defesa destrutível: 52.
- Limpeza: 0 pares elegíveis; 13 utilitários permanecem no índice, sem forçar relações.

Foi removido um falso positivo importante: Dust Implode remove habilidades aliadas aplicadas ao alvo, não as habilidades próprias do inimigo; portanto, não bloqueia o gatilho de novas habilidades de Gai Nunchaku Style ou Universal Pull.

O índice de 27 operações de disrupção e o de 13 utilitários de limpeza foram cruzados com o snapshot. Seis habilidades únicas de disrupção e onze de limpeza não têm par candidato elegível; isso foi documentado como ausência de correspondência exata, não como falha de cadastro.

Workflow oficial **#290**: sucesso, incluindo validação de interpretações, validação de sinergias, auditoria de cobertura, geração do grafo, testes semânticos e validação da Major Update 2.1.4. Snapshot vigente: `data/relacoes-sinergias-candidatas.json`.

Documentos complementares:
- `docs/revisao-pares-counter-interferencia-limpeza-2026-12-03.md`
- `docs/auditoria-cooldown-inimigo-2026-12-03.md`
- `docs/auditoria-conflitos-remocao-supressao-global-2026-12-03.md`
- `docs/cobertura-utilitarios-disrupcao-limpeza-2026-12-03.md`

A validação em CI confirma consistência de dados e regressões automatizadas. Ainda não substitui os testes em partidas reais exigidos para confirmar ordem de resolução e resultados de combate.


## Atualização final desta rodada — 03/12/2026

O snapshot atual avançou para **4.252 candidatos** e 152 variantes consumidoras. Além dos 12 pares de atraso de White Rage, foram incluídos **12 pares de substituição temporal** de Mind Puppet Switch (Fu S), com distinção explícita entre counter, substituição do kit por 2 turnos e cancelamento.

O Montador agora:
- exibe atraso e substituição de habilidade inimiga como riscos temporais na dupla e na síntese do trio;
- conta conflitos semânticos do grafo nos riscos da equipe e os considera no ranking após as sinergias revisadas, preferindo menos conflitos quando há empate nas regras confirmadas;
- garante três trios distintos quando existem pelo menos quatro personagens desbloqueados, mesmo quando a busca gulosa converge para composições repetidas;
- continua limitado aos personagens desbloqueados na geração, montagem, salvamento e importação.

O novo teste `scripts/testar-montador-equipes.mjs` foi executado no workflow oficial **#302**, concluído com sucesso. Ele cobre coleções com 2, 3, 4 e 8 personagens, inclusive uma coleção parcialmente desbloqueada.

O workflow **#300** também passou com a regressão de 12 interações de substituição de Mind Puppet Switch, incluindo a duração de 2 turnos e a distinção de cancelamento. O snapshot vigente preserva os 12 pares de atraso de White Rage e os 12 de substituição de Fu como interações temporais condicionais, não como sinergias positivas confirmadas.


## Refinamento de stun e custo próprio — 03/12/2026

O snapshot foi reduzido para **1.478 candidatos** (229 variantes, 1.031 habilidades e 143 variantes consumidoras). Duas famílias amplas foram refinadas:
- `protection_window`: 1.825 → **252** candidatos; agora representa apenas cura explícita de aliado para possível recuperação de custo próprio, não defesa/invulnerabilidade genérica.
- `setup_payoff_stun`: 1.201 → **28** candidatos; somente dois consumidores genéricos (Finishing Raikiri e Sword of Paper) e 14 provedores de stun do personagem inteiro. Stun de habilidades foi excluído.

A revisão também separou sequências internas nomeadas:
- Tayuya — Demonic Flute Illusion → Doki Ghosts.
- Izumo e Kotetsu (S) — Starch Syrup Capturing Field → Mace Crush.

Essas sequências não entram como sinergias externas e são verificadas pelo Montador via `explicitInternalCombos`.

O workflow oficial **#321** passou com:
- testes do grafo para os 28 pares de stun, incluindo caso positivo com Needle and Bell Trap e caso negativo com Rasengan;
- regressões de custo próprio, incluindo cura de aliado e rejeição de defesa destrutível como mitigação Affliction;
- teste dinâmico do Montador para personagens desbloqueados, diversidade de trios, riscos semânticos e sequências internas.

A redução do total de 4.252 para 1.478 é resultado combinado dos refinamentos de custo próprio, stun, interferência e cooldown; não deve ser atribuída a uma única família.
