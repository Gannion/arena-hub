# Revisão manual de candidatos: counter, interferência e limpeza — 03/12/2026

## Escopo e base

Snapshot consultado: `data/relacoes-sinergias-candidatas.json`, versão de balanceamento 2.1.4, 4.105 relações candidatas.

Este lote revisa as famílias:
- `counter_reflection_payoff`: 34 candidatos.
- `enemy_skill_interference`: 36 candidatos.
- `enemy_named_skill_termination_interference`: 12 candidatos.
- `cleanse_support`: zero pares gerados, confrontados com os 13 utilitários de remoção e a camada de interpretações.

Nenhum candidato é promovido a regra confirmada. A confirmação de ordem de resolução exige teste no jogo; a descrição textual não resolve sozinha a precedência entre dois efeitos reativos.

## 1. Counter/payoff de Chojuro — 27 pares atuais (34 antes da exclusão)

Todos os 34 candidatos têm a mesma consumidora: **Chojuro (S) — Hiramekarei Kenjutsu**.

A descrição integral da consumidora é decisiva: por 1 turno, countera habilidades inimigas não-Chakra usadas em Chojuro; cada inimigo counterado passa a receber permanentemente +10 de dano das habilidades de Chojuro.

A triagem dos provedores encontrou operações de counter com escopos diferentes. Há provedores que protegem a si mesmos ou um aliado selecionado (portanto, podem proteger Chojuro se ele for escolhido), provedores que armam um inimigo e counteram sua próxima habilidade, e provedores limitados a um alvo próprio específico. Isso não permite concluir que qualquer counter de aliado ativa o bônus de Chojuro.

### Provedores ainda condicionais

