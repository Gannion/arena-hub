# Lote A1 — auditoria de remoção/limpeza de efeitos — 03/12/2026

## Resultado

Foram cruzadas as 1.031 interpretações revisadas em `data/interpretacoes-habilidades.json`, com inspeção das evidências literais, alvo, destinatário, gatilhos, duração e notas de revisão. A busca inicial encontrou 56 menções amplas a remoção/terminação; a triagem semântica separou remoção de chakra, stacks, efeitos aplicados, habilidades ofensivas, habilidades affliction e encerramento de habilidade nomeada.

**Conclusão:** a família atual `cleanse_support` com zero relações não significa ausência de mecânicas de limpeza. Há provedores reais, mas o snapshot candidato não os representa como família própria. Antes de gerar pares em massa, é necessário separar o que exatamente está sendo removido.

## Provedores revisados — remoção aplicável a aliado ou a si

| Variante | Habilidade | Escopo literal | O que remove | Observações |
|---|---|---|---|---|
| Nohara Rin | Healing Touch | Rin ou aliado escolhido | Habilidades Affliction ofensivas | Cura 25; não concede imunidade geral |
| Shizune | Healing Resuscitation Regeneration | Aliado escolhido | Habilidades Affliction inimigas | Cura 35 |
| Hatake Kakashi (S) | Kakashi Kamui | Aliado escolhido (modo aliado) | Todos os efeitos ofensivos | Concede invulnerabilidade por 1 turno; modo inimigo é diferente |
| Yakushi Kabuto (S) | Charged Mystical Palm | Aliado ou próprio Kabuto | Habilidades Affliction | Cura 20 e imunidade a efeitos de stun por 1 turno |
| Naraka Path Pein (S) | Rejuvenation | Si ou aliado escolhido | Habilidades affliction | Cura 25; pode ressuscitar aliado morto, com custo/cura alterados |
| Shinobi Alliance Sakura (S) | Superior Healing | Aliado escolhido | Efeitos de dano Affliction inimigos | Cura metade da vida perdida; durante Seal, custo/cooldown mudam |
| Shinobi Alliance Sakura (S) | Strength of a Hundred Seal | Própria Sakura | Todos os efeitos ofensivos sobre si | Reutilização durante Seal; dúvida sobre consumo de selo permanece |
| Shinobi Alliance Chouji (S) | Super-Punch | O próprio Chouji | Todos os efeitos negativos sobre si | Causa 30 de dano; habilidades de Chouji custam +2 chakra aleatório depois |
| Shinobi Alliance Kiba (S) | Three Headed Wolf | Kiba e aliados | Habilidades ofensivas Physical e Mental | Não equivale a remover qualquer debuff; efeito defensivo de equipe |
| Young Nagato (S) | Amateur Shinra Tensei | Aliado escolhido | Todas as habilidades ofensivas | Após 1 turno de invulnerabilidade, cura 10 e remove as habilidades |
| Yakushi Kabuto | Secret Healing Wound Destruction | Próprio Kabuto | Habilidades Affliction inimigas | Cura 35 (decresce 5 por uso) e dá 20 redução de dano por 1 turno |

## Efeitos próprios que não são provedores externos

- Tsunade — Revitalizing Heal / Creation Rebirth: limpeza de Affliction somente quando o alvo é a própria Tsunade; o modo em aliado é apenas cura.
- Rock Lee — Fifth Gate Opening: remove efeitos ofensivos de si mesmo, mas está ligado ao próprio modo/kit.
- Sennin Naruto (S) — Sage Revitalization: remove habilidades ofensivas de si mesmo.
- Uchiha Sasuke (S) — Passive: Cursed Seal Protection: limpeza automática de Affliction em condição de vida.
- Shinobi Alliance Neji (S) — Gentle Fist Art: One Blow Body: remove habilidades ofensivas de si mesmo.
- Edo Tensei Sakon (S) — Summoning: Triple Rashoman: remove habilidades ofensivas próprias como parte do pacote defensivo.
- Tobi (S) — Tobi Sharingan: modifica Kamui; o efeito de limpeza depende de Kamui ser usado em aliado durante o estado.
- Shinobi Alliance Sakura (S) — Strength of a Hundred Seal: embora a reutilização seja auto-limpeza, deve ser tratada como mecânica própria de kit, não como suporte de limpeza a outro ninja.

