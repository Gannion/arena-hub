# Lote B4 — auditoria de cancelamento, substituição e supressão — 03/12/2026

## Resultado da varredura

A busca nas interpretações revisadas encontrou **183 efeitos/condições** com menções a cancelamento, encerramento, substituição, supressão, paralisação ou bloqueio de mecânica. Não são 183 habilidades únicas; vários efeitos pertencem à mesma habilidade composta.

Tipos estruturados com maior volume:
- `ability_replacement`: 75.
- `mechanic_suppression`: 19.
- `effect_termination`: 18.
- `effect_suppression`: 4.
- `healing_suppression`: 3.
- `cooldown_suppression`: 3.
- Outros aparecem como componentes de efeitos compostos.

## Taxonomia — não fundir operações

1. **Substituição de habilidade (75):** uma habilidade do kit é trocada por outra durante uma janela/estado. Ex.: Naruto — Sexy Technique durante Kyuubi's Chakra Awakening; Rock Lee — Fifth Gate Opening → Final Lotus; Kakashi (S) — Lightning Beast Fang → Finishing Raikiri. Não é cancelamento da ação do inimigo.
2. **Encerramento de efeito (18):** termina um efeito já ativo, frequentemente nomeado. Ex.: Sakon — Rest encerra Parasite Demon Technique; Final Lotus encerra Fifth Gate Opening; Shukaku Gaara — Constricting Sand Prison tem condição de término; Danzo (S) — Izanagi termina após duas novas habilidades ofensivas.
3. **Cancelamento/encerramento de habilidade atrasada:** impede uma habilidade atrasada de resolver. Ex.: Yamanaka Ino (S) — Mind Body Switch encerra qualquer habilidade atrasada do inimigo; Sennin Kabuto (S) — Inorganic Reanimation e Sage Art: Mystical Palm cancelam habilidades atrasadas e aplicam stun condicional. Não generalizar para qualquer habilidade instantânea ou efeito já aplicado.
4. **Supressão de mecânica:** impede uma ação/estado do inimigo, como reduzir dano ou ficar invulnerável. Ex.: Jiraiya — Summoning: Toad Mouth Bind; Cursed Seal Mizuki — Puppets Genjutsu; Nara Shikamaru (S) — Expert Analysis; Yamanaka Fu (S) — Quickened Mind Body Switch. É bloqueio de mecânica, não necessariamente remoção de um efeito.
5. **Supressão de efeito:** anula ou altera efeitos sem necessariamente cancelar a habilidade que os originou. Ex.: Yamanaka Inoichi (S) — Mental Invasion faz uma nova habilidade ofensiva curar em vez de causar dano e anula efeitos não danosos; Nara Shikamaru (S) — Long-Range Tactics pode ser encerrada por novo dano não-affliction. Conferir alvo e gatilho.
6. **Supressão de cura:** impede cura ou habilidades de cura por janela específica. Ex.: Edo Tensei Pakura (S) — Scorch Release; Maito Gai (S) — Gate Release. Não é stun geral nem redução de vida.
7. **Paralisação de cooldown:** congela a progressão do cooldown; distinta de aumentar cooldown ou cancelar habilidade.
8. **Bloqueio de defesa:** impede redução de dano/invulnerabilidade; não cancela habilidades nem remove necessariamente a defesa já concedida.
9. **Destruição/remoção de defesa:** remove defesa destrutível já aplicada; não é supressão de mecânica nem encerramento de habilidade.
10. **Desbloqueio de habilidade:** permite usar uma habilidade antes indisponível; não é substituição. Ex.: Naruto — Shadow Clones habilita Rasengan; Sasuke — Sharingan habilita Chidori.

## Regras de compatibilidade

- Cancelamento de habilidade atrasada só combina com um consumidor cuja ação esteja realmente atrasada na janela relevante.
- Encerramento de efeito exige identidade do efeito nomeado ou categoria explicitamente abrangida; não inferir encerramento universal.
- Substituição deve ser lida como alteração do kit do próprio personagem, salvo texto explícito que substitua habilidade do inimigo.
- Supressão de mecânica deve ser cruzada com o tipo de mecânica que o consumidor exige/usa; bloquear invulnerabilidade não significa bloquear redução de dano se a descrição não disser ambos.
- Supressão de cura deve ser separada de dano, stun e remoção de cura já aplicada.
- Bloqueio de defesa, destruição de defesa, remoção de efeitos e cancelamento de habilidade permanecem famílias diferentes.
- Um efeito de supressão aplicado ao inimigo pode habilitar um payoff aliado, mas exige o mesmo alvo, duração, classe e ordem.
- Efeitos próprios de substituição/desbloqueio não geram automaticamente relações externas.

## Casos de atenção

- Kyuubi Naruto: Kyuubi Rage e Kyuubi Chakra se cancelam mutuamente por escolha de modo. Não modelar como remoção externa.
- Itachi: Mangekyo Sharingan pode ser encerrada pela própria habilidade; a auto-terminação é parte do custo/controle de estado.
- Inoichi (S): Mental Invasion altera o resultado de uma habilidade ofensiva inimiga (cura em vez de dano) e anula efeitos não danosos; isso é diferente de stun ou cancelamento.
- Ino (S): Mind Body Switch cancela habilidades atrasadas, não todas as habilidades.
- Kabuto (S): Inorganic Reanimation e Sage Art: Mystical Palm cancelam habilidades atrasadas; o stun adicional só ocorre se o cancelamento for bem-sucedido.
- Shikamaru (S): Expert Analysis reúne supressão de redução de dano/invulnerabilidade e um efeito de counter/reflexão com janela própria; decompor os componentes.
- Omoi (S): Crescent Moon Beheading remove habilidades ofensivas dos próprios aliados; não classificar como cleanse de debuff sem evidência de que remove efeitos negativos aplicados.
- Kushina: Adamantine Sealing Chains remove habilidades defensivas inimigas e torna o alvo invulnerável a outras habilidades por 2 turnos; é uma combinação de ruptura e proteção imposta ao inimigo, não limpeza de aliado.

## Próxima ação no motor

Criar provedores distintos:
- `enemy_delayed_skill_cancellation`
- `named_effect_termination`
- `enemy_mechanic_suppression`
- `enemy_effect_suppression_or_reversal`
- `enemy_healing_suppression`
- `enemy_cooldown_suppression`
- `enemy_defense_lock`
- `destructible_defense_removal`

Manter `ability_replacement` e `ability_unlock` em análise de sequência interna de kit, não como provedores de sinergia externa por padrão. Toda relação candidata deve conter alvo, classe, gatilho, duração e ressalva, e continuar não confirmada até revisão de par.
