# Prontidão para o simulador — Arena Hub

Auditoria de estrutura realizada em 03/12/2026. Este documento mede o que a base permite simular hoje; não define regras de combate que ainda não foram confirmadas.

## Atualização de implementação — 05/12/2026

O motor inicial deixou de ser apenas planejamento: `assets/js/simulator-engine.js` e `assets/js/simulator-ui.js` implementam um simulador experimental, com regressões em `scripts/testar-simulador.mjs`.

- Cobertura medida: **89/1.031 habilidades** passam pelo filtro de suporte integral.
- Modos: Manual (jogador vs. IA) e Automático (IA vs. IA, de 10 a 1.000 partidas).
- O motor exige efeitos revisados, custo e cooldown conhecidos, alvo reconhecido e efeitos sem gatilho condicional não implementado.
- Ações cobertas: dano direto/perfurante/Affliction, cura, invulnerabilidade, stun com escopo explícito, redução de dano, defesa destrutível, geração de chakra e redução de cooldown.
- Economia de chakra: primeiro jogador recebe um chakra no primeiro turno; nos turnos seguintes, o ganho usa a quantidade de ninjas vivos ao fim do próprio turno anterior.
- O modo manual permite escolher alvo e ordenar a fila de habilidades. A IA usa heurística simples, não estratégia competitiva.
- A vida inicial padrão de 100 é apenas um parâmetro de cenário configurável.
- As outras 942 habilidades ficam indisponíveis enquanto houver efeitos fora do escopo. Não se aplica apenas uma parte conveniente de uma habilidade composta.

O simulador não reproduz ainda Action/Control/Delayed, dano contínuo, condições e gatilhos reativos, counters/reflexão, cópia, cancelamento, terminação, substituição, supressão global, custos condicionais complexos, stacks e marcas. As taxas de vitória da IA não são win rate real e não promovem equipes a “validadas em simulação”.

A suíte de CI testa economia de chakra, uma habilidade por ninja, dano, stun por escopo, cooldown, defesa, exclusão de habilidades condicionais, lote IA vs. IA e a integração da interface. O teste estrutural não substitui partidas reais.

### Pendências M5 atuais

1. Ampliar o motor por família de mecânica, sem inferir dados ausentes.
2. Resolver os seis cooldowns ainda sem valor estruturado.
3. Modelar corretamente efeitos persistentes, gatilhos, stacks, counters, reflexão e conflitos de ordem.
4. Revisar individualmente as 40 habilidades das oito variantes da Major Update 2.1.4 antes de incluí-las no motor.
5. Executar os 28 cenários P0/P1/P2 em partidas reais e registrar evidência.

## Cobertura atual

| Dado | Cobertura | Uso no simulador |
|---|---:|---|
| Habilidades cadastradas | 1.031/1.031 | Catálogo completo |
| Custo de chakra | 1.031/1.031 | Recurso de execução; os custos são categorias/tipos de chakra, não necessariamente números |
| Classe da habilidade | 1.031/1.031 | Classe ofensiva/mental/physical/chakra etc. |
| Cooldown | 1.024/1.031 | Sete habilidades ainda sem valor estruturado |
| Efeitos revisados | 1.728/1.728 | Evidência e tipo registrados |
| Condições revisadas | 5/5 | Condições adicionais registradas |
| Total efeitos/condições | 1.733/1.733 | Revisão manual completa |
| Alvo/destinatário em efeitos | 1.728/1.728 | Todos preenchidos; zero alvos genéricos |
| Escopos normalizados | 590 | Destinatário inferido da descrição e notas |
| Efeitos com destinatários múltiplos | 86 | Escopos preservados em recipient_options |
| Duração estruturada | 472/1.728 | Demais casos precisam ser classificados como instantâneo, permanente, não aplicável ou desconhecido |
| Gatilho estruturado | 347/1.728 | Outros gatilhos permanecem na evidência/notas ou não se aplicam |
| Quantidade/valor estruturado | 600/1.728 | Efeitos sem valor numérico não devem ser tratados como zero |
| Recurso estruturado | 119/1.728 | Apenas parte dos efeitos envolve recurso explícito |
| Limitações registradas | 730/1.728 | Ressalvas não devem ser descartadas |
| Classes afetadas estruturadas | 0 | Restrições de classe ainda aparecem principalmente no texto/evidência |

