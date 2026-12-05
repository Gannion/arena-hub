# Arena Hub

MVP gratuito para organizar informações e ferramentas de Naruto Arena Classic.

## Estrutura atual

- `index.html`: página e navegação principal.
- `assets/css/style.css`: identidade visual e layout responsivo.
- `assets/js/app.js`: carregamento dos conjuntos de dados, busca, filtros, fichas e navegação.
- `assets/js/synergy-discovery.js`: descoberta e ranking de sinergias do Montador.
- `assets/js/simulator-engine.js` e `assets/js/simulator-ui.js`: motor e interface experimental de simulação.
- `scripts/testar-simulador.mjs`: regressões do motor de simulação.
- `data/personagens.json`: personagens e variantes jogáveis.
- `data/habilidades.json`: habilidades vinculadas ao ID exato da variante.
- `data/missoes.json`: missões, requisitos e recompensas de desbloqueio.
- `data/fontes.json`: fontes e evidências dos registros.
- `data/sinergias.json`: regras curadas e metodologia de relações entre habilidades.
- `data/analise-habilidades.json`: sinais táticos heurísticos para revisão.
- `data/interpretacoes-habilidades.json`: interpretações estruturadas e estado de revisão de cada habilidade.
- `scripts/validar-interpretacoes.mjs`: valida vínculos, evidências literais e consistência das revisões.
- `scripts/validar-sinergias.mjs`: valida regras curadas, famílias de interação, referências de personagens/habilidades e suporte do motor.
- `scripts/relatorio-revisao-semantica.mjs`: relatório de cobertura por variante para organizar a revisão do elenco completo.
- `docs/roadmap-atualizado.md`: estado e próximos marcos do recomendador e do simulador.
- `docs/sinergias-curadas.md`: regras semânticas curadas, evidências e limitações.
- `docs/simulador-prontidao.md`: auditoria de dados e bloqueios para simulação fiel.
- `docs/auditoria-restante-e-simulador-2026-12-05.md`: estado da auditoria, cobertura e limites do simulador.
- `data/schemas/`: contratos JSON para validar cada conjunto de dados.
- `docs/modelo-de-dados.md`: modelo de dados e princípios de evidência.
- `scripts/coletar-dados-oficiais.mjs`: coleta pública de personagens, habilidades e missões do próprio jogo para staging.
- `docs/coleta-dados-oficiais.md`: instruções, limites e checklist de validação da coleta.

## Princípios de dados

1. Não inventar habilidades, requisitos de missões, recompensas ou condições de desbloqueio.
2. Cada afirmação relevante deve apontar para uma fonte identificável.
3. Separar o personagem-base de suas variantes (incluindo versões normais e (S)).
4. Cada ficha deve apresentar a missão de obtenção: requisitos, personagens necessários, quantidade de vitórias e recompensa/desbloqueio, somente quando verificados.
5. Não deduzir requisitos de missão pela cronologia do anime, aparência ou relações entre personagens.
6. Diferenciar informação confirmada, pendente, em disputa e retirada.
7. Preservar o texto original das habilidades; classificações internas não substituem a descrição do jogo.
8. Separar dados globais do jogo dos dados pessoais da coleção.
9. Priorizar recursos gratuitos durante o MVP; a coleção pessoal fica local no navegador nesta fase.

## Estado atual

A enciclopédia já carrega os quatro conjuntos JSON, oferece busca por nome/variante/vila, filtro por status e ficha expansível. A ficha consulta habilidades e missões pelo ID da variante e exibe as fontes associadas.

A coleta oficial já foi executada com sucesso pelo GitHub Actions, sem exigir computador local. O catálogo foi importado para a base canônica: 228 personagens/variantes vindos do endpoint oficial, mais Roshi incluído com evidência reportada pelo usuário porque não apareceu nesse endpoint; 1.031 habilidades oficiais vinculadas às variantes; e 239 missões extraídas do bundle público, das quais 206 possuem recompensa de personagem. Os snapshots brutos permanecem em `data/importacao-oficial/`. A base foi verificada quanto a IDs duplicados, habilidades sem personagem, recompensas sem personagem e fontes ausentes: nenhum problema encontrado. Consulte `docs/coleta-dados-oficiais.md` e `docs/comparativo-helper-vs-oficial-2026-12-03.md`. O snapshot histórico do Naruto Helper de 2022 é usado apenas para comparação de nomenclatura e evidências históricas, não como fonte atual de mecânicas.

As habilidades oficiais já estão cadastradas e vinculadas a cada variante. O módulo Missões está ativo e dividido em duas sessões: Missões de personagens (206 registros) e Missões cosméticas (33 registros, incluindo skins, títulos/ranks e outras recompensas visuais). Ambas oferecem busca textual e visualização dos objetivos, pré-requisitos e personagens necessários. Minha coleção está ativa: o usuário marca manualmente os personagens desbloqueados, com persistência local no navegador e backup por exportação/importação JSON. O Montador está ativo para criar, salvar e excluir equipes de três ninjas, usando exclusivamente personagens desbloqueados na coleção. Coleção e equipes compartilham persistência local e backup JSON. A análise de equipes combina funções táticas, regras curadas e o grafo de relações candidatas. A base atual tem 14 regras curadas e 1.393 relações candidatas; candidatos não são tratados como sinergias confirmadas. O gerador considera o ninja escolhido tanto como consumidor quanto como provedor, avalia pares alternativos e separa conflitos de gatilho de sinergias positivas.

