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