| Provedor | Variante | Condição que precisa ser verdadeira |
|---|---|---|
| Wall of Air | Abumi Zaku | Chojuro precisa ser o aliado protegido; habilidade ofensiva inimiga precisa ser usada nele |
| Spider Web | Kidoumaru | Chojuro precisa ser o aliado protegido; habilidade de dano ofensiva precisa ser usada nele |
| Demonic Illusion: Tree Binding Death | Yuhi Kurenai | Chojuro precisa ser o alvo protegido; há interseção apenas para classe Physical, não Chakra |
| Counter Punch | Maito Gai | O inimigo escolhido precisa usar habilidade ofensiva em Chojuro durante a janela do counter dele |
| Drunken Counter | Drunken Lee | Chojuro precisa ser o aliado escolhido; a habilidade inimiga precisa ser Physical |
| Constricting Sand Prison | Shukaku Gaara | O inimigo preso precisa usar sua primeira habilidade em Chojuro; a descrição não garante esse alvo |
| Insect Barricade | Aburame Shino (S) | Chojuro precisa ser Shino ou o aliado protegido; habilidade ofensiva nova precisa ser usada nele |
| Spiked Meat Tank | Akimichi Chouji (S) | Usar no modo aliado em Chojuro; interseção com o counter não-Chakra de Chojuro exige separar Physical de Chakra |
| Reactive Rotation | Hyuuga Neji (S) | Chojuro precisa ser o protegido; habilidade ofensiva não-Mental precisa ser usada nele |
| Expansion Smash | Akimichi Chouza (S) | Usar no modo aliado em Chojuro; habilidade ofensiva não-Mental precisa ser usada nele |
| Katsuyu Interception | Shizune (S) | Chojuro precisa ser o protegido; habilidade ofensiva precisa ser usada nele |
| Mind Puppet Switch | Yamanaka Fu (S) | Chojuro precisa ser Fu ou o aliado protegido; classe Physical/Chakra, com interseção Physical |
| Stolen Kotoamatsukami | Shimura Danzo (S) | O inimigo precisa usar habilidade ofensiva em Chojuro; a armadilha não fixa esse alvo |
| Ally Puppetry | Chiyo (S) | Chojuro precisa ser o aliado controlado; Physical/Chakra, com interseção Physical |
| Kuroari Trap | Kankuro (S) | O inimigo preso precisa usar nova habilidade ofensiva em Chojuro; alvo final não é garantido |
| Chakra Stream | Killer Bee (S) | Chojuro precisa ser Bee ou o aliado protegido; a descrição não restringe a classe |
| Crescent Moon Reverse Beheading | Omoi (S) | O inimigo escolhido precisa usar habilidade ofensiva de dano em Chojuro |
| Rasengan Barrage | Sennin Naruto (S) | O inimigo precisa usar nova habilidade em Naruto; só é possível se Chojuro for Naruto, o que não ocorre neste par |
| Minds Eye of Kagura | Karin (S) | O inimigo previsto precisa usar habilidade ofensiva em Chojuro; o alvo da habilidade de Karin não é Chojuro |
| Cursed Seal: Automatic Protection | Hebi Sasuke (S) | Protege Sasuke, não Chojuro; não há sobreposição de destinatário |
| Crystal Clone | Guren (S) | Protege Guren; não pode proteger Chojuro |
| Sand Clone Trap | Hiruko Sasori (S) | Protege Hiruko ou aliado escolhido; Chojuro pode ser escolhido; qualquer habilidade ofensiva |
| Samehada Guard | Hoshigaki Kisame (S) | Protege Kisame, não Chojuro; não há sobreposição de destinatário |
| Crow Genjutsu | Uchiha Itachi (S) | O inimigo escolhido precisa usar habilidade ofensiva em Chojuro; alvo não é garantido |
| Universal Pull | Deva Path Pein (S) | O inimigo marcado precisa usar habilidade ofensiva em Chojuro; alvo não é garantido |
| Summoning: Mayhem | Shinobi Alliance Naruto (S) | Protege Naruto, não Chojuro; não há sobreposição de destinatário |
| Human Bullet Tank | Shinobi Alliance Chouji (S) | Chouji precisa ser o alvo da habilidade Physical/Chakra; Chojuro não é o destinatário |
| Mind Body Switch Interference | Shinobi Alliance Ino (S) | O inimigo interferido precisa usar habilidade ofensiva em Chojuro; o alvo da reação não é garantido |
| Sting Pierce | Shinobi Alliance Bee (S) | Protege Bee, não Chojuro; não há sobreposição de destinatário |
| Benihisago | Edo Tensei Ginkaku (S) | A habilidade inimiga escolhida precisa ser usada em Chojuro; seleção de alvo/habilidade não garante a interseção |
| Chakra Clay Trap | Edo Tensei Deidara (S) | O inimigo preso precisa usar habilidade ofensiva em Chojuro; alvo não é garantido |
| Izanami | Edo Tensei Itachi (S) | O inimigo marcado precisa usar habilidade em Chojuro; alvo não é garantido |
| Summoning: Doki Demons | Edo Tensei Tayuya (S) | Chojuro precisa ser o alvo protegido; habilidade ofensiva que cause dano precisa ser usada nele |
| Edo Tensei: Clay Clone | White Snake Kabuto (S) | O inimigo marcado precisa usar habilidade ofensiva em Chojuro; alvo não é garantido |

### Decisão do lote

- **Descartar como par direto por destinatário incompatível:** Rasengan Barrage (Naruto), Cursed Seal: Automatic Protection (Sasuke), Crystal Clone (Guren), Samehada Guard (Kisame), Summoning: Mayhem (Naruto), Human Bullet Tank (Chouji) e Sting Pierce (Bee). Esses provedores protegem um personagem fixo diferente de Chojuro.
- **Manter como candidato condicional, não sinergia confirmada:** os demais 27. Alguns permitem selecionar Chojuro como aliado; outros dependem de o inimigo marcado/selecionado atacar Chojuro.
- **Questão de resolução não resolvida:** quando o mesmo ataque é elegível para o counter de Chojuro e para o counter do provedor, é necessário testar se ambos os counters registram o inimigo como counterado ou se a primeira resolução impede a segunda. Não presumir acumulação de counters.
- Counter e reflexão permanecem operações separadas. Nenhum dos 34 é um provedor de reflexão pura; o conjunto é composto por counters/negações equivalentes a counter, não por reflexão de habilidade.

O gerador tinha uma falha de rastreabilidade: usava como evidência consumidora apenas o trecho `permanentemente`, ocultando o escopo do counter e do alvo. Corrigi `scripts/gerar-grafo-sinergias.mjs` para registrar a descrição integral da consumidora nos candidatos de payoff de counter/reflexão e acrescentei regressão em `scripts/testar-grafo-sinergias.mjs` para exigir as frases “Qualquer inimigo counterado” e “habilidades não chakra”.

