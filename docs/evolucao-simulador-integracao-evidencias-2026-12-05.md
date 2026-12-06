# Evolução do simulador, Montador e evidências — 05/12/2026

## Implementado nesta etapa

- A cobertura medida subiu de 89 para **96 de 1.031 habilidades** (7 novas habilidades elegíveis). Isso ainda representa uma cobertura experimental limitada; 935 habilidades continuam fora do escopo integral.
- O motor aceita counters reativos quando alvo, escopo, gatilho e duração estão explícitos e revisados.
- O motor aplica dano reativo quando o tipo, valor, alvo, gatilho e duração estão estruturados.
- O motor simula reflexão de habilidade ofensiva de alvo único quando a regra está explicitamente normalizada.
- A interpretação de Edo Tensei Sasori — Chakra Threads: Puppet Trap é normalizada a partir das notas revisadas: escolhe um aliado por 1 turno e reflete a primeira habilidade ofensiva usada nele.
- Bônus condicional de dano contra alvo atualmente atordoado pode ser simulado quando a condição é genérica e inequívoca.
- Habilidades com condição ambígua ou efeito composto parcialmente modelado continuam bloqueadas.
- As equipes sugeridas agora têm ação direta para carregar a composição na Equipe A do Simulador; o usuário escolhe os adversários e inicia a partida.
- Resultados de partidas manuais e lotes automáticos são registrados localmente no navegador como simulações.
- Lotes de equipes diferentes podem ser comparados lado a lado quando enfrentam a mesma equipe adversária, incluindo vitórias simuladas, dano, dano recebido, chakra gasto e sobreviventes.
- A ficha expandida da equipe separa candidata, simulada e partida real documentada. O registro real exige data, descrição e referência fornecida pelo jogador.

## Regras de evidência

1. **Candidata:** relação derivada de texto, interpretação ou grafo. Não comprova eficácia.
2. **Simulada:** composição executada no motor do Arena Hub. Estatísticas são resultados de cenário, não win rate real.
3. **Partida real documentada:** registro informado pelo jogador com referência de evidência. O Arena Hub não verifica automaticamente a autenticidade da referência.

O histórico de evidências é salvo no armazenamento local do navegador. Não é sincronizado entre dispositivos e pode ser perdido se os dados locais forem apagados.

## Limites que permanecem

- Counters com escopo, duração ou consequência ambígua continuam excluídos.
- Reflexões em área, em equipe, atrasadas ou com múltiplos modos permanecem excluídas até que alvo, escopo, duração e ordem sejam estruturados individualmente.
- Bônus condicionais que dependem de marcas, stacks, modos nomeados, sequências de habilidades ou condições múltiplas permanecem excluídos até que essas condições sejam reproduzidas.
- A IA automática continua heurística. Resultado de lote não demonstra superioridade competitiva.
- A classificação de uma equipe como simulada ou documentada é da composição exata dos três personagens; não promove automaticamente cada relação individual a sinergia comprovada.

## Próximos critérios de conclusão

1. Expandir as condições estruturadas e os gatilhos por família, com regressões específicas.
2. Cobrir reflexão em equipe/área e consequências de counters compostos sem inferir regras ausentes.
3. Registrar testes de cada habilidade real promovida ao escopo.
4. Executar os 28 cenários de validação em partidas reais e anexar referências.
5. Revisar as 40 habilidades da Major Update 2.1.4 antes de incluí-las no simulador ou no ranking.


## Atualização seguinte — adversário variável e condições de marca

