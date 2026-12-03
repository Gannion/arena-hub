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
