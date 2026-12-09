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

## Limpeza de efeitos — provedores utilitários identificados

A varredura encontrou provedores de limpeza para aliados, embora o grafo de pares ainda tenha **0 relações cross-kit elegíveis**. Isso não significa ausência de habilidades de limpeza: o matcher atual procura uma habilidade consumidora que registre um efeito negativo não-danoso aplicado a si/aliado. Os cleanses genéricos removem efeitos aplicados por habilidades inimigas e, portanto, precisam também de um índice de utilidade por personagem, separado das sinergias entre habilidades.

**Provedores de limpeza aliados ou selecionáveis:**
- Nohara Rin — Healing Touch: cura Rin ou um aliado e remove habilidades Affliction ofensivas do alvo.
- Shizune — Healing Resuscitation Regeneration: cura um aliado e remove habilidades Affliction inimigas dele.
- Hatake Kakashi (S) — Kakashi Kamui: no modo aliado, remove todos os efeitos ofensivos e concede invulnerabilidade por 1 turno; no modo inimigo, causa dano e aumenta custo.
- Yakushi Kabuto (S) — Charged Mystical Palm: no modo aliado/self, cura, remove habilidades Affliction e concede imunidade a stun por 1 turno; o modo inimigo tem efeitos diferentes.
- Naraka Path Pein (S) — Rejuvenation: cura a si mesmo ou aliado, remove habilidades Affliction e pode ser usada em aliado morto.
- Tobi (S) — Tobi Sharingan habilita Kamui a remover todos os efeitos ofensivos quando usada em aliado.
- Shinobi Alliance Sakura (S) — Superior Healing: cura um aliado e remove efeitos de dano Affliction inimigos dele.
- Haruno Sakura (S) — Trained Healing: cura a si mesma ou aliado e remove habilidades de dano ofensivas; manter como remoção de habilidades de dano, não como cleanse universal.

**Limpezas que não são suporte externo:**
- Tsunade — Revitalizing Heal/Creation Rebirth e Yakushi Kabuto — Secret Healing Wound Destruction: limpeza própria.
- Shinobi Alliance Chouji — Super-Punch: remove efeitos negativos de Chouji, apenas self.
- Uchiha Sasuke (S) — Passive: Cursed Seal Protection: remove habilidades Affliction ofensivas próprias quando chega a 50 de vida ou menos.
- Shinobi Alliance Sakura (S) — Strength of a Hundred Seal: durante o selo, pode reutilizar a habilidade para remover efeitos ofensivos sobre si.
- Omoi (S) — Crescent Moon Beheading e Shinobi Alliance Kiba (S) — Three Headed Wolf: removem habilidades ofensivas dos próprios aliados; isso pode retirar ferramentas do kit e não deve ser apresentado como cleanse positivo.
- Young Nagato (S) — Amateur Shinra Tensei: após a proteção, remove habilidades ofensivas do aliado; tratar como remoção de habilidades do kit, não como limpeza genérica de debuffs.
- Kushina — Adamantine Sealing Chains: remove habilidades defensivas do inimigo; é disrupção ofensiva, não cleanse aliado.

**Distinções obrigatórias:**
- Remover habilidades Affliction não desfaz dano Affliction já recebido.
- Remover efeitos de dano Affliction não equivale a remover stun, marca ou qualquer efeito negativo.
- Remover todos os efeitos ofensivos é mais amplo, mas ainda depende do destinatário e da janela.
- Remoção de habilidades do próprio aliado pode ser um custo/contrapartida, não benefício.

## Índice estruturado criado

O arquivo `data/utilitarios-remocao-efeitos.json` agora registra **13 utilitários** com ID, variante, tipo de remoção, destinatário, evidência literal, duração, gatilho e ressalvas:
- 8 utilitários para aliado ou modo de alvo em aliado (inclui remoção de Affliction, efeitos ofensivos e habilidades de dano).
- 5 limpezas próprias/self-only.
- A suíte de regressão valida cada entrada contra a habilidade e a interpretação revisada de origem.
- Remoção de habilidades de dano (Trained Healing) permanece separada de cleanse universal; modos self-only não são apresentados como suporte a parceiro.

## Auditoria de substituição e término de efeitos

A varredura da versão auditada encontrou:
- **75** registros de `ability_replacement`; somente **1** substitui diretamente as habilidades do inimigo: Yamanaka Fu — Mind Puppet Switch, após counterar a primeira habilidade ofensiva Física/Chakra contra Fu ou aliado. A substituição dura 2 turnos.
- **12** registros de `skill_replacement`; são transformações/substituições da própria habilidade do usuário, não do kit inimigo.
- **3** registros de `ability_unlock`; todos habilitam habilidades do próprio usuário.
- **20** registros de `effect_termination`; somente **1** encerra habilidades do inimigo: Jiraiya — Toad Oil Projectile encerra Action e Control de alvos marcados por Wild Lion Mane. Os demais encerram armadilhas, marcas, campos ou efeitos do próprio kit.