- O Simulador oferece adversário aleatório e composição manual. No modo aleatório, cada partida de um lote sorteia três personagens distintos do catálogo confirmado, excluindo os três integrantes da Equipe A. O modo manual continua disponível para confrontos direcionados contra times meta.
- A comparação estatística entre lotes permanece restrita a adversários manuais idênticos. Lotes aleatórios representam amostras diferentes e não são apresentados como comparação controlada.
- O motor passou a registrar marcas com origem e validade por rodada.
- Bônus associados a uma marca só são aplicados ao alvo que recebeu a marca da habilidade indicada e à habilidade consumidora explicitamente identificada.
- Foram estruturados desbloqueios e pré-requisitos de habilidades revisados. O exemplo Sasuke foi usado como regressão: Sharingan marca o inimigo, habilita Chidori durante a janela declarada e prepara o bônus contra o alvo marcado para Lion Combo/Chidori.
- Condições de pré-requisito revisadas são convertidas em requisitos de estado; condições não reconhecidas continuam bloqueando a habilidade.
- A família de marcas compostas, Venom Beetle, marcas com gatilho de ação e stacks genéricos ainda não está integralmente coberta. Não se deve extrapolar a regra simples de Sharingan para essas famílias.

## Validação desta atualização

A validação automatizada está sendo executada no GitHub Actions para o commit mais recente. A cobertura elegível deve ser reportada somente após a conclusão do teste do motor com o catálogo real. O modo aleatório e a escolha manual também têm testes regressivos de sorteio sem repetição e reprodutibilidade por seed.


## Continuação da auditoria — bônus condicionais por estado próprio

- A cobertura validada do simulador subiu de **100 para 104 de 1.031 habilidades elegíveis**, após acrescentar o suporte explícito a bônus de dano vinculados a um estado ativo do próprio personagem.
- O motor normaliza a duração do bônus a partir de um estado de duração explícita na mesma habilidade de preparação; o bônus só é aplicado enquanto esse estado estiver ativo.
- O caso real de Naruto foi incluído na regressão: **Shadow Clones** prepara o bônus de **Uzumaki Naruto Combo**, que passa de 20 para 30 de dano enquanto o estado estiver ativo e volta ao dano base após expirar.
- O caso real de Sasuke continua coberto: Sharingan marca um inimigo, habilita Chidori e prepara +15 para Lion Combo/Chidori no alvo marcado.
- Foi corrigida uma regressão detectada nos testes: condições de bônus por alvo atordoado continuam sendo avaliadas pelo stun do alvo; não são confundidas com estados ativos do próprio ninja. Também foi evitada a contagem duplicada do bônus quando a preparação e o golpe descrevem a mesma melhoria.
- A validação completa do GitHub Actions passou no commit `cc8ccdf`: sintaxe, interpretações, cobertura, regras de sinergia, grafo candidato, Montador, descoberta/ranking, simulador e fila da Major Update 2.1.4.
- A cobertura permanece experimental e limitada: **104/1.031 (aprox. 10,1%)**. Os demais efeitos condicionais não foram liberados por aproximação. Bônus por stack, progressão por turnos acumulados, transformações/substituições, alvos múltiplos e condições compostas continuam exigindo modelagem própria.


## Continuação da auditoria — imunidade a counter e reflexão

- O motor agora reconhece a imunidade explícita da própria habilidade a **counter** e/ou **reflection** quando a interpretação revisada identifica essas restrições.
- Durante a resolução, counters e reflexões reativas modelados são ignorados somente para a habilidade que declara a imunidade. Outros efeitos reativos, como dano reativo, continuam sendo avaliados normalmente.
- Foram adicionados testes positivos para uma habilidade que não pode ser counterada nem refletida, além dos testes anteriores que confirmam que counter e reflexão funcionam contra habilidades sem imunidade.
- A cobertura validada subiu para **106/1.031 (aprox. 10,3%)**. Isso não significa que toda a família defensiva esteja coberta: ignorar invulnerabilidade, remoção de defesas, término de efeitos e supressões continuam sendo mecânicas separadas.
- A validação completa passou no commit `30674a6`; o motor passou pelos casos de Naruto/Shadow Clones, Sasuke/Sharingan, stun condicional, counter, reflexão e imunidade a ambos.