## 2. Interferência inimiga — 36 + 12 candidatos

Os 48 candidatos envolvem as mesmas 12 consumidoras reativas. Cada uma recebe três possíveis provedores que cancelam/encerram habilidades Delayed e um provedor que termina habilidades Action/Control sob condição de marca.

### Consumidoras

- Inuzuka Tsume (S) — Summon: Kuromaru
- Maki (S) — Weighted Net Scroll
- Orochimaru (S) — Snake Horde
- Utakata (S) — Soap Bubble
- True Art Deidara (S) — C2: Dragon
- Sasori of the Red Sand (S) — Poison Gas
- Sasori of the Red Sand (S) — Iron Sand
- Deva Path Pein (S) — Universal Pull
- Shinobi Alliance Kakashi (S) — Lightning Transmission Cable
- Shinobi Alliance Kiba (S) — Three Headed Wolf
- Edo Tensei Fuguki (S) — Ranged Supression
- Edo Tensei Hanzo (S) — Poison Sickle

### Provedores

| Provedor | Operação | Escopo |
|---|---|---|
| Yamanaka Ino (S) — Mind Body Switch | Terminação de habilidade atrasada | Encerra qualquer habilidade Delayed do inimigo atingido |
| Sennin Kabuto (S) — Inorganic Reanimation | Cancelamento de habilidade atrasada | Cancela habilidades Delayed de todos os inimigos; aplica efeitos adicionais se cancelar com sucesso |
| Sennin Kabuto (S) — Sage Art: Mystical Palm | Cancelamento de habilidade atrasada | Cancela habilidade Delayed do inimigo atingido; atordoa se cancelar com sucesso |
| Jiraiya (S) — Toad Oil Projectile | Terminação condicional nomeada | Encerra habilidades Action/Control de inimigos marcados por Wild Lion Mane |

### Decisão do lote

- Os 36 pares com os três primeiros provedores são **candidatos de conflito/interferência**, não sinergias positivas. A consumidora reage quando o inimigo usa uma nova habilidade ofensiva; o cancelamento/encerramento Delayed ocorre sobre uma habilidade que já foi iniciada. A ordem do motor pode fazer o gatilho reativo ocorrer antes do cancelamento. Portanto, não descartar nem promover sem teste de ordem.
- Os 12 pares com Toad Oil Projectile são **candidatos de conflito condicional**: exigem inimigo marcado por Wild Lion Mane e habilidade Action/Control. Não se estende a Instant ou Delayed.
- Os pares não demonstram que o cancelamento bloqueia o gatilho da consumidora. Essa é a pergunta de teste; a relação atual deve permanecer candidata com caveat explícito.

## 3. Limpeza de efeitos — zero pares

O índice `data/utilitarios-remocao-efeitos.json` contém 13 operações/provedores estruturados. O conjunto mistura:
- remoção de habilidades Affliction de aliado;
- remoção de efeitos ofensivos em modo aliado;
- remoção de efeitos de dano Affliction;
- remoção de habilidades ofensivas de dano;
- auto-limpeza ou limpeza limitada ao próprio usuário.

A camada de interpretações contém registros com efeitos negativos/custos em self/ally, mas o cruzamento exato não encontrou consumidor que simultaneamente:
1. receba o mesmo tipo de efeito removível;
2. tenha destinatário compatível com o modo aliado do provedor;
3. esteja exposto ao efeito no momento em que a remoção resolve.

O zero de `cleanse_support` é, portanto, coerente com a regra de não tratar custo próprio/dano Affliction como habilidade Affliction removível, nem remoção self-only como suporte externo. Não criar pares artificiais. A revisão deve ser reaberta se novos efeitos ou utilitários forem adicionados.

## 4. Resultado e próximos testes

| Família | Candidatos | Resultado da revisão documental |
|---|---:|---|
| Counter/payoff de Chojuro | 27 | 27 condicionais após excluir 7 alvos fixos incompatíveis; ordem do counter requer teste |
| Interferência Delayed | 36 | Manter como conflito condicional; ordem de resolução requer teste |
| Terminação Action/Control nomeada | 12 | Manter como conflito condicional; depende de Wild Lion Mane e classe |
| Limpeza | 0 | Nenhum par elegível; zero coerente com os escopos revisados |

