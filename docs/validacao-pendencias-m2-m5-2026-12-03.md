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
