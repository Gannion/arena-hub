# Auditoria de marcadores e regras especiais de classe — 2026-12-08

## Resultado da inspeção

O catálogo contém 1.031 habilidades revisadas. A leitura de `effect_type` encontrou:

- 53 habilidades com pelo menos um marcador de classe por asterisco.
- 14 ocorrências de `Instant*`, 23 de `Affliction*`, 4 de `*Instant`, 1 de `Action*`, 6 de `Melee*`, 1 de `*Action`, 2 de `Ranged*` e 2 de `*Affliction`.
- 3 habilidades com regras especiais explícitas: `CanOnlyBeStunnedByHelpfulStuns`, `enemyBypass` e `allyBypass`.

O significado operacional dos asteriscos não está documentado de forma suficiente para removê-los ou equipará-los à classe sem asterisco. Portanto, o perfil preserva o token literal e a correspondência de classes é exata: `Affliction*` não é tratada como `Affliction`, e `Instant*` não é tratada como `Instant`.

## Alteração aplicada ao simulador

A função `abilityClassProfile` preserva separadamente:

- `classModifiers`: tokens com asterisco no início ou no fim;
- `unmodeledRules`: regras especiais de stun/bypass sem resolução própria.

Um asterisco isolado não bloqueia a execução de efeitos que já estejam estruturados, revisados e suportados pelo motor. Isso evita descartar habilidades cujos efeitos explícitos são reproduzíveis (por exemplo, Karasu Knives e Crystal Clone), sem inventar equivalência de classes para efeitos de stun/counter.

As regras especiais `CanOnlyBeStunnedByHelpfulStuns`, `enemyBypass` e `allyBypass` continuam bloqueando a elegibilidade do simulador até que seu comportamento seja implementado e testado.

## Testes de regressão adicionados

- `Affliction*` não pode corresponder automaticamente a `Affliction`.
- O token original com asterisco continua consultável por correspondência exata.
- Efeitos estruturados e suportados não são bloqueados apenas pela presença de asterisco.
- `CanOnlyBeStunnedByHelpfulStuns`, `enemyBypass` e `allyBypass` bloqueiam a elegibilidade.
- O perfil preserva os marcadores literais para auditoria.

## Próxima etapa técnica

Investigar individualmente a semântica dos marcadores na fonte oficial. Em paralelo, ampliar a cobertura de Helpful/Harmful, regras Action/Instant e alcance. Nenhuma regra especial deve ser inferida apenas pelo nome do token.

## Limite desta entrega

Esta alteração não afirma que o simulador reproduz todas as regras do Naruto Arena. Ela preserva distinções do catálogo, evita equivalências indevidas e impede que três regras especiais conhecidas sejam tratadas como habilidades comuns até que tenham implementação própria.
