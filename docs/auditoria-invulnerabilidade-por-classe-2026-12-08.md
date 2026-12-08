# Auditoria de invulnerabilidade por classe — 2026-12-08

## Escopo implementado

O motor agora diferencia invulnerabilidade universal de invulnerabilidade restrita a habilidades ofensivas.

Quando a descrição revisada informa que o personagem fica invulnerável a habilidades ofensivas, o estado é armazenado como `invulnerabilityScopes: offensive`. Na resolução de cada efeito, o motor verifica a classe da habilidade atacante. Habilidades ofensivas são bloqueadas integralmente; habilidades fora desse escopo não são bloqueadas por essa proteção.

A invulnerabilidade universal existente continua usando o estado global anterior. A classe restrita não é convertida em invulnerabilidade universal.

## Regressões

O teste usa:
- uma habilidade Physical/Instant com dano e stun, que deve ser bloqueada;
- uma habilidade marcada como Control, fora do escopo ofensivo, cujo dano deve continuar sendo aplicado.

O teste também confirma que a interpretação literal "habilidades ofensivas" é elegível e que a invulnerabilidade permanece vinculada ao escopo.

## Limites

- O escopo ofensivo é definido pela camada atual de classes do simulador (família de efeito, excluindo Passive e Control).
- A invulnerabilidade a habilidades defensivas ainda não foi implementada; não foi equiparada automaticamente a Helpful.
- Interações com supressão de invulnerabilidade precisam continuar respeitando as regras específicas de cada habilidade.

## Validação

A auditoria automatizada passou 12/12 verificações após os testes de regressão. Isso confirma o escopo implementado, não cobertura total das habilidades que usam invulnerabilidade.