## Remoções que pertencem a outras famílias

- Uzumaki Kushina — Adamantine Sealing Chains: remove habilidades defensivas do inimigo; é ruptura ofensiva de defesa, não limpeza de aliado.
- Tsuchikage (S) — Dust Implode: remove habilidades aliadas do inimigo preso por Detachment of Primitive World; interferência inimiga condicional.
- Sennin Kabuto (S) — Inorganic Reanimation / Sage Art: Mystical Palm: cancelam habilidades atrasadas inimigas; família de cancelamento, não cleanse.
- Omoi (S) — Crescent Moon Beheading: a interpretação registrada remove habilidades ofensivas dos aliados de Omoi; não confundir com remover efeitos negativos aplicados a eles.
- Gaara — Desert Graveyard: remove stacks de Desert Coffin do inimigo; consumo de preparação interna, não limpeza de debuff.
- Tenten — Twin Rising Dragons Trap: consome stacks próprios de Twin Rising Dragons.
- Kyuubi Naruto: Kyuubi Rage e Kyuubi Chakra cancelam modos nomeados do próprio kit.
- Chakra removal/steal (Hinata, Neji, Orochimaru, Tayuya e outros) é disrupção de recurso, não limpeza de efeitos.

## Taxonomia obrigatória para o motor

Não usar um único rótulo amplo de “cleanse”. Separar pelo menos:

1. `ally_affliction_skill_removal`: remove habilidades Affliction ofensivas/inimigas do aliado.
2. `ally_affliction_damage_effect_removal`: remove efeitos de dano Affliction aplicados ao aliado.
3. `ally_offensive_effect_removal`: remove todos os efeitos ofensivos sobre aliado.
4. `ally_negative_effect_removal`: remove efeitos negativos em geral; confirmar exceções e semântica exata.
5. `ally_offensive_skill_removal`: remove habilidades ofensivas (não presumir que equivale a debuff/efeito aplicado).
6. `self_cleanse`: auto-limpeza; só pode prover outro aliado se o texto declarar alcance externo.
7. `enemy_defense_removal`: remoção de defesa inimiga; manter em disrupção ofensiva.
8. `enemy_delayed_skill_cancellation`: cancelamento de habilidade atrasada; família de contrajogo.
9. `named_effect_termination`: encerra um efeito específico nomeado; exige correspondência exata.

## Regras para cruzamento de pares

- Um provedor de limpeza só combina com consumidor se o destinatário do provedor puder ser o próprio consumidor (aliado escolhido, aliado explícito ou equipe que o inclua).
- Não parear auto-limpeza com aliados sem alcance textual explícito.
- Não equiparar Affliction skill removal a Affliction damage effect removal: a descrição pode remover a habilidade que aplica o efeito ou o efeito já aplicado; manter essa distinção até confirmação em jogo.
- Não equiparar remoção de habilidade ofensiva a remoção de qualquer efeito negativo.
- Não presumir que limpeza remove custo próprio, stacks, marcas, cooldowns ou efeitos não ofensivos.
- Imunidade posterior é uma proteção separada e deve ser avaliada por duração e classe (Affliction, stun, dano ou efeitos ofensivos).
- Os registros acima continuam como provedores interpretados; não são sinergias específicas confirmadas sem consumidor compatível e evidência do efeito no mesmo aliado.

## Próxima ação

Atualizar o gerador de `relacoes-sinergias-candidatas.json` para emitir as novas famílias sem misturar as categorias. Em seguida, cruzar esses provedores com habilidades aliadas que aplicam custo/efeito negativo próprio, ou com estados negativos explicitamente explorados por outra habilidade. Validar manualmente amostra e falsos positivos antes de publicar o novo snapshot.
