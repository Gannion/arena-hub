# Implementação de supressão da próxima habilidade ofensiva — 2026-12-08

## Escopo suportado

Foi adicionado suporte para a regra revisada `effect_suppression` quando:
- o alvo é um inimigo;
- a descrição diz que os efeitos não-danosos da próxima habilidade ofensiva serão anulados;
- a duração está explícita ou pode ser recuperada da nota de revisão da mesma habilidade;
- o escopo é ofensivo geral ou ofensivo não-mental.

A marca é registrada no personagem-alvo. Quando ele usa uma habilidade compatível, o motor consome a marca e resolve apenas os efeitos classificados como dano. O resultado informa a quantidade de efeitos não-danosos suprimidos.

## Escopo de classe

O escopo `non_mental` é verificado pela classe real da habilidade. Habilidades Mental não consomem a marca não-mental; habilidades elegíveis não-mentais consomem a marca. O teste também verifica que o dano direto permanece aplicado enquanto stun é suprimido.

## Ordem dos turnos

Foi corrigida a expiração de stun e da marca de supressão quando a equipe 1 aplica o efeito na equipe 0. Como a equipe 0 só volta a agir no início da rodada seguinte, a duração precisa sobreviver a essa transição. O cálculo de expiração agora considera esse deslocamento.

## Imunidade e seleção de alvos

A aplicação de imunidade filtrava os alvos protegidos, mas um fallback de seleção podia adicioná-los novamente. O motor agora encerra a aplicação quando todos os alvos selecionados foram bloqueados pela imunidade, sem reintroduzi-los.

## Casos que permanecem pendentes

- Supressão condicionada a outro estado/uso de habilidade (por exemplo, Sharingan durante Cursed Seal Awakening).
- Habilidade própria temporariamente ignorada (Long-Range Tactics).
- Redução de duração de efeitos e dano reativo associados a Salamander Swallow.
- Supressão de habilidades defensivas de Kamui Snare, que não é a mesma coisa que supressão de efeitos não-danosos.

## Validação

Os testes automatizados cobrem supressão geral e não-mental, consumo de marca, preservação de dano, não consumo por habilidade Mental, expiração assimétrica de stun e bloqueio de alvos imunes. A auditoria mais recente passou 12/12 verificações.
