# Lote B3 — auditoria de cooldown — 03/12/2026

## Resultado da varredura

Foram encontrados 32 efeitos/condições com menção explícita a cooldown/recarga nas interpretações revisadas. A amostra inclui efeitos simples e componentes de pacotes compostos; não representa 32 habilidades únicas.

Tipos simples identificados:
- `cooldown_increase`: 4.
- `cooldown_reset`: 4.
- `cooldown_suppression`: 3.
- `cooldown_reduction`: 1.

Os demais registros são compostos e precisam ser classificados pelo alvo e pelo efeito real, sem usar apenas a palavra “cooldown”.

## Subtipos semânticos

1. **Redução de cooldown de aliado:** reduz recargas ativas de habilidades do aliado escolhido ou de aliados da equipe. Exemplos: Hatake Kakashi (S) — Team Tactics (aliados de Kakashi, -1 por 3 turnos); Shinobi Alliance Shikamaru (S) — Ally Shadow Control (habilidades do aliado, -1 por 3 turnos); Sennin Kabuto (S) — Cursed Seal Life-Giving (cooldowns ativos do aliado escolhido, -1).
2. **Reset de cooldown de habilidade própria/nomeada:** Atsui — Blazing Sword Stance (gatilho: ser alvejado por nova ofensiva, reseta duas habilidades nomeadas); Susanoo Sasuke (S) — Spreading Amaterasu (reset condicionado à morte do alvo); Sasuke Mangekyo Sharingan reseta Spreading Amaterasu; Deidara (S) — Clay Molds reinicia a própria habilidade. Não é suporte de cooldown para parceiro.
3. **Aumento de cooldown inimigo:** Darui (S) — Black Panther Lightning; Edo Tensei Zabuza (S) — Executioner Strike; Edo Tensei Ameyuri (S) — Lightning Rain/Lightning Flow Trap; Edo Tensei Kinkaku (S) — Bashosen: Coil of Fire; Sennin Kabuto (S) — Sage Art: White Rage; Sarutobi Asuma (S) — Ash Pile Burning; Yagura — Bloodshed. É disrupção inimiga, não suporte a aliado.
4. **Supressão/paralisação de cooldown:** Uchiha Sasuke (S) — Lightning Blade e Flying Corrupt Chidori paralisam cooldowns inimigos por 1 turno; Sennin Kabuto (S) — Sage Art: White Rage aumenta cooldown e paralisa inimigos. Não confundir com redução ou reset.
5. **Aumento de cooldown próprio como custo:** Juugo (S) — Fusion aumenta cooldown das próprias habilidades a cada uso; Kidoumaru — Spider Web aumenta o cooldown da própria habilidade após counter bem-sucedido; Edo Tensei Sakon (S) — Triple Rashoman troca cooldown por defesa destrutível; Itachi — Mangekyo Sharingan aumenta cooldowns próprios de habilidades nomeadas.
6. **Cooldown de habilidade counterada:** Edo Tensei Itachi (S) — Izanami aumenta o cooldown da habilidade counterada em 3; é consequência do counter, não suporte a um aliado.
7. **Habilidade sem cooldown:** Shodai Hokage — Branch Manipulation não tem cooldown durante Birth of the Trees; Shinobi Alliance Sakura (S) — Superior Healing fica sem cooldown durante Strength of a Hundred Seal; Uchiha Madara — Great Fire Annihilation não tem cooldown durante Eternal Mangekyou. São condições de kit próprio.
8. **Redução de cooldown como payoff de execução:** Shinobi Alliance Kakashi (S) — Lightning-Infused Kunai reseta seu cooldown se matar o alvo; benefício próprio e condicional.

## Implicações para a matriz

- A família `cooldown_support` deve aceitar apenas efeitos cujo destinatário seja aliado e cujo recurso alterado seja cooldown das habilidades desse aliado.
- A redução pode ser geral para todas as habilidades do aliado ou limitada a cooldowns ativos; registrar essa diferença.
- Não promover redução do cooldown da própria habilidade provedora a suporte para o parceiro.
- Reset, redução, aumento, paralisação e ausência de cooldown são operações distintas.
- Aumento de cooldown do inimigo pertence a disrupção de recurso/tempo, não a suporte de cooldown.
- Aumentos de cooldown próprios devem entrar em análise de conflito/custo do par quando afetarem a capacidade do provedor de sustentar sua função.
- Um parceiro consumidor só deve ser relacionado se tiver cooldown positivo e se o efeito do provedor alcança a habilidade em questão durante a janela correta.

## Candidatos de maior clareza para suporte externo

- Team Tactics (Hatake Kakashi (S)) → qualquer aliado da equipe de Kakashi com cooldown ativo elegível, por 3 turnos.
- Ally Shadow Control (Shinobi Alliance Shikamaru (S)) → habilidades do aliado afetado, por 3 turnos.
- Cursed Seal Life-Giving (Sennin Kabuto (S)) → cooldowns ativos do aliado escolhido, após a troca/igualação de vida e cura.

Esses são provedores gerais, mas não autorizam promover automaticamente todos os pares. A matriz deve cruzar o ID do aliado escolhido, cooldown atual da habilidade consumidora, duração, custo e ordem.

## Próxima ação

Separar o matcher em `ally_cooldown_reduction`, `ally_cooldown_reset`, `enemy_cooldown_increase`, `enemy_cooldown_suppression`, `self_cooldown_tradeoff` e `self_named_skill_cooldown_reset`. Em seguida, auditar cancelamento, substituição e supressão como operações diferentes.