### Testes in-game necessários

1. Chojuro (S) ativa Hiramekarei Kenjutsu; um aliado ativa counter selecionável em Chojuro; inimigo usa Physical/Action nele. Verificar se o inimigo recebe o bônus permanente +10.
2. Repetir com counter do provedor em alvo diferente de Chojuro; confirmar que não gera bônus indevido.
3. Repetir com habilidade Chakra e Mental para confirmar o filtro “não Chakra”.
4. Consumidora reativa ativa; inimigo inicia habilidade Delayed; testar se o dano/efeito reativo ocorre antes do cancelamento por Ino/Kabuto.
5. Consumidora reativa ativa; inimigo marcado por Wild Lion Mane usa Action ou Control; testar a ordem de gatilho e terminação de Toad Oil Projectile.
6. Testar a mesma sequência com Instant e Delayed para confirmar que Toad Oil Projectile não é extrapolado para outras classes.

## Arquivos alterados no lote

- `scripts/gerar-grafo-sinergias.mjs`: evidência integral da consumidora em `counter_reflection_payoff`.
- `scripts/testar-grafo-sinergias.mjs`: regressão para impedir que a evidência do payoff de Chojuro seja truncada para “permanentemente”.

A execução automatizada fica a cargo do workflow oficial disparado pelos commits. Até a conclusão do workflow, esta alteração de gerador/teste ainda não deve ser declarada validada em CI.


## Complemento de temporização e substituição — 03/12/2026

A revisão de interferência foi refinada com duas famílias adicionais, sem fundir suas operações:
- `enemy_skill_delay_timing_interaction`: 12 pares com Sage Art: White Rage (Kabuto S), que atrasa por 1 turno e depois substitui a habilidade ofensiva inimiga; atraso não é cancelamento.
- `enemy_ability_replacement_timing_interaction`: 12 pares com Mind Puppet Switch (Fu S), que countera a primeira habilidade Physical/Chakra usada contra Fu/aliado e substitui o kit do atacante por 2 turnos.

Ambas são relações temporais condicionais, não sinergias positivas automáticas. O Montador agora as inclui nos riscos de dupla/trio. A confirmação depende de verificar se os gatilhos reativos ocorrem no uso, no counter, no atraso ou na resolução da habilidade substituta.


## Revisão complementar dos 27 pares de Chojuro (S) — após refinamento do grafo

O snapshot mais recente reduz a família `counter_reflection_payoff` de 34 para **27 pares**, mantendo Chojuro (S) — Hiramekarei Kenjutsu como única consumidora. Os sete provedores com destinatário fixo incompatível foram excluídos. Os 27 restantes continuam candidatos condicionais; não são sinergias confirmadas.

### Compatibilidade de alvo

**Rota de proteção — Chojuro precisa ser o aliado protegido/selecionado:**
- Abumi Zaku — Wall of Air
- Kidoumaru — Spider Web
- Yuhi Kurenai — Demonic Illusion: Tree Binding Death
- Drunken Lee — Drunken Counter
- Aburame Shino (S) — Insect Barricade
- Akimichi Chouji (S) — Spiked Meat Tank
- Hyuuga Neji (S) — Reactive Rotation
- Akimichi Chouza (S) — Expansion Smash, no modo aliado
- Shizune (S) — Katsuyu Interception
- Yamanaka Fu (S) — Mind Puppet Switch
- Chiyo (S) — Ally Puppetry
- Killer Bee (S) — Chakra Stream
- Hiruko Sasori (S) — Sand Clone Trap
- Edo Tensei Tayuya (S) — Summoning: Doki Demons

**Rota de armadilha/seleção de inimigo — o mesmo inimigo precisa usar a habilidade contra Chojuro:**
- Maito Gai — Counter Punch
- Shukaku Gaara — Constricting Sand Prison
- Shimura Danzo (S) — Stolen Kotoamatsukami
- Kankuro (S) — Kuroari Trap
- Omoi (S) — Crescent Moon Reverse Beheading
- Karin (S) — Minds Eye of Kagura
- Uchiha Itachi (S) — Crow Genjutsu
- Deva Path Pein (S) — Universal Pull
- Shinobi Alliance Ino (S) — Mind Body Switch Interference
- Edo Tensei Ginkaku (S) — Benihisago
- Edo Tensei Deidara (S) — Chakra Clay Trap
- Edo Tensei Itachi (S) — Izanami
- White Snake Kabuto (S) — Edo Tensei: Clay Clone

