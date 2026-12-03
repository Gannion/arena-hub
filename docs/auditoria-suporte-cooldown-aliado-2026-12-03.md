# Auditoria de suporte de cooldown aliado — 03/12/2026

## Matriz atual

A família `cooldown_support` contém **820 pares candidatos**, distribuídos entre três provedores. A consumidora precisa ter cooldown positivo e o efeito provedor precisa reduzir cooldown de habilidades de aliado.

| Provedor | Pares | Modalidade |
|---|---:|---|
| Hatake Kakashi (S) — Team Tactics | 274 | Reduz em 1 turno os cooldowns das habilidades de todos os aliados por 3 turnos |
| Shinobi Alliance Shikamaru (S) — Ally Shadow Control | 273 | Seleciona um aliado e reduz em 1 turno os cooldowns das habilidades dele por 3 turnos |
| Sennin Kabuto (S) — Cursed Seal Life-Giving | 273 | Reduz em 1 turno os cooldowns ativos do aliado escolhido em uma aplicação pontual |

## Restrições

- O consumidor precisa ter cooldown numérico positivo; habilidade sem cooldown não recebe benefício.
- Team Tactics beneficia os aliados de Kakashi, não o próprio Kakashi. A redução é contínua durante a janela de 3 turnos.
- Ally Shadow Control escolhe um único aliado; a redução de cooldown e a invulnerabilidade condicional desse aliado são efeitos separados.
- Cursed Seal Life-Giving reduz cooldowns que já estejam ativos no momento da resolução, depois de igualar vida e curar 15. Não é uma redução contínua.
- O gerador não trata aumento de cooldown inimigo como suporte aliado.

## Validação

A suíte de regressão verifica:
- os 820 pares;
- distribuição 274 / 273 / 273;
- cooldown positivo em cada consumidora;
- efeito de redução/reset no provedor;
- escopo aliado;
- ressalva temporal e de destinatário específica de cada provedor.

Os pares permanecem candidatos estruturais. A utilidade prática depende de qual cooldown está ativo no momento do efeito, ordem de resolução, limites de uso e possibilidade de acumular ou renovar reduções. Não são recomendações competitivas nem sinergias confirmadas sem teste em partida.


**Validação:** workflow GitHub Actions **#371** concluiu com sucesso a regressão dos 820 pares, com distribuição 274 / 273 / 273 e caveats específicos de destinatário e duração.