## Estados temporários nomeados

- O simulador passou a registrar estados temporários de habilidades que tenham duração explícita em efeitos revisados. Isso permite que bônus condicionais consultem o estado real da habilidade preparatória, em vez de depender apenas do texto do gatilho.
- Foi adicionado um teste de regressão com uma forma temporária defensiva e um golpe que recebe bônus enquanto essa forma estiver ativa. O teste confirma a aplicação do bônus dentro da janela.
- A cobertura elegível permaneceu em **106/1.031**; esta etapa corrigiu a execução de condições já contabilizadas, sem inflar o número de habilidades suportadas.
- A validação completa passou no commit `1bd9839`, incluindo o teste do estado temporário nomeado.


## Encerramento de counters reativos — Crystal Clone

- Foi modelado o encerramento de uma armadilha de counter após um counter bem-sucedido, limitado aos gatilhos explicitamente revisados `counter bem-sucedido` e `após counterar o primeiro atacante`.
- A janela do dano reativo pode herdar a duração do counter que o aciona quando a interpretação declara que o dano ocorre após a habilidade ser counterada. Não é atribuída duração por inferência a danos reativos sem esse vínculo.
- O caso oficial de **Guren (S) — Crystal Clone** passou a ser reproduzido como uma sequência única: arma counter contra o atacante, anula a primeira habilidade ofensiva, aplica 20 de dano perfurante ao atacante e encerra o efeito depois do counter bem-sucedido.
- A implementação trata o efeito reativo armazenado no atacante marcado, remove a armadilha após o acionamento e impede que ela countere um segundo ataque. Os testes cobrem tanto a sequência sintética quanto a interpretação oficial de Crystal Clone.
- A validação completa passou no commit `2d69d45`: sintaxe, interpretações, auditoria de cobertura, regras de sinergia, grafo, Montador, descoberta/ranking, simulador e fila da Major Update 2.1.4.
- A cobertura do simulador agora é **108/1.031 (aprox. 10,5%)**. O avanço é restrito a este comportamento de counter reativo com término; outras condições de término por morte, habilidade seguinte, contagem de usos, remoção de efeitos e encerramento de efeitos em alvos continuam fora do escopo.


## Substituição temporária de habilidades

- Foi adicionado suporte inicial a substituições com **nome exato da habilidade substituta e duração explícita**.
- O motor só aceita a troca quando a habilidade alternativa existe no catálogo do mesmo personagem e também tem interpretação suportada. Caso contrário, a habilidade de origem permanece fora do simulador; não é criada uma habilidade fictícia.
- Enquanto a substituição estiver ativa, a habilidade original fica indisponível e a alternativa pode ser usada com seu próprio custo, cooldown e efeitos. A habilidade original retorna após a janela medida em turnos próprios do personagem.
- Foi incluído um teste sintético de ponta a ponta: habilidade base causa dano e é substituída temporariamente por outra; o teste verifica bloqueio da original, disponibilidade da alternativa, execução do efeito alternativo e restauração após expiração.
- A validação completa passou no commit `6581f68`. Cobertura atual: **110/1.031 (aprox. 10,7%)**.
- Este é suporte inicial, não cobertura geral das 75 interpretações de substituição. Trocas sem duração explícita, substituições de várias habilidades, substituições acionadas por contagem de usos/estados complexos e pares em que a habilidade alternativa ainda não é suportada permanecem bloqueados.


## Supressão de redução de dano e ganho de invulnerabilidade

