# Lote B1 — auditoria de counter e reflexão — 03/12/2026

## Resultado da varredura

Foram examinados os efeitos e condições das 1.031 interpretações. A busca textual inicial retornou 120 registros/menções, incluindo imunidade da própria habilidade a counter/reflexão, descrições compostas e menções de payoff. Após excluir imunidades passivas do próprio ataque e menções sem mecânica provedora, restaram **58 efeitos interpretados** com mecânica ativa de counter/reflexão. O total é de efeitos, não de personagens únicos ou pares.

A família candidata atual tem 133 relações `counter_reflection_payoff`, mas não é suficiente para representar os 58 efeitos provedores: parte deles é proteção reativa de aliado; parte é armadilha ofensiva em inimigo; parte é reflexão seletiva; e parte mistura counter com amplificação/controle.

## Taxonomia a preservar

1. **Counter defensivo de aliado:** primeira habilidade ofensiva (ou classe específica) usada no aliado protegido é counterada. Exemplos: Abumi Zaku — Wall of Air; Kidoumaru — Spider Web; Yuhi Kurenai — Demonic Illusion: Tree Binding Death; Aburame Shino (S) — Insect Barricade; Akimichi Chouji (S) — Spiked Meat Tank; Yamato (S) — Wood Clone; Shizune (S) — Katsuyu Interception; Yamanaka Fu (S) — Mind Puppet Switch; Killer Bee (S) — Chakra Stream; Shinobi Alliance Tenten (S) — Bashousen: Coil of Wind (reflexão, não counter).
2. **Counter reativo próprio:** o personagem protegido é o próprio usuário; o atacante é counterado. Exemplos: Maito Gai — Counter Punch; Gekko Hayate — Eavesdrop; Guren (S) — Crystal Clone; Itachi (S) — Crow Genjutsu; Hoshigaki Kisame (S) — Samehada Guard.
3. **Armadilha ofensiva no inimigo:** marca um inimigo e pune a próxima habilidade dele. Exemplos: Karin (S) — Minds Eye of Kagura; Deva Path Pein (S) — Universal Pull; Edo Tensei Chiyo (S) — Possum; Edo Tensei Deidara (S) — Chakra Clay Trap; White Snake Kabuto (S) — Edo Tensei: Clay Clone.
4. **Reflexão de habilidade:** a habilidade é redirecionada, com classe, alvo e destino específicos. Exemplos: Yondaime Hokage — Space Time Barrier (não-Mental em si/aliado); Itachi Body Double (S) — Genjutsu Reversal (ofensivas contra si); Yahiko (S) — Water Pillar (primeira ofensiva contra aliado marcado vai para Yahiko); Yahiko (S) — Squad Leader (ofensivas contra aliados vão para Yahiko); Shinobi Alliance Tenten (S) — Bashousen: Coil of Wind (não-Mental contra equipe); Shinobi Alliance Neji (S) — A Fate of His Own (ofensiva contra aliado protegido).
5. **Counter/reflexão com payoff explícito:** o evento abre bônus contra o atacante ou alvo counterado. Exemplos: Kurenai dobra dano Mental contra o inimigo counterado; Gekko Hayate aumenta permanentemente Dance of the Crescent Moon após counter bem-sucedido; Hyuuga Neji (S) amplia dano recebido das habilidades de Neji após counter; Kinkaku (S) prepara bônus de Bashousen: Assault; Chiyo (S) causa dano e stun após counter.
6. **Imunidade da própria habilidade:** textos como “não pode ser counterada/refletida” são propriedades do ataque, não um provedor de counter/reflexão. Excluir da família de suporte reativo.

## Compatibilidade obrigatória

