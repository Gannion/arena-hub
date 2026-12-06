# Camada central de classes das habilidades

## Alteração aplicada

O motor passou a expor uma leitura centralizada das classes de cada habilidade por meio de:

- `abilityClassProfile(ability)`: separa famílias de efeito (`Physical`, `Chakra`, `Mental`, `Affliction`) das demais características e preserva classes desconhecidas.
- `abilityMatchesClassScope(ability, scope)`: avalia correspondência exata, escopos negativos (`non_mental`, `non_chakra`, `non_physical`, `non_affliction`) e escopo ofensivo.

A classificação ofensiva permanece conservadora: exige ao menos uma família de efeito conhecida e não aceita habilidades marcadas como `Passive` ou `Control`. Classes como `Instant`, `Action`, `Melee` e `Ranged` não são confundidas com famílias de dano.

## Integração

- Stun e seus escopos agora usam a mesma função de correspondência.
- Counters, reflexões e outros efeitos reativos usam a mesma função para avaliar os escopos declarados.
- Classes não reconhecidas são preservadas e podem ser comparadas literalmente; não são descartadas nem convertidas em uma família conhecida.

## Regressões adicionadas

Os testes cobrem:
- separação entre Physical, Chakra, Mental e Affliction;
- separação entre Melee e Ranged;
- escopos negativos;
- características de timing;
- classes desconhecidas preservadas;
- Passive não classificada automaticamente como ofensiva.

## Limites que permanecem

Esta entrega centraliza a leitura e a correspondência das classes, mas não afirma que todas as regras oficiais dependentes de classes já estejam simuladas. Ainda precisam de interpretação documental e testes próprios: imunidades por classe, restrições de alcance, exceções especiais (incluindo marcadores com asterisco), regras de Action/Instant e efeitos que dependem de Helpful/Harmful/Control. Nenhuma dessas classes foi promovida a comportamento de jogo sem evidência.

A execução completa da suíte deve ser confirmada pelo GitHub Actions; a consulta de execuções associadas aos commits desta alteração ainda não retornou uma execução disponível.