- O motor passou a interpretar apenas supressões defensivas explicitamente confirmadas no texto revisado: impedir que o alvo **ganhe redução de dano** e/ou **se torne invulnerável**.
- A normalização exige que a evidência do efeito e as notas revisadas sustentem a proibição. Efeitos com texto como “invulnerável a habilidades defensivas” não são confundidos com impedir que o alvo fique invulnerável.
- O estado de supressão é aplicado ao alvo, expira conforme a duração declarada, bloqueia novos ganhos do mecanismo e faz a redução de dano ativa deixar de mitigar dano enquanto a supressão estiver vigente.
- O caso real **Sasori (S) — Satetsu Kaiho** passou a ser testado: causa 30 de dano perfurante, impede o alvo de ganhar redução de dano/invulnerabilidade e ignora a redução de dano que esteja ativa durante a janela.
- A validação completa passou no commit `c1ab4ac`. Cobertura atual: **111/1.031 (aprox. 10,8%)**.
- Permanecem fora do escopo as supressões de counter/reflexão, cancelamento de efeitos não-danosos, bloqueios de categorias defensivas, condições por habilidade seguinte e supressões globais para todos os inimigos; cada uma exige resolução própria.


## Dano atrasado de próximo turno — Karasu Knives

- Foi acrescentado suporte ao dano atrasado de aplicação única, com alvo inimigo definido e execução no próximo turno próprio do alvo. O dano mantém sua natureza declarada (normal, perfurante ou affliction) e usa o fluxo normal de dano/KO do simulador.
- A janela é calculada pelo turno da equipe que controla o alvo: um efeito lançado no adversário é resolvido quando o adversário inicia seu próximo turno. Não foram liberados stacks, alvos aleatórios ou atrasos de vários turnos.
- O caso real **Kankuro (S) — Karasu Knives** agora executa a sequência completa: 25 de dano imediato, 10 de dano affliction no próximo turno do alvo e substituição temporária por **Karasu: Finishing Knive**, que executa seu próprio dano perfurante. Ao expirar a janela, Karasu Knives retorna.
- O teste de regressão cobre a aplicação do dano atrasado, a troca de habilidade, o uso da alternativa e a restauração da habilidade original.
- A validação completa passou no commit `e4593a6`. Cobertura atual: **112/1.031 (aprox. 10,9%)**.
- Permanecem excluídos atrasos por múltiplos turnos, efeitos acumuláveis, múltiplos alvos aleatórios e efeitos encadeados como Dark Void, que dependem de término condicional de outro estado.


## Ciclo de substituição e bônus de alvo — Guren (S)

- Foi ampliado o suporte a substituições encadeadas: uma habilidade pode trocar para uma alternativa e a alternativa pode trocar de volta para a habilidade anterior. A substituição sem duração literal só é normalizada quando a interpretação declara explicitamente que ocorre **após o uso**; a habilidade alternativa precisa existir e estar validada no mesmo personagem.
- O motor diferencia a habilidade inicial de uma alternativa liberada por uma substituição. Isso evita esconder a habilidade base em ciclos como **Crystal Dragon → Crystal Barrage → Crystal Dragon**.
- Foi adicionado bônus de dano preparado para uma habilidade nomeada e para um alvo específico. A janela é medida pelos turnos próprios de quem prepara o bônus, e o bônus é consumido apenas quando a habilidade beneficiada atinge aquele alvo.
- O caso oficial **Guren (S)** passou a ter teste completo: Crystal Dragon causa 35, prepara +10 apenas no alvo escolhido para Crystal Barrage, troca a habilidade; Crystal Barrage causa 25 em todos os inimigos, soma os 10 somente no alvo preparado e depois restaura Crystal Dragon.
- O teste também confirmou a interpretação de stun de todas as habilidades do alvo e revelou/corrigiu um erro no seletor de alvos: habilidades de área agora atingem todos os alvos definidos, mesmo quando a interface envia um alvo selecionado.
- A validação completa passou no commit `f627170`. Cobertura atual: **118/1.031 (aprox. 11,4%)**.
- O ciclo acima é validado para este par de habilidades. Substituições com condições de uso, stacks, múltiplos caminhos e alternativas não suportadas continuam bloqueadas.


## Stacks acumuláveis — Hiruko Sasori (S), Venom Stack

