# Roadmap técnico — auditoria e cobertura do simulador

## Linha de base verificada

Auditoria automatizada executada em 2026-12-09 no commit `869b6cf434b9029c11d54a0d948f1d59085fb5f7`.

- Resultado: **15/15 verificações aprovadas**.
- Catálogo: 236 variantes e 1.071 habilidades.
- Interpretações: 1.071 registros; 1.043 revisados manualmente e 28 pendentes.
- Efeitos estruturados: 1.759; condições estruturadas: 5.
- Cobertura do simulador: **354 habilidades suportadas (33,05%)** e 717 bloqueadas.
- Grafo heurístico: 1.421 relações candidatas em 219 variantes consumidoras. São candidatas para revisão, não sinergias confirmadas.
- Missões: 258 registros oficiais e 258 registros canônicos.
- Major Update 2.1.4: 8 variantes, 40 habilidades; 12 revisadas e 28 pendentes.

A aprovação confirma as regressões automatizadas cobertas. Não confirma que as habilidades suportadas já foram comparadas em partidas reais, nem que as habilidades bloqueadas sejam todas implementáveis sem ampliar o motor.

## Entrega concluída nesta rodada — sequência da Ino

Duas habilidades antes bloqueadas foram decompostas a partir das descrições oficiais e das notas de revisão já existentes:

- **Change of Heart:** atordoamento do alvo por 3 turnos; supressão de redução de dano e invulnerabilidade pelo mesmo período; substituição temporária da própria habilidade por Art of the Valentine durante 2 turnos.
- **Art of the Valentine:** 25 de dano base e +5 contra o alvo atordoado por Change of Heart, totalizando 30.

A sequência foi adicionada ao teste de integração do simulador: aplicação dos estados, bloqueios defensivos, substituição, disponibilidade da habilidade substituta no turno seguinte e dano condicional. A validação também atualizou as contagens do grafo afetadas pela nova decomposição.

**Resultado:** as duas habilidades passaram a ser aceitas pelo motor e a cobertura subiu de 352 (32,87%) para **354 (33,05%)**. O CI do commit acima passou em **15/15 verificações**.

## Próximas prioridades

1. **Conditional damage bonus — ampliar casos seguros.** O gatilho de atordoamento por habilidade nomeada agora está coberto pela sequência da Ino. Próximos casos devem ser escolhidos individualmente, com valor, alvo e condição explícitos.
2. **Ability replacement.** Expandir substituições temporárias e condicionais somente quando a habilidade substituta estiver cadastrada, revisada e com janela explícita. Não inferir substituições pelo nome.
3. **Stun e supressão de mecânicas.** Validar diferenças entre atordoar o personagem e atordoar classes específicas de habilidades; testar duração e expiração em ambos os lados.
4. **Damage reduction e reactive damage.** Revisar gatilhos, origem, alvo e passagem de turno, com testes positivos e negativos.
5. **Effect termination, stacking e use limits.** Exigir identidade do estado, regra de consumo e limite explícitos.
6. **Invisibility e life steal.** Não habilitar em lote; especificar quais ações são ocultadas e como a cura é calculada antes de modelar.

## Critérios para liberar uma mecânica

- A interpretação precisa estar marcada como `manually_reviewed`.
- Alvo, valor, duração, gatilho, escopo e condição devem vir de evidência literal; campo ausente não vira suposição.
- A mecânica deve ter testes positivos, negativos e de transição de turno.
- A habilidade só entra na cobertura quando todos os seus efeitos forem reproduzidos; efeitos mistos ou parcialmente suportados continuam bloqueados.
- A validação automatizada deve passar antes de ampliar a elegibilidade.
- Sinergias encontradas pelo grafo permanecem candidatas até revisão manual e validação em partidas.

## Validação das missões

A interface agrupa missões por nível em elementos recolhíveis. A regressão de interface verifica cards compactos, badge do nível, contagem, estado recolhido inicial e preservação dos grupos abertos durante atualizações de busca. A integridade do catálogo continua sendo verificada separadamente contra o snapshot oficial.