Exclusões semânticas importantes:
- Iruka — Sealed Bombs Square Formation encerra a própria armadilha quando o inimigo usa uma habilidade; não cancela a habilidade inimiga.
- Gaara — Constricting Sand Prison encerra a própria prisão após o primeiro counter; o counter é uma operação separada.
- Asuma — Ash Pile Burning: Ignite consome Ash Pile Cloud; encerra o efeito marcado, não uma habilidade do inimigo.
- White Rage, Change of Heart e várias outras substituem a própria habilidade por outra versão; não substituem habilidades inimigas.

A regressão agora fixa os limites de 75 substituições, 20 términos, 1 substituição externa e 1 terminação direta de habilidade inimiga para a versão de dados auditada.

O grafo também criou **12 candidatos de conflito** na relação `enemy_named_skill_termination_interference`: Toad Oil Projectile × habilidades que reagem ao uso de nova habilidade ofensiva. Todos exigem o mesmo alvo marcado por Wild Lion Mane e que a habilidade inimiga encerrada seja Action ou Control. A ordem entre o gatilho reativo e a terminação ainda precisa de validação em partida.

## Índice estruturado de disrupção inimiga

O arquivo `data/utilitarios-disrupcao-inimiga.json` registra **27 operações/provedores** com evidência literal, tipo interpretado, destinatário, duração, gatilho, operações secundárias e ressalvas. Ele mantém separadas:
- Supressão de efeitos não-danosos, supressão de efeitos benéficos e redução de duração.
- Supressão de cura e supressão global de defesa destrutível.
- Aumento de cooldown, congelamento/paralisia de cooldown e penalidade aplicada apenas à habilidade counterada.
- Atraso de habilidade, encerramento de habilidade Delayed e cancelamento de habilidade Delayed.
- Remoção de habilidades defensivas e remoção condicional de habilidades do inimigo.

**Distinções semânticas cobertas por regressão:**
- Kamui Snare e Salamander Swallow suprimem efeitos não-danosos; não cancelam a habilidade inteira.
- White Rage atrasa a habilidade ofensiva inimiga; a substituição no próximo turno é da própria habilidade White Rage por Mystical Palm.
- Bashosen: Coil of Fire encerra o efeito em cada inimigo quando ele usa uma nova habilidade; não cancela essa nova habilidade.
- Contaminated Battlefield afeta todos os personagens, inclusive aliados de Hanzo.
- Izanami aumenta em 3 o cooldown da habilidade que foi counterada com sucesso, não todos os cooldowns do inimigo.
- Dust Implode só remove habilidades quando o alvo está afetado por Detachment of Primitive World.
- Mind Puppet Switch (Fu) é uma substituição real das habilidades do atacante counterado por 2 turnos; é diferente de substituições do próprio kit.
- Toad Oil Projectile (Jiraiya) encerra habilidades Action e Control de inimigos marcados por Wild Lion Mane; a substituição posterior por Katon Endan é da própria habilidade de Jiraiya.
- Término de armadilhas/prisões próprias (por exemplo Iruka e Gaara) não é cancelamento da habilidade inimiga.

A suíte oficial compara os 27 registros com os efeitos revisados em `data/interpretacoes-habilidades.json` e com a descrição literal da habilidade.

## Campos globais e compatibilidade de cooldown

- **Edo Tensei Hanzo — Contaminated Battlefield:** o campo ignora cura e suprime defesa destrutível de todos os personagens, inclusive aliados de Hanzo. O grafo registra **56 conflitos** com habilidades que curam aliados/próprio usuário e **52 conflitos** com habilidades que concedem defesa destrutível. A filtragem exclui cura aplicada ao inimigo, supressão de cura e habilidades que destroem defesa inimiga.
- **Edo Tensei Ameyuri — Lightning Rain:** o bônus de 10 de dano exige cooldown inimigo paralisado, não simplesmente aumentado nem personagem paralisado. Foram identificados exatamente dois provedores compatíveis: Uchiha Sasuke (S) — Lightning Blade e Flying Corrupt Chidori. O conjunto de relações `enemy_cooldown_setup` contém 13 candidatos após separar aumento de cooldown de congelamento/paralisação.
- **Sennin Kabuto — Sage Art: White Rage:** foram criados 12 candidatos de interação temporal com habilidades que reagem ao uso de uma nova habilidade ofensiva inimiga. White Rage atrasa a habilidade por 1 turno e paralisa o inimigo; não a cancela. A ordem entre registro do uso, gatilho reativo e resolução continua pendente de validação.
- **Yamanaka Fu — Mind Puppet Switch:** foram criados 12 candidatos de interação temporal com os mesmos gatilhos reativos. A primeira habilidade Física/Chakra contra Fu ou aliado é counterada e o kit do atacante é substituído por 2 turnos; o grafo não presume que isso cancele todas as habilidades nem que o gatilho reativo deixe de registrar o uso.