O Simulador experimental está ativo em dois modos: Manual (jogador vs. IA), com seleção de habilidade, alvo e ordem da fila, e Automático (IA vs. IA), com lotes de 10 a 1.000 partidas processados em blocos para manter a navegação responsiva, e estatísticas de vitória, rodadas, dano, chakra, sobreviventes e nocautes. A cobertura atual é de 89 das 1.031 habilidades. Habilidades com efeitos condicionais ou mecânicas ainda não reproduzidas ficam indisponíveis; portanto, o resultado é uma comparação de cenário, não previsão de vitória real nem prova competitiva. O valor inicial de vida padrão de 100 é configurável e não é presumido como regra do jogo.

A auditoria competitiva ainda não está encerrada: os 28 cenários de validação em partidas reais permanecem pendentes. As oito variantes da Major Update 2.1.4 e suas 40 habilidades estão em staging para interpretação manual e não entram no roster canônico até a revisão. Roshi está cadastrado com evidência reportada pelo usuário, aguardando reconciliação com o endpoint público.

## Fontes iniciais

- Site oficial do Naruto Arena Classic: https://www.naruto-arena.site/
- Arquivo oficial de atualizações: https://www.naruto-arena.site/news-archive
- Naruto Helper: https://na-helper.vercel.app/


### Sinergias semânticas
O modelo cobre famílias de preparação/aproveitamento, suporte de recurso, suporte reativo, janela de proteção, limpeza, imunidade, controle e contrajogo. Há 14 regras curadas, incluindo a interação de classe Mental entre Demonic Illusion: Tree Binding Death (Kurenai) e Tsukuyomi (Itachi). O motor suporta oito tipos de provedor e identifica relações candidatas em outras variantes, sempre rotuladas como não revisadas. Geração para aliado, redução de custo e remoção/roubo de chakra inimigo permanecem conceitos distintos. Evidências e limitações são exibidas; não há previsão de vitória.


### Leitura tática das habilidades
A enciclopédia agora exibe sinais táticos candidatos em 11 dimensões, com trechos das descrições que justificam cada pista. Esses marcadores são heurísticos e exigem revisão; não são sinergias confirmadas. As regras estratégicas curadas continuam separadas em `data/sinergias.json`.


### Interpretação estrutural das habilidades
O projeto mantém uma camada separada de interpretações candidatas com alvo, destinatário, gatilho, duração e trecho de evidência. O analisador de equipes usa essa camada para evitar confundir, por exemplo, chakra recebido pelo próprio ninja com chakra concedido a um aliado, ou remoção de chakra inimigo com transferência de recurso. Em 03/12/2026, 1.031/1.031 habilidades passaram por revisão manual individual (100%). O cruzamento de parceiros do Montador agora considera somente efeitos marcados como `manually_reviewed`; candidatos heurísticos não são apresentados como compatibilidades confirmadas. A detecção de referências explícitas entre habilidades foi corrigida e agora encontra referências em 133 variantes (331 ligações habilidade→habilidade no catálogo atual); elas são pistas de sequência interna, não prova de uso conjunto em partida.


### Revisão semântica do elenco completo
A revisão não está restrita aos exemplos iniciais. O catálogo possui 229 variantes e 1.031 habilidades; todas as 1.031 habilidades passaram por revisão manual individual (100%). Foram interpretados 1.733 efeitos e condições, todos revisados manualmente e com evidência literal. Roshi permanece cadastrado sem habilidades associadas. A revisão das habilidades está concluída. A expansão do motor de sinergias está em andamento: quatro regras curadas, seis famílias de interação e oito tipos de provedor. Foram normalizados os escopos de destinatário de 590 efeitos que antes usavam rótulos genéricos; 86 preservam múltiplos destinatários em `recipient_options`, e não restam alvos genéricos. A normalização de alvo não decompõe automaticamente todos os tipos compostos em efeitos atômicos. Execute `node scripts/validar-interpretacoes.mjs` e `node scripts/validar-sinergias.mjs` para validar a base e o motor.


Na rodada complementar de 03/12/2026, foram revisadas todas as habilidades de Abumi Zaku, Aburame Shino (S), Aburame Torune (S) e Akadou Yoroi. Em seguida, foram concluídos os kits de Uzumaki Naruto, Haruno Sakura, Uchiha Sasuke, Rock Lee e Uzumaki Kushina. Rodadas posteriores concluíram Umino Iruka, Mitarashi Anko, Demon Brothers, Jiraiya, Cursed Seal Mizuki, Inuzuka Kiba (S), Cursed Seal Sasuke, Shukaku Gaara, Tenten (S), Nara Shikamaru (S), Maito Gai (S), Sarutobi Asuma (S), Rock Lee (S), Izumo and Kotetsu (S) e Inuzuka Tsume (S). A cobertura atual é de 317/1.031 habilidades (30,75%), distribuídas por 82/229 variantes; 54 variantes estão completamente revisadas.


Na continuação da revisão em 03/12/2026, foram concluídos os kits de Aburame Shino, Akatsuchi (S) e Akimichi Chouji. A cobertura passou a 444/1.031 habilidades (43,06%), em 106/229 variantes; 81 variantes estão completas. Foram identificados 1.282 efeitos e condições estruturados, com 1.117 revisados manualmente e 165 ainda candidatos. A validação de vínculos e evidências literais passou sem erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Akimichi Chouji (S), Akimichi Chouza (S) e Animal Path Pein (S). A cobertura passou a 444/1.031 habilidades (43,06%), em 106/229 variantes; 81 variantes estão completas. A camada contém 1.282 efeitos/condições, com 1.117 revisados manualmente e 165 candidatos. A validação de vínculos e evidências literais não encontrou erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Ao (S), Atsui (S) e Baki. A cobertura passou a 444/1.031 habilidades (43,06%), em 106/229 variantes; 81 variantes estão completas. A camada contém 1.282 efeitos/condições, com 1.117 revisados manualmente e 165 candidatos. A validação de vínculos e evidências literais não encontrou erros.


