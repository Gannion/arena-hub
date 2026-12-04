# Auditoria de cobertura semântica e motor de sinergias — 03/12/2026

## Escopo e método

Auditoria somente de leitura da base publicada em `main`, cruzando `personagens.json`, `habilidades.json`, `interpretacoes-habilidades.json`, `analise-habilidades.json` e `sinergias.json`, além da inspeção estática das funções do Montador em `assets/js/app.js`.

Esta auditoria não executou os scripts Node localmente nem simulou partidas. Os números abaixo foram recalculados diretamente dos JSONs atuais; não são inferidos de textos antigos do README.

## Integridade e cobertura confirmadas

| Indicador | Resultado |
|---|---:|
| Variantes catalogadas | 229 |
| Variantes com habilidades | 228 |
| Habilidades oficiais | 1.031 |
| Interpretações individuais | 1.031 |
| Habilidades com revisão manual | 1.031 (100%) |
| Efeitos estruturados | 1.728 |
| Condições estruturadas | 5 |
| Efeitos + condições revisados manualmente | 1.733/1.733 |
| Efeitos/condições candidatos pendentes | 0 |
| Sinais heurísticos | 1.634 |
| Regras semânticas curadas | 4 |
| Exemplos manuais registrados | 3 |

Roshi é a única variante sem habilidades associadas. As cinco condições estruturadas são pré-requisitos/estados de habilidade e não devem ser confundidas com efeitos de personagem que exigem destinatário.

A base mantém 590 escopos de destinatário normalizados e 86 efeitos com múltiplos destinatários em `recipient_options`. A validação anterior do repositório registra zero alvos genéricos residuais no padrão legado “as specified/as described”; nesta auditoria, valores contextuais como `this skill`, `effect` e `enemy to self` foram preservados como escopos específicos e devem ser interpretados pelo tipo de efeito, não substituídos por um destinatário inventado.

## Distribuição de sinais heurísticos

| Categoria | Sinais |
|---|---:|
| Proteção | 478 |
| Efeitos condicionais | 286 |
| Dano contínuo | 187 |
| Atordoamento/controle | 164 |
| Área | 158 |
| Amplificação de dano | 148 |
| Recurso/custo | 60 |
| Disrupção de chakra | 52 |
| Cura | 52 |
| Geração de chakra | 41 |
| Cooldown | 8 |
| **Total** | **1.634** |

Os sinais continuam sendo pistas heurísticas. Não devem ser promovidos automaticamente a regras confirmadas.

## Distribuição de efeitos estruturados (maiores grupos)

| Tipo | Registros |
|---|---:|
| Invulnerabilidade | 232 |
| Dano | 162 |
| Substituição de habilidade | 75 |
| Bônus condicional de dano | 57 |
| Atordoamento | 36 |
| Defesa destrutível | 31 |
| Dano contínuo | 29 |
| Redução de dano | 27 |
| Dano reativo | 27 |
| Supressão de mecânica | 19 |
| Encerramento de efeito | 18 |
| Debuff de redução de dano | 18 |
| Imunidade a counter/reflexão | 17 |
| Perfuração de mecânica | 16 |
| Aumento de custo | 15 |

A distribuição mostra que o motor não deve ficar restrito a stun e geração de chakra. Há volume significativo de proteção, substituição de habilidade, efeitos reativos, supressão/encerramento, redução de dano e condições de dano.

## Estado real do motor

Já implementado:
- Seis famílias: preparação/aproveitamento, suporte de recurso, suporte reativo, janela de proteção, controle/contrajogo e sequência interna.
- Oito tipos de provedor reconhecidos.
- Regras curadas cruzadas com os kits presentes na equipe.
- Relações candidatas separadas das regras revisadas.
- Análise das três duplas antes da síntese do trio.
- Detecção de menções nominais entre kits, pressão de custo sobre aliados e possíveis encerramentos/interferências.
- Recomendações restritas aos IDs marcados como desbloqueados na coleção local.