**Modo duplo:** Akimichi Chouza (S) — Expansion Smash pode ser usado no modo aliado (proteger Chojuro) ou no modo inimigo (marcar o mesmo inimigo que depois ataca Chojuro). Não contar as duas rotas simultaneamente.

### Interseção de classe

Hiramekarei Kenjutsu exige habilidade inimiga **não-Chakra** usada em Chojuro. Portanto:
- **Somente Physical na interseção:** Demonic Illusion: Tree Binding Death (Kurenai), Drunken Counter (Drunken Lee), Spiked Meat Tank (Chouji S), Reactive Rotation (Neji S), Expansion Smash (Chouza S), Mind Puppet Switch (Fu S) e Ally Puppetry (Chiyo S). Esses provedores aceitam Physical/Chakra ou não-Mental; a classe Chakra não satisfaz o requisito de Chojuro.
- **Demais provedores:** a classe precisa continuar não-Chakra e obedecer ao gatilho específico do provedor. Alguns ainda exigem habilidade ofensiva, ofensiva que cause dano ou a primeira habilidade do alvo; não ampliar esses gatilhos.

### Limites de execução e riscos

1. O inimigo counterado precisa ser o mesmo que usou a habilidade em Chojuro. Um counter aplicado a outro atacante não ativa o bônus.
2. Nas rotas de proteção, Chojuro precisa ser o destinatário do counter; proteger outro aliado não basta.
3. Insect Barricade começa no turno seguinte; não presumir que sua janela coincide com uma janela já encerrada de Chojuro.
4. Constricting Sand Prison countera a primeira habilidade do inimigo preso, sem restringir a classe; o ataque precisa ocorrer em Chojuro para alimentar o payoff.
5. Spider Web e Omoi exigem ofensiva que cause dano; Tayuya também exige ofensiva danosa. Não tratar habilidades defensivas/não-danosas como gatilho.
6. Chouza, Neji, Chouji, Kurenai, Drunken Lee, Fu e Chiyo têm restrições de classe descritas acima.
7. Dois counters podem disputar a mesma ação. A suíte valida a compatibilidade estrutural, mas somente partida real pode confirmar se ambos os efeitos são registrados, qual resolve primeiro e se o bônus permanente de Chojuro é aplicado.
8. Nenhum desses pares é reflexão: os 27 candidatos são operações de counter. Reflexão continua sendo uma família distinta.

### Alterações de implementação e regressão

O gerador agora registra ressalvas específicas de alinhamento de alvo, interseção de classe e concorrência entre counters, em vez de usar uma advertência genérica sobre counter/reflexão. A regressão exige:
- exatamente 27 candidatos após a exclusão dos sete destinatários fixos incompatíveis;
- preservação da descrição integral de Hiramekarei Kenjutsu;
- explicação explícita de como alinhar o alvo do provedor com Chojuro;
- restrição não-Chakra/Physical e risco de concorrência/ordem;
- exclusão de reflexão pura, imunidade a counter, redução de duração de counter e payoffs internos do próprio kit.

**Status:** revisão semântica documental dos 27 pares concluída; candidatos permanecem condicionais e aguardam teste de resolução em partida.


## Auditoria separada de reflexão — 03/12/2026

A busca específica por consumidores que recebam payoff porque um inimigo foi refletido não encontrou nenhum efeito/condição revisado no catálogo atual. Portanto:
- Os 27 pares de `counter_reflection_payoff` são exclusivamente candidatos de **counter** para Chojuro (S).
- Não existe par de payoff por reflexão a gerar no grafo atual.
- Os 17 registros `counter_reflect_immunity` identificados são imunidades da própria habilidade do personagem a ser counterada/refletida (`target: self_ability)); não são provedores de counter/reflexão para aliados.
- Reflexão continua documentada como mecânica defensiva/controle em habilidades individuais e conflitos temporais, mas não será inventada como sinergia positiva sem consumidor explícito.

A regressão agora exige os 17 registros de imunidade, confirma o escopo `self_ability` e impede que imunidade a counter/reflexão seja confundida com operação de counter ou reflexão sobre inimigo.