- **Alvo protegido:** distinguir usuário, aliado escolhido, equipe, aliado marcado e alvo inimigo selecionado.
- **Gatilho:** primeira habilidade, próxima habilidade, qualquer nova habilidade, apenas ofensiva, ofensiva que causa dano, ou classe específica (Physical/Chakra/não-Mental).
- **Destino da reflexão:** atacante original, inimigo marcado, inimigo aleatório ou outro inimigo aleatório. Não tratar esses destinos como equivalentes.
- **Resultado do counter:** alguns aplicam dano, stun, marca, custo, chakra, dano recebido aumentado ou habilidade nomeada; o resultado precisa ser representado separadamente do counter em si.
- **Janela:** registrar duração e se a habilidade termina ao ativar.
- **Condições:** counters que exigem habilidade nova não devem ser pareados com eventos que não geram essa ação; não inferir que uma habilidade defensiva dispara um counter limitado a ofensivas.
- **Payoff:** um parceiro só recebe a relação se a habilidade dele atingir o mesmo inimigo counterado/refletido e respeitar classe/janela.
- **Imunidade de counter/reflexão do ataque** não equivale a perfurar defesa, ignorar invulnerabilidade ou ignorar proteção.

## Casos que exigem cautela

- Kurenai é um caso de alto valor e escopo estrito: counter bem-sucedido de Physical/Chakra usado nela ou em aliado; somente o inimigo counterado recebe stun Physical/Chakra e dano Mental dobrado por 2 turnos.
- Yahiko tem duas formas distintas de reflexão: Water Pillar protege um aliado marcado e redireciona a primeira ofensiva a Yahiko; Squad Leader redireciona todas as novas ofensivas contra aliados por 1 turno e dá proteção pessoal a Yahiko.
- Tsurugi Misumi — Soft Physique Modification reflete ofensivas usadas em Misumi para o inimigo vinculado e também impede esse inimigo de reduzir dano/ficar invulnerável; não é reflexão para um aliado.
- Edo Tensei Haku (S) — Cristal Ice Mirrors Execution só reflete habilidade ofensiva não-Mental do alvo para outro inimigo aleatório; se não houver reflexão, rouba Bloodline chakra. O ramo alternativo não deve ser fundido com o ramo de reflexão.
- Chojuro (S) — Hiramekarei Kenjutsu e outras descrições com “counter” podem ter escopo de classe ou alvo que precisa ser lido junto da evidência e review_notes; não presumir proteção universal.
- Menções “não pode ser counterada/refletida” são imunidade da habilidade executada e não entram como provedor.

## Ação para o motor

Substituir o matcher amplo de counter/reflection por subtipos explícitos:
- `ally_protected_target_counter`
- `self_reactive_counter`
- `enemy_marked_counter_trap`
- `ally_targeted_reflection`
- `self_targeted_reflection`
- `enemy_linked_reflection`
- `counter_triggered_payoff`

Manter candidatos até cruzar classe, destinatário, gatilho, duração e identidade do alvo. Não gerar sinergia só porque duas descrições contêm “counter” ou “refletir”.


## Follow-ups vinculados ao counter — 09/12/2026

O motor agora aceita `skill_application` somente quando há um counter reativo explícito e a habilidade aplicada está identificada por ID e validada no mesmo kit. Quando o counter é acionado, a habilidade referenciada é aplicada ao atacante counterado sem consumir uma ação ou custo adicional; se o counter não ocorrer, o follow-up não é executado.

Casos liberados:
- **Abumi Zaku — Wall of Air:** countera a primeira habilidade ofensiva usada no aliado protegido e aplica Air Cutter ao atacante. Air Cutter causa 25 de dano e habilita Extreme Air Cutter para o turno seguinte.
- **Aburame Shino (S) — Insect Barricade:** aplica o follow-up Parasitic Giant Beetle Infestation ao inimigo counterado.

O desbloqueio de habilidades agora é controlado por estado ativo: uma habilidade referenciada por `ability_unlock` permanece disponível enquanto a habilidade de origem mantiver o estado, sem ficar visível antes da ativação. A regressão também protege os casos Sharingan → Chidori e Shadow Clones → Rasengan.

Validação: `testar-simulador`, `testar-grafo`, `cobertura-simulador` e demais verificações passaram; **14/14** no commit `c8bde802`.
