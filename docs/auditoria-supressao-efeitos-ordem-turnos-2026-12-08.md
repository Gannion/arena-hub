# Auditoria de supressão de efeitos e ordem de turnos — 2026-12-08

## Supressão da próxima habilidade

O simulador agora possui suporte separado para `effect_suppression` quando a interpretação descreve explicitamente:
- alvo inimigo;
- efeitos não-danosos;
- próxima habilidade ofensiva;
- duração conhecida;
- escopo ofensivo geral ou ofensivo não-mental.

A marca é registrada no alvo e consumida quando ele usa a próxima habilidade que corresponde ao escopo. Os efeitos classificados como dano continuam sendo resolvidos; os demais efeitos da habilidade são descartados. O resultado da ação registra quantos efeitos foram suprimidos.

A restrição `non_mental` é verificada pela classe da habilidade, não pelo texto do nome. Uma habilidade Mental não consome a marca não-mental.

## Correção de ordem dos turnos

Foi encontrado um problema de assimetria: efeitos de 1 turno aplicados pelo segundo jogador ao primeiro podiam expirar antes de o alvo chegar ao seu turno seguinte. Foi criada uma função de cálculo de expiração para stun e supressão que considera a ordem de ação das equipes. Assim, um efeito aplicado pela equipe 1 à equipe 0 permanece ativo até a próxima janela de ação da equipe 0.

## Correção de imunidade

A filtragem por imunidade podia deixar a lista de alvos vazia e, em seguida, um fallback de seleção automática reintroduzia os mesmos alvos protegidos. O motor agora interrompe a aplicação quando todos os alvos originalmente selecionados foram excluídos pela imunidade. Isso impede que o fallback contorne a proteção.

## Regressões

Os testes verificam:
- supressão de stun na próxima habilidade ofensiva, preservando o dano direto;
- consumo da marca após habilidade compatível;
- não consumo de uma marca não-mental por uma habilidade Mental;
- permanência do stun aplicado pelo segundo jogador até o turno seguinte do primeiro;
- imunidade a efeitos não-danosos sem bloquear dano;
- proteção sem reintrodução de alvos por fallback.

## Limitações mantidas

- O suporte de supressão é restrito a efeitos não-danosos da próxima habilidade; não representa automaticamente supressão de duração, substituição, cooldown ou mecânicas condicionais.
- As variantes de supressão ligadas a estado/reuso de outra habilidade continuam fora do escopo.
- Os efeitos compostos de Kamui Snare e Salamander Swallow ainda dependem de suporte para suas outras mecânicas antes que as habilidades completas possam ser consideradas simuláveis.
- A supressão de "habilidade ignorada" no próprio usuário (como Long-Range Tactics) é uma mecânica distinta e permanece pendente.

## Validação

A auditoria automatizada executou 12/12 verificações com sucesso após as regressões. Isso confirma os casos implementados e não representa cobertura total do catálogo.
