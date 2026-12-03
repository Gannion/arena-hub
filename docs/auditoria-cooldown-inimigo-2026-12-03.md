# Auditoria de preparação por cooldown inimigo — 03/12/2026

## Lacuna identificada

A auditoria anterior cobria suporte de cooldown para aliados, mas o gerador não possuía uma família para habilidades que recebem bônus quando o cooldown do inimigo está aumentado ou paralisado. A revisão de todas as descrições/efeitos identificou duas consumidoras explícitas de Ameyuri (S):

- **Silent Dual Sword Rampage**: +10 dano se o inimigo estiver com cooldown aumentado ou paralisado.
- **Lightning Rain**: +10 dano contra inimigos com cooldown paralisado.

Essa condição é diferente de paralisar o personagem. Também é diferente de aumentar o cooldown da própria habilidade do provedor.

## Alteração implementada

Foi adicionada a relação candidata `enemy_cooldown_setup` em `scripts/gerar-grafo-sinergias.mjs`, com estas salvaguardas:

1. A condição do consumidor é extraída do trecho de dano adicional, para não confundir efeitos base da própria habilidade com a condição do bônus.
2. Aumento de cooldown e paralisação de cooldown são reconhecidos separadamente.
3. Paralisação do personagem não é aceita como cooldown paralisado.
4. Penalidade de cooldown da própria habilidade do provedor não é aceita como aumento do cooldown inimigo.
5. O provedor precisa ter alvo inimigo explícito ou, quando o alvo é mixed, evidência literal que ligue o aumento à habilidade usada pelo inimigo.
6. Variantes do mesmo personagem não são pareadas entre si.
7. Todos os resultados continuam candidatos e preservam ressalvas de alvo, janela, duração e ordem.

A aplicação recebeu o rótulo **Preparação por cooldown inimigo** para exibir essa relação no detalhamento das duplas.

## Pares esperados após regeneração

### Silent Dual Sword Rampage — aumento OU paralisação

Onze provedores candidatos:
- Sarutobi Asuma (S) — Ash Pile Burning
- Darui (S) — Black Panther Lightning
- Uchiha Sasuke (S) — Lightning Blade
- Uchiha Sasuke (S) — Flying Corrupt Chidori
- Kisame Body Double (S) — Explosive Water Shock Wave
- Edo Tensei Zabuza (S) — Executioner Strike
- Edo Tensei Kinkaku (S) — Bashosen: Coil of Fire
- Edo Tensei Itachi (S) — Izanami
- Sennin Kabuto (S) — Sage Art: White Rage
- Karatachi Yagura — Bloodshed

Ressalvas específicas:
- **Izanami** aumenta o cooldown da habilidade counterada, não todos os cooldowns do inimigo.
- **Bloodshed** aplica o aumento condicionalmente se o inimigo não usar nova habilidade.
- **Bashosen: Coil of Fire** termina no inimigo quando ele usa nova habilidade; validar se o aumento ainda está ativo no momento do bônus.
- **Explosive Water Shock Wave** e **Summoning: Kyodaigumo** afetam o cooldown de habilidades novas usadas pelo inimigo; a janela precisa coincidir com o ataque beneficiado.
- **Sage Art: White Rage** aumenta cooldown e paralisa o personagem. Só o aumento de cooldown satisfaz esta consumidora; a paralisia do personagem não deve ser interpretada como paralisação do cooldown.

### Lightning Rain — apenas cooldown paralisado

Dois provedores candidatos:
- Uchiha Sasuke (S) — Lightning Blade
- Uchiha Sasuke (S) — Flying Corrupt Chidori

Aumento simples de cooldown não satisfaz a condição. A paralisia do personagem por Sage Art: White Rage também não satisfaz a condição de cooldown paralisado.

## Testes de regressão adicionados

`scripts/testar-grafo-sinergias.mjs` exige:
- exatamente dois candidatos para Lightning Rain, ambos os provedores Sasuke que paralisam cooldowns;
- ausência de provedores que apenas aumentam cooldown para Lightning Rain;
- ausência de Sage Art: White Rage como provedor de cooldown paralisado;
- candidatos para Silent Dual Sword Rampage com evidência literal integral;
- presença de Bloodshed como aumento condicional elegível;
- ausência de Spider Web, pois seu aumento é do cooldown da própria Spider Web;
- ausência de pares entre habilidades da mesma variante de Ameyuri.

## Limite da conclusão

Os pares não são sinergias confirmadas. A existência do estado de cooldown aumentado/paralisado, sua duração, a identidade do alvo e a ordem de resolução precisam ser confirmadas em partidas. A auditoria automatizada confirma consistência da classificação e das evidências, não o resultado final do combate.


## Refinamento final dos 13 pares — escopo e temporalidade

A matriz continua com 11 pares para Silent Dual Sword Rampage e 2 para Lightning Rain. Os caveats agora são específicos para os provedores com condições não intercambiáveis:

- **Summoning: Kyodaigumo** e **Explosive Water Shock Wave:** só aumentam o cooldown quando o inimigo usa uma nova habilidade após a ativação do provedor. A habilidade de Ameyuri precisa atingir o mesmo inimigo depois desse evento e dentro da janela.
- **Bloodshed:** só aumenta cooldown se o inimigo não usar nova habilidade durante a condição; se o inimigo agir, ocorre o ramo alternativo de cura permanente.
- **Bashosen: Coil of Fire:** termina no inimigo quando ele usa nova habilidade. A ordem entre aplicar o aumento, terminar o efeito e Ameyuri atacar precisa ser confirmada.
- **Izanami:** aumenta somente o cooldown atual da habilidade que foi counterada com sucesso; não é aumento global de todos os cooldowns.
- **Sage Art: White Rage:** aumenta cooldown em 1; a paralisia do personagem é efeito separado e não satisfaz por si só o requisito de cooldown paralisado.
- **Lightning Blade** e **Flying Corrupt Chidori:** são os únicos provedores atuais para Lightning Rain porque paralisam cooldowns ativos; aumento simples não atende à condição.

A suíte de regressão agora exige essas ressalvas específicas além da contagem e da distinção entre aumento e paralisação. Os 13 pares continuam candidatos condicionais, aguardando validação de ordem em partidas.
