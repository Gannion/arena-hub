# Refinamento de custo próprio e suporte de cura — 03/12/2026

## Problema encontrado

A família `protection_window` tinha **1.825 candidatos**, gerados ao cruzar qualquer efeito interpretado como self-damage/self-affliction com qualquer proteção, defesa, invulnerabilidade, redução de dano, imunidade ou cura para aliado.

A revisão encontrou dois falsos positivos estruturais:
1. A busca aceitava tipos compostos como `self_damage_reduction`, que descrevem redução de dano próprio, não custo de vida.
2. A provedora era aceita por oferecer qualquer defesa genérica, sem evidência de que essa defesa mitigaria o custo próprio. Defesa destrutível, invulnerabilidade e redução de dano não podem ser presumidas como capazes de anular custo Affliction.

## Correção aplicada

O gerador agora reconhece custo próprio somente quando:
- o tipo revisado identifica explicitamente `self_affliction_damage`, `self_affliction_cost`, `self_affliction_increase`, `self_health_cost`, `life_cost` ou `health_cost`; ou
- existe `self_damage` direto, excluindo redução, imunidade, defesa, cura e remoção;
- o destinatário é self/ally ou mixed com evidência literal de que o usuário também sofre o custo.

A família `protection_window` agora representa somente **cura para custo próprio**:
- o provedor precisa oferecer cura explícita a aliado;
- a cura não é tratada como prevenção do custo, apenas como possível recuperação posterior;
- o mesmo personagem precisa receber o custo e a cura;
- quantidade, repetição, duração e ordem de resolução continuam ressalvas obrigatórias.

Foram removidos como suporte genérico: defesa destrutível, redução de dano, invulnerabilidade, imunidade genérica, proteção genérica e troca de vida (`health_swap`). Imunidades específicas permanecem tratadas pela família `immunity_support`.

A aplicação recebeu o mesmo refinamento: não cria mais “proteção complementar” só porque ambas as habilidades mencionam aliados; custo próprio exige efeito semântico revisado e a relação de sustentação exige cura explícita.

## Resultado

| Indicador | Antes | Depois |
|---|---:|---:|
| Candidatos `protection_window` | 1.825 | 252 |
| Redução | — | 86,2% |
| Candidatos totais do grafo | 4.252 | 2.657 |

O total geral também mudou por correções simultâneas nas famílias de interferência e cooldown; o delta de 1.595 não deve ser atribuído exclusivamente a esta alteração.

## Regressões adicionadas

- Limite de menos de 300 candidatos na família de custo próprio.
- Hidden Mist Technique e Summoning: Doki não podem ser classificados como custo próprio apenas por conterem redução de dano próprio.
- Akimichi Pills + Haruno Sakura — Cure permanece como candidato de cura que pode compensar parcialmente dano Affliction.
- Akimichi Pills + Aburame Shino — Bug Wall não é aceito: defesa destrutível não é mitigação comprovada de custo Affliction.
- A interface deve exigir evidência semântica de custo próprio e cura aliada; não aceitar uma palavra genérica de dano ou proteção.

Workflow oficial **#315**: sucesso. A geração, testes do grafo, validações gerais e publicação do snapshot passaram.

## Limite da conclusão

Os 252 pares continuam candidatos. Não afirmam que a cura necessariamente compensa o custo: o jogo precisa confirmar se a cura pode ser aplicada após cada custo, se o efeito é curável e qual é a ordem de resolução. A ausência de um par de redução/invulnerabilidade não significa que o efeito nunca funcione; significa que ainda não há evidência suficiente para recomendá-lo como mitigação do custo próprio.


## Atualização de destinatário misto — 03/12/2026

Chakra Transfer, de Karin (S), possui dois destinatários distintos no mesmo efeito composto: Karin recebe 5 de dano Affliction; o aliado que a morde recebe a cura de 35. A interpretação foi corrigida para `target: "mixed"` com `recipient_options: ["self", "ally"]`, e o resumo de qualidade foi atualizado de 86 para 87 efeitos com destinatários múltiplos.

A detecção não foi ampliada genericamente para todo efeito `mixed`: isso produziu falsos positivos em suporte de recurso e cooldown. O helper genérico voltou a exigir destinatário aliado direto; somente o efeito de Chakra Transfer, com evidência literal de cura no aliado, é reconhecido como ramo aliado para `protection_window`.

Resultado validado no workflow **#363**:
- `protection_window`: 252 pares, incluindo 14 em que Chakra Transfer pode curar após o custo próprio de outro personagem;
- `immunity_support`: 20 pares, incluindo os dois provedores que podem proteger a própria Karin do custo de Chakra Transfer;
- `resource_support`: 66 pares, sem a expansão indevida de destinatários mistos;
- total do grafo: 2.401 relações candidatas.

Os 14 pares de cura exigem que Karin escolha o personagem que sofreu o custo como destinatário da cura. Chakra Transfer não impede o custo e a própria Karin continua pagando 5 de dano Affliction.


## Nova revisão de destinatário de cura — Hachibi Chakra Cloak — 03/12/2026

A auditoria dos provedores de cura encontrou mais um falso positivo: **Hachibi Chakra Cloak**, de Shinobi Alliance Bee (S), recupera 10 de vida por turno somente para Bee. O bônus de dano não-Affliction após a destruição da defesa é aplicado à equipe, mas não é cura para aliados. O efeito composto havia sido classificado como `ally_or_team`, permitindo indevidamente que a cura própria aparecesse como provedor externo.

A interpretação foi decomposta em quatro operações:
1. Bee recebe 20 de defesa destrutível (`self`).
2. Bee recupera 10 de vida por turno (`self`).
3. A equipe recebe +5 de dano não-Affliction por 1 turno quando a defesa é destruída (`all_allies`).
4. A habilidade é substituída por Fatal Sting enquanto ativa (`self_ability`).

A cura própria deixou de gerar 15 pares de `protection_window`. O total atual da família é **237 pares**, com 16 provedores de cura elegíveis; Hachibi Chakra Cloak não está entre eles.

**Validação:** GitHub Actions **#383** passou integralmente:
- 1.031 habilidades revisadas;
- 1.731 efeitos e 5 condições (1.736 efeitos/condições);
- 589 escopos de destinatário normalizados;
- 87 efeitos com destinatários mistos;
- 2.218 relações candidatas;
- 237 pares `protection_window`;
- regressão confirma a ausência de Hachibi Chakra Cloak como provedor de cura aliada.
