# Refinamento de preparação por stun — 03/12/2026

## Problema encontrado

A família `setup_payoff_stun` tinha **1.201 candidatos**. A geração usava qualquer menção a “stun/atordoamento” no texto de uma habilidade consumidora e qualquer efeito cujo tipo/evidência contivesse “stun”. Isso confundia:
- atordoar o personagem inteiro;
- atordoar somente habilidades Physical, Chakra, Mental ou ofensivas;
- uma habilidade que aplica stun por conta própria;
- um efeito reativo que só aplica stun depois de cancelar outra habilidade;
- sequências nomeadas internas ao próprio kit.

## Consumidores externos mantidos

A revisão identificou somente dois consumidores genéricos de um inimigo já atordoado:
- Hatake Kakashi (S) — **Finishing Raikiri**: bônus de dano se o inimigo estiver atordoado; também possui sequência interna alternativa com Lightning Beast Fang.
- Konan (S) — **Sword of Paper**: bônus de dano se o inimigo estiver atordoado.

Os demais casos foram excluídos da família externa:
- Change of Heart, Giant Snake Bind, Mind Body Switch e Sage Art: Mystical Palm aplicam o stun; não são consumidores que precisam de stun prévio.
- Cloth Binding atordoa habilidades do inimigo, não exige que o personagem esteja atordoado.
- Doki Ghosts exige a sequência nomeada com Demonic Flute Illusion, dentro do kit de Tayuya.
- Mace Crush exige Starch Syrup Capturing Field, dentro do kit de Izumo e Kotetsu.

As duas sequências internas são reconhecidas pelo Montador por `explicitInternalCombos`, e agora têm regressões específicas.

## Provedores de stun completo

Somente os seguintes 14 provedores entram no cruzamento genérico:
1. Yamanaka Ino — Change of Heart
2. Tsuchi Kin — Needle and Bell Trap
3. Shiore Orochimaru — Giant Snake Bind
4. Kimimaro — Dance of the Clematis
5. Tsurugi Misumi — Tighten Joints
6. Orochimaru — Constrict and Bite
7. Sandaime Hokage — Dead Demon Consuming Seal
8. Cursed Seal Sasuke — Dark Void
9. Uchiha Itachi — Tsukuyomi
10. Yamanaka Ino (S) — Mind Body Switch
11. Edo Tensei Kuriarare (S) — Wire Crucifixion
12. Edo Tensei Itachi (S) — Edo Tensei Mangekyou Sharingan
13. Edo Tensei Fuu (S) — Scale Powder Blinding Attack
14. Sennin Kabuto (S) — Sage Art: Mystical Palm

O filtro exclui provedores que apenas atordoam habilidades, como Rasengan, Shadow Sewing, KO Punch e outros efeitos de classe. Também preserva as condições dos provedores: stacks de Wire String, Soft Physique Modification, cancelamento Delayed bem-sucedido, duração e atraso.

## Resultado

| Indicador | Antes | Depois |
|---|---:|---:|
| Candidatos `setup_payoff_stun` | 1.201 | 28 |
| Consumidores externos | 9 | 2 |
| Provedores elegíveis | 134 | 14 |
| Redução de candidatos | — | 97,7% |

Os 28 candidatos são o cruzamento dos dois consumidores com os 14 provedores, mantendo as ressalvas de alvo, condição e duração.

## Regressões adicionadas

- Exatamente 28 candidatos de stun genérico.
- Somente Finishing Raikiri e Sword of Paper como consumidores.
- Change of Heart e Sage Art: Mystical Palm reconhecidos como provedores completos.
- Rasengan de Naruto e Shadow Sewing excluídos porque atordoam habilidades, não o personagem inteiro.
- Doki Ghosts e Mace Crush excluídos do grafo externo por serem sequências internas nomeadas.
- Caso positivo Konan (S) + Needle and Bell Trap; caso negativo Konan (S) + Rasengan.

O teste do Montador também verifica que Doki Ghosts segue Demonic Flute Illusion e Mace Crush segue Starch Syrup Capturing Field dentro dos respectivos kits.

## Limite da conclusão

Os candidatos continuam heurísticos e não garantem que o stun esteja ativo no momento do ataque. Provedores condicionais ou com atraso precisam ser testados em partida para confirmar a ordem de resolução. A descrição do jogo deve ser tratada literalmente: stun de habilidades não equivale a stun do personagem.
