# Auditoria de disrupção inimiga — 2026-12-03

## Escopo

Validação cruzada de `data/utilitarios-disrupcao-inimiga.json` com:
- `data/habilidades.json`
- `data/interpretacoes-habilidades.json`
- `scripts/testar-grafo-sinergias.mjs`

A checagem foi executada sobre os 27 registros do índice, sem alterar classificações.

## Resultado da validação de integridade

- 27 registros de operação.
- 25 habilidades distintas (há habilidades com mais de uma operação semântica).
- 17 tipos de operação.
- 15 escopos de alvo.
- 0 falhas na validação cruzada executada:
  - habilidade de origem encontrada;
  - evidência literal presente na descrição oficial;
  - efeito correspondente encontrado na interpretação manual;
  - efeito marcado como `manually_reviewed`;
  - operação, escopo e lista de operações secundárias presentes.

## Distribuição por operação

| Operação | Registros |
|---|---:|
| `enemy_cooldown_increase` | 7 |
| `enemy_cooldown_freeze` | 3 |
| `enemy_non_damage_effect_suppression` | 2 |
| `enemy_delayed_skill_cancellation` | 2 |
| Demais 13 operações específicas | 1 cada |

As 13 operações unitárias são: redução de duração de habilidade inimiga; supressão de efeitos benéficos; supressão de cura inimiga; supressão global de cura; supressão global de defesa destrutível; aumento de cooldown com atraso de habilidade; remoção de habilidades defensivas; remoção condicional de habilidade; término de habilidade Delayed; aumento condicional de cooldown; penalidade de cooldown em habilidade counterada; substituição de habilidades do atacante counterado; e término condicional de habilidades Action/Control de inimigos marcados.

## Distinções críticas preservadas

- **Supressão de efeitos não-danosos** não é tratada como cancelamento da habilidade.
- **Atraso** de habilidade não é tratado como cancelamento ou término.
- **Término** de habilidades Delayed e **cancelamento** de habilidades Delayed permanecem operações distintas.
- **Aumento de cooldown** não é confundido com **paralisação de cooldown ativo**.
- **Aumento de cooldown de habilidades novas** mantém escopo diferente do cooldown de habilidades já ativas.
- **Substituição do kit do atacante counterado** não é confundida com cancelamento genérico.
- **Término condicional de habilidades Action/Control** preserva a exigência de inimigo marcado e as classes especificadas.
- Os dois efeitos globais de Edo Tensei Hanzo continuam com escopo `all_characters_including_allies`; portanto, não podem ser descritos como disrupção exclusivamente inimiga.

## Resultado

**Integridade aprovada; nenhuma correção de dados foi justificada por esta checagem.** Isso não significa que todas as combinações possíveis com consumidores estejam cobertas: a validação acima confirma lastro e consistência dos 27 registros, não exaustividade de todos os pares do grafo.

## Próxima etapa

Auditar a cobertura dos cruzamentos entre esses provedores e os consumidores reativos/condicionais, conferindo gatilho, duração, alvo efetivo e ordem de resolução. Prioridade para os escopos que atingem habilidades novas, habilidades Delayed e habilidades do atacante counterado.


## Cobertura dos provedores no grafo de relações

Foi feito um segundo cruzamento entre os 27 registros de operação e `data/relacoes-sinergias-candidatas.json`.

- 19 dos 27 registros aparecem como provedores em pelo menos uma relação candidata.
- Os dois registros globais de Edo Tensei Hanzo aparecem em 108 relações combinadas: 56 conflitos de supressão de cura e 52 conflitos de supressão de defesa destrutível.
- White Rage aparece em 13 relações: 1 payoff de cooldown e 12 interações de temporização de habilidades reativas.
- Os provedores de término/cancelamento Delayed aparecem nas relações de interferência específicas; não foram misturados com simples supressão de efeitos.
- Os três registros de Ameyuri (S) que aparecem sem relações como provedores são consumidores de setup de cooldown no grafo atual; a ausência de relações como provedores não é, por si só, uma falha.

### Lacuna a investigar

Cinco registros de supressão individual não geram relações como provedores no grafo atual:

