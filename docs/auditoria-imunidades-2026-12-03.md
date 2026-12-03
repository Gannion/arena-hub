# Lote B2 — auditoria de imunidade e invulnerabilidade — 03/12/2026

## Resultado da varredura

Foram cruzados os efeitos e condições das 1.031 interpretações revisadas. A busca por imunidade, invulnerabilidade e ignorar efeitos/dano encontrou **420 registros de efeito/condição** (não 420 habilidades únicas). O volume é dominado por invulnerabilidade, mas há imunidades específicas e bypass ofensivo que não podem ser fundidos numa categoria só.

Principais tipos estruturados encontrados:
- `invulnerability`: 232 registros.
- `counter_reflect_immunity`: 17.
- `mechanic_piercing`: 16.
- `damage_immunity`: 8.
- `counter_immunity`: 8.
- `stun_immunity`: 7.
- `removal_immunity`: 5.
- `reactive_invulnerability`: 4.
- `effect_immunity`: 3.
- `death_immunity`: 3.
- `mechanic_immunity`: 2.
- `bypass_invulnerability`: 2.
- Outros registros aparecem dentro de efeitos compostos e precisam manter o subtipo na interpretação.

## Destinatários encontrados

A maioria dos registros é própria do usuário (self: 259), mas também existem efeitos dirigidos a inimigos (59), aliados (12), equipe própria (5), self ou aliado (3), alvos mistos (22) e outros escopos específicos. Portanto, o motor não pode tratar “imunidade” como suporte de equipe automaticamente.

## Taxonomia necessária

1. **Invulnerabilidade geral:** impede ser alvo/afetado conforme a mecânica do jogo; duração e exceções devem ser explícitas.
2. **Imunidade por classe:** por exemplo, ignorar habilidades não-Mental ou Physical/Chakra; não equivale a invulnerabilidade geral.
3. **Imunidade a dano:** não receber dano, que pode não impedir controle/efeitos.
4. **Imunidade a Affliction:** não receber dano affliction; não presumir proteção contra outras classes ou efeitos.
5. **Imunidade a stun:** não ser atordoado; não implica imunidade a dano ou a outras condições.
6. **Imunidade a efeitos nocivos/ofensivos:** escopo depende da redação; “ignorar todos os efeitos exceto dano” é diferente de imunidade a dano.
7. **Imunidade a counter/reflexão:** propriedade de uma habilidade executada; não é proteção concedida a um aliado.
8. **Imunidade a remoção:** impede que um efeito seja removido; não impede counter, dano ou encerramento por outros meios sem evidência.
9. **Imunidade à morte / não pode ser morto:** não presumir que evita dano, stun ou efeitos; registrar como condição de sobrevivência.
10. **Bypass/perfuração:** habilidade ofensiva que ignora invulnerabilidade/defesa é contrajogo contra uma proteção, não provedor de imunidade.

## Exemplos de escopos que precisam permanecer distintos

- Umino Iruka — Shield Ally: concede a um aliado capacidade de ignorar todo dano por 1 turno. Não registrar como imunidade a efeitos.
- Temari — Dust Wind: torna a equipe invulnerável por 1 turno e reduz dano não-affliction causado pelos inimigos se alvejável; efeitos distintos no mesmo pacote.
- Haku — Demonic Ice Mirrors: concede defesa destrutível e imunidade a stun ao próprio Haku durante a janela; não é invulnerabilidade geral.
- Tenten — Twin Rising Dragons Full Release: invulnerabilidade somente a habilidades não-Mentais por 1 turno, com upgrades separados para habilidades nomeadas.
- Hanabi — Unyielding Tenacity: não pode ser morta e ignora stun por 2 turnos; são duas propriedades separadas.
- Sakura — Inner Sakura: redução de dano e ignorar todos os efeitos exceto dano por 4 turnos; não deve ser simplificado como invulnerabilidade a dano.
- Yahiko (S) — Wild Rip Wave: a equipe ignora dano Affliction por 1 turno; não protege de outras fontes de dano.
- Kyuubi Naruto (S) — Kyuubi Boost / Passive: Three Tails Release: imunidade a stun e remoção de habilidades ofensivas são efeitos diferentes dentro de uma transformação.
- Obito — Piercing Stab / Goukakyuu no Jutsu durante Obito Sharingan: bypass de invulnerabilidade no ataque; não são habilidades defensivas.
- Shiore Orochimaru — Curse Seal: bloqueia que o inimigo marcado se torne invulnerável; é bloqueio ofensivo de defesa, não imunidade do próprio usuário.
- Hidan (S) — Curse of Jashin: reflexão ofensiva no inimigo amaldiçoado e imunidade da própria habilidade a counter/reflexão; separar os dois escopos.
- Amaterasu Wave: “não pode ser removida” é proteção do efeito ofensivo aplicado, não imunidade geral do personagem.