Os campos de alvo, duração, condições e timing dos registros brutos de habilidade não são a fonte semântica principal; a camada de interpretações é a referência para esses detalhes.

## Seis habilidades sem cooldown estruturado

- Tsunade (S) — Network Healing
- Yahiko (S) — Final Command
- Shinobi Alliance Bee (S) — Fatal Sting
- Young Nagato (S) — Wind Style: Air Bullets
- Young Konan (S) — Winding Paper Shuriken
- Hanzo of the Salamander (S) — Explosive Tag Wrap

Não substituir valor ausente por cooldown zero. Cooldown 0 explícito é um valor válido; os sete null devem ser resolvidos pela fonte oficial/helper ou mantidos como unknown até confirmação.

## Bloqueios para simulação fiel

1. **Duração:** campo ausente não significa efeito instantâneo. Diferenciar duração por turnos, permanente, até gatilho, até o fim da partida e desconhecida.
2. **Gatilhos:** registrar evento disparador, condição, ordem e se o gatilho é consumido.
3. **Classes afetadas:** separar classe da habilidade usada da classe de habilidades que o efeito afeta. Criar campo estruturado para classes afetadas quando houver evidência literal.
4. **Valores:** diferenciar dano, cura, defesa, redução, percentual, custo e valor por stack.
5. **Efeitos compostos:** alguns registros descrevem vários resultados em um único tipo composto. Decompor apenas quando cada componente puder manter seu próprio alvo, condição, duração e evidência.
6. **Resolução:** documentar ordem de aplicação, counter, reflexão, bypass de invulnerabilidade, dano affliction, remoção de defesa, cooldown, stacks e efeitos simultâneos com base em regras verificadas.
7. **Dados ausentes:** cooldown, duração, alvo ou custo desconhecido não podem ser substituídos por zero ou por comportamento presumido.

## Próximas tarefas M5

1. Resolver os seis cooldowns ausentes por fonte verificável ou manter unknown explícito.
2. Adicionar campos estruturados para classe(s) afetada(s), duração semântica e gatilho.
3. Criar uma tabela de ordem de resolução com evidência oficial para cada mecânica.
4. Definir um motor determinístico de turnos apenas para mecânicas verificadas.
5. Criar testes unitários para efeitos simples, compostos, simultâneos, counters, reflexões, invulnerabilidade, affliction e stacks.
6. Só então implementar simulação de partidas e comparar resultados com partidas reais.

## Regra de segurança do modelo

O simulador não pode interpretar ausência de informação como ausência de efeito. Quando uma regra não estiver comprovada, a execução deve retornar **não simulável/indeterminado** e explicar o dado faltante, em vez de inventar uma resolução.


## Atualização da cobertura — 06/12/2026

A medição automatizada mais recente, executada com o catálogo completo de 1.031 habilidades, registra **143 suportadas (13,87%) e 888 bloqueadas**. O valor de 89/1.031 acima é o marco histórico da primeira implementação, não a cobertura atual.

Principais motivos de bloqueio registrados pela auditoria:
- 137 habilidades incluem invulnerabilidade ainda não reproduzida no escopo necessário.
- 81 dependem de persistência ou passivas ainda não reproduzidas.
- 31 combinam efeitos que exigem alvos/destinatários diferentes na mesma habilidade.
- Outras pendências incluem bônus condicionais, stun com escopos especiais, dano contínuo, custos e remoções/supressões específicas.

A execução por limiar e morte instantânea foi acrescentada com regressões para Baki e Asuma (S). A morte condicional de Life Link, a imunidade à morte e os efeitos que encerram quando o usuário morre continuam não simuláveis. A suíte completa passou no commit `82403a3`; mudanças posteriores de limpeza do gerador e sincronização do grafo ainda precisam de uma nova execução final de CI.


## Atualização da cobertura — 06/12/2026 (checkpoint mais recente)