- Foi adicionado suporte inicial a **Venom Stack** como estado acumulável por alvo, preservando a origem e a quantidade de stacks.
- O simulador registra quantos stacks existiam **antes** da aplicação do golpe. Assim, o primeiro uso não recebe bônus por um stack que ele mesmo acabou de aplicar; usos seguintes recebem 5 de dano affliction adicional por stack prévio.
- Quando o alvo principal já tinha Venom Stack antes do golpe, um stack adicional é aplicado aos outros inimigos. A seleção `all_other_enemies` agora exclui corretamente o alvo primário.
- Foi modelado também o custo temporário de +1 chakra aleatório após o uso. O custo adicional é cobrado na próxima utilização da mesma habilidade e respeita a disponibilidade real de chakra.
- O caso oficial **Poisonous Tail Stab** passou por regressão de três usos: primeiro golpe sem bônus, segundo com +5, terceiro com +10; stacks se acumulam no alvo e são espalhados aos outros inimigos a partir do segundo uso.
- A validação completa passou no commit `ba19ba3`. Cobertura atual: **121/1.031 (aprox. 11,7%)**.
- Este suporte é específico para Venom Stack. Web Stacks, Bone Spikes, Venom acumulado com dano por turno, consumo de múltiplos stacks e stacks com limite/decadência ainda não foram liberados.


## Stacks por limiar — Kimimaro (S), Bone Spikes

- O motor agora registra ganhos de **Bone Spikes** no próprio Kimimaro e calcula bônus de dano em blocos de três stacks.
- A ordem dos efeitos é respeitada: quando a habilidade concede um stack antes do bônus, esse stack recém-concedido já conta para o limiar do mesmo golpe; quando a descrição exige stack pré-existente (como Venom Stack), continua sendo usada a contagem anterior à aplicação.
- **Bone Rush** foi testado em três usos: os dois primeiros causam 25; o terceiro alcança três stacks e causa 35.
- **Skeleton Splinters** foi testado com três stacks: aplica 1 stack, causa 15 de dano perfurante a todos os inimigos e adiciona 5 a cada alvo. O teste também cobre a resolução de área.
- A validação completa passou no commit `bb57688`. Cobertura atual: **123/1.031 (aprox. 11,9%)**.
- O suporte por limiar está restrito a Bone Spikes. Outros recursos acumuláveis (Lightning, Rain, Needle Marks, Web Stack e stacks com consumo) exigem suas próprias regras de ganho, gatilho, duração e consumo.


## Web Stack — Kidoumaru (S)

- Foi adicionado suporte a aplicação em área de **Web Stack**, contagem por alvo, dano proporcional aos stacks e consumo seletivo de todos os stacks de um alvo.
- **Sticky Gold Kunai** causa 20 de dano perfurante no alvo escolhido e aplica o bônus de 5 por Web Stack a cada inimigo conforme sua própria contagem.
- **Sticky Golden Arrow** remove os Web Stacks apenas do alvo selecionado, causa 25 de dano perfurante e soma 10 por stack consumido. Os stacks dos outros inimigos permanecem intactos.
- O teste usa uma aplicação controlada de Web Stacks e as duas habilidades reais de Kidoumaru; valida dano, consumo, bônus por alvo e isolamento dos stacks.
- A validação completa passou no commit `4a5de9f`. Cobertura atual: **126/1.031 (aprox. 12,2%)**.
- A origem oficial dos Web Stacks ainda não está integralmente simulada: The Spider's Web exige gatilho reativo por habilidade ofensiva e Giant Spider Web contém um debuff de dano causado ainda não modelado. Esses geradores não foram liberados por aproximação.


## The Spider's Web — marca permanente e Web Stack reativo

