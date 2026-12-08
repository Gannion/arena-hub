# Auditoria de imunidade a efeitos não-danosos — 2026-12-08

## Mecânica separada de invulnerabilidade

O catálogo diferencia "ignorar todos os efeitos exceto dano" de invulnerabilidade. A primeira mecânica impede a aplicação de efeitos não-danosos; dano direto continua sendo aplicado. O simulador agora representa essa janela como `effect_immunity` com escopo explícito `all_except_damage`.

## Escopo implementado

A implementação cobre apenas imunidade imediata no próprio personagem, com duração revisada e evidência explícita de ignorar todos os efeitos exceto dano. O estado guarda a origem e expira no fim da janela.

Na resolução de efeitos, efeitos não-danosos vindos da equipe adversária são bloqueados no alvo protegido. Efeitos de dano direto, perfurante, affliction, dano atrasado/contínuo e dano condicional continuam seguindo seus próprios mecanismos.

## Casos deliberadamente fora do escopo

- Imunidade ativada por reuso de habilidade durante um estado anterior (Eternal Mangekyou).
- Proteção para que os efeitos das próprias habilidades não possam ser ignorados (Byakugan: Enhanced Vision). Isso não é imunidade recebida.
- Imunidade a dano, que continua sendo tratada por `damage_immunity`/invulnerabilidade e não por este tipo.

## Regressões

O teste automatizado verifica que:
- o efeito é elegível apenas com escopo explícito e duração;
- a variante condicionada por reuso não é tratada como imediata;
- a proteção dos próprios efeitos não é confundida com imunidade recebida;
- um stun inimigo é bloqueado;
- dano direto do mesmo turno continua reduzindo a vida.

## Limite

A expressão "ignorar todos os efeitos exceto dano" é aplicada somente às categorias de efeito já estruturadas pelo motor. Efeitos compostos ainda não suportados continuam fora do simulador; a imunidade não amplia artificialmente a cobertura deles.