Limitações encontradas:
1. Quatro regras curadas ainda são uma cobertura estratégica pequena diante de 229 variantes e 1.031 habilidades. A revisão individual completa não equivale a uma matriz de relações entre personagens.
2. O motor candidato usa padrões textuais e tipos de efeito para levantar hipóteses. Mesmo com efeitos revisados, não prova compatibilidade de classe, alvo, ordem, duração, custo ou janela real.
3. As referências nominais entre habilidades podem indicar pré-requisito, upgrade, cancelamento ou simples menção; precisam de classificação semântica por contexto.
4. Os seis papéis táticos usados na cobertura são extraídos por padrões de texto e podem deixar escapar funções ou classificar descrições ambíguas.
5. O recomendador usa construção gulosa (greedy) para formar equipes a partir de cada personagem inicial. Ainda não há evidência de que encontre as melhores combinações dentro de todo o espaço de trios, nem testes de diversidade para coleções pequenas, médias e grandes.
6. O contador de “sequências internas” reconhece referências explícitas, mas não representa necessariamente ordem executável, consumo de estado ou disponibilidade de recurso.

## Próxima sequência de validação (M2 → M4)

### Lote A — auditoria de escopos e tipos compostos
- Examinar todos os tipos compostos e confirmar se cada efeito independente tem alvo, gatilho, duração, valor, recurso e evidência próprios.
- Preservar efeitos compostos quando a descrição não permitir separação segura.
- Conferir escopos contextuais especiais (`this skill`, `effect`, `enemy to self`, `mixed`) sem normalização destrutiva.
- Produzir uma lista explícita de registros ambíguos, com motivo e evidência.

### Lote B — cobertura de provedores e consumidores
- Criar matriz de todos os consumidores condicionais (stun, marca, dano recebido, abertura de defesa, custo crescente, cooldown, vida/custo próprio, estado/stack e pré-requisito de habilidade).
- Cruzar cada consumidor com todos os provedores compatíveis em todas as variantes, respeitando alvo, destinatário, classe, recurso, gatilho e duração.
- Registrar pares descartados e razão do descarte, para medir falsos positivos e falsos negativos.
- Não transformar relações candidatas em regras curadas sem evidência e revisão.

### Lote C — interferências e complementaridade
- Verificar conflitos de custo, chakra, alvo, classe, duração, ordem e cancelamento entre cada par.
- Separar complementaridade funcional de sinergia condicional: duas habilidades podem cobrir funções diferentes sem uma preparar a outra.
- Tratar proteção, cura, limpeza, counter, reflexão, imunidade, invulnerabilidade e redução de dano como mecânicas distintas.

### Lote D — validação do recomendador
- Testar coleções com 3, 4–5, 6–10, 11–30 e mais de 30 variantes desbloqueadas.
- Confirmar três sugestões distintas sempre que houver combinações suficientes.
- Comparar a busca gulosa atual com enumeração exaustiva em pools pequenos e amostragem controlada em pools grandes.
- Verificar que nenhuma variante bloqueada entra na sugestão e que justificativas apontam para habilidades reais.
- Não apresentar ranking como força competitiva sem partidas documentadas.

## Critérios de aceite

- Toda relação tem IDs de variante/habilidade válidos e evidência literal.
- Alvo, destinatário, classe, recurso, gatilho, duração, condição e limitações são compatíveis ou explicitamente desconhecidos.
- Relações diretas, semânticas e candidatas permanecem separadas.
- Falsos positivos e lacunas de detecção têm casos de teste reproduzíveis.
- Sugestões respeitam a coleção local e apresentam diversidade verificável.
- Nenhuma compatibilidade textual é descrita como taxa de vitória ou garantia de resultado.

## Nota operacional

Na execução de coleta oficial de 03/12/2026, a etapa de gravação do snapshot falhou por conflito de rebase simultâneo em `manifesto-coleta.json` e `resumo-coleta.json`; o artefato de coleta foi publicado. Uma execução anterior próxima concluiu com sucesso. Isso é um problema de concorrência do workflow de coleta, separado da integridade da camada semântica e deve ser corrigido na manutenção M6.