A normalização de duração explícita para invulnerabilidade simples liberou mais 137 habilidades sem ampliar o escopo mecânico:
- alvo somente self/ally;
- nenhum escopo restrito a classes;
- duração em turnos presente literalmente na evidência ou nas notas revisadas.

A cobertura atual é **290/1.031 (28,13%)**, com **741 bloqueadas**. O teste mantém bloqueadas invulnerabilidades de inimigos e invulnerabilidades restritas a classes enquanto o motor não reproduzir essas diferenças. A suíte completa de CI passou no commit `090057d5`.


## Atualização da cobertura — redução do dano causado (06/12/2026)

Foram liberadas mais quatro habilidades com redução plana do dano não-Affliction causado pelo alvo. O motor agora aceita esse efeito em alvo único e em todos os inimigos, sem confundir valores fixos com percentuais. Também respeita o tipo de dano explícito na interpretação.

Cobertura mais recente: **285/1.031 (27,64%)**, com **746 bloqueadas**. A suíte completa passou no commit `8f5e03cb`.


## Atualização da cobertura — escopos de stun (06/12/2026)

Cinco habilidades com stun por classe/escopo foram liberadas. O motor agora distingue habilidades não-Mental, Physical/Chakra, Physical/Mental e ofensivas, e os testes confirmam que o atordoamento não bloqueia habilidades fora do escopo.

Cobertura mais recente: **290/1.031 (28,13%)**, com **741 bloqueadas**. Natural Energy Assault e Mind Body Disturbance permanecem bloqueadas por mecânicas adicionais ainda não suportadas. CI completa aprovada no commit `f0184f07`.


## Atualização da cobertura — 09/12/2026

A medição direta do motor sobre o catálogo atual registra **332/1.031 habilidades suportadas (32,20%) e 699 bloqueadas**. Esse número mede elegibilidade estrutural completa em `abilitySupport`; não representa acurácia competitiva nem substitui validação de partidas.

Avanços desta revisão:
- Janelas temporais agora usam uma regra central sensível à ordem das equipes. Foram adicionadas regressões para imunidade a efeitos, invulnerabilidade ofensiva, redução de dano, marcas e estados ativos com pré-requisitos quando aplicados pelo segundo jogador.
- A limpeza de efeitos ofensivos também remove supressões hostis de efeitos não-danosos, preservando buffs próprios. A limpeza genérica foi limitada a si/aliado; remoção de habilidades ofensivas/defensivas permanece uma operação separada.
- O motor passou a representar bônus temporário de dano contra alvos afetados, com origem do atacante e duração rastreadas. Isso liberou **Inuzuka Kiba (S) — Fang Over Fang**: 20 de dano inicial em área e +5 de dano das habilidades de Kiba nos alvos por 2 turnos. Também foi liberado o bônus imediato de **Shinobi Alliance Naruto (S) — Rasenkyugan**, que soma 5 de dano ao uso inicial antes da substituição por Mini-Bijuudama. O histórico de counters passou a registrar a habilidade exata que counterou o alvo, liberando **Yamanaka Fu (S) — Tanto Slash** com +15 somente contra alvos counterados por Mind Puppet Switch. Também foi modelada imunidade temporária à classe Helpful: isso liberou **Yamanaka Fu (S) — Quickened Mind Body Switch**, **Tsuchikage (S) — Detachment of Primitive World** e **Guren (S) — Crystal Prison**, sem bloquear ataques ofensivos. Janelas condicionais por uso de habilidade nomeada passaram a ser rastreadas no mesmo alvo, liberando a sequência **Devastate ↔ Annihilate** de Izumo e Kotetsu (S), com 65 de dano apenas quando o golpe parceiro atinge o alvo dentro de 3 turnos. Aplicações automáticas de habilidades de proteção em aliados aleatórios também foram modeladas, liberando **Umino Iruka — Concealed Attack** com Shield Ally aplicado a um aliado escolhido deterministicamente pela semente da partida. Counters com follow-up explícito agora aplicam a habilidade vinculada ao atacante counterado e respeitam o ID da habilidade: isso liberou **Abumi Zaku — Wall of Air** e **Aburame Shino (S) — Insect Barricade**. Air Cutter também desbloqueia Extreme Air Cutter no próximo turno, e o montador de habilidades respeita esse estado de desbloqueio. A paralisação de cooldown inimigo por 1 turno agora atrasa a progressão dos cooldowns ativos exatamente um turno próprio; isso liberou **Shinobi Alliance Sasuke (S) — Lightning Blade** e **Flying Corrupt Chidori**.
- Os seis cooldowns ausentes continuam bloqueados e não foram substituídos por zero nem estimados.

