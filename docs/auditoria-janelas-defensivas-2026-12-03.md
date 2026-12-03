# Auditoria de janelas de disrupção defensiva — 03/12/2026

## Estado do grafo

Snapshot da auditoria:
- 229 variantes de personagem.
- 1.031 habilidades e 1.031 interpretações revisadas.
- 92 pares candidatos positivos de follow-up em janela defensiva.
- 4 conflitos condicionais de Insect Coffin (cura o alvo quando um aliado faz follow-up).
- 4 conflitos de lockout de Adamantine Sealing Chains (Kushina).
- 2 follow-ups condicionais e 2 conflitos de gatilho de Dust Implode (Tsuchikage).
- Todos os pares permanecem como candidatos heurísticos, não sinergias confirmadas.

A família positiva exige:
- Provedora impede explicitamente o mesmo inimigo de reduzir dano ou ficar invulnerável, ou faz o alvo ignorar efeitos defensivos.
- Consumidora causa dano não perfurante e é Action/Delayed.
- Ataque Instant e dano perfurante são excluídos desta família.
- Mesmo alvo, duração restante e ordem de resolução ainda precisam ser confirmados.

## Provedores positivos identificados

1. Inuzuka Kiba — Dynamic Air Marking
2. Nara Shikamaru — Shadow-Neck Bind
3. Yamanaka Ino — Change of Heart
4. Yamanaka Ino — Chakra Hair Strand Trap
5. Tsuchi Kin — Needle and Bell Trap
6. Kinuta Dosu — Resonating Echo Drill
7. Shiore Orochimaru — Curse Seal
8. Tsurugi Misumi — Soft Physique Modification
9. Yuhi Kurenai — Plant Form Attack
10. Namikaze Minato — Space-Time Marking
11. Sandaime Hokage — Dead Demon Consuming Seal
12. Nidaime Hokage — Water Assault
13. Gaara Rehabilitated — Desert Imperial Funeral
14. Sai (S) — Great Beast Painting: Snake
15. Yamato (S) — Sanctuary Enlightenment Enclosing Palm
16. Yamashiro Aoba (S) — Crow Convergence
17. Ao (S) — Sensing Barrier
18. Sennin Jiraiya (S) — Chou Oodama Rasengan
19. Human Path Pein (S) — Brain Plunder
20. Edo Tensei Jinin (S) — Silent Killing Axe
21. Edo Tensei Itachi (S) — Demonic Illusion: Mirage Crow
22. Edo Tensei Jiroubou (S) — Hostage Kidnapping
23. Edo Tensei Fuu (S) — Scale Powder Blinding Attack

## Ressalvas condicionais importantes

- **Yamanaka Ino — Chakra Hair Strand Trap:** depende do gatilho de o inimigo usar uma nova habilidade ofensiva e da sequência nomeada com Change of Heart/Mind Body Disturbance. Não presumir que a armadilha, isoladamente, aplica o bloqueio.
- **Tsuchi Kin — Needle and Bell Trap:** o bloqueio defensivo depende de ser usada um turno após Illusion Bell Needles.
- **Sandaime Hokage — Dead Demon Consuming Seal:** a janela contra o inimigo vem acompanhada de dano Affliction e atordoamento recorrentes no próprio Sandaime.
- **Kiba, Dosu, Jinin, Minato e outros:** referências a habilidades nomeadas podem ser bônus de follow-up, não pré-requisitos do bloqueio. O gerador preserva ressalvas quando há condição explícita.

## Conflito condicional: Shinobi Alliance Shino — Insect Coffin

Insect Coffin não deve ser recomendado como janela positiva para follow-up ofensivo. Embora impeça o alvo de reduzir dano ou ficar invulnerável por 3 turnos, também o cura em 15 de vida quando Shino ou um aliado usa uma habilidade danosa ou nova ação nele.

O grafo registra quatro conflitos condicionais:
- Rock Lee — High-Speed Taijutsu
- Jiraiya — Toad Oil Flame Bullet
- Maito Gai (S) — Gai Nunchaku Style
- Deva Path Pein (S) — Universal Pull

A cura pode neutralizar parte ou todo o dano do follow-up, dependendo do valor, da ordem e da duração. Isso não proíbe atacar o alvo, mas impede que a interação seja apresentada como sinergia positiva automática.

## Interações adicionais por remoção e lockout

- **Uzumaki Kushina — Adamantine Sealing Chains:** remove habilidades defensivas e atordoa o alvo, mas depois o torna invulnerável a quaisquer outras habilidades por 2 turnos. Foram registrados 4 conflitos condicionais com High Speed Taijutsu, Toad Oil Flame Bullet, Gai Nunchaku Style e Universal Pull. A ordem importa: efeitos de dano já aplicados podem continuar, mas uma nova habilidade durante o lockout não deve ser presumida como válida.
- **Tsuchikage — Dust Implode:** quando o alvo está afetado por Detachment of Primitive World, remove todas as habilidades dele e causa 40 de dano. Foram registrados 2 follow-ups candidatos de dano persistente (High Speed Taijutsu e Toad Oil Flame Bullet) e 2 conflitos de gatilho (Gai Nunchaku Style e Universal Pull), pois ambos dependem de o inimigo usar uma nova habilidade.

## Regras preservadas

- Bloqueio de redução de dano/invulnerabilidade não é tratado como cancelamento de habilidade.
- Reflexão continua distinta de counter.
- Efeitos condicionais e sequências nomeadas não são promovidos a garantias.
- Nenhum candidato é promovido automaticamente a sinergia confirmada.