## Atualização de execução e reconciliação do grafo — 03/12/2026

A validação integral mais recente foi concluída com sucesso no GitHub Actions **#383**. Sintaxe, interpretações, regras de sinergia, cobertura, geração do grafo, regressões, Montador de Equipes, Major Update 2.1.4, coleta oficial, gravação do snapshot e publicação do artefato passaram.

### Snapshot validado

| Indicador | Resultado |
|---|---:|
| Variantes | 229 |
| Habilidades | 1.031 |
| Habilidades revisadas manualmente | 1.031 |
| Efeitos | 1.731 |
| Condições | 5 |
| Efeitos + condições revisados | 1.736 |
| Escopos de destinatário normalizados | 589 |
| Destinatários mistos explícitos | 87 |
| Relações candidatas | 2.218 |
| Variantes consumidoras com candidatos | 218 |

### Distribuição atual das 2.218 relações

| Família | Pares |
|---|---:|
| Amplificação de dano | 734 |
| Suporte de cooldown aliado | 820 |
| Janela de proteção/cura pós-custo | 237 |
| Suporte de recurso | 55 |
| Suporte de imunidade | 20 |
| Limpeza de efeitos | 0 |
| Preparação por stun | 28 |
| Follow-up em janela defensiva | 89 |
| Conflito de gatilho em janela defensiva | 3 |
| Payoff de counter de Chojuro (S) | 27 |
| Interferência em habilidade inimiga | 36 |
| Conflito por punição de efeito benéfico | 2 |
| Setup por cooldown inimigo | 13 |
| Preparação por marca | 0 |
| Conflito de cura no follow-up defensivo | 4 |
| Terminação nomeada de habilidade inimiga | 12 |
| Conflito de lockout no follow-up inimigo | 4 |
| Follow-up após remoção de habilidade inimiga | 2 |
| Conflito de supressão global de cura | 56 |
| Conflito de supressão global de defesa destrutível | 52 |
| Interação temporal com atraso de habilidade inimiga | 12 |
| Interação temporal com substituição de habilidade inimiga | 12 |

### Refinamentos aceitos nesta execução

- As janelas defensivas foram reconciliadas em 96 pares: 89 follow-ups positivos candidatos, 3 conflitos de gatilho de Universal Pull e 4 conflitos condicionais de cura.
- O payoff de Chojuro (S) foi reduzido a 27 pares após excluir sete provedores com destinatário fixo incompatível. Os 27 permanecem condicionais e agora registram alvo, interseção de classe e concorrência entre counters.
- A reflexão foi auditada separadamente: não há consumidor com payoff explícito por inimigo refletido; os 17 registros de imunidade a counter/reflexão protegem a própria habilidade e não são provedores de sinergia externa.
- Os 20 pares de imunidade cobrem custos Affliction de 10 consumidoras com Kankuro (S) e Dodai (S). Chakra Transfer foi normalizada como efeito misto: Karin paga o custo, enquanto o aliado recebe a cura.
- O ramo aliado de Chakra Transfer foi preservado de forma restrita: seus 14 pares de cura pós-custo voltaram a ser reconhecidos, sem habilitar globalmente todos os efeitos mistos como provedores aliados.
- A família de cura pós-custo foi refinada para 237 pares. Hachibi Chakra Cloak foi decomposta: a cura é exclusiva de Bee, enquanto o bônus de dano é da equipe; 15 falsos pares foram removidos.
- Os 13 pares de setup por cooldown distinguem aumento, paralisação, cooldown de habilidade específica e gatilhos condicionais.
- A auditoria de marcas eliminou 154 falsos candidatos: os payoffs atuais dependem de marcas nominais do próprio kit ou de marcas aplicadas pelo próprio consumidor; não há consumidor externo de marca genérica no catálogo atual.
- A auditoria de recurso excluiu 11 falsos pares em que Kankuro (S) reduz o custo da própria Puppet Manipulation, não do aliado protegido.
- A amplificação de dano permanece restrita às quatro classes/condições dos provedores e agora sinaliza explicitamente componentes Affliction em habilidades híbridas.
- Os 36 conflitos de interferência Delayed, 12 de terminação Action/Control, 12 de atraso temporal e 12 de substituição continuam separados; nenhum foi promovido automaticamente a sinergia positiva.

