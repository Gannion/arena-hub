# Auditoria de amplificação de dano — 03/12/2026

## Escopo atual

A família `damage_amplification` contém **734 pares candidatos**, distribuídos entre quatro provedores com condições de classe distintas:

| Provedora | Pares | Escopo do bônus |
|---|---:|---|
| Tsuchi Kin — Unnerving Bells | 206 | Dano adicional de habilidades Melee |
| Shizune — Poison Mist | 373 | Dano adicional de habilidades não-Affliction |
| Hatake Kakashi — Summoning: Ninja Dogs | 127 | Dano adicional de habilidades Chakra |
| Yuhi Kurenai — Demonic Illusion: Tree Binding Death | 28 | Dano dobrado de habilidades Mental |

## Condições que precisam coincidir

- **Unnerving Bells:** precisa ser usada um turno após Illusion Bell Needles. A vulnerabilidade Melee resultante é permanente, mas o alvo deve ser o mesmo atingido pela habilidade consumidora.
- **Poison Mist:** o inimigo precisa usar uma nova habilidade ofensiva durante os 3 turnos do veneno. A vulnerabilidade a dano não-Affliction dura apenas 1 turno depois do gatilho; a consumidora precisa atingir o mesmo inimigo nessa janela.
- **Summoning: Ninja Dogs:** o inimigo fica com habilidades não-Mental atordoadas por 1 turno, mas o bônus de dano é exclusivamente para Chakra. O stun não amplia dano Physical ou Mental.
- **Demonic Illusion: Tree Binding Death:** o inimigo precisa ser counterado após a primeira habilidade Physical/Chakra usada em Kurenai ou aliado. O dobro de dano é somente para habilidades Mental durante 2 turnos; o alvo consumidor precisa ser o inimigo counterado.

## Habilidades híbridas com Affliction

Algumas consumidoras possuem classe Affliction junto de Physical, Melee ou Chakra. Elas permanecem candidatas somente pela classe que corresponde ao provedor:
- Unnerving Bells: apenas componente Melee.
- Poison Mist: apenas componente não-Affliction.
- Summoning: Ninja Dogs: apenas componente Chakra.

O grafo agora registra caveat explícito para não atribuir o bônus ao componente Affliction de habilidades híbridas. A regressão verifica as classes efetivas de cada par e exige a ressalva em todos os híbridos.

## Limites

Os 734 pares não são sinergias confirmadas. A correspondência de classe não garante identidade do alvo, coincidência temporal nem que o dano extra seja aplicado à parcela correta de uma habilidade híbrida. A validação estrutural foi adicionada à suíte; a ordem real e a divisão de dano precisam ser confirmadas em partidas.


**Validação:** workflow GitHub Actions **#371** concluiu com sucesso a regressão de escopo de classe dos 734 pares, incluindo ressalvas para habilidades híbridas com Affliction.