| Habilidade | Operação catalogada | Escopo |
|---|---|---|
| Tobi (S) — Kamui Snare | Supressão de efeitos não-danosos | Próxima habilidade ofensiva do inimigo |
| Edo Tensei Hanzo (S) — Salamander Swallow | Supressão de efeitos não-danosos | Próxima habilidade ofensiva não-Mental |
| Edo Tensei Hanzo (S) — Salamander Swallow | Redução da duração de habilidade | Habilidade marcada do inimigo |
| Young Konan (S) — Winding Paper Shuriken | Supressão de efeitos benéficos | Inimigo |
| Edo Tensei Pakura (S) — Scorch Release | Supressão de cura | Inimigo |

O gerador atual não possui uma família geral de relações para cruzar supressão de efeitos benéficos, supressão de cura inimiga e supressão de efeitos não-danosos com habilidades consumidoras. As famílias existentes cobrem casos mais específicos, como cancelamento/interferência de habilidades, cooldown e conflitos globais de Hanzo.

### Decisão de auditoria

Não criar pares artificiais nem classificar supressão como cancelamento de habilidade. A próxima implementação deve primeiro localizar consumidores explícitos:
1. habilidades que dependem de efeitos benéficos ativos no inimigo;
2. habilidades cuja condição ou payoff depende de cura inimiga;
3. habilidades ofensivas cuja resolução depende de efeitos não-danosos do alvo;
4. habilidades marcadas e efeitos cuja duração é reduzida.

Cada relação deverá preservar o alvo, o modo de seleção, o gatilho e a duração. Se não houver consumidor literal compatível, o provedor permanece apenas no índice de utilitários.


## Expansão da busca: provedores revisados fora do índice de 27

Uma varredura direcionada dos efeitos/condições manuais identificou outros registros com operações relevantes que não aparecem em `utilitarios-disrupcao-inimiga.json`. Abaixo estão os casos de maior confiança que merecem inclusão ou decisão explícita de escopo:

| Habilidade | Operação literal identificada | Observação de classificação |
|---|---|---|
| Yamashiro Aoba (S) — Chakra Imbued Kunai | Imunidade condicional a efeitos benéficos | Só ativa após o inimigo receber habilidade de counter, reflexão ou invulnerabilidade; duração de 1 turno |
| Yamanaka Inoichi (S) — Mental Invasion | Reversão de habilidade ofensiva e supressão de efeitos não-danosos | Habilidade ofensiva inimiga passa a curar em vez de causar dano; efeitos sem dano são anulados |
| Yamanaka Ino (S) — Proxy Surveillance | Atraso condicional de habilidade ofensiva | Próxima habilidade ofensiva do inimigo é atrasada em 2 turnos |
| Nara Shikamaru (S) — Expert Analysis | Supressão de defesa, counter e reflexão | Durante 3 turnos, cada nova habilidade do alvo abre uma janela de 1 turno sem esses efeitos defensivos |
| Orochimaru (S) — Wave of Swords | Supressão de cura | O inimigo não pode ser curado durante o dano Affliction de 3 turnos |
| Naraka Path Pein (S) — Judgement | Supressão condicional de cura | Exige alvo afetado por Outer Path; bloqueia cura por 1 turno |
| Kitsuchi (S) — Granite Fist | Negação de efeitos não-danosos | Anula os efeitos sem dano de qualquer nova habilidade usada pelo alvo por 1 turno |
| Ao (S) — Sensing Barrier | Supressão defensiva | Impede redução de dano e invulnerabilidade |
| Yamato (S) — Sanctuary Enlightenment: Enclosing Palm | Supressão de efeitos defensivos | Faz o alvo ignorar todos os efeitos defensivos por 1 turno |
| Edo Tensei Itachi (S) — Demonic Illusion: Mirage Crow | Supressão de redução de dano e invulnerabilidade | Mantém as duas mecânicas separadas na interpretação |
| Drunken Lee — Drunken Fist | Supressão de dano | As habilidades do alvo causam 100% menos dano por 1 turno |

Todos os registros acima foram encontrados em interpretações marcadas como revisão manual e possuem evidência na descrição da habilidade. Eles **ainda não foram adicionados ao índice** e não devem ser tratados como provedores já disponíveis no recomendador.

