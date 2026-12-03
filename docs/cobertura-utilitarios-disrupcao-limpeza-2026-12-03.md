# Cobertura dos índices de limpeza e disrupção — 03/12/2026

## Resultado do cruzamento

O cruzamento usa o snapshot de candidatos e os índices de utilitários já revisados. “Aparecer no grafo” significa apenas que a habilidade é provedora de alguma relação candidata; não significa que sua operação específica tenha encontrado um consumidor compatível.

| Índice | Registros | Habilidades únicas | Habilidades presentes como provedora em algum candidato | Sem par no grafo |
|---|---:|---:|---:|---:|
| Disrupção inimiga | 27 | 25 | 19 | 6 |
| Remoção/limpeza | 13 | 13 | 2 | 11 |

A família `cleanse_support` permanece em **zero**. Isso é coerente com a triagem semântica: não foi encontrado consumidor que receba o mesmo tipo de efeito removível, no mesmo destinatário e durante uma janela em que a limpeza possa resolvê-lo. Não criar relações por aproximação de palavras.

## 1. Provedores de disrupção sem par candidato

- Tobi (S) — Kamui Snare: suprime efeitos não-danosos da próxima habilidade ofensiva inimiga; não foi identificado consumidor com payoff que exija especificamente a supressão desses efeitos.
- Edo Tensei Hanzo (S) — Salamander Swallow: suprime efeitos não-danosos de habilidade ofensiva não-Mental e reduz duração de habilidade marcada; não foi identificado par com classe/gatilho compatíveis no snapshot.
- Young Konan (S) — Winding Paper Shuriken: faz inimigo ignorar efeitos benéficos por 1 turno; é contrajogo geral, mas não há consumidor que exija esse estado para obter payoff explícito.
- Edo Tensei Ameyuri (S) — Silent Dual Sword Rampage e Lightning Rain: são consumidoras de `enemy_cooldown_setup`; não são pareadas como provedoras de si mesmas, e a regra exclui relações dentro da mesma variante.
- Edo Tensei Ameyuri (S) — Lightning Flow Trap: aumenta cooldown inimigo, mas não foi encontrado outro consumidor de variante diferente com condição explícita compatível no catálogo revisado.

A ausência de par não invalida esses utilitários. Significa apenas que a matriz não deve inventar uma consumidora cross-kit.

## 2. Provedores de limpeza sem par

Onze habilidades do índice não aparecem como provedor no grafo:

- Nohara Rin — Healing Touch: remove habilidades Affliction ofensivas de aliado; nenhum consumidor externo com risco correspondente e destinatário compatível foi encontrado.
- Hatake Kakashi (S) — Kakashi Kamui: no modo aliado remove efeitos ofensivos; nenhum consumidor externo com efeito ofensivo removível compatível foi encontrado.
- Naraka Path Pein (S) — Rejuvenation: remove habilidades Affliction de si/aliado; nenhum consumidor externo elegível foi encontrado.
- Tobi (S) — Tobi Sharingan: remove efeitos ofensivos de aliado durante a janela de Kamui; nenhum consumidor externo elegível foi encontrado.
- Shinobi Alliance Sakura (S) — Superior Healing: remove efeitos de dano Affliction inimigos de aliado; não foi identificado consumidor cujo efeito de dano Affliction seja removível no alvo/janela exatos.
- Haruno Sakura (S) — Trained Healing: remove habilidades ofensivas de dano; nenhum consumidor externo elegível foi encontrado.
- Shinobi Alliance Chouji (S) — Super-Punch: limpeza negativa é aplicada somente ao próprio Chouji, não é suporte de aliado.
- Yakushi Kabuto — Secret Healing Wound Destruction: auto-limpeza de habilidades Affliction inimigas; não é suporte externo.
- Tsunade — Revitalizing Heal: limpeza ocorre apenas quando usada nela mesma; no modo aliado, a habilidade cura, mas não limpa.
- Uchiha Sasuke (S) — Passive: Cursed Seal Protection: auto-limpeza condicionada ao limiar de vida; não é suporte externo.
- Shinobi Alliance Sakura (S) — Strength of a Hundred Seal: auto-limpeza de efeitos ofensivos durante a janela do selo; não é suporte externo.

Duas habilidades do índice aparecem como provedoras em outras famílias, mas não em `cleanse_support`:
- Shizune — Healing Resuscitation Regeneration aparece em `protection_window` por seu componente de cura.
- Yakushi Kabuto (S) — Charged Mystical Palm aparece em `setup_payoff_stun` por seu modo inimigo que atordoa habilidades; isso não é um par de limpeza.

## 3. Salvaguardas semânticas mantidas

- Remover habilidades Affliction não equivale a remover dano Affliction já aplicado.
- Remover efeitos de dano Affliction não equivale a remover habilidades Affliction.
- Remover habilidades ofensivas de dano não equivale a limpar todo efeito negativo.
- Remoção self-only não é suporte externo.
- Remover habilidades aliadas aplicadas a um inimigo não significa remover as habilidades próprias do inimigo nem impedir que ele use novas habilidades.
- Supressão de efeitos não-danosos não é cancelamento da habilidade que os aplicaria.

## 4. Próximas ações

1. Manter os índices completos e os zero-pares de limpeza até surgir evidência literal de consumidor compatível.
2. Em testes de jogo, validar os modos de alvo de Healing Touch, Kakashi Kamui, Rejuvenation, Tobi Sharingan e Charged Mystical Palm.
3. Reabrir a auditoria quando novas habilidades ou novas interpretações forem adicionadas; não promover utilitário isolado a sinergia.