Na continuação da revisão de 03/12/2026, foram concluídos os kits de Chiyo (S), Chojuro (S) e Cursed Seal Juugo (S). A leitura registrou dano em dois momentos e bônus preparado de Sanbou Kyuukai; suporte de Ally Puppetry com anulação por classe e amplificação de dano do aliado; remoção de defesa/redução de dano, aplicação condicional de Hiramekarei Strider por Hiramekarei Hammer e dano permanente aumentado contra inimigos counterados; além do roubo de vida e da melhoria condicional de Juugo, distinguindo imunidade a efeitos ofensivos de invulnerabilidade. A cobertura passou a 946/1.031 habilidades (91,76%), em 108/229 variantes, com 85 variantes completas. A camada contém 1.310 efeitos/condições, dos quais 1.147 revisados manualmente e 163 ainda candidatos. Validação de vínculos e evidências literais: 0 erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Darui (S), Deidara (S) e Dodai (S). A análise registrou o controle e dano em área de Laser Circus; a marca reativa de Electric Water Encampment Wall e o bônus para duas habilidades de Darui; a sequência de fases C2/C3/C4 de Deidara, com seus modificadores de dano, duração e controle; e a proteção de equipe de Dodai, além da marca que prepara o atordoamento de Communication Telepathy e a invulnerabilidade posterior de um aliado. A cobertura passou a 946/1.031 habilidades (91,76%), em 111/229 variantes, com 88 variantes completas. A camada contém 1.341 efeitos/condições, dos quais 1.183 revisados manualmente e 158 ainda candidatos. Validação: zero erros.


Na continuação da revisão em 03/12/2026, foram concluídos os kits de Drunken Lee, Edo Tensei Ameyuri (S) e Edo Tensei Chiyo (S). Foram interpretados o ataque acumulativo e cura condicional de Drunken Lee, sua supressão de dano e counter invisível; as interações de Ameyuri entre aumento/paralisia de recargas e bônus de dano; e o controle condicional, dano aleatório e proteção ofensiva do kit de Edo Tensei Chiyo. A cobertura passou a 946/1.031 habilidades (91,76%), em 114/229 variantes, com 91 variantes completas. A camada contém 1.352 efeitos/condições, dos quais 1.195 revisados manualmente e 157 ainda candidatos. Validação: zero erros.


Na rodada de revisão de 03/12/2026, foram concluídos os kits de Edo Tensei Chukichi (S), Edo Tensei Deidara (S) e Edo Tensei Fuu (S). A análise registrou a proteção aleatória persistente e recast de Frozen Veil, a redução de cooldown de Chakra Tracing por Soundless Execution; o ciclo de preparação entre Bat Bombs e Jellyfish Explosives para escalar Katsu, com armadilha invisível de Chakra Clay Trap; e a sequência de dano, bloqueio defensivo e repetição de habilidades de Edo Tensei Fuu. A cobertura passou a 946/1.031 habilidades (91,76%), em 117/229 variantes, com 94 variantes completas. A camada contém 1.362 efeitos/condições, dos quais 1.207 revisados manualmente e 155 ainda candidatos. Validação: zero erros.