## Regras de cruzamento

- Um provedor só oferece imunidade a parceiro se o destinatário declarado inclui esse aliado e a classe/efeito protegido corresponde à ameaça relevante.
- Autoimunidade não é suporte a outro personagem.
- Imunidade a dano, Affliction, stun, classe, efeito nocivo, counter/reflexão, remoção e morte não são intercambiáveis.
- Efeito de bypass deve ser cruzado como contrajogo contra a proteção específica, respeitando classe e alvo; não classificá-lo como imunidade.
- Duração, janela, alvo e gatilho são requisitos. Proteção reativa só cobre o evento indicado.
- Não inferir que imunidade a uma classe bloqueia habilidades de outras classes ou efeitos que a descrição não menciona.
- Quando imunidade e redução de dano aparecem juntas, registrar os dois efeitos sem substituir um pelo outro.

## Ação para o motor

Separar provedores em:
- `ally_damage_immunity`
- `ally_affliction_immunity`
- `ally_stun_immunity`
- `ally_class_specific_skill_immunity`
- `ally_harmful_effect_immunity`
- `ally_invulnerability`
- `ally_death_prevention`

Manter bypass/ignorar invulnerabilidade em uma família ofensiva própria. Imunidade a counter/reflexão da própria habilidade deve ser filtro de execução, nunca relação de suporte.

## Refinamento do grafo após a auditoria

- A família immunity_support foi reduzida de 25 para **18 pares**.
- Yota (S) — Weather Manipulation: Rain: Water Spheres foi removido como consumidor de imunidade a stun. Ser atordoado é gatilho positivo para ganhar Rain Stack e recuperar vida; imunidade pode bloquear esse benefício, portanto a relação seria anti-sinergia.
- Permanecem apenas consumidores com risco negativo explícito: custos próprios de dano Affliction ou status nocivo aplicado a si/aliado. Efeitos positivos condicionados a stun/affliction não são vulnerabilidades.
- Gate Release de Maito Gai dura 6 turnos e aplica dano Affliction durante a janela; as imunidades identificadas de 3 turnos são apenas **proteção parcial**. O gerador agora registra essa diferença como ressalva, em vez de sugerir cobertura integral.
- A suíte oficial de regressão valida a exclusão de Yota e a ressalva de cobertura parcial de Gate Release.


## Reconciliação do snapshot atual — 03/12/2026

O grafo vigente em `main` registra **20 relações `immunity_support`**, não 18. A diferença decorre da geração atualizada e da cobertura dos custos próprios de dano Affliction. São 10 consumidoras cruzadas com dois provedores que explicitamente concedem imunidade a dano Affliction para si e aliados:

**Provedores:**
- Kankuro (S) — Sanshouo Shield: 3 turnos; termina se Kankuro morrer.
- Dodai (S) — Rubber Wall: 3 turnos.

**Consumidoras:**
- Akimichi Chouji — Akimichi Pills.
- Maito Gai — Sixth Gate Opening.
- Yondaime Hokage — Partial Dead Demon Consuming Seal.
- Cursed Seal Sasuke — Cursed Seal.
- Rock Lee (S) — Leaf Great Whirlwind.
- Rock Lee (S) — Fifth Gate: Final Punch.
- Maito Gai (S) — Gate Release.
- Shimura Danzo (S) — Reverse Four Symbols Seal.
- Karin (S) — Chakra Transfer.
- Susanoo Itachi (S) — Susanoo Activation.

### Restrições adicionadas à interpretação dos pares

- O custo Affliction deve ser atribuído ao usuário que paga o custo. Em Partial Dead Demon Consuming Seal, o provedor precisa proteger Yondaime, não o inimigo que recebe o selo.
- Em Chakra Transfer, Karin recebe 5 de dano Affliction; o aliado mordendo Karin é quem recebe a cura. A interpretação agora marca o efeito como `mixed`, e a imunidade precisa ser concedida à própria Karin.
- Akimichi Pills aumenta o dano Affliction em 5 a cada uso adicional, com limite de três pílulas. A imunidade só cobre ativações que ocorram enquanto estiver ativa.
- Gate Release mantém o alerta de proteção parcial: o custo dura 6 turnos, enquanto os provedores oferecem 3.
- Sanshouo Shield termina se Kankuro morrer, mesmo antes do fim da janela de 3 turnos.
- Imunidade previne dano Affliction futuro enquanto ativa; não recupera vida já perdida.

**Status:** os 20 pares permanecem candidatos de suporte defensivo, não regras confirmadas. A compatibilidade estrutural é validada por regressão; a ordem de resolução e a aplicação exata do dano precisam de partidas reais.