- Foi modelada a marca permanente de **The Spider's Web** em todos os inimigos e o gatilho reativo que concede 1 Web Stack quando cada inimigo marcado usa uma habilidade ofensiva.
- O stack é aplicado ao personagem que efetivamente executou a habilidade ofensiva, não a todos os inimigos marcados. Inimigos que ainda não atacaram permanecem sem stack.
- A habilidade ignora invulnerabilidade para a aplicação da marca, conforme a interpretação revisada.
- A substituição por **Sticky Golden Arrow** foi habilitada a partir da nota explícita “vira Sticky Golden Arrow”; a alternativa permanece oculta antes da ativação e fica disponível depois do uso de The Spider's Web.
- O teste real valida a sequência: marca os inimigos, b1 ataca e recebe 1 Web Stack, Kidoumaru usa Sticky Golden Arrow, causa 25 + 10 de dano e consome apenas o stack do alvo atingido.
- A validação completa passou no commit `226f3ae`. Cobertura atual: **134/1.031 (aprox. 13,0%)**.


## Giant Spider Web — stacks em área e redução de dano causado

- Foi adicionado o debuff de **dano causado reduzido**, aplicado à unidade que ataca. Ele reduz dano não-affliction conforme a duração declarada, sem confundir redução de dano causado com redução de dano recebido.
- O motor também reconhece `counter_immunity` como imunidade explícita a counter, além da família combinada de imunidade a counter/reflexão já suportada.
- **Giant Spider Web** agora aplica 1 Web Stack a todos os inimigos, reduz em 10 o dano não-affliction que cada inimigo causa por 1 turno e não pode ser counterada.
- O teste real confirmou que um ataque de 15 do inimigo afetado causa apenas 5; depois, Sticky Golden Arrow consome o Web Stack e causa 25 + 10 de dano.
- A validação completa passou no commit `61371d0`. Cobertura atual: **138/1.031 (aprox. 13,4%)**.


## Needle Marks — Eight Waves of Needles

- Foi modelada a aplicação de **2 Needle Marks** a cada inimigo, com duração de 2 turnos.
- Quando um inimigo marcado recebe dano de Hiruko ou de um aliado, uma Needle Mark é consumida e o alvo recebe 10 de dano affliction adicional. Dano causado pelo próprio time inimigo não consome as marcas.
- A reação é limitada pela duração das marcas e consome uma por evento de dano; o dano affliction gerado pela própria reação não reativa o efeito em cadeia.
- O caso oficial **Hiruko Sasori (S) — Eight Waves of Needles** passou no teste: o ataque inimigo preserva as duas marcas; dois ataques aliados no período ativo causam cada um 20 base + 10 affliction e consomem uma marca por ataque.
- A validação completa passou no commit `5b30121`. Cobertura atual: **139/1.031 (aprox. 13,5%)**.


## Sand Clone Trap — counter global de primeiro atacante

- O simulador agora consegue armar um counter reativo contra qualquer atacante inimigo, sem exigir a escolha antecipada de um alvo específico.
- **Sand Clone Trap** foi validada com a sequência real: o primeiro inimigo que tenta uma habilidade ofensiva é counterado, recebe 10 de dano affliction e ganha 1 Venom Stack. O gatilho é removido de todos os possíveis atacantes após o primeiro counter bem-sucedido.
- O teste executa dois atacantes no mesmo turno: o primeiro é counterado e recebe dano/stack; o segundo consegue agir normalmente e não recebe Venom Stack.
- A validação completa passou no commit `60969df`. Cobertura atual: **140/1.031 (aprox. 13,6%)**.


## Continuação da auditoria — execução e morte instantânea (06/12/2026)

