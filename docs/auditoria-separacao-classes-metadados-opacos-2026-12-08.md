# Separação de classes funcionais e metadados opacos — 2026-12-08

## Problema encontrado

A auditoria de 1.031 habilidades identificou tokens em `effect_type` que não pertencem ao vocabulário funcional conhecido, incluindo marcadores de markup como `_$1`, `__$`, `$_2` e `$__`. Também há tokens especiais explícitos, como `enemyBypass`, `allyBypass` e `CanOnlyBeStunnedByHelpfulStuns`.

Tratar todo item de `effect_type` como classe funcional permite que metadados de origem contaminem a correspondência de escopos e a interpretação de habilidades.

## Correção aplicada

O perfil de classe do simulador agora separa:

- `classes`: somente vocabulário conhecido (famílias, timing, alcance e traits);
- `classModifiers`: tokens com asterisco, preservados literalmente e sem equivalência automática;
- `unmodeledRules`: regras especiais conhecidas que continuam bloqueando simulação até terem lógica própria;
- `unknownTokens`: tokens opacos/inesperados, preservados para auditoria mas excluídos de correspondência de classe.

O auditor em lote agora agrega os tokens desconhecidos por frequência e lista as habilidades afetadas.

## Regra de segurança

Tokens desconhecidos não são descartados do dado original e não são convertidos em classes. Eles também não recebem comportamento presumido. Isso permite corrigir o parser posteriormente sem perder evidência do catálogo.

A classificação de ofensividade também deixa de considerar automaticamente uma habilidade Helpful como ofensiva apenas porque possui uma família Physical/Chakra/Mental/Affliction. A semântica das classes continua sujeita a validação com as regras do jogo.

## Testes de regressão

Foram adicionados casos para:
- impedir que `CustomTag` seja aceito como classe consultável;
- manter tokens desconhecidos em `unknownTokens`;
- impedir que placeholders alterem escopos `non_mental`;
- manter asteriscos separados da classe sem asterisco;
- impedir que Helpful seja classificado automaticamente como ofensivo.

## Limite

Esta correção não limpa nem reescreve o catálogo canônico. Ela corrige a camada de interpretação do simulador e torna os metadados suspeitos visíveis para revisão posterior.
