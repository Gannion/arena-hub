# Auditoria conservadora de marcadores e regras especiais de classe — 2026-12-08

## Resultado da inspeção

O catálogo contém 1.031 habilidades revisadas. A leitura de `effect_type` encontrou:

- 53 habilidades com pelo menos um marcador de classe por asterisco.
- 14 ocorrências de `Instant*`, 23 de `Affliction*`, 4 de `*Instant`, 1 de `Action*`, 6 de `Melee*`, 1 de `*Action`, 2 de `Ranged*` e 2 de `*Affliction`.
- 3 habilidades com regras especiais explícitas: `CanOnlyBeStunnedByHelpfulStuns`, `enemyBypass` e `allyBypass`.

Os asteriscos aparecem em posições diferentes e associados a classes diferentes. Não há base para remover o marcador, converter automaticamente para a classe sem asterisco ou supor que todos os marcadores tenham o mesmo significado.

## Alteração aplicada ao simulador

A função `abilityClassProfile` agora preserva separadamente:

- `classModifiers`: tokens de classe com asterisco no início ou no fim;
- `unmodeledRules`: regras especiais de stun/bypass que ainda não possuem resolução própria.

`abilitySupport` recusa simular habilidades com marcadores de asterisco ainda não modelados e com regras especiais de classe não implementadas. A exceção atual é `Melee*`: ela continua preservada como token distinto e não corresponde automaticamente a `Melee`; habilidades cujo comportamento reativo já é reproduzido (como Crystal Clone) não são bloqueadas apenas por esse token, pois o efeito executado não depende da classe Melee da própria habilidade. Os demais marcadores permanecem bloqueados até validação individual.

As classes comuns continuam em dimensões separadas: família (Physical/Chakra/Mental/Affliction), tempo (Instant/Action/Passive), alcance (Melee/Ranged) e características (Helpful/Harmful/Control). Nenhuma semântica foi inventada para os asteriscos ou para os bypass.

## Testes de regressão adicionados

- `Instant*` e `*Action` precisam bloquear a elegibilidade.
- `Melee*` deve continuar distinto de `Melee`, sem bloquear efeitos reativos independentes dessa classe; o caso oficial Crystal Clone permanece coberto por teste.
- `CanOnlyBeStunnedByHelpfulStuns`, `enemyBypass` e `allyBypass` precisam bloquear a elegibilidade.
- O perfil precisa preservar o marcador e a regra especial para auditoria.
- As classes sem exceção continuam usando a correspondência exata existente.

## Próxima etapa técnica

Investigar as exceções individualmente na fonte oficial e modelar apenas as que tiverem semântica verificável. Em paralelo, ampliar a cobertura de Helpful/Harmful, regras Action/Instant e alcance; não transformar ausência de dados em compatibilidade presumida.

## Limite desta entrega

Esta alteração não afirma que o simulador reproduz todas as regras do Naruto Arena. Ela fecha uma rota de falso positivo: habilidades com marcadores especiais conhecidos não serão executadas como se fossem habilidades comuns até que a exceção esteja implementada e testada. A exceção delimitada de `Melee*` preserva apenas interações que não dependem dessa classe e mantém a correspondência exata de classes.