Na rodada de revisão de 03/12/2026, foram concluídos os kits de Edo Tensei Ginkaku (S), Edo Tensei Haku (S) e Edo Tensei Jinin (S). Foram registrados os efeitos de extensão de atordoamento e contra-ataque invisível de Ginkaku; reflexão condicional ou roubo de chakra e preparação defensiva/ofensiva de Haku; e as marcas complementares de Jinin, cujo Axe & Hammer Smash consome/usa suas condições para destruir defesa, converter redução de dano e aplicar dano/atordoamento adicionais. A cobertura passou a 946/1.031 habilidades (91,76%), em 120/229 variantes, com 97 variantes completas. A camada contém 1.369 efeitos/condições, dos quais 1.219 revisados manualmente e 150 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Edo Tensei Jinpachi (S), Edo Tensei Kinkaku (S) e Edo Tensei Mangetsu (S). A revisão documentou as duas preparações de Jinpachi para Silent Explosion e suas retaliações quando a defesa é destruída; o dano affliction persistente, aumento de recarga e counter invisível de Kinkaku; e a cura recorrente acumulável e os modificadores aleatórios das Sete Espadas para Hydrification Technique de Mangetsu. A cobertura passou a 946/1.031 habilidades (91,76%), em 123/229 variantes, com 100 variantes completas. A camada contém 1.377 efeitos/condições, dos quais 1.231 revisados manualmente e 146 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Edo Tensei Muu (S), Edo Tensei Nagato (S) e Edo Tensei Pakura (S). A revisão documentou a proteção reativa de Fission e o bloqueio de efeitos ofensivos de Chameleon Covering, os upgrades de Human/Preta Path por Animal Path, e a cadeia de Scorch Release/Searing Combat/Steaming Murder de Pakura, com controle de cura, dano affliction e custos posteriores. A cobertura passou a 946/1.031 habilidades (91,76%), em 126/229 variantes, com 103 variantes completas. A camada contém 1.382 efeitos/condições, dos quais 1.243 revisados manualmente e 139 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Edo Tensei Rasa (S), Edo Tensei Roshi (S) e Edo Tensei Sakon (S). A análise registrou a preparação ofensiva e as proteções do pó de ouro de Rasa; o passivo Fiery Body de Roshi, seus stacks permanentes, gatilhos reativos e ativação automática; e a sequência entre Enhanced Gatling Punch e Parasite Demon, além da defesa escalável de Triple Rashoman. A cobertura passou a 946/1.031 habilidades (91,76%), em 129/229 variantes, com 106 variantes completas. A camada contém 1.391 efeitos/condições, dos quais 1.256 revisados manualmente e 135 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Edo Tensei Sasori (S), Edo Tensei Tayuya (S) e Edo Tensei Yagura (S). A análise documentou a defesa e reflexão de habilidades ofensivas de Sasori, a preparação e roubo de vida de Tayuya por Demonic Melody/Doki Ghost, e o sistema de armazenamento e recast de habilidades de Yagura com Water Mirror, Hook Staff Tilt, Mirror Image e a passiva Reflective Mirror. A cobertura passou a 946/1.031 habilidades (91,76%), em 132/229 variantes, com 109 variantes completas. A camada contém 1.402 efeitos/condições, dos quais 1.269 revisados manualmente e 133 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Edo Tensei Yugito (S), Edo Tensei Zabuza (S) e Female Animal Path Pein (S). A análise registrou o acúmulo ofensivo de Nibi Awakening e sua penalidade por inatividade; a vulnerabilidade permanente criada por Demon Shroud; e o sistema de pré-seleção/invocação de animais, com efeitos distintos de dano, defesa, imunidade e atordoamento. A cobertura passou a 946/1.031 habilidades (91,76%), em 134/229 variantes, com 112 variantes completas. A camada contém 1.410 efeitos/condições, dos quais 1.281 revisados manualmente e 129 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Fukasaku and Shima (S), Gaara of the Desert e Gaara Rehabilitated. A revisão documentou a condição de custo de Frog Song durante Toad Confrontation Singing; o acúmulo de Desert Coffin e sua conversão em dano por Desert Graveyard; a proteção reativa por classe de Third Eye; e a sinergia entre Quicksand Waterfall e Desert Imperial Funeral. A cobertura passou a 946/1.031 habilidades (91,76%), em 136/229 variantes, com 115 variantes completas. A camada contém 1.418 efeitos/condições, dos quais 1.292 revisados manualmente e 126 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Gekko Hayate, Hachibi Bee (S) e Haku. A revisão documentou o crescimento permanente de Dance of the Crescent Moon via Crescent Moon Slash/Eavesdrop; os patamares de Hachibi Stacks e os upgrades de Lariat/Bomb; e a preparação de Demonic Ice Mirrors, que fortalece dano e stun enquanto concede defesa e imunidade a atordoamento. A cobertura passou a 946/1.031 habilidades (91,76%), em 139/229 variantes, com 118 variantes completas. A camada contém 1.427 efeitos/condições, dos quais 1.304 revisados manualmente e 123 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Hanzo of the Salamander (S), Haruno Sakura (S) e Hatake Kakashi. A revisão registrou o vínculo de dano transferido de Hanzo, a divisão de dano com Ibuse e a explosão final escalada pela duração da invocação; o acúmulo de stacks de Blossom's Fury por ataques e curas de Sakura; e a cópia de jutsus de inimigos pelo Sharingan de Kakashi, além de Raikiri não counterável/não refletível. A cobertura passou a 946/1.031 habilidades (91,76%), em 142/229 variantes, com 121 variantes completas. A camada contém 1.439 efeitos/condições, dos quais 1.317 revisados manualmente e 122 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Hatake Kakashi (S), Hebi Sasuke (S) e Hidan (S). A revisão registrou a sequência Lightning Beast Fang → Finishing Raikiri, os dois modos de Kakashi Kamui e o cooldown reduction de Team Tactics; o bônus global de dano e a execução de Kirin de Hebi Sasuke; e a cadeia Reaping Scythe → Curse of Jashin → Impale de Hidan, com reflexão ofensiva e remoção de chakra. A cobertura passou a 946/1.031 habilidades (91,76%), em 144/229 variantes, com 124 variantes completas. A camada contém 1.447 efeitos/condições, dos quais 1.327 revisados manualmente e 120 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Hoshigaki Kisame, Hoshigaki Kisame (S) e Hozuki Suigetsu (S). A análise registrou os controles de classe e drenagem de chakra do Kisame base; a pressão persistente e o foco reativo dos Hungry Sharks, com bônus de Shark Bomb; e a geração de defesa, chakra e dano acumulado do kit de Suigetsu. A cobertura passou a 946/1.031 habilidades (91,76%), em 147/229 variantes, com 127 variantes completas. A camada contém 1.453 efeitos/condições, dos quais 1.339 revisados manualmente e 114 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Hyuuga Hanabi, Hyuuga Hiashi (S) e Hyuuga Hinata. A análise documentou os ataques em dois tempos e as condições por classe de Hanabi; os ataques em alvos separados e a reflexão reativa de Hiashi; e o Byakugan de Hinata como preparação para revelar invisíveis, drenar chakra e aprimorar habilidades do kit. A cobertura passou a 946/1.031 habilidades (91,76%), em 150/229 variantes, com 130 variantes completas. A camada contém 1.463 efeitos/condições, dos quais 1.351 revisados manualmente e 112 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Hyuuga Hinata (S), Hyuuga Neji e Hyuuga Neji (S). A revisão documentou a preparação cruzada de Pressure Point Closure, os custos condicionais de Eight Trigram Sixty-Four Palms, e a destruição de defesa/remoção de chakra e amplificação de Sky Palm no kit de Neji (S). A cobertura passou a 946/1.031 habilidades (91,76%), em 153/229 variantes, com 133 variantes completas. A camada contém 1.468 efeitos/condições, dos quais 1.363 revisados manualmente e 105 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Inuzuka Kiba, Itachi Body Double (S) e Ittan (S). A revisão registrou a preparação de Garouga e amplificação de dano por Dynamic Air Marking; os dois mecanismos reativos de counter/reflexão de Itachi Body Double; e a pressão global de Battlefield Trenches e a proteção seletiva de Earth Dome de Ittan. A cobertura passou a 946/1.031 habilidades (91,76%), em 154/229 variantes, com 136 variantes completas. A camada contém 1.478 efeitos/condições, dos quais 1.373 revisados manualmente e 105 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Jiroubou, Juugo (S) e Kakuzu (S). A revisão registrou o bônus alternado entre Nirvana Fist Style e Earth Seal Mud Cannonball; a mitigação/dano perfurante recorrente e a contrapartida de cooldown de Juugo; e a sequência de transformações de Fuuton Atsugai/Raiton Gian para Katon Zukokku/Inferno Gust, além do finalizador Heart Steal. A cobertura passou a 946/1.031 habilidades (91,76%), em 156/229 variantes, com 139 variantes completas. A camada contém 1.488 efeitos/condições, dos quais 1.386 revisados manualmente e 102 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Kankuro, Karatachi Yagura e Karin (S). A análise registrou a preparação de Puppet Preparation e seus bônus separados; as condições alternativas de Bloodshed e a imunidade a stun de Isobu Transformation; e os dois resultados condicionais de Minds Eye of Kagura, além da transferência de chakra de Karin sem inventar quantidade não informada. A cobertura passou a 946/1.031 habilidades (91,76%), em 159/229 variantes, com 142 variantes completas. A camada contém 1.498 efeitos/condições, dos quais 1.398 revisados manualmente e 100 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Kazekage Gaara (S), Kidoumaru e Kimimaro. A revisão documentou a preparação limitada de Sand Summoning, a pressão de dano/cooldown e defesa escalável de Kyodaigumo, e os ataques não counteráveis/não refletíveis de Kimimaro com seus custos de auto-dano. A cobertura passou a 946/1.031 habilidades (91,76%), em 162/229 variantes, com 145 variantes completas. A camada contém 1.508 efeitos/condições, dos quais 1.410 revisados manualmente e 98 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Kinuta Dosu, Kisame Body Double (S) e Kitsuchi (S). A revisão registrou a sequência de bônus entre Resonating Echo Drill/Sound Manipulation e Melody Arm Tuning; os efeitos de Explosive Water Shock Wave sobre custos e cooldowns; e a negação de efeitos não-danosos de Granite Fist, além da proteção coletiva de Earth Rising Excavation Jutsu. A cobertura passou a 946/1.031 habilidades (91,76%), em 164/229 variantes, com 148 variantes completas. A camada contém 1.516 efeitos/condições, dos quais 1.421 revisados manualmente e 95 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Konan (S), Kurotsuchi (S) e Kyuubi Naruto. A análise registrou a execução de Sword of Paper contra alvos atordoados, o controle recorrente de Origami Blanket; a preparação cruzada de Lava Quicklime/Water Trumpet e o aumento de dano de Earth Spears; e a escolha mutuamente exclusiva entre os modos ofensivo Kyuubi Rage e defensivo Kyuubi Chakra, com alteração do dano de Kyuubi Rasengan. A cobertura passou a 946/1.031 habilidades (91,76%), em 166/229 variantes, com 151 variantes completas. A camada contém 1.523 efeitos/condições, dos quais 1.432 revisados manualmente e 91 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Maito Gai, Maki (S) e Mangekyou Sasuke (S). A análise documentou o custo de vida e o fortalecimento de Strong Whirlwind por Sixth Gate Opening; os bônus cruzados de Cloth Binding e as defesas de Maki; e a duração individual de Amaterasu Wave, além da punição affliction permanente de Enton Amaterasu. A cobertura passou a 946/1.031 habilidades (91,76%), em 169/229 variantes, com 154 variantes completas. A camada contém 1.533 efeitos/condições, dos quais 1.444 revisados manualmente e 89 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Mizukage (S), Momochi Zabuza e Morino Ibiki (S). A revisão registrou a preparação de Prison Lava Wall para aprimorar Lava Wall/Skilled Mist; a sequência Hidden Mist Technique → Silent Homicide Technique; e os dois modos de punição de Ibiki, um para ação ofensiva e outro para inatividade, além da execução condicional de Payback. A cobertura passou a 946/1.031 habilidades (91,76%), em 170/229 variantes, com 157 variantes completas. A camada contém 1.538 efeitos/condições, dos quais 1.451 revisados manualmente e 87 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Nagato (S), Namikaze Minato e Nara Shikamaru. A revisão registrou a preparação de Etheral Dragon por Demonic Statue Summoning e o custo de vida por aliado revivido; a interação entre Flying Thunder God e Space-Time Marking, distinguindo marcas individuais das aplicadas em área por Kunai Scatter; e a extensão dos controles de Shikamaru por Meditate. A cobertura passou a 946/1.031 habilidades (91,76%), em 171/229 variantes, com 160 variantes completas. A camada contém 1.547 efeitos/condições, dos quais 1.460 revisados manualmente e 87 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Naraka Path Pein (S), Nidaime Hokage e Nii Yugito (S). A revisão registrou Outer Path como condição de Judgement e a ressurreição/remoção de affliction de Rejuvenation; o controle de Affliction e bônus de Water Assault de Tobirama; e os gatilhos reativos de Nibi Transformation, com bônus de dano por ações inimigas e modo de cura/mitigação. A cobertura passou a 946/1.031 habilidades (91,76%), em 174/229 variantes, com 163 variantes completas. A camada contém 1.557 efeitos/condições, dos quais 1.472 revisados manualmente e 85 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Nohara Rin, Oboro e Omoi (S). A análise registrou a armadilha reativa e o suporte de cura/remoção de habilidades affliction de Rin; a preparação de Haze Clones para aprimorar os dois ataques de Oboro; e os controles direcionados a invulnerabilidade/defesas e o counter invisível de Omoi, mantendo a ressalva sobre a remoção de habilidades ofensivas de aliados. A cobertura passou a 946/1.031 habilidades (91,76%), em 177/229 variantes, com 166 variantes completas. A camada contém 1.567 efeitos/condições, dos quais 1.484 revisados manualmente e 83 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Orochimaru, Preta Path Pein (S) e Raikage (S). A revisão registrou a transformação permanente do kit de Orochimaru após invocar Manda e a geração recorrente de chakra; a negação de dano e drenagem de chakra reativa de Rinnegan Absorption; e o escalonamento de dano/defesa/custo de Lightning Release de Raikage. A cobertura passou a 946/1.031 habilidades (91,76%), em 178/229 variantes, com 169 variantes completas. A camada contém 1.569 efeitos/condições, dos quais 1.493 revisados manualmente e 76 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Sai (S), Sakon e Samehada Fusion Kisame (S). A revisão registrou os gatilhos de Adaptive Painting para aliados e para o dano de Sai; o vínculo persistente de Parasite Demon Technique e sua interrupção por Rest; e o modificador global de custos de Water Prison Shark Dance, com exceção para Kisame e bypass temporário após ação ofensiva. A cobertura passou a 946/1.031 habilidades (91,76%), em 180/229 variantes, com 172 variantes completas. A camada contém 1.575 efeitos/condições, dos quais 1.504 revisados manualmente e 71 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Sandaime Hokage, Sarutobi Asuma e Sarutobi Konohamaru (S). A revisão registrou o vínculo de dano/stun de Dead Demon Consuming Seal com autopenalidade contínua, a escalada por turno de Flying Swallow e os efeitos específicos por turno de Finishing Blow, além da conversão de Unexpected Rasengan em dano imediato por Ash Pile Diversion. A cobertura passou a 946/1.031 habilidades (91,76%), em 182/229 variantes, com 175 variantes completas. A camada contém 1.585 efeitos/condições, dos quais 1.516 revisados manualmente e 69 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Senju Hashirama, Sennin Jiraiya (S) e Sennin Kabuto (S). A revisão documentou os modos Wood Dragon/Wood Human e seus upgrades por True Thousand Hands; os custos alternativos de Chou Oodama Rasengan preparados por duas habilidades distintas de Jiraiya; e o sistema de habilidades aleatórias, cancelamento de habilidades atrasadas, equalização de vida e substituições temporárias de Kabuto. A cobertura passou a 946/1.031 habilidades (91,76%), em 185/229 variantes, com 178 variantes completas. A camada contém 1.595 efeitos/condições, dos quais 1.530 revisados manualmente e 65 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Shee (S), Shigure e Shinobi Alliance Bee (S). A revisão registrou a invulnerabilidade reativa de Sensor Awareness, a sequência Umbrella Toss → Sprinkling Needles → Needle Barrage, e a marcação de Sting Pierce com drenagem em área de Samehada Monstruous Drain e bônus de Fatal Sting. A cobertura passou a 946/1.031 habilidades (91,76%), em 188/229 variantes, com 181 variantes completas. A camada contém 1.606 efeitos/condições, dos quais 1.543 revisados manualmente e 63 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Shinobi Alliance Chouji (S), Shinobi Alliance Gaara (S) e Shinobi Alliance Ino (S). A revisão registrou a sequência de custos/ataques e limpeza de efeitos de Chouji; as posturas ofensiva e defensiva mutuamente excludentes de Gaara; e a cópia temporária de habilidades por counter, a redução de defesas inimigas e as exceções de imunidade ofensiva de Ino. A cobertura passou a 946/1.031 habilidades (91,76%), em 190/229 variantes, com 184 variantes completas. A camada contém 1.614 efeitos/condições, dos quais 1.554 revisados manualmente e 60 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Shinobi Alliance Kakashi (S), Shinobi Alliance Kankuro (S) e Shinobi Alliance Lee (S). A revisão registrou a destruição de defesa e o roubo de vida de Kakashi, o acúmulo de roubo permanente de Lightning Transmission Cable; a dependência de Puppet Manipulation em relação à redução de dano restante de Kankuro; e o escalonamento de dano de Lee por aliados mortos e vida perdida. A cobertura passou a 946/1.031 habilidades (91,76%), em 193/229 variantes, com 187 variantes completas. A camada contém 1.623 efeitos/condições, dos quais 1.566 revisados manualmente e 57 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Shinobi Alliance Mei (S), Shinobi Alliance Sai (S) e Shinobi Alliance Sakura (S). A revisão registrou a supressão acumulável de dano não-affliction de Acid Mud e a reativação por stun; os dois efeitos persistentes de Sai e seus gatilhos de término; e os três selos de Sakura, com consumo por habilidade, cura/limpeza e melhorias de Punch/Healing. A cobertura passou a 946/1.031 habilidades (91,76%), em 196/229 variantes, com 190 variantes completas. A camada contém 1.631 efeitos/condições, dos quais 1.578 revisados manualmente e 53 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Shinobi Alliance Shino (S), Shinobi Alliance Temari (S) e Shinobi Alliance Tenten (S). A revisão registrou a interação potencialmente contraproducente de Insect Coffin (o alvo se cura quando recebe novas ações/ataques da equipe), a economia de chakra e vulnerabilidade reativa de Temari e os modos de Bashousen Strike condicionados às duas preparações de Tenten. A cobertura passou a 946/1.031 habilidades (91,76%), em 199/229 variantes, com 193 variantes completas. A camada contém 1.640 efeitos/condições, dos quais 1.590 revisados manualmente e 50 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Shinobi Alliance Tsunade (S), Shinobi War Tobi (S) e Shiore Orochimaru. A revisão registrou os estados fortalecidos e exceção de Tsunade Protection; o armazenamento de chakra por Demonic Chakra Chains e a conexão de invulnerabilidade entre Tobi e aliado; e as marcas de dano/custo/roubo de vida de Shiore. A cobertura passou a 946/1.031 habilidades (91,76%), em 202/229 variantes, com 196 variantes completas. A camada contém 1.646 efeitos/condições, dos quais 1.602 revisados manualmente e 44 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Shizune, Shodai Hokage e Susanoo Itachi (S). A revisão registrou o dano affliction e a vulnerabilidade reativa de Poison Mist; a preparação de Birth of the Trees para aprimorar Tree Strangulation/Branch Manipulation; e a ativação persistente de Susanoo, com defesa destrutível acumulada e Yata Mirror como imunidade a efeitos nocivos distinta de invulnerabilidade. A cobertura passou a 946/1.031 habilidades (91,76%), em 205/229 variantes, com 199 variantes completas. A camada contém 1.653 efeitos/condições, dos quais 1.614 revisados manualmente e 39 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Tayuya, Temari e Tenten. A revisão registrou as preparações cruzadas de Summoning: Doki/Demonic Flute Illusion para Doki Ghosts; os bônus condicionais de Cutting Whirlwind sobre Summoning Quick Beheading Dance e Dust Wind; e a conversão dos acertos de Twin Rising Dragons em dano adicional de Twin Rising Dragons Trap, com aprimoramentos por usos de Full Release. A cobertura passou a 946/1.031 habilidades (91,76%), em 208/229 variantes, com 202 variantes completas. A camada contém 1.660 efeitos/condições, dos quais 1.626 revisados manualmente e 34 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Touji Mizuki, True Form Sasori e Tsuchi Kin. A revisão registrou os usos limitados e a preparação de Genjutsu Ambush Tactics de Mizuki; a alternância de efeitos entre Puppet Flamethrower e Water Stream Shooters e a postura de pressão global de Sasori; e a sequência de bônus por ordem de uso das três habilidades de Tsuchi Kin. A cobertura passou a 946/1.031 habilidades (91,76%), em 211/229 variantes, com 205 variantes completas. A camada contém 1.669 efeitos/condições, dos quais 1.638 revisados manualmente e 31 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Tsunade, Edo Tensei Tayuya (S) e Aburame Torune (S). A revisão registrou os modos de Revitalizing Heal e a ativação automática de Creation Rebirth, a cadeia Demonic Melody → Doki Ghost e os marcadores acumuláveis de Venom Beetle, com drenagem de chakra proporcional à quantidade de marcas. A cobertura passou a 946/1.031 habilidades (91,76%), em 211/229 variantes, com 206 variantes completas. A camada contém 1.667 efeitos/condições, dos quais 1.637 revisados manualmente e 30 ainda candidatos. Validação: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de Tsurugi Misumi, Uchiha Itachi e Uchiha Obito. A revisão registrou a reflexão de ataques e a condição de Tighten Joints de Misumi; o estado de Mangekyo Sharingan de Itachi, com custo de vida e negação de cura; e a preparação defensiva/economia de chakra de Obito, que aprimora seus dois ataques. A cobertura passou a 946/1.031 habilidades (91,76%), em 213/229 variantes, com 209 variantes completas. A camada contém 1.677 efeitos/condições, dos quais 1.648 revisados manualmente e 29 ainda candidatos. Validação: zero erros.