**Regra de interpretação:** as 2.218 relações são candidatos rastreáveis, não 2.218 sinergias comprovadas. O CI valida integridade, evidência, escopos e regressões estruturais; ordem real de resolução, competição entre counters e janelas temporais ainda exigem partidas documentadas.


## Atualização de execução — 04/12/2026

### Correções e validações aplicadas

- Removido o suporte genérico de cooldown como sinergia positiva automática.
- A matriz de suporte de chakra foi refinada de 55 para 50 candidatos: dez consumidores reais × cinco provedores. Bubble Prision foi excluída como consumidora porque a penalidade de custo se aplica à habilidade irmã Soap Bubble.
- Adicionadas dez regras específicas de consumo de recurso, além da regra existente de Minato; o catálogo agora possui 14 regras curadas.
- Testes reforçados para cura de custo próprio (237 pares), imunidade explícita a Affliction (20 pares), amplificação de dano (734), payoff de counter de Chojuro (27) e conflitos globais.
- Corrigido um erro no Montador: o cálculo de conflitos tentava acessar o terceiro integrante enquanto o trio ainda estava sendo montado. Agora só avalia pares já existentes.
- O CI foi ampliado para executar sintaxe, interpretação, cobertura semântica, validação de regras, grafo e Montador.

### Estado do grafo após regeneração

| Família | Candidatos |
|---|---:|
| Amplificação de dano | 734 |
| Janela de proteção/cura pós-custo | 237 |
| Suporte de chakra | 50 |
| Suporte de imunidade | 20 |
| Preparação por stun | 28 |
| Follow-up em janela defensiva | 89 |
| Payoff de counter de Chojuro (S) | 27 |
| Interferência em habilidade inimiga | 36 |
| Supressão global de cura (conflito) | 56 |
| Supressão global de defesa destrutível (conflito) | 52 |
| **Total de relações candidatas** | **1.393** |

Os números são candidatos heurísticos com evidência literal e exigem validação de par; não são 1.393 sinergias confirmadas.

### Execução automática

- GitHub Actions de validação semântica e grafo: concluída com sucesso no commit `c68b1f37924b496d20b09ab8bec5632156ba278c`.
- Coleta oficial e gravação do snapshot de staging: concluída com sucesso no mesmo commit.
- CI atualizado para incluir o teste do Montador, além dos validadores semânticos.

### Lacuna descoberta no catálogo oficial

O snapshot pós-2.1.4 tem 236 variantes, enquanto a base canônica tem 228. A diferença é exatamente os oito personagens novos anunciados na atualização, com 40 habilidades. Eles foram colocados em fila de revisão separada e não entram no grafo até receberem interpretação manual. A auditoria de sinergias sobre a base canônica de 228 variantes ainda não pode ser declarada completa para o roster oficial atual.


### Correções adicionais do recomendador — 04/12/2026

- A pontuação de relações agora usa a lista explícita `GRAPH_CONFLICT_RELATIONS`, não apenas palavras como `conflict` no nome da categoria. Interferência, encerramento nomeado, atraso e substituição que podem impedir o gatilho de uma habilidade não somam pontos positivos de controle.
- A busca focada agora também inclui regras em que o ninja principal é o provedor genérico de recurso; antes, algumas regras só eram consideradas quando o ninja principal era o consumidor.
- Os índices revisados de remoção/limpeza (13 provedores) e disrupção inimiga (28 provedores) passaram a ser carregados pelo Montador e exibidos separadamente das sinergias entre pares.
- A cobertura de utilidade contribui de forma limitada para a escolha do trio. Efeitos globais que também atingem aliados são exibidos como risco misto e não aumentam a pontuação positiva.
- Testes estáticos foram adicionados para impedir que conflitos voltem a ser classificados como sinergias positivas e para verificar a integração dos dois índices.