Principais bloqueios atuais por motivo:
- 8 habilidades com efeitos que exigem alvos diferentes na mesma ação.
- 4 habilidades com dano condicional ainda não reproduzido.
- 6 habilidades sem custo/cooldown reconhecido — todas estão entre as seis pendências de cooldown listadas acima.
- 3 habilidades com bônus de dano condicional fora dos subtipos atualmente reproduzidos.
- 4 habilidades com supressão de mecânica fora do escopo validado.

Validação automatizada: `testar-simulador`, `cobertura-simulador`, Montador, grafo, integridade de missões e demais verificações passaram; **14/14 verificações aprovadas** no workflow do commit `e33c51a7`.


## Atualização de cobertura — 09/12/2026 (auditoria de duração e evidência literal)

A auditoria automatizada passou a registrar **336/1.031 habilidades suportadas (32,59%) e 695 bloqueadas**, com 14/14 verificações aprovadas no commit `140cc28f`.

Quatro habilidades foram liberadas sem estimar valores ou duração:
- **Demon Brothers — Puddle Illusion:** defesa destrutível explicitamente identificada na evidência é tratada como persistente até ser consumida, mesmo sem duração em turnos.
- **Shukaku Gaara — Sand Claw:** dano direto e defesa destrutível persistente são reproduzidos no mesmo uso.
- **Sakon — Gattling Punch:** dano 40 extraído da evidência revisada que declara literalmente “causando 40 de dano”.
- **Shizune — Prepared Needle Shot:** dano 15 extraído da evidência revisada que declara literalmente “causando 15 de dano”.

As normalizações têm limites explícitos:
- Defesa só é considerada persistente quando a interpretação nomeia literalmente defesa destrutível; outros efeitos sem duração continuam bloqueados.
- Dano só recebe valor quando a evidência revisada contém número e unidade de dano explícitos. Texto genérico não recebe valor presumido.
- A suíte mantém testes negativos para ausência de valor e para mecânicas temporizadas ainda não reproduzidas.

O restante da fila de bloqueios permanece: 8 habilidades com alvos diferentes na mesma ação, 6 com custo/cooldown ausente, além de efeitos condicionais, reativos, passivas e mecânicas compostas. A cobertura é elegibilidade estrutural do motor, não uma taxa de acerto competitivo.


## Atualização de cobertura — 09/12/2026 (revisão parcial ampliada)

No commit `01c4a1f8`, a auditoria passou com **14/14 verificações aprovadas**. O motor reconheceu **348/1.071 habilidades suportadas (32,49%)**, com 723 bloqueadas.

Mais duas habilidades da Major Update 2.1.4 receberam interpretação manual:
- **Mitarashi Anko (S) — Cursed Seal of Heaven: Surge:** 10 de dano Affliction não letal à própria Anko e ganho de 2 Marcas de Selo. A simulação preserva o mínimo de 1 HP.
- **Edo Tensei Utakata (S) — Six-Tails: Acidic Haze:** 10 de dano Affliction a todos os inimigos por 2 turnos e redução de 5 no dano não-Affliction causado por eles durante a mesma janela.

O total da Major Update 2.1.4 agora é **10 habilidades revisadas e 30 pendentes**. As pendentes continuam fora do simulador. A auditoria do grafo também passou a registrar os candidatos de proteção pós-custo gerados pelo dano não letal de Anko: 16 consumidores com custo próprio de vida e 253 relações candidatas na família, sem promoção automática a sinergias confirmadas.

A fila é contabilizada a partir das interpretações canônicas, e não apenas do arquivo bruto de staging, para que o relatório distinga habilidades já revisadas das que ainda aguardam revisão.