Atualização de revisão de 03/12/2026: os kits de Edo Tensei Jinpachi (S), Edo Tensei Kinkaku (S) e Edo Tensei Mangetsu (S) foram concluídos. Foram interpretadas as duas preparações alternativas de Silent Explosion e suas retaliações por destruição de defesa; os efeitos affliction, aumento de recarga e counter invisível de Kinkaku; e a regeneração acumulativa, roubo de vida com proteção aleatória e sete modificadores possíveis de Mist Sword Summoning no kit de Mangetsu. O estado consolidado do catálogo registra 966/1.031 habilidades revisadas (93,70%), em 229/229 variantes catalogadas; 228 possuem habilidades e estão completas. Há 1.688 efeitos/condições estruturados, 1.668 revisados manualmente e 20 ainda candidatos. Validação de vínculos e evidências: zero erros.


Na rodada seguinte de 03/12/2026, foram concluídos os kits de White Zetsu (S), Yahiko (S) e Yakushi Kabuto. A revisão documentou a economia de stacks e marcos defensivos de White Zetsu; reflexão de ataques, proteção e cura dos aliados de Yahiko; e as interações de Kabuto entre aumento de custo, vulnerabilidade a melee, stun invisível e cura decrescente. A cobertura passou a 1.031/1.031 habilidades (100%), em 229/229 variantes catalogadas; 228 possuem habilidades e estão completas. A camada contém 1.696 efeitos/condições, dos quais 1.679 revisados manualmente e 17 ainda candidatos. Validação: zero erros.