### Exclusões importantes da varredura

Não foram promovidos como disrupção inimiga:
- efeitos que apenas encerram a própria armadilha/prisão quando o inimigo age;
- substituições da própria habilidade do usuário;
- remoção de chakra ou stacks sem relação com cancelamento/remoção de habilidades;
- stun de habilidades que não implica cancelamento da habilidade em si.

### Próxima implementação recomendada

Separar os novos registros por operação — atraso, negação de efeitos não-danosos, supressão de cura, supressão de dano, supressão defensiva e supressão de counter/reflexão — antes de ampliar o índice. Em seguida, adicionar testes positivos e negativos para cada escopo, sem misturar supressão de efeito com cancelamento de habilidade.


## Caso de conflito confirmado para modelagem: Konohamaru (S)

A habilidade `sarutobi-konohamaru-s--shuriken-shadow-clone-barrage-3` pune por 2 turnos um inimigo que receba uma nova habilidade benéfica de um membro da própria equipe, causando 15 de dano.

O grafo atual não registra conflito com os seguintes provedores:

| Provedor | Interação com o gatilho de Konohamaru | Classificação |
|---|---|---|
| Young Konan (S) — Winding Paper Shuriken | O alvo ignora todos os efeitos benéficos por 1 turno | Conflito direto, se o alvo e a janela coincidirem |
| Yamashiro Aoba (S) — Chakra Imbued Kunai | Após receber habilidade de counter/reflexão/invulnerabilidade, o alvo ignora efeitos benéficos por 1 turno | Conflito condicional, se o gatilho de Aoba ocorrer durante a janela de Konohamaru |
| Kitsuchi (S) — Granite Fist | Anula efeitos não-danosos de qualquer nova habilidade usada pelo alvo por 1 turno | Conflito provável, condicionado à mesma habilidade/alvo e à janela ativa |

Outros supressores limitados à próxima habilidade ofensiva — Tobi (S) Kamui Snare, Edo Tensei Hanzo (S) Salamander Swallow e Yamanaka Inoichi (S) Mental Invasion — podem bloquear o componente benéfico quando a habilidade ofensiva usada pelo inimigo também concede esse tipo de efeito. Esses casos exigem ressalva explícita e não devem ser generalizados para qualquer habilidade benéfica.

**Proposta de relação:** `beneficial_effect_punishment_trigger_conflict`, com evidência do gatilho consumidor e do efeito supressor, e ressalvas sobre mesmo inimigo, origem aliada do buff e sobreposição temporal. Essa relação deve ser classificada como conflito, nunca como sinergia positiva.


## Implementação concluída: conflito de gatilho de efeito benéfico

A análise foi convertida em código e dados:

- Nova família de relação: `beneficial_effect_punishment_trigger_conflict`.
- Dois pares adicionados para Konohamaru (S) — Shuriken Shadow Clone Barrage:
  - Young Konan (S) — Winding Paper Shuriken;
  - Yamashiro Aoba (S) — Chakra Imbued Kunai.
- Aoba (S) foi incluída no índice de utilitários como `conditional_enemy_beneficial_effect_suppression`, com escopo condicional após counter, reflexão ou invulnerabilidade.
- O grafo passou de 2.399 para 2.401 relações candidatas.
- O índice de disrupção passou de 27 para 28 registros.
- O teste automatizado foi atualizado para exigir os dois pares, validar o gatilho condicional de Aoba e rejeitar Kitsuchi (S) — Granite Fist como falso positivo.

### Validação realizada nesta atualização

A conferência estrutural dos arquivos atualizados confirmou:
- total do resumo igual ao número real de relações;
- IDs sequenciais e sem duplicidade;
- exatamente dois pares na nova família;
- evidência de consumidor e provedores presente nas descrições oficiais e em interpretações revisadas manualmente;
- nenhum par indevido com Granite Fist;
- índice com 28 registros e Aoba no escopo condicional correto.

**Limitação:** o script Node `scripts/testar-grafo-sinergias.mjs` foi atualizado, mas não foi executado neste ambiente. A validação acima foi feita sobre os dados e as condições de teste; não deve ser confundida com uma execução integral do script.
