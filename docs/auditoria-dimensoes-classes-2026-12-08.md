# Auditoria de dimensões de classe — 2026-12-08

## Objetivo

Ampliar o relatório automatizado de cobertura para mostrar como os metadados de classe estão distribuídos no catálogo, sem converter rótulos descritivos em regras de jogo não comprovadas.

## O que passa a ser medido

O script `scripts/auditar-cobertura-simulador.mjs` agora acrescenta `class_audit` ao JSON:

- frequência de cada token literal de `effect_type`;
- famílias normalizadas (Physical, Chakra, Mental e Affliction);
- traits separados das famílias (por exemplo, Helpful, Harmful, Control, Action, Instant, Melee e Ranged);
- marcadores com asterisco preservados;
- regras especiais ainda não modeladas;
- habilidades sem metadados de classe;
- lista individual de habilidades com marcadores/exceções.

O relatório mantém também a cobertura de elegibilidade existente, com as listas de habilidades suportadas e bloqueadas.

## Regra de segurança semântica

A auditoria é descritiva. Não presume que:

- `Helpful` seja sinônimo universal de habilidade defensiva;
- `Harmful` seja sinônimo universal de habilidade ofensiva;
- `Action` e `Instant` sejam intercambiáveis ou determinem, sozinhos, a ordem de resolução;
- `Melee` e `Ranged` definam alcance de alvo sem uma regra de execução correspondente;
- tokens com asterisco tenham o mesmo comportamento do token sem asterisco.

Essas distinções precisam ser verificadas contra regras oficiais e casos de habilidade concretos antes de alterar elegibilidade ou resolução.

## Resultado esperado

A execução de cobertura passa a fornecer uma fila objetiva de revisão por token e exceção. Isso evita auditorias baseadas em exemplos isolados e permite priorizar a implementação pelo volume real de habilidades afetadas.

## Validação

A alteração foi registrada no commit `5dd383a2e0001047b7bd0a8892d709e2830e80c9`. A validação de execução depende da próxima execução do workflow de auditoria; este documento não declara os testes aprovados.
