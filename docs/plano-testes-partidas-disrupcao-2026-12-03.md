# Plano de validação em partidas — disrupção e sinergias
**Data:** 03/12/2026  
**Status:** pendente de validação dentro do jogo  
**Base:** Major Update 2.1.4; grafo semântico com 4.252 relações candidatas.

Este plano valida interações cuja ordem de resolução, duração ou escopo não pode ser confirmada apenas pela descrição textual. Cada cenário deve ser executado separadamente, mantendo o mesmo alvo e registrando o log completo da partida. Os resultados esperados abaixo são hipóteses derivadas das descrições, não resultados já observados.

## Dados que devem ser registrados

- Personagens/variantes e habilidades exatas usadas por cada lado.
- Turno em que cada habilidade foi usada e ordem de resolução exibida pelo jogo.
- Classe da habilidade: Action, Control, Physical, Chakra, Mental, Instant ou Delayed.
- Estado do alvo antes e depois: marca, stun, cooldown, invulnerabilidade, defesa destrutível e efeitos ativos.
- Se o gatilho reativo ocorreu no uso da habilidade, no counter, na substituição ou na resolução.
- Duração observada em turnos e se efeitos já aplicados continuam após supressão/lockout.

## Cenários prioritários

| ID | Interação | Preparação e ação | Resultado a confirmar |
|---|---|---|---|
| D01 | Ino Mind Body Switch / Kabuto Inorganic Reanimation / Sage Art Mystical Palm | Deixar uma habilidade Delayed ativa no inimigo; usar cada provedor em partidas separadas. Repetir com Action e Instant como controles. | Somente a habilidade Delayed deve ser encerrada/cancelada; Action e Instant não devem ser tratadas como Delayed. |
| D02 | Jiraiya — Toad Oil Projectile | Aplicar Wild Lion Mane ao alvo; usar Toad Oil Projectile; testar uma habilidade Action, uma Control, uma Instant e uma Delayed. Repetir sem a marca. | A terminação deve exigir a marca e atingir apenas Action/Control; confirmar se o gatilho reativo aliado ocorre antes ou depois da terminação. |
| D03 | Kabuto — Sage Art White Rage | Ativar White Rage e fazer o inimigo tentar usar uma habilidade ofensiva durante a janela. Repetir com um consumidor reativo (por exemplo, Universal Pull ou Summon Kuromaru). | Confirmar paralisia de 1 turno, atraso de 1 turno e se o gatilho aliado registra o uso ou aguarda a resolução. Atraso não deve ser confundido com cancelamento. |
| D04 | Fu — Mind Puppet Switch | Colocar Fu ou um aliado como alvo de uma habilidade ofensiva Physical e depois Chakra. Repetir com outra classe. | A primeira Physical/Chakra elegível deve ser counterada e o kit do atacante substituído por 2 turnos; verificar se o gatilho reativo aliado registra a habilidade counterada ou a substituta. |
| D05 | Kushina — Adamantine Sealing Chains | Aplicar dano persistente ao alvo antes da habilidade; em outra partida, tentar aplicar o dano depois. | Confirmar a remoção defensiva, o stun e a invulnerabilidade subsequente de 2 turnos. Verificar se DoT já aplicado continua e se novas habilidades são bloqueadas. |
| D06 | Tsuchikage — Dust Implode | Aplicar Detachment of Primitive World ao alvo e usar Dust Implode; repetir sem a condição. | Confirmar a exigência da marca, a remoção de habilidades do alvo e a duração. Testar se o alvo ainda pode usar habilidades reativas e se DoT aliado consegue atingi-lo. |
| D07 | Edo Tensei Hanzo — Contaminated Battlefield (cura) | Com Hanzo vivo, usar uma cura aliada direta e uma cura condicional; repetir após Hanzo ser derrotado, se a partida permitir. | Confirmar que a cura aliada é ignorada enquanto o campo estiver ativo e se a supressão termina quando Hanzo sai de campo. |
| D08 | Edo Tensei Hanzo — Contaminated Battlefield (defesa) | Com Hanzo vivo, tentar conceder defesa destrutível a um aliado; usar uma habilidade que destrói defesa inimiga como controle. | Confirmar que o ganho aliado de defesa destrutível é suprimido, mas a destruição de defesa inimiga continua sendo uma operação distinta. |
| D09 | Ameyuri — Lightning Rain | Paralisar cooldowns inimigos com Sasuke (S): Lightning Blade e Flying Corrupt Chidori; depois usar Lightning Rain. Repetir com aumento de cooldown sem paralisia. | Confirmar o bônus de 10 de dano apenas quando os cooldowns do alvo estiverem paralisados, não apenas aumentados nem quando o personagem estiver paralisado. |
| D10 | Tobi — Kamui Snare / Hanzo — Salamander Swallow | Usar contra uma habilidade inimiga que tenha dano e efeito não-danoso separados. | Confirmar que o efeito não-danoso é suprimido, mas a habilidade não é cancelada e seu componente de dano pode resolver. |
| D11 | Konan — Winding Paper Shuriken | Aplicar um efeito benéfico ao alvo e usar Winding Paper Shuriken; comparar com um efeito prejudicial. | Confirmar que o alvo ignora efeitos benéficos durante a janela e que isso não equivale a cancelar a habilidade que os aplicou. |
| D12 | Pakura — Scorch Release | Usar contra um alvo com habilidade de cura disponível; repetir contra alvo sem cura. | Confirmar a supressão de cura e o stun específico das habilidades de cura, sem extrapolar para cancelamento de outras classes. |
| D13 | Kisame Body Double — Explosive Water Shock Wave | Ativar a proteção e fazer um aliado sofrer remoção/roubo de chakra; repetir sem a proteção. | Confirmar redução de 1 chakra perdido durante 4 turnos e separar esse componente do aumento de cooldown inimigo. |

## Critérios de conclusão

Um cenário só pode ser marcado como **validado** quando houver log ou evidência reproduzível da partida. Se o resultado divergir da descrição ou do modelo, atualizar a interpretação da habilidade, o teste de regressão e o grafo de relações no mesmo ciclo.

Não transformar hipóteses de ordem de resolução em regras confirmadas apenas porque o par foi gerado pelo grafo.
