# Plano de validação em partidas — Arena Hub — 03/12/2026

## Objetivo

A auditoria semântica e a suíte estrutural estão concluídas. Este plano cobre a próxima etapa: confirmar em partidas reais a ordem de resolução, duração, destinatário, competição entre efeitos e condições que não podem ser demonstradas apenas pela descrição das habilidades.

**Status de todos os casos abaixo:** pendente de execução em partida. Nenhum resultado é presumido.

## Prioridade P0 — casos com maior risco de ordem/resultado

| ID | Interação | Preparação | O que observar |
|---|---|---|---|
| P0-01 | Universal Pull × Change of Heart | Marcar o mesmo inimigo com Universal Pull e aplicar Change of Heart durante a janela | Se o stun de 3 turnos impede a nova habilidade ofensiva e, por consequência, o counter/dano reativo |
| P0-02 | Universal Pull × Needle and Bell Trap | Ativar a sequência Illusion Bell Needles → Needle and Bell Trap no mesmo inimigo | Se o stun de 1 turno coincide com a janela reativa e impede o gatilho |
| P0-03 | Universal Pull × Dead Demon Consuming Seal | Aplicar o selo no inimigo marcado por Universal Pull | Se o stun recorrente impede a ação que acionaria o counter; registrar também o custo próprio de Sandaime |
| P0-04 | Universal Pull × Great Beast Painting: Snake | Marcar inimigo e restringir apenas habilidades Physical/Chakra | Verificar se uma habilidade Mental ainda aciona Universal Pull; não presumir bloqueio total |
| P0-05 | Universal Pull × Scale Powder Blinding Attack | Marcar inimigo e aplicar o stun atrasado de Fuu | Confirmar que o stun do turno seguinte não bloqueia retroativamente o gatilho da janela atual |
| P0-06 | Insect Coffin × follow-up aliado | Aplicar Insect Coffin e usar follow-up ofensivo no alvo | Confirmar cura do inimigo, valor, ordem e se o dano ainda é aplicado |
| P0-07 | Kurenai × Chojuro (S) | Proteger Chojuro com Kurenai; receber habilidade Physical/Chakra do inimigo | Verificar competição entre os dois counters, qual resolve primeiro e se Hiramekarei Kenjutsu recebe o payoff |
| P0-08 | Chouji (S) / Neji (S) × Chojuro (S) | Proteger Chojuro com um provedor de stun/counter não-Mental | Confirmar que apenas a classe Physical satisfaz a interseção não-Chakra de Chojuro |
| P0-09 | Gate Release × imunidade Affliction | Aplicar imunidade por 3 turnos e ativar Gate Release, cujo custo se estende por 6 turnos | Confirmar quais ativações/custos são prevenidos e quando o dano volta a ocorrer |
| P0-10 | Sanshouo Shield × custo Affliction | Aplicar escudo de Kankuro e ativar um custo Affliction; eliminar Kankuro antes do fim da janela | Confirmar prevenção do dano e encerramento antecipado do escudo quando Kankuro morre |

## Prioridade P1 — temporização e recursos

| ID | Interação | Preparação | O que observar |
|---|---|---|---|
| P1-01 | Team Tactics | Ter cooldown ativo em mais de um aliado durante os 3 turnos | Se cada pulso reduz cooldown em 1 e se o efeito acumula/renova |
| P1-02 | Ally Shadow Control | Selecionar um aliado com cooldown ativo e usar nova habilidade de Shikamaru | Separar redução de cooldown da invulnerabilidade condicional |
| P1-03 | Cursed Seal Life-Giving | Selecionar aliado com cooldown ativo e aplicar a habilidade | Confirmar redução pontual de 1 turno após cura/igualação de vida |
| P1-04 | Izanami | Counterar habilidade inimiga com cooldown ativo | Confirmar que somente o cooldown da habilidade counterada aumenta |
| P1-05 | Bloodshed | Aplicar Bloodshed e observar inimigo usar ou não nova habilidade | Confirmar ramo de aumento de cooldown apenas quando o inimigo não age |
| P1-06 | Bashosen: Coil of Fire | Aplicar aumento de cooldown e fazer o inimigo usar nova habilidade | Registrar se o aumento persiste após o efeito terminar |
| P1-07 | Obito Sharingan | Aliado usa nova habilidade durante a janela | Confirmar redução apenas de habilidades ofensivas do aliado por 1 turno |
| P1-08 | Man Animal Tatics | Proteger Kiba/aliado e receber nova habilidade ofensiva inimiga | Confirmar redução de custo para Kiba e o aliado escolhido, não para outro membro |
| P1-09 | Spore Technique | Aplicar defesa destrutível ao aliado e destruí-la | Confirmar momento e quantidade de chakra concedidos |
| P1-10 | Final Command | Usar Yahiko com 25 de vida ou menos e selecionar aliado | Confirmar sacrifício de Yahiko e geração de chakra durante 2 turnos |

## Prioridade P2 — sequência interna e efeitos globais

| ID | Interação | Preparação | O que observar |
|---|---|---|---|
| P2-01 | Wild Lion Mane → Jiraya's Rasengan | Aplicar a marca nominal e usar Rasengan no mesmo inimigo | Confirmar que marcas de outras origens não substituem Wild Lion Mane |
| P2-02 | Sting Pierce → Fatal Sting | Marcar inimigo com Sting Pierce e usar Fatal Sting | Confirmar a dependência nominal e a duração da marca |
| P2-03 | Silent Killing Axe/Hammer → Axe & Hammer Smash | Aplicar as duas marcas exigidas por Jinin (S) | Confirmar consumo das marcas corretas e não de marcas genéricas |
| P2-04 | Supressão global de cura | Ativar supressor global com aliado recebendo cura | Confirmar que o efeito também atinge aliados e identificar a janela |
| P2-05 | Supressão global de defesa destrutível | Ativar supressor global com aliados mantendo defesa destrutível | Confirmar quais defesas aliadas são removidas/suprimidas e quando |
| P2-06 | Toad Oil Projectile | Marcar inimigo com Wild Lion Mane e fazê-lo usar Action/Control | Confirmar término da habilidade e se o gatilho reativo concorrente resolve antes |
| P2-07 | White Rage / Inorganic Reanimation / Mystical Palm | Aplicar atraso/cancelamento a uma habilidade Delayed inimiga | Distinguir atraso, cancelamento, stun e substituição; registrar a ordem exata |
| P2-08 | Mind Puppet Switch | Counterar habilidade Physical/Chakra inimiga e observar substituição do kit | Confirmar se o counter acontece antes do payoff reativo e quando a substituição é aplicada |

## Registro obrigatório por teste

Para cada execução, guardar:
1. variantes e habilidades exatas usadas;
2. alvo/destinatário de cada efeito;
3. ordem de ativação;
4. turno e duração restante;
5. classe da habilidade inimiga;
6. valores de dano, cura, defesa, chakra ou cooldown antes/depois;
7. resultado observado, incluindo quando divergir da descrição;
8. captura de tela ou gravação, se disponível.

Não promover candidato a sinergia confirmada com base em uma única observação ambígua. Repetir quando houver RNG, alvo alternativo ou condição de turno.

## Critério de encerramento da etapa

Uma interação só pode ser marcada como confirmada após:
- alvo e destinatário coincidirem com o requisito;
- gatilho e janela temporal serem reproduzidos;
- ordem de resolução ser observada;
- resultado ser repetível;
- evidência da partida ficar vinculada ao par no Arena Hub.

Até lá, manter o estado como candidato, conflito condicional ou pendente de validação.
