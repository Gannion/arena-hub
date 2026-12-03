# Auditoria de relações candidatas — 03/12/2026

## Escopo

Leitura do snapshot publicado em `data/relacoes-sinergias-candidatas.json` (versão de balanceamento 2.1.4). Esta etapa registra a distribuição atual e separa famílias que não devem ser fundidas. Não promove candidatos a sinergias confirmadas e não substitui a revisão individual das 1.031 habilidades.

## Baseline reproduzido

- Variantes: 229.
- Habilidades: 1.031.
- Relações candidatas: 4.244.
- Variantes consumidoras com candidatos: 118.

| Relação | Candidatos |
|---|---:|
| Janela de proteção | 1.825 |
| Preparação por atordoamento | 1.201 |
| Suporte de cooldown | 380 |
| Amplificação de dano | 286 |
| Preparação por marca | 154 |
| Counter/reflexão como payoff | 133 |
| Follow-up após abertura de defesa | 96 |
| Interferência em habilidades inimigas | 78 |
| Suporte de recurso | 66 |
| Suporte de imunidade | 25 |
| **Total** | **4.244** |

## Separação semântica confirmada pelo snapshot

1. **Janela de proteção (1.825):** os provedores têm destinatários de proteção/recuperação próprios, incluindo aliado, equipe, self+aliados, aliado aleatório e escopos equivalentes. Não misturar com abertura de defesa inimiga.
2. **Follow-up após abertura de defesa (96):** provedores têm alvo inimigo (88), todos os inimigos (4) ou escopo misto (4). É uma janela ofensiva contra defesas do inimigo, não proteção de aliado.
3. **Counter/reflexão (133):** os alvos são heterogêneos (inimigo 67, atacante 32, mistos 15 e outros escopos). O evento reativo exigido pelo consumidor precisa corresponder ao tipo exato de counter/reflexão do provedor; não basta ambos mencionarem counter.
4. **Interferência em habilidades inimigas (78):** todos os provedores atingem inimigo(s) ou escopo misto. O grupo contém 26 encerramentos de efeito e 52 efeitos compostos de encerramento/cancelamento/atordoamento/abertura; substituição e supressão precisam continuar distinguíveis.
5. **Imunidade de aliado (25):** os provedores são direcionados a self+aliados (21), self ou aliado (2) ou aliado (2). Imunidade a dano, affliction, stun e efeitos nocivos não é intercambiável.
6. **Suporte de cooldown (380):** os provedores atingem aliado (254) ou habilidades de aliados (126). Redução de cooldown próprio/inimigo não deve ser interpretada como suporte ao consumidor.
7. **Limpeza/remoção de efeitos:** o snapshot ainda registra zero relações `cleanse_support`. Isso é ausência de cobertura na família, não prova de inexistência de combinações.

## Decisões de classificação para a próxima rodada

- Manter proteção de aliado separada de imunidade, limpeza, counter/reflexão e redução de dano.
- Para cada candidato, exigir compatibilidade de alvo e destinatário antes de avaliar classe, gatilho, duração, ordem e custo.
- Distinguir remoção de efeito aplicado no aliado de cancelamento/encerramento de habilidade inimiga.
- Distinguir supressão de mecânica, substituição de habilidade, cancelamento de habilidade atrasada e encerramento de efeito.
- Não considerar bloqueio de dano, redução de dano ou invulnerabilidade como supressão de habilidades.
- Preservar efeitos compostos quando a descrição não permitir decomposição segura; registrar explicitamente a incerteza.
- Todos os resultados desta matriz permanecem candidatos até revisão de evidência e validação de execução.

## Próximo lote

Auditar em primeiro lugar os provedores de **remoção/limpeza de efeitos** e seus consumidores compatíveis; em seguida, separar counter de reflexão e as imunidades por escopo/classe. Depois avançar para cooldown, cancelamento, substituição e supressão. A ordem evita tratar efeitos defensivos distintos como se fossem equivalentes.
