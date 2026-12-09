# Auditoria do simulador — linha de base e fila de cobertura

## Linha de base verificada

Auditoria automatizada executada em 2026-12-09 no commit `6c779a03a5109f928115b80f1f5ef74c026f216c`.

- Resultado: **15/15 verificações aprovadas**.
- Catálogo: 236 variantes e 1.071 habilidades.
- Interpretações: 1.071 registros; 1.043 revisados manualmente e 28 pendentes.
- Efeitos estruturados: 1.755.
- Cobertura do simulador: **352 habilidades suportadas (32,87%)** e 719 bloqueadas.
- Missões: 258 registros oficiais e 258 registros canônicos.

A aprovação confirma as regressões automatizadas cobertas. Não confirma que as 352 habilidades já foram comparadas em partidas reais, nem que as 719 restantes sejam todas implementáveis sem ampliar o motor.

## Fila de cobertura — efeitos encontrados nas habilidades bloqueadas

Os números abaixo são ocorrências de tipos de efeito no relatório de bloqueios; não representam necessariamente a mesma quantidade de habilidades, pois uma habilidade pode conter vários efeitos.

| Tipo de efeito | Ocorrências |
|---|---:|
| ability_replacement | 35 |
| conditional_damage_bonus | 20 |
| effect_termination | 15 |
| stun | 14 |
| damage_reduction | 12 |
| reactive_damage | 12 |
| damage | 11 |
| invisibility | 11 |
| life_steal | 10 |
| mechanic_suppression | 9 |
| stacking | 9 |
| use_limit | 9 |
| delayed_damage | 8 |
| ability_improvement | 7 |
| invulnerability | 7 |
| stack_application | 7 |
| stun_immunity | 7 |
| conditional_damage | 6 |
| conditional_damage_amplification | 6 |
| cost_increase | 6 |

## Ordem de implementação recomendada

1. **Conditional damage bonus** — ampliar gatilhos somente quando o texto revisado identificar de forma inequívoca a condição, alvo, janela e valor. Criar testes para cada padrão novo.
2. **Stun e dano** — revisar os casos que combinam tipos de alvo e escopos diferentes; não remover a proteção contra habilidades de escopo desconhecido.
3. **Damage reduction e reactive damage** — modelar duração, gatilho e lado de origem; testar a passagem de turno para ambas as equipes.
4. **Ability replacement e ability improvement** — tratar como mudanças de estado de habilidades, vinculadas à habilidade correta e com início/fim explícitos. Não inferir substituições pelo nome.
5. **Effect termination, stacking e use limits** — exigir identidade do estado, condição de consumo e limite de uso explícitos.
6. **Invisibility, life steal e mechanic suppression** — só habilitar depois de especificar quais ações são ocultadas, como a cura é calculada e quais mecânicas são suprimidas.

## Critérios para liberar uma mecânica

- A interpretação precisa estar marcada como `manually_reviewed`.
- Alvo, valor, duração, gatilho, escopo e condição devem vir de evidência explícita; campo ausente não vira suposição.
- A mecânica deve ter testes positivos, negativos e de transição de turno.
- A habilidade só entra na cobertura quando todos os seus efeitos forem reproduzidos; efeitos mistos ou parcialmente suportados continuam bloqueados.
- A validação automatizada deve passar antes de ampliar a elegibilidade.

## Validação das missões

A interface agrupa missões por nível em elementos recolhíveis. A regressão de interface verifica cards compactos, badge do nível, contagem, estado recolhido inicial e preservação dos grupos abertos durante atualizações de busca. A integridade do catálogo continua sendo verificada separadamente contra o snapshot oficial.