## Operações mantidas como utilitários sem par específico

Para evitar sinergias genéricas ou falsas relações, estas operações permanecem disponíveis como utilitários, mas sem par positivo/conflictivo específico até existir um consumidor textual compatível:
- **Kamui Snare (Tobi)** e **Salamander Swallow (Hanzo):** suprimem efeitos não-danosos da habilidade inimiga, mas não cancelam a habilidade nem necessariamente seu dano. A relação de interferência Delayed fica restrita a Ino e Kabuto.
- **Winding Paper Shuriken (Konan):** faz o alvo ignorar efeitos benéficos; não foi identificado um consumidor aliado que exija explicitamente esse bloqueio.
- **Scorch Release (Pakura):** bloqueia cura inimiga e atordoa habilidades de cura; não criar pares com qualquer habilidade de dano apenas por reduzir a recuperação do alvo.
- **Explosive Water Shock Wave (Kisame Body Double):** a proteção contra remoção/roubo de chakra é suporte amplo de equipe, sem consumidor de habilidade específico identificado; o componente separado de aumento de cooldown participa dos setups de Ameyuri.

Esses casos não são descartados: permanecem no índice de 27 operações e podem receber relações quando uma dependência concreta for encontrada.

## Próxima ação no motor

**Cruzamentos já registrados e cobertos por regressão:**
- 36 conflitos por cancelamento de habilidades Delayed.
- 12 interações temporais de terminação nomeada (Toad Oil Projectile: Wild Lion Mane + Action/Control).
- 12 interações temporais de atraso (White Rage) e 12 de substituição externa (Mind Puppet Switch).
- 13 setups de cooldown, distinguindo aumento de cooldown de cooldown paralisado.
- 56 conflitos de cura e 52 de defesa destrutível causados pelo campo global de Hanzo.
- 4 conflitos de lockout de Kushina; 2 follow-ups e 2 conflitos de gatilho para Dust Implode.

**Validação final ainda pendente em partidas controladas:**
- White Rage, Mind Puppet Switch e Toad Oil Projectile: confirmar se os gatilhos reativos são registrados no uso, no counter, na substituição ou na resolução final.
- Kushina: confirmar se efeitos de dano persistente já aplicados continuam durante a invulnerabilidade de 2 turnos.
- Dust Implode: confirmar exatamente quais habilidades/defesas ativas são removidas e por quanto tempo.
- Contaminated Battlefield: confirmar em partida que a supressão global também bloqueia cura e ganho de defesa destrutível dos aliados.
- Os utilitários de supressão de efeitos, cura inimiga e proteção contra roubo de chakra foram revisados; permanecem sem pares específicos enquanto não houver consumidor textual explícito.

Manter `ability_replacement` e `ability_unlock` internos ao kit, salvo o caso explícito de Mind Puppet Switch. Toda relação candidata deve conter alvo, classe, gatilho, duração e ressalva, e continuar não confirmada até revisão de par.


## Paralisação de cooldown — 09/12/2026

A mecânica `cooldown_suppression` foi implementada como congelamento da progressão dos cooldowns ativos do alvo inimigo. No início do turno próprio do alvo, cada cooldown ainda ativo é deslocado em um turno; habilidades já prontas não são alteradas. A janela é controlada pelo contador de turnos próprios do alvo, evitando erro quando o efeito é aplicado pelo segundo jogador.

Habilidades liberadas:
- **Shinobi Alliance Sasuke (S) — Lightning Blade**
- **Shinobi Alliance Sasuke (S) — Flying Corrupt Chidori**

**Great Fire Annihilation** permanece bloqueada: seu texto condiciona a ausência de cooldown a Eternal Mangekyou, e esse ramo não é equivalente a paralisar cooldowns inimigos.

Teste de regressão: cooldown 2 usado pelo inimigo é pausado por um turno e só volta a ficar disponível um turno próprio depois do esperado. Auditoria autônoma: **14/14 verificações aprovadas** no commit `e33c51a7`.
