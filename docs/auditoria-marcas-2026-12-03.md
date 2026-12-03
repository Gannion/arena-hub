# Auditoria de marcas e preparação por alvo — 03/12/2026

## Resultado

A família `setup_payoff_mark` foi reduzida de **154 candidatos heurísticos para zero pares externos elegíveis**. O cruzamento anterior tratava qualquer ocorrência de “marcado” ou qualquer tipo composto contendo `mark` como compatível, sem respeitar a origem nominal da marca, a direção do alvo ou a diferença entre marca, alvo selecionado e stack de Venom Beetle.

A validação foi concluída no GitHub Actions **#367**, com geração do grafo, regressões, Montador de Equipes, Major Update 2.1.4, coleta oficial, gravação do snapshot e publicação do artefato aprovados.

## Consumidoras revisadas

| Habilidade | Dependência real | Decisão para sinergia externa |
|---|---|---|
| Jiraiya (S) — Jiraya's Rasengan | Exige marca de Wild Lion Mane | Somente habilidade nominal do próprio Jiraiya (S); não aceitar qualquer marca |
| Shinobi Alliance Kakashi (S) — Lightning Transmission Cable | A própria habilidade marca todos os inimigos e usa esse estado no gatilho reativo | Autossuficiente; não precisa de provedor externo de marca |
| Shinobi Alliance Bee (S) — Sting Pierce | Aplica marca, mas só tem restrição contra alvo já marcado | Restrição de uso, não payoff de marca |
| Shinobi Alliance Bee (S) — Fatal Sting | Exige marca de Sting Pierce | Somente marca nominal do próprio Bee (S) |
| Edo Tensei Jinin (S) — Silent Killing Axe | Estende duração se o alvo estiver marcado por Silent Killing Hammer | Dependência nominal interna do kit |
| Edo Tensei Jinin (S) — Silent Killing Hammer | Estende duração se o alvo estiver marcado por Silent Killing Axe | Dependência nominal interna do kit |
| Edo Tensei Jinin (S) — Axe & Hammer Smash | Consome especificamente as marcas de Silent Killing Axe e Silent Killing Hammer | Payoff nominal interno do kit; marcas genéricas não servem |
| Dodai (S) — Rubber Ball and Rope | Aplica marca por 4 turnos e depois concede invulnerabilidade a aliado aleatório | É provedora de marca; não depende de marca prévia |

## Falsos positivos removidos

- **Shadow-Neck Bind / Shadow Imitation:** prolongam efeitos de Meditate; não aplicam uma marca própria.
- **Armor of Venom / Jar of Poison / Venom Explosion:** aplicam ou consomem Venom Beetle, um stack/efeito próprio, não uma marca genérica intercambiável.
- **Water Pillar (Yahiko S):** marca um aliado; não satisfaz consumidores que exigem inimigo marcado.
- **Izanami / The Spider's Web:** alvejam ou selecionam inimigos; seleção permanente não é equivalente a estado explícito de marcado.
- **Fatal Sting / Axe & Hammer Smash:** bônus e consumo de marcas não são aplicação de marca.
- **Chakra Clay Trap:** o bônus de Katsu no inimigo counterado não constitui marca genérica.

## Regra implementada

1. A condição de marca precisa ser um payoff real, não uma restrição de uso nem a simples aplicação de uma marca pelo próprio consumidor.
2. Quando o texto cita uma habilidade de origem — por exemplo, Wild Lion Mane, Sting Pierce, Silent Killing Axe ou Silent Killing Hammer — somente essa origem satisfaz a condição.
3. Uma marca explícita aplicada a inimigo não é intercambiável com Venom Beetle, alvo selecionado, marca aplicada a aliado, bônus de marca ou consumo de marca.
4. A relação continua limitada a variantes diferentes; sequências dentro do mesmo kit ficam na camada de sinergias internas.

A regressão exige zero pares externos `setup_payoff_mark` para o catálogo atual e cobre cada falso positivo identificado. Isso não significa que marcas sejam inúteis: significa que os payoffs de marca atualmente documentados são autossuficientes ou dependem de uma habilidade nominal do próprio kit.

## Efeito no grafo

- `setup_payoff_mark`: 154 → 0.
- `cooldown_support`: 823 → 820, removidos três cruzamentos incidentais de consumidores que só entravam no loop por falso sinal de marca.
- Total de relações candidatas: 2.401 → **2.244**.
- Nenhuma relação foi promovida a sinergia confirmada.

**Status:** auditoria documental e regressão estrutural concluídas. As sequências internas nomeadas continuam exigindo representação/validação na camada de sinergias internas; não devem ser recriadas como relações externas.
