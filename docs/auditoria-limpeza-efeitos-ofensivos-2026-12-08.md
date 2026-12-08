# Implementação conservadora de limpeza de efeitos ofensivos — 2026-12-08

## Escopo implementado

O simulador agora reconhece uma forma estrita de `effect_removal`: limpeza imediata de todos os efeitos ofensivos ativos no próprio personagem ou em um aliado, quando a interpretação revisada descreve explicitamente "efeitos ofensivos", sem gatilho condicional e sem restringir o texto à remoção de habilidades.

O normalizador transforma essa evidência em `scope: all_offensive_effects`. O motor não presume que expressões como "habilidades ofensivas", "habilidades defensivas", "habilidades Affliction" ou "todas as habilidades aliadas" sejam limpeza de efeitos. Esses casos continuam fora do escopo até que exista um modelo de remoção de skills separado.

## Como a limpeza funciona

A remoção é limitada a estados com proveniência rastreável para a equipe adversária do alvo. O motor limpa, quando a origem inimiga é identificável:

- stun;
- marcas e bônus vinculados a marcas;
- dano preparado contra o alvo;
- stacks aplicados pelo adversário;
- aumento de custo de habilidades;
- supressões de mecânica;
- dano contínuo e dano atrasado;
- efeitos reativos hostis;
- redução do dano causado pelo alvo, quando vinculada a uma origem inimiga.

Efeitos próprios ou de aliados são preservados. Estados sem origem rastreável não são apagados por aproximação. Os registros de stun e supressão passaram a guardar explicitamente o lado de origem para permitir essa distinção.

## Limitações intencionais

- Remoção de habilidades/skills não foi implementada por este caminho.
- Limpezas condicionadas ao uso de outra habilidade (por exemplo, Kamui durante Tobi Sharingan) não são tratadas como imediatas.
- A implementação não remove buffs próprios nem estados sem proveniência confiável.
- A expressão genérica "todos os efeitos ofensivos" é interpretada como estados hostis ativos rastreados; não significa remoção de dano já recebido ou alteração retroativa de vida.

## Regressões

O teste automatizado cria um cenário com:
1. um aliado que recebe redução de dano própria;
2. um inimigo que aplica stun ao primeiro aliado;
3. um segundo aliado que usa a limpeza no alvo atordoado.

As asserções exigem que o stun inimigo seja removido, que a redução de dano própria permaneça e que o log registre a limpeza. Também há verificações negativas para remoção de habilidades e para limpeza condicionada.

## Próxima etapa

Implementar remoção de habilidades como uma mecânica separada, com filtros de classe e lado (próprias, aliadas, inimigas, ofensivas, defensivas, Affliction). Depois, modelar imunidades a efeitos e supressões não-danosas, preservando diferenças entre ignorar, remover, impedir aplicação e encerrar um efeito já ativo.
