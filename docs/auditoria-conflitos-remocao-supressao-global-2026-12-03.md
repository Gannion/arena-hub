# Auditoria de conflitos por remoção e supressão global — 03/12/2026

## Escopo

Revisão dos pares que surgiram ao cruzar os utilitários de remoção/disrupção com consumidores e efeitos globais, sem converter candidatos em regras confirmadas.

## 1. Adamantine Sealing Chains — Kushina

**Quatro candidatos** em `enemy_followup_lockout_conflict`:
- Rock Lee — High Speed Taijutsu
- Jiraiya — Toad Oil Flame Bullet
- Maito Gai (S) — Gai Nunchaku Style
- Deva Path Pein (S) — Universal Pull

A habilidade de Kushina remove habilidades defensivas do inimigo, atordoa e depois o torna invulnerável a quaisquer outras habilidades por 2 turnos. Portanto, não é correto tratá-la apenas como abertura ofensiva: a invulnerabilidade subsequente pode impedir que habilidades aliadas sejam aplicadas no mesmo alvo.

**Classificação:** conflito condicional de ordem e alvo, não incompatibilidade absoluta. Se a habilidade aliada resolver antes da invulnerabilidade, os efeitos já aplicados podem permanecer; se for aplicada durante a janela de invulnerabilidade, não se deve presumir que resolva. A habilidade de Kushina ignora invulnerabilidade e não pode ser counterada/refletida.

## 2. Dust Implode — remoção de habilidades aliadas aplicadas ao inimigo

**Dois candidatos de follow-up** permanecem:
- Rock Lee — High Speed Taijutsu
- Jiraiya — Toad Oil Flame Bullet

Dust Implode exige que o alvo esteja afetado por Detachment of Primitive World e remove “habilidades aliadas” aplicadas ao inimigo, além de causar dano. O benefício de um ataque posterior é condicional à existência de uma habilidade defensiva/protetora aliada removível naquele alvo.

### Falso positivo removido

A revisão semântica identificou que Dust Implode **não remove as habilidades próprias do inimigo**. O escopo interpretado é de habilidades aliadas aplicadas ao alvo. Portanto, a relação anterior `enemy_ability_removal_trigger_conflict`, que dizia que a remoção impediria Gai Nunchaku Style ou Universal Pull de reagirem ao uso de uma nova habilidade inimiga, não tinha sustentação literal.

Ajustes:
- Removida a geração dos dois candidatos de conflito de gatilho.
- Adicionada regressão negativa exigindo que Dust Implode não apareça como bloqueio do uso de novas habilidades inimigas.
- Refinada a justificativa dos dois candidatos de follow-up: eles não afirmam que as habilidades próprias do inimigo foram removidas; exigem a presença de defesa/proteção aliada removível.

## 3. Passive: Contaminated Battlefield — Edo Tensei Hanzo (S)

O efeito global começa no início da partida e permanece até Hanzo morrer. Enquanto o campo está ativo, **todos os personagens** ignoram efeitos de cura e defesa destrutível; a habilidade também causa dano Affliction permanente a qualquer personagem que se torne invulnerável.

Foram identificados:
- **56 conflitos** com habilidades que contêm componente de cura para si/aliado/equipe.
- **52 conflitos** com habilidades que concedem defesa destrutível a si/aliado/equipe.

Esses conflitos são válidos para composição de equipe: Hanzo também suprime os componentes das habilidades dos próprios aliados. A classificação não significa que a habilidade inteira deixa de funcionar.

Ressalvas:
- Só o componente de cura ou ganho de defesa destrutível é suprimido; outros efeitos da habilidade podem continuar.
- A supressão dura enquanto Hanzo permanecer vivo.
- Efeitos de cura ou defesa destrutível direcionados apenas a inimigos não devem ser classificados como conflito de equipe.
- Destruir defesa do inimigo não é o mesmo que conceder defesa destrutível ao aliado.

## 4. Testes automatizados

A suíte `scripts/testar-grafo-sinergias.mjs` verifica:
- os quatro conflitos de invulnerabilidade subsequente de Kushina;
- os dois follow-ups condicionais de Dust Implode;
- ausência de conflito de gatilho por remoção das habilidades próprias do inimigo;
- 56 conflitos de supressão global de cura;
- 52 conflitos de supressão global de defesa destrutível;
- casos negativos para curas de inimigos, efeitos de supressão e habilidades que destroem defesa inimiga.

## 5. Próxima validação manual

1. Testar Kushina antes e depois de cada habilidade consumidora para confirmar a janela real de invulnerabilidade.
2. Testar Dust Implode contra inimigo com buff defensivo aplicado por aliado e verificar exatamente quais efeitos são removidos.
3. Testar Contaminated Battlefield com Hanzo no próprio time e confirmar a supressão dos componentes de cura/defesa em aliados, inclusive quando o efeito é periódico ou condicional.
4. Não presumir que a morte de Hanzo restaura efeitos já suprimidos; confirmar se a supressão apenas deixa de afetar novos eventos ou também reativa efeitos persistentes.
