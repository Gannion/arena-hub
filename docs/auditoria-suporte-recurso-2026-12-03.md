# Auditoria de suporte de recurso — 03/12/2026

## Refinamento

A família `resource_support` tinha 66 pares em seis provedores. A revisão identificou que **Puppet Manipulation: Father and Mother**, de Kankuro (S), estava sendo tratada como suporte de recurso a aliado porque seu efeito composto também protege um aliado. Entretanto, a redução de 1 chakra aleatório descrita no texto aplica-se à própria habilidade de Kankuro quando Kankurou: Puppet Mastery tem 15 pontos de redução de dano ou menos. Não reduz o custo da habilidade do aliado protegido.

Esse provedor foi removido da família. O snapshot esperado após a correção contém **55 pares**, distribuídos entre cinco provedores:

| Provedor | Pares | Gatilho/benefício |
|---|---:|---|
| Obito — Obito Sharingan | 11 | Após aliado usar nova habilidade durante a janela, reduz custo das habilidades ofensivas desse aliado por 1 turno |
| Chiyo (S) — One's Own Life Reincarnation | 11 | Aliado escolhido ganha 1 chakra aleatório pelo resto do jogo; Chiyo morre |
| Yahiko (S) — Final Command | 11 | Com Yahiko a 25 de vida ou menos, sacrifica-se; aliado escolhido ganha 1 chakra aleatório por turno durante 2 turnos |
| Zetsu (S) — Spore Technique | 11 | Aliado ganha 1 chakra aleatório quando a defesa destrutível concedida é destruída |
| Shinobi Alliance Kiba (S) — Man Animal Tatics | 11 | Kiba e um aliado reduzem custo por 1 turno após nova habilidade ofensiva inimiga ser usada em um deles |

## Regra aplicada

Uma habilidade não é suporte de recurso externo apenas porque seu efeito composto menciona aliado. A operação de recurso precisa beneficiar explicitamente o aliado/equipe:
- geração de chakra no aliado escolhido;
- redução do custo das habilidades do aliado;
- redução de custo condicionada ao uso de habilidade contra o personagem protegido.

Redução do custo da própria habilidade provedora permanece recurso próprio, não suporte externo.

A suíte de regressão exige 55 pares, 11 por provedor, as condições específicas acima e a ausência de Kankuro (S) — Puppet Manipulation: Father and Mother na família.

**Status:** pares estruturais candidatos; tipo de chakra, duração, gatilho, morte do provedor e destinatário precisam ser respeitados. Não são sinergias confirmadas sem validação em partida.


**Validação:** workflow GitHub Actions **#376** concluído com sucesso. O snapshot integral resultou em 2.233 relações candidatas, incluindo 55 pares de suporte de recurso; a regressão confirma a exclusão do custo próprio de Kankuro.