Na sequência da revisão de 03/12/2026, foram concluídos Yakushi Kabuto (S), Yamanaka Ino, Yamanaka Ino (S), Yamanaka Inoichi (S) e Yamashiro Aoba (S). Foram documentados os dois modos de Charged Mystical Palm, sua evolução permanente por Dead Soul Jutsu e a sobrevivência condicional de Kabuto; as cadeias de controle e dano de Ino, a interrupção de habilidades atrasadas e a cura condicional de Ino (S); os efeitos condicionais de Inoichi; e a pressão global e punição a respostas defensivas de Aoba. O catálogo agora registra 996/1.031 habilidades revisadas (96,61%). Todas as 220 variantes que possuem habilidades estão completas; nove entradas de personagens não apresentam habilidades associadas. Há 1.711 efeitos/condições, com 1.698 revisados manualmente e 13 ainda candidatos. Validação: zero erros.


### Conclusão da revisão integral das habilidades — 03/12/2026

A revisão manual individual chegou a 1.031/1.031 habilidades (100%), abrangendo as 229 variantes catalogadas. Destas, 228 possuem habilidades e todas estão completas; Roshi consta no catálogo sem habilidades associadas. Foram interpretados 1.733 efeitos e condições, todos com revisão manual e evidência vinculada à descrição original. Não restam habilidades nem efeitos/condições candidatos pendentes. A validação final confirmou correspondência dos 1.031 registros com as habilidades, ausência de IDs duplicados, variantes corretas e evidências literais; zero erros.


### Estado da revisão integral — 03/12/2026

- Habilidades revisadas manualmente: **1.031/1.031 (100%)**.
- Variantes cadastradas: **229**; 228 possuem habilidades e estão revisadas por completo. Roshi permanece no catálogo sem habilidades associadas.
- Efeitos e condições: **1.733/1.733 revisados manualmente**, com evidências literais.
- Candidatos pendentes de revisão: **0**.
- Validação estrutural: **0 erros**.

A revisão individual das habilidades está concluída. A etapa seguinte é ampliar o motor geral de relações entre habilidades, consolidar pares e avaliar trios sem confundir compatibilidade textual com eficácia competitiva.


### Expansão do motor de sinergias — 03/12/2026

O banco possui quatro regras curadas e três exemplos manuais, com seis famílias de interação e oito tipos de provedor suportados pelo motor. Foi adicionada uma regra semântica de alta confiança entre Demonic Illusion: Tree Binding Death (Yuhi Kurenai) e Tsukuyomi (Uchiha Itachi): após o counter bem-sucedido, o alvo recebe o dobro de dano de habilidades Mental por 2 turnos; Tsukuyomi é Mental e causa dano. A regra exige o mesmo alvo e a janela de 2 turnos, e restringe o provedor à habilidade exata de Kurenai.

Também foram normalizados 590 escopos de destinatário anteriormente genéricos, com 86 efeitos mantendo múltiplos destinatários em `recipient_options`; não restam alvos genéricos. Os tipos de efeito compostos continuam preservados quando descrevem vários resultados da mesma habilidade, para não perder condições e ressalvas. O motor de candidatos agora cobre preparação por stun, abertura de defesa, amplificação de dano recebido, marca, suporte de recurso, proteção de aliado, contrajogo reativo e suporte de recarga. Todas as relações automáticas continuam rotuladas como candidatas.


### Análise de pares no Montador — 03/12/2026

O Montador agora avalia separadamente as três duplas de uma equipe antes da leitura global do trio. Para cada par, mostra regras revisadas aplicáveis, relações candidatas, funções identificadas e menções nominais entre habilidades dos dois kits. Menções nominais são apenas pistas para conferência, não são tratadas automaticamente como sinergias. A análise global do trio continua exibindo evidências, limitações, sequências internas e cobertura funcional.


A análise de pares também identifica possíveis interferências explicitamente nomeadas entre kits e pressão de custo sobre aliados quando a própria descrição aplica o aumento de custo a aliados. A checagem é conservadora: não confunde um efeito composto que aumenta custo do inimigo e concede defesa ao aliado com um aumento de custo no aliado. O validador de interpretações agora exige alvo não vazio e rejeita rótulos genéricos; destinatários múltiplos precisam estar preservados em `recipient_options`.


A leitura do trio também ganhou uma síntese que agrega regras revisadas, provedores compatíveis, relações candidatas, cobertura funcional, lacunas, pressão de custo sobre aliados e possíveis interferências nominais. A síntese é explicativa, não uma pontuação de força ou previsão de vitória.


### Recomendador com coleção — avanço de M4

O recomendador gera composições somente com personagens marcados como desbloqueados na coleção local. A ordenação é lexicográfica, sem pesos ocultos: regras semânticas revisadas, relações candidatas, sequências internas, cobertura e profundidade de funções. Os cartões agora mostram funções cobertas e lacunas, sinais de interação e riscos a conferir (pressão de custo sobre aliado e possíveis interferências explícitas). Ao carregar a composição no Montador, a análise detalhada explica evidências e limitações. Ainda falta validar a diversidade das três sugestões em coleções de tamanhos diferentes e testar composições em partidas controladas.


### Preparação do simulador — M5

Foi feita uma auditoria de prontidão antes de implementar combate. Custos de chakra e classes das habilidades estão presentes em 1.031/1.031 registros; cooldown em 1.024/1.031 (sete ausentes). A camada semântica tem 1.728 efeitos e cinco condições revisados, mas só 472 efeitos têm duração estruturada, 347 gatilho, 600 valor e 119 recurso. Nenhum efeito tem classes afetadas estruturadas; essa restrição ainda precisa ser extraída do texto. O simulador não deve tratar campos ausentes como zero ou efeito instantâneo. Ver docs/simulador-prontidao.md.