- O motor passou a reconhecer `execute` e `instant_kill` quando o limite de vida e o gatilho estão estruturados e revisados.
- **Baki — Sudden Strike** e **Wind Blade** aplicam primeiro o dano perfurante e só então verificam o limiar de execução. O alvo não é executado se terminar acima do limite.
- **Asuma (S) — Decapitate** mata o alvo com 25 ou menos de vida e respeita o bypass de invulnerabilidade explicitamente declarado na habilidade.
- Regressões negativas confirmam que Sudden Strike não executa um alvo protegido por invulnerabilidade, pois não declara ignorá-la.
- **Killer Bee (S) — Final Kenjutsu** continua fora do motor: o requisito de ter causado dano ao alvo no turno anterior ainda não está modelado. Não foi liberado apenas por reconhecer o limiar de 5 de vida.
- Cobertura validada no checkpoint anterior: **143/1.031 (13,87%)**. Permanecem fora do escopo `conditional_death`, `death_immunity`, interações com ressurreição e terminação de efeitos por morte do usuário.
- A suíte completa passou no commit `82403a3`, incluindo os testes de execução e os testes anteriores do simulador.


## Atualização de cobertura — invulnerabilidade simples (06/12/2026)

- A auditoria identificou 137 habilidades bloqueadas somente porque a duração da invulnerabilidade estava ausente no campo estruturado, apesar de estar escrita literalmente na descrição ou nas notas revisadas.
- O motor agora normaliza a duração somente quando o alvo é self/ally, não há escopo de classe e o número de turnos está explícito. A implementação não converte invulnerabilidade ofensiva/mental/affliction em invulnerabilidade universal.
- Regressões confirmam a liberação de Smoke Bomb e mantêm bloqueados escopos específicos e invulnerabilidade aplicada ao inimigo.
- Cobertura atual validada pela CI: **281/1.031 (27,26%)**, com 750 habilidades ainda bloqueadas. A suíte completa de validação passou no commit `090057d5`.


## Redução plana do dano causado — 06/12/2026

O motor passou a aceitar `damage_reduction_debuff` contra um inimigo ou todos os inimigos quando o valor é fixo, a duração está estruturada e a evidência não indica percentual. Também passou a respeitar `damage_type` explícito em efeitos genéricos de dano.

Habilidades liberadas após os testes:
- Cursed Seal Sasuke — Corrupt Chidori
- Jiraiya (S) — Jiraya's Rasengan
- Masked Man — Chain Assault
- Shinobi Alliance Kiba (S) — Tornado Fang

A regressão de Corrupt Chidori valida 45 de dano perfurante, aplicação de redução de 20 no dano não-Affliction causado pelo alvo e redução posterior de 30 para 10 no ataque desse alvo. Reduções percentuais seguem bloqueadas. Cobertura atual: **285/1.031 (27,64%)**. CI completa aprovada no commit `8f5e03cb`.


## Escopos de stun e novos candidatos — 06/12/2026

- O motor agora normaliza escopos literais de stun: habilidades não-Mental, Physical/Chakra, Physical/Mental e ofensivas. A aplicação do atordoamento consulta as classes da habilidade usada; não bloqueia habilidades fora do escopo.
- Cinco habilidades reais passaram a ser suportadas: Enhanced Garouga, Master Shadow Imitation, Frog Kata Kick, Mind Invasion e Jiongu Deadly Embrace. Testes confirmam que stun não-Mental bloqueia Physical e mantém Mental utilizável.
- Natural Energy Assault continua bloqueada porque mistura stun com remoção/roubo de chakra. Mind Body Disturbance também permanece bloqueada: seu dano é aplicado a um inimigo aleatório diferente do alvo selecionado e ignora invulnerabilidade; o motor ainda não reproduz esse direcionamento e bypass.
- A interpretação de Mind Body Disturbance foi decomposta em efeitos separados, sem liberar a habilidade no simulador. O grafo ganhou dois candidatos de amplificação: Poison Mist e Tree Binding Death; ambos dependem de coincidência de alvo e permanecem em revisão manual.
- Grafo: **1.397 candidatos**, **738 amplificações** (Poison Mist 372; Tree Binding Death 29). Cobertura do simulador: **290/1.031 (28,13%)**.
- CI completa aprovada no commit `f0184f07`.
