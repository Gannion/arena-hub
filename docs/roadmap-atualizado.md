# Arena Hub — Roadmap atualizado

**Atualizado em:** 10/12/2026 (auditoria de cooldowns ativos e limites semânticos)  
**Objetivo do MVP:** apoiar a composição de equipes de três ninjas no Naruto Arena Classic com dados rastreáveis, coleção local e análise tática explicável. O MVP permanece gratuito e sem backend obrigatório.

## Princípios de desenvolvimento

1. O elenco inteiro importa: nenhuma regra deve ser construída apenas em torno de dois personagens de exemplo.
2. Normal e (S) são variantes distintas; toda análise usa o ID exato da variante.
3. Só recomendar personagens marcados como desbloqueados na coleção local.
4. Toda relação deve mostrar as habilidades, descrições, evidência literal, alvo, destinatário, duração, gatilho, classe, recurso e limitações relevantes.
5. Distinguir regra revisada, candidato heurístico e eficácia competitiva. Não transformar compatibilidade em promessa de vitória.
6. Revisão semântica em lotes por família de interação, com validação automatizada dos dados.
7. O simulador só começa quando as regras necessárias para resolver as mecânicas estiverem suficientemente verificadas.

## Estado do projeto

| Etapa | Estado | Observação |
|---|---|---|
| Estruturação e validação dos dados | Avançada | 228 variantes canônicas, 1.031 habilidades e 239 missões |
| Enciclopédia, missões e coleção | Implementadas | Busca, fichas, missões e persistência local com backup |
| Montador de equipes | Implementado | Somente desbloqueados; pares alternativos, regras revisadas, candidatos e conflitos separados |
| Interpretação semântica | Concluída na base canônica | 1.031/1.031 habilidades; 1.731 efeitos e 5 condições revisados |
| Grafo de relações | Em auditoria | 14 regras curadas e 1.397 candidatos com evidência do consumidor e provedor |
| Índices táticos | Em expansão | 13 provedores de limpeza e 28 de disrupção; exigem validação por alvo e timing |
| Recomendador | Em validação competitiva | Busca ambos os papéis do ninja âncora e compara múltiplos pares; qualidade competitiva ainda depende de partidas reais |
| Simulador | MVP experimental implementado | Manual jogador vs. IA e lotes IA vs. IA; 89/1.031 habilidades elegíveis |
| Validação em partidas reais | Pendente | 28 cenários P0/P1/P2 ainda sem evidência de execução |
| Major Update 2.1.4 | Em revisão | 8 variantes e 40 habilidades em staging; não entram na base canônica até revisão manual |

## Próximos marcos

### M1 — Cobertura semântica do elenco <badge>Concluído em 03/12/2026</badge>
- Executar `scripts/relatorio-revisao-semantica.mjs` para produzir o mapa de revisão de todas as variantes.
- Revisar habilidades em lotes, não por personagem favorito: primeiro efeitos de controle/atordoamento, condições de dano e pré-requisitos; depois economia de chakra/custos; em seguida proteção, cura, counters, efeitos reativos, dano contínuo e área.
- Para cada efeito, confirmar destinatário, alvo, classe, gatilho, duração, custo, cooldown, condição e limitações.
- Manter a evidência como substring literal da descrição oficial.
- Critério de aceite atingido para revisão individual: 1.031/1.031 habilidades e 1.733/1.733 efeitos/condições revisados, evidência literal validada e zero candidatos pendentes. A normalização de destinatários foi concluída para 590 efeitos; 86 preservam múltiplos destinatários. A decomposição de tipos compostos em componentes atômicos permanece como auditoria técnica do M2.

### M2 — Motor geral de relações entre habilidades
- Motor expandido para seis famílias: preparação/aproveitamento, suporte de recurso, suporte reativo, janela de proteção, controle/contrajogo e sequência interna de kit.
- O matcher suporta oito tipos de provedor: stun inimigo, recurso/custo para aliado, ruptura de defesa inimiga, amplificação de dano recebido, marca inimiga, proteção/cura de aliado, counter/reflexão reativa e suporte de cooldown para aliado.
- 14 regras curadas, incluindo 11 regras de sustentação de recurso/chakra. A auditoria dos 55 candidatos de recurso identificou 10 habilidades consumidoras reais × 5 provedores; Bubble Prision foi excluída porque a penalidade pertence a Soap Bubble.
- 590 alvos genéricos normalizados a partir de evidência literal e review_notes; 86 efeitos preservam escopos mistos em `recipient_options`.
- Auditoria complementar registrada em `docs/auditoria-sinergias-2026-12-03.md`: confirmou 1.031/1.031 habilidades, 1.733/1.733 efeitos/condições revisados, 1.634 sinais heurísticos, quatro regras curadas e seis famílias. A distribuição dos efeitos mostra que proteção, substituição de habilidade, dano reativo, supressão e encerramento também exigem cobertura além de stun/chakra.
- Próxima tarefa: auditar escopos contextuais e tipos compostos; construir matriz global consumidor/provedor; registrar falsos positivos e descartes por alvo, destinatário, classe, recurso, gatilho e duração; testar conflitos de pares. Não promover candidatos automaticamente.
- Critério de aceite: cada relação exibida tem caminho de evidência e ressalvas; candidatos não entram como relações confirmadas.

### M3 — Avaliação explicável de pares e trios
- Implementado no Montador: avaliação separada das três duplas antes da leitura global do trio, com regras revisadas, relações candidatas, funções e menções nominais entre kits.
- Apresentar cobertura funcional sem transformar cobertura em pontuação de força.
- Próxima tarefa: detectar conflitos explícitos, concorrência de recurso e incompatibilidades de alvo/tempo; validar pares em partidas controladas antes de consolidar trios.
- Incluir custo, ordem de uso, condição, duração, cooldown, dependência de alvo, vulnerabilidades e contrajogo.
- Critério de aceite: análise de um trio explica interações positivas, conflitos, lacunas e dependências sem inferir vitória.

### M4 — Recomendador com coleção (implementação em validação)
- Implementado: gerar opções somente a partir da coleção local de personagens desbloqueados.
- Implementado: ordenação lexicográfica por regras revisadas, relações candidatas, sequências internas, cobertura e profundidade de funções; sem pesos arbitrários ocultos.
- Implementado: cartões exibem funções cobertas, lacunas, contagem de relações e riscos de pressão de custo/interferência. Ao enviar uma composição ao Montador, a análise detalhada apresenta evidências e limitações.
- Pendente: testar se o algoritmo entrega três composições distintas em coleções de diferentes tamanhos e verificar a qualidade dos resultados em partidas controladas.
- Critério de aceite: pelo menos três composições distintas quando houver opções suficientes, com justificativas e limitações.

### M5 — Simulador (primeira etapa implementada)
- Implementado motor determinístico para habilidades totalmente cobertas: custos específicos/aleatórios, geração de chakra, uma habilidade por ninja, cooldown, fila manual, dano direto/perfurante/Affliction, cura, stun com escopo explícito, invulnerabilidade, redução de dano, defesa destrutível, chakra e redução de cooldown.
- Implementados os modos Manual (jogador vs. IA) e Automático (IA vs. IA), com lotes de 10 a 1.000 partidas e estatísticas agregadas.
- Cobertura medida: 89/1.031 habilidades. Habilidades compostas ou com mecânicas fora do motor ficam indisponíveis, não parcialmente simuladas.
- Próxima etapa: adicionar uma família por vez — dano persistente, condições, custos variáveis, counters/reflexão, cancelamento, substituição, supressão e sequências — sempre com testes de regressão e evidência de regra.
- Auditoria de cooldown (10/12/2026): aumento de cooldown não pode ser tratado como simples soma em `cooldownReady`. A base distingue aumento do cooldown base de habilidades próprias (Neji), penalidade aplicada a habilidades que o inimigo ainda vai usar (Darui, Zabuza, Ameyuri, Kidoumaru, Kisame, Kinkaku), aumento condicional após counter/uso/morte (Izanami, Spider Web, Sasuke) e alterações de cooldown ativo/nomeado. Nenhum desses grupos deve ser convertido em aumento pontual genérico.
- [x] Implementado o caso explícito de Izanami (Edo Tensei Itachi S): marca/counter permanente da próxima habilidade do alvo; após sucesso, soma exatamente +3 ao cooldown atual da habilidade interceptada e encerra a reação. A duração permanente é derivada da evidência literal da marca permanente.
- [x] O limite de um uso de Izanami também é aplicado pelo motor: a habilidade é bloqueada na execução e removida da lista de habilidades disponíveis após o primeiro uso.
- [x] Teste de regressão cobre elegibilidade, armamento, counter, aumento exato do cooldown, encerramento, indisponibilidade da habilidade counterada em turno posterior e bloqueio da segunda utilização de Izanami.
- Permanecem fora do motor: aumentos do cooldown base (Neji), penalidades a habilidades futuras (Darui, Zabuza, Ameyuri, Kidoumaru, Kisame, Kinkaku), custo/penalidade condicional de Spider Web e aumentos/reset disparados por morte, sequência ou outros eventos sem vínculo reproduzido. Testes negativos continuam impedindo a aceitação genérica desses alvos.
- Os 28 cenários do plano de partidas reais continuam pendentes. A simulação não substitui evidência de partida quando a mecânica/ordem ainda não está reproduzida.
- Critério de aceite: resultados reproduzíveis, limites exibidos e separados de partidas reais; nenhuma mecânica desconhecida é presumida.

### M6 — Balanceamento e manutenção
- Comparar snapshots oficiais, identificar mudanças e revalidar interpretações afetadas.
- Preservar histórico e data da fonte; não confundir data de consulta com data de publicação.
- Critério de aceite: atualização rastreável e lista de habilidades/relações potencialmente impactadas por patch.

## Auditoria atual da camada semântica

- 229 variantes de personagem.
- 1.031 habilidades oficiais cadastradas.
- 1.031 registros estruturais de interpretação, todos revisados manualmente (100%).
- 1.733 efeitos e condições estruturados; 1.733 revisados manualmente e zero candidatos pendentes.
- 590 escopos de destinatário normalizados; 86 efeitos têm `recipient_options` com mais de um destinatário; zero alvos genéricos restantes.
- Quatro regras curadas, três exemplos manuais, seis famílias de interação e oito tipos de provedor.
- 229 variantes catalogadas; 228 possuem habilidades e estão completas. Roshi está cadastrado sem habilidades associadas.
- 1.634 sinais heurísticos candidatos em 11 categorias.
- 331 referências explícitas entre habilidades em 133 variantes, agora detectadas pelo parser corrigido; ainda precisam de interpretação da ordem e condição.
- O relatório por variante é gerado sob demanda pelo script de revisão semântica.

**Conclusão de status:** a revisão semântica individual está concluída. A auditoria complementar de 03/12/2026 está registrada em `docs/auditoria-sinergias-2026-12-03.md`. Isso não valida eficácia competitiva nem significa que todos os alvos compostos já estejam normalizados em efeitos atômicos. A prioridade agora é ampliar o motor de relações entre habilidades, auditar a estrutura de efeitos compostos e avaliar pares antes de trios.


A rodada adicional também revisou condições de Finishing Raikiri (Kakashi S), custos próprios crescentes/temporários de Akimichi Pills, High Speed Assault, Golem, Lightning Release e o custo condicional de Clones Assault. O objetivo foi corrigir destinatários e condições, não simplesmente aumentar o contador de revisões.


A revisão também corrigiu destinatários de efeitos de custo: Hidden Mist Technique (Zabuza), Mind Shatter (Inoichi S) e Raiton Gian (Kakuzu S) afetam recursos do inimigo; não devem ser tratados como custos adicionais do próprio ninja. Foram ainda interpretados efeitos condicionais de Lava Wall, Animal Path Summoning e Human Bullet Tank.


### Lote de revisão — 03/12/2026 (kits completos)

Foram revisadas individualmente as 14 habilidades de Uzumaki Naruto (5), Haruno Sakura (4) e Uchiha Sasuke (5). A leitura registrou, entre outros pontos, a condição de Shadow Clones para Rasengan e seu bônus no combo de Naruto; os efeitos próprios de Inner Sakura sobre dano, cura e proteção; e a distinção entre Sharingan ativo em Sasuke para habilitar Chidori e Sharingan aplicado ao inimigo para conceder bônus de dano. O total acumulado passou a 65/1.031 habilidades revisadas, em 35/229 variantes. A camada continha 341 efeitos estruturados, dos quais 108 revisados manualmente e 233 pendentes.

Na rodada seguinte, foram revisadas integralmente as cinco habilidades de Rock Lee e as cinco habilidades de Uzumaki Kushina. A revisão registrou o escalonamento de Front Lotus por High Speed Taijutsu, os riscos e janela de Fifth Gate Opening/Final Lotus, a mecânica de morte vinculada de Life Link e a diferença entre remover habilidades defensivas e conceder invulnerabilidade ao alvo com Adamantine Sealing Chains. A cobertura chegou a 75/1.031 habilidades (7,27%), distribuídas por 37/229 variantes. São 371 efeitos estruturados, 140 revisados manualmente e 231 ainda candidatos.

Na rodada seguinte, foram revisados integralmente os kits de Umino Iruka, Mitarashi Anko e Demon Brothers. A análise documentou a proteção de aliado de Iruka que bloqueia dano sem presumir imunidade a efeitos, a armadilha melee reativa, a sinergia de Dual Pin com as demais habilidades de Anko e a janela de Chain Wrap que prepara Chain Shred. O acumulado chegou a 90/1.031 habilidades (8,73%), em 40/229 variantes; 12 variantes estão completas. A camada contém 474 efeitos, 250 revisados manualmente e 224 ainda candidatos.

As rodadas seguintes concluíram kits de Jiraiya, Cursed Seal Mizuki, Inuzuka Kiba (S), Cursed Seal Sasuke, Shukaku Gaara, Tenten (S), Nara Shikamaru (S), Maito Gai (S), Sarutobi Asuma (S), Rock Lee (S), Izumo and Kotetsu (S) e Inuzuka Tsume (S). A revisão capturou pré-requisitos explícitos de habilidade, gatilhos reativos, efeitos que dependem de sequências de duas ou três habilidades e limitações temporais. A cobertura atual é 153/1.031 (14,84%), em 52/229 variantes; 24 variantes completas. A camada tem 557 efeitos, 337 revisados e 220 candidatos.


### Lote de revisão — 03/12/2026 (continuação)

Foram concluídos os kits completos de Aburame Shino, Akatsuchi (S) e Akimichi Chouji. A revisão detalhou roubo de vida e remoção de chakra sem presumir transferência de recurso; a marca de Shino que melhora Chakra Leach e reage a novas habilidades ofensivas; defesa destrutível em área; os custos e bônus próprios de High Speed Assault, Golem e Golem Chakra Devour; a redução adicional de custo condicionada aos stacks ativos; e o escalonamento de Akimichi Pills até o limite de três usos, incluindo a condição de ativação do Butterfly Mode. A cobertura acumulada chegou a 444/1.031 habilidades (43,06%), distribuídas por 106/229 variantes, com 81 variantes completamente revisadas. A camada contém 1.227 efeitos/condições, dos quais 1.062 revisados manualmente e 165 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 2)

Foram concluídos os kits completos de Akimichi Chouji (S), Akimichi Chouza (S) e Animal Path Pein (S). A rodada registrou os dois modos de Spiked Meat Tank, counters condicionais de Expansion Smash, defesa e dano periódico de Jounin Meat Tank, condições de expansão de alcance do kit de Chouji, dano reativo de Cerberus Hydra e proteção de Invisible Chameleon. Drill Bird foi marcado com ressalva na duração do dano secundário, pois a descrição compacta não permite determinar com segurança se o dano se repete durante os dois turnos. A cobertura acumulada chegou a 444/1.031 habilidades (43,06%), distribuídas por 106/229 variantes, com 81 variantes completamente revisadas. A camada contém 1.256 efeitos/condições, dos quais 1.091 revisados manualmente e 165 ainda candidatos. A validação automatizada reproduzida sobre os dados não encontrou erros de vínculo ou evidência literal.


### Lote de revisão — 03/12/2026 (continuação 3)

Foram concluídos os kits de Ao (S), Atsui (S) e Baki. A revisão registrou a revelação de habilidades invisíveis e amplificação de dano Ranged de Stolen Byakugan; as restrições defensivas e reaplicações de Byakugan Seal/Sensing Barrier; o reset reativo de cooldowns de Atsui, as condições de dano affliction por limiar de vida e a restrição de alvo de Blazing Sword Slash; além dos golpes de execução de Baki e da proteção de Flak Jacket, que ignora efeitos nocivos exceto dano enquanto a defesa destrutível existir. A cobertura chegou a 444/1.031 habilidades (43,06%), em 106/229 variantes, com 81 variantes completas. A camada contém 1.282 efeitos/condições, dos quais 1.117 revisados manualmente e 165 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 4)

Foram concluídos os kits de Chiyo (S), Chojuro (S) e Cursed Seal Juugo (S). A rodada documentou os dois pulsos de dano aleatório e o bônus preparado de Sanbou Kyuukai; a anulação de habilidades por classe e o bônus de dano concedidos ao aliado por Ally Puppetry; a remoção de defesas, a sequência condicional Hiramekarei Hammer → Hiramekarei Strider e o aumento permanente de dano contra inimigos counterados; além de roubo de vida, melhoria condicional e custos específicos do estado melhorado no kit de Juugo. A cobertura chegou a 456/1.031 habilidades (44,23%), distribuídas por 108/229 variantes, com 85 variantes completas. A camada contém 1.310 efeitos/condições, dos quais 1.147 revisados manualmente e 163 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 5)

Foram concluídos os kits de Darui (S), Deidara (S) e Dodai (S). A revisão cobriu stun e dano perfurante em alvos distintos, marca reativa e bônus de dano entre habilidades de Darui; a preparação escalonada C2/C3/C4 de Deidara com variações de dano, duração, controle e proteção; e a defesa coletiva, marca, atordoamento condicional e proteção posterior de aliado no kit de Dodai. A cobertura chegou a 468/1.031 habilidades (45,39%), distribuídas por 111/229 variantes, com 88 variantes completas. A camada contém 1.341 efeitos/condições, dos quais 1.183 revisados manualmente e 158 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 6)

Foram concluídos os kits de Drunken Lee, Edo Tensei Ameyuri (S) e Edo Tensei Chiyo (S). A análise registrou ataque que escala permanentemente e cura por gatilho ofensivo, supressão de dano e counter invisível de Drunken Lee; sinergias internas de Ameyuri entre cooldown aumentado/paralisado e dano bônus; e controle condicional, dano aleatório e imunidade a habilidades ofensivas de Edo Tensei Chiyo. A cobertura chegou a 480/1.031 habilidades (46,56%), distribuídas por 114/229 variantes, com 91 variantes completas. A camada contém 1.352 efeitos/condições, dos quais 1.195 revisados manualmente e 157 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 7)

Foram concluídos os kits de Edo Tensei Chukichi (S), Edo Tensei Deidara (S) e Edo Tensei Fuu (S). Foram documentados os efeitos persistentes e aleatórios de Frozen Veil, a interação de Chakra Tracing com Soundless Execution, a preparação mútua das bombas de Deidara e a escala de Katsu, além da marca/armadilha invisível; no kit de Fuu, foram interpretados o dano escalonado, bloqueio de defesas e cópia contextual da última habilidade. A cobertura chegou a 492/1.031 habilidades (47,72%), distribuídas por 117/229 variantes, com 94 variantes completas. A camada contém 1.362 efeitos/condições, dos quais 1.207 revisados manualmente e 155 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 8)

Foram concluídos os kits de Edo Tensei Ginkaku (S), Edo Tensei Haku (S) e Edo Tensei Jinin (S). A revisão registrou extensão de atordoamento e contra-ataque de habilidade aleatória de Ginkaku; reflexão condicional/roubo de chakra e preparação de defesa, dano e recurso de Haku; e sinergia de duas marcas no kit de Jinin com efeitos condicionais específicos em Axe & Hammer Smash. A cobertura chegou a 504/1.031 habilidades (48,88%), distribuídas por 120/229 variantes, com 97 variantes completas. A camada contém 1.369 efeitos/condições, dos quais 1.219 revisados manualmente e 150 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 9)

Foram concluídos os kits de Edo Tensei Jinpachi (S), Edo Tensei Kinkaku (S) e Edo Tensei Mangetsu (S). A análise registrou as preparações distintas de Jinpachi para dano perfurante ou affliction permanente, com retaliação se a defesa for destruída; o dano affliction persistente e o counter condicional invisível de Kinkaku; e a regeneração acumulável, além dos sete efeitos aleatórios de espada que modificam Hydrification Technique de Mangetsu. A cobertura chegou a 516/1.031 habilidades (50,05%), distribuídas por 123/229 variantes, com 100 variantes completas. A camada contém 1.377 efeitos/condições, dos quais 1.231 revisados manualmente e 146 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 10)

Foram concluídos os kits de Edo Tensei Muu (S), Edo Tensei Nagato (S) e Edo Tensei Pakura (S). A análise registrou a proteção reativa e vulnerabilidade permanente gerada por Fission, os efeitos de Chameleon Covering sobre Atomic Detachment; o aprimoramento de Human Path e Preta Path por Animal Path; e as sinergias de Scorch Release, Searing Combat e Steaming Murder com dano affliction, bloqueio de cura, stun e amplificações condicionais. A cobertura chegou a 528/1.031 habilidades (51,21%), distribuídas por 126/229 variantes, com 103 variantes completas. A camada contém 1.382 efeitos/condições, dos quais 1.243 revisados manualmente e 139 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 11)

Foram concluídos os kits de Edo Tensei Rasa (S), Edo Tensei Roshi (S) e Edo Tensei Sakon (S). Foram documentados a sinergia Magnet Release → Gold Dust Waterfall e a proteção coletiva de Gold Dust Shield; a escalada de dano da passiva Fiery Body por stacks e gatilhos de uso de habilidades, com ativação automática via Magma Field; e a preparação cruzada de Enhanced Gatling Punch/Parasite Demon e a defesa escalável de Triple Rashoman com custo de cooldown. A cobertura chegou a 541/1.031 habilidades (52,47%), distribuídas por 129/229 variantes, com 106 variantes completas. A camada contém 1.391 efeitos/condições, dos quais 1.256 revisados manualmente e 135 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 12)

Foram concluídos os kits de Edo Tensei Sasori (S), Edo Tensei Tayuya (S) e Edo Tensei Yagura (S). A revisão cobriu a defesa/reflexão de Sasori, o ciclo de dano affliction, roubo de vida e upgrade de Doki Ghost de Tayuya, e o mecanismo de armazenamento de habilidades, recast e proteção reativa de Yagura. A cobertura chegou a 554/1.031 habilidades (53,73%), distribuídas por 132/229 variantes, com 109 variantes completas. A camada contém 1.402 efeitos/condições, dos quais 1.269 revisados manualmente e 133 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 13)

Foram concluídos os kits de Edo Tensei Yugito (S), Edo Tensei Zabuza (S) e Female Animal Path Pein (S). A revisão cobriu o acúmulo de dano e penalidade por inatividade de Yugito, o aumento permanente de dano contra alvos afetados por Demon Shroud de Zabuza e a seleção/invocação de animais da Female Animal Path, incluindo custos por invocação e efeitos individuais de cada animal. A cobertura chegou a 567/1.031 habilidades (55,00%), distribuídas por 134/229 variantes, com 112 variantes completas. A camada contém 1.410 efeitos/condições, dos quais 1.281 revisados manualmente e 129 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 14)

Foram concluídos os kits de Fukasaku and Shima (S), Gaara of the Desert e Gaara Rehabilitated. A análise registrou a sinergia de custo entre Frog Song e Toad Confrontation Singing; os stacks de Desert Coffin e o finalizador Desert Graveyard; os gatilhos de classe de Third Eye; e o efeito de Quicksand Waterfall no custo de Desert Imperial Funeral, além das camadas de defesa coletiva. A cobertura chegou a 578/1.031 habilidades (56,06%), distribuídas por 136/229 variantes, com 115 variantes completas. A camada contém 1.418 efeitos/condições, dos quais 1.292 revisados manualmente e 126 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 15)

Foram concluídos os kits de Gekko Hayate, Hachibi Bee (S) e Haku. A análise registrou o aumento permanente de dano de Dance of the Crescent Moon por duas fontes distintas, os patamares de Hachibi Stacks que modificam defesa/cura/dano/controle e os efeitos de preparação de Demonic Ice Mirrors para as duas habilidades nomeadas de Haku. A cobertura chegou a 590/1.031 habilidades (57,23%), distribuídas por 139/229 variantes, com 118 variantes completas. A camada contém 1.427 efeitos/condições, dos quais 1.304 revisados manualmente e 123 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 16)

Foram concluídos os kits de Hanzo of the Salamander (S), Haruno Sakura (S) e Hatake Kakashi. A análise registrou a transferência de parte do dano recebido por Hanzo, a divisão de dano com Ibuse e o dano affliction periódico/finalizador; a geração e consumo de stacks de Blossom's Fury por Sakura; e o sistema de cópia de jutsus de Kakashi, com custo convertido para chakra aleatório. A cobertura chegou a 603/1.031 habilidades (58,49%), distribuídas por 142/229 variantes, com 121 variantes completas. A camada contém 1.439 efeitos/condições, dos quais 1.317 revisados manualmente e 122 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 17)

Foram concluídos os kits de Hatake Kakashi (S), Hebi Sasuke (S) e Hidan (S). A análise registrou a preparação e finalização de Kakashi, incluindo a modalidade ofensiva/defensiva de Kamui; o bônus de dano global e execução por limiar de Kirin de Hebi Sasuke; e a sequência de marca, reflexão e finalizador de Hidan. A cobertura chegou a 615/1.031 habilidades (59,65%), distribuídas por 144/229 variantes, com 124 variantes completas. A camada contém 1.447 efeitos/condições, dos quais 1.327 revisados manualmente e 120 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 18)

Foram concluídos os kits de Hoshigaki Kisame, Hoshigaki Kisame (S) e Hozuki Suigetsu (S). Foram documentados os atordoamentos por classe e drenagem de chakra de Kisame; a mecânica persistente de Hungry Sharks, o alvo reativo e a amplificação por Shark Bomb; e os stacks de defesa, dano e geração de chakra do kit de Suigetsu. A cobertura chegou a 627/1.031 habilidades (60,81%), distribuídas por 147/229 variantes, com 127 variantes completas. A camada contém 1.453 efeitos/condições, dos quais 1.339 revisados manualmente e 114 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 19)

Foram concluídos os kits de Hyuuga Hanabi, Hyuuga Hiashi (S) e Hyuuga Hinata. A revisão registrou os danos em duas etapas e gatilhos por classe de Hanabi, a reflexão e dano em múltiplos alvos de Hiashi e as sinergias de Byakugan com Gentle Fist e 64 Palms Protection de Hinata. A cobertura chegou a 639/1.031 habilidades (61,98%), distribuídas por 150/229 variantes, com 130 variantes completas. A camada contém 1.463 efeitos/condições, dos quais 1.351 revisados manualmente e 112 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 20)

Foram concluídos os kits de Hyuuga Hinata (S), Hyuuga Neji e Hyuuga Neji (S). Foram registradas as preparações cruzadas de Pressure Point Closure, as alterações de custo de Eight Trigram Sixty-Four Palms e os efeitos de Mountain Crusher Palm sobre defesa, chakra e dano de Sky Palm. A cobertura chegou a 651/1.031 habilidades (63,14%), distribuídas por 153/229 variantes, com 133 variantes completas. A camada contém 1.468 efeitos/condições, dos quais 1.363 revisados manualmente e 105 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 21)

Foram concluídos os kits de Inuzuka Kiba, Itachi Body Double (S) e Ittan (S). Foram registrados os bônus de Garouga e a marca ofensiva de Kiba; a distinção entre counter por Finger Genjutsu e reflexão de Genjutsu Reversal; e os efeitos globais de amplificação/redução de dano, além da proteção por classe de Ittan. A cobertura chegou a 660/1.031 habilidades (64,02%), distribuídas por 154/229 variantes, com 136 variantes completas. A camada contém 1.478 efeitos/condições, dos quais 1.373 revisados manualmente e 105 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 22)

Foram concluídos os kits de Jiroubou, Juugo (S) e Kakuzu (S). A revisão registrou a alternância de bônus entre as duas habilidades de Jiroubou; a redução de dano, dano recorrente aleatório e penalidade de cooldown de Juugo; e as substituições de habilidades de Kakuzu com dano em área, além da execução por limiar de Heart Steal. A cobertura chegou a 673/1.031 habilidades (65,28%), distribuídas por 156/229 variantes, com 139 variantes completas. A camada contém 1.488 efeitos/condições, dos quais 1.386 revisados manualmente e 102 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 23)

Foram concluídos os kits de Kankuro, Karatachi Yagura e Karin (S). A revisão cobriu os aprimoramentos temporários de Puppet Preparation; a relação entre Bloodshed, Isobu Transformation e o escalonamento de cura/dano de Tailed Beast Bomb; e a previsão reativa de Karin com consequências diferentes para ações ofensivas/defensivas, além da transferência de chakra com quantidade não especificada. A cobertura chegou a 685/1.031 habilidades (66,44%), distribuídas por 159/229 variantes, com 142 variantes completas. A camada contém 1.498 efeitos/condições, dos quais 1.398 revisados manualmente e 100 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 24)

Foram concluídos os kits de Kazekage Gaara (S), Kidoumaru e Kimimaro. A análise registrou as melhorias permanentes de Desert Missile/Desert Prison por Sand Summoning; a invocação Kyodaigumo com dano global, cooldown e defesa crescente; e os ataques de Kimimaro que não podem ser counterados/refletidos, mas causam dano affliction ao próprio usuário. A cobertura chegou a 697/1.031 habilidades (67,60%), distribuídas por 162/229 variantes, com 145 variantes completas. A camada contém 1.508 efeitos/condições, dos quais 1.410 revisados manualmente e 98 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 25)

Foram concluídos os kits de Kinuta Dosu, Kisame Body Double (S) e Kitsuchi (S). A análise registrou a preparação cruzada e amplificação de dano do kit de Dosu; as condições de custo de Five Man-Eating Sharks/Water Prison durante Explosive Water Shock Wave e a proteção contra roubo de chakra da equipe; e a anulação de efeitos não-danosos e proteção coletiva de Kitsuchi. A cobertura chegou a 708/1.031 habilidades (68,67%), distribuídas por 164/229 variantes, com 148 variantes completas. A camada contém 1.516 efeitos/condições, dos quais 1.421 revisados manualmente e 95 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 26)

Foram concluídos os kits de Konan (S), Kurotsuchi (S) e Kyuubi Naruto. A revisão cobriu a sinergia stun → dano/execução de Sword of Paper, o controle e restrição de respostas de Origami Blanket; os bônus entre Lava Quicklime e Water Trumpet; e os modos incompatíveis Kyuubi Rage/Chakra que alteram o Rasengan. A cobertura chegou a 719/1.031 habilidades (69,74%), distribuídas por 166/229 variantes, com 151 variantes completas. A camada contém 1.523 efeitos/condições, dos quais 1.432 revisados manualmente e 91 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 27)

Foram concluídos os kits de Maito Gai, Maki (S) e Mangekyou Sasuke (S). Foram documentados o custo de vida de Sixth Gate Opening e o ataque aprimorado de Gai; as duas condições de bônus de Cloth Binding; e os efeitos persistentes/individuais de Amaterasu Wave e a punição de Enton Amaterasu. A cobertura chegou a 731/1.031 habilidades (70,90%), distribuídas por 169/229 variantes, com 154 variantes completas. A camada contém 1.533 efeitos/condições, dos quais 1.444 revisados manualmente e 89 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 28)

Foram concluídos os kits de Mizukage (S), Momochi Zabuza e Morino Ibiki (S). A revisão cobriu a cadeia de aprimoramento de Prison Lava Wall, o aumento de custo/defesa e ataque aprimorado de Hidden Mist Technique e os gatilhos opostos de Iron Maiden/Torture Chamber de Ibiki, além do dano affliction permanente e execução de Payback. A cobertura chegou a 741/1.031 habilidades (71,87%), distribuídas por 170/229 variantes, com 157 variantes completas. A camada contém 1.538 efeitos/condições, dos quais 1.451 revisados manualmente e 87 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 29)

Foram concluídos os kits de Nagato (S), Namikaze Minato e Nara Shikamaru. A análise documentou o bônus condicional de Etheral Dragon e o custo de vida por aliado revivido; os dois modos de Flying Thunder God, a marca individual e a exceção das marcas aplicadas em área por Space-Time Kunai Scatter; e os upgrades de duração de Shadow-Neck Bind/Shadow Imitation por Meditate. A cobertura chegou a 750/1.031 habilidades (72,74%), distribuídas por 171/229 variantes, com 160 variantes completas. A camada contém 1.547 efeitos/condições, dos quais 1.460 revisados manualmente e 87 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 30)

Foram concluídos os kits de Naraka Path Pein (S), Nidaime Hokage e Nii Yugito (S). A análise registrou a condição de Outer Path para Judgement e a ressurreição/remoção de affliction de Rejuvenation; a sinergia Water Collision Destruction → Water Assault; e o mecanismo reativo de Nibi Transformation com bônus de dano e modo alternativo de cura/mitigação. A cobertura chegou a 762/1.031 habilidades (73,91%), distribuídas por 174/229 variantes, com 163 variantes completas. A camada contém 1.557 efeitos/condições, dos quais 1.472 revisados manualmente e 85 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 31)

Foram concluídos os kits de Nohara Rin, Oboro e Omoi (S). A revisão registrou a punição condicional de Pit Trap e o suporte de cura/remoção de habilidades affliction de Rin; a janela de melhorias ofensivas e defensivas de Haze Clones; e as travas defensivas, remoção de habilidades ofensivas aliadas e counter invisível de Omoi, preservando a ambiguidade do texto de remoção. A cobertura chegou a 774/1.031 habilidades (75,07%), distribuídas por 177/229 variantes, com 166 variantes completas. A camada contém 1.567 efeitos/condições, dos quais 1.484 revisados manualmente e 83 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 32)

Foram concluídos os kits de Orochimaru, Preta Path Pein (S) e Raikage (S). A revisão cobriu a transformação do kit de Orochimaru após a invocação de Manda, o efeito de negação de dano/roubo reativo de chakra de Rinnegan Absorption e a escalada cumulativa de Lightning Release, com aumento simultâneo de custo, dano e redução de dano. A cobertura chegou a 785/1.031 habilidades (76,14%), distribuídas por 178/229 variantes, com 169 variantes completas. A camada contém 1.569 efeitos/condições, dos quais 1.493 revisados manualmente e 76 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 33)

Foram concluídos os kits de Sai (S), Sakon e Samehada Fusion Kisame (S). A análise registrou os três gatilhos independentes de Adaptive Painting; o vínculo persistente de Parasite Demon Technique e a decisão de encerrar o efeito com Rest; e o aumento/redução global de custos de habilidades ofensivas por Water Prison Shark Dance, com exceção do próprio Kisame. A cobertura chegou a 796/1.031 habilidades (77,21%), distribuídas por 180/229 variantes, com 172 variantes completas. A camada contém 1.575 efeitos/condições, dos quais 1.504 revisados manualmente e 71 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 34)

Foram concluídos os kits de Sandaime Hokage, Sarutobi Asuma e Sarutobi Konohamaru (S). A análise registrou o alto risco e o dano recorrente de Dead Demon Consuming Seal, a progressão de dano/mitigação de Flying Swallow e as condições específicas por turno de Finishing Blow; também foi documentada a sinergia Ash Pile Diversion → Unexpected Rasengan que substitui a marca atrasada por dano imediato. A cobertura chegou a 807/1.031 habilidades (78,27%), distribuídas por 182/229 variantes, com 175 variantes completas. A camada contém 1.585 efeitos/condições, dos quais 1.516 revisados manualmente e 69 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 35)

Foram concluídos os kits de Senju Hashirama, Sennin Jiraiya (S) e Sennin Kabuto (S). A análise registrou os modos anti-Chakra/anti-Physical de Hashirama e os aprimoramentos de True Thousand Hands; os custos distintos de Chou Oodama Rasengan de Jiraiya; e o acesso aleatório a habilidades dos Sound Four, cancelamento de habilidades atrasadas, equalização de vida e mudanças temporárias de kit de Kabuto. A cobertura chegou a 821/1.031 habilidades (79,63%), distribuídas por 185/229 variantes, com 178 variantes completas. A camada contém 1.595 efeitos/condições, dos quais 1.530 revisados manualmente e 65 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 36)

Foram concluídos os kits de Shee (S), Shigure e Shinobi Alliance Bee (S). A análise registrou a resposta defensiva condicional de Sensor Awareness; a progressão de pré-requisitos e efeitos entre Umbrella Toss, Sprinkling Needles e Needle Barrage; e a sequência de marcação/drenagem/finalização de Bee, com gatilho de término de Hachibi Chakra Cloak. A cobertura chegou a 834/1.031 habilidades (80,89%), distribuídas por 188/229 variantes, com 181 variantes completas. A camada contém 1.606 efeitos/condições, dos quais 1.543 revisados manualmente e 63 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 37)

Foram concluídos os kits de Shinobi Alliance Chouji (S), Shinobi Alliance Gaara (S) e Shinobi Alliance Ino (S). A análise registrou as penalidades e descontos de custo do kit de Chouji; as duas posturas incompatíveis de Gaara com efeitos e encerramento mútuos; e a cópia condicional de habilidade por Ino, a redução de defesa inimiga e as exceções expressas de Mind Clone Switch. A cobertura chegou a 846/1.031 habilidades (82,06%), distribuídas por 190/229 variantes, com 184 variantes completas. A camada contém 1.614 efeitos/condições, dos quais 1.554 revisados manualmente e 60 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 38)

Foram concluídos os kits de Shinobi Alliance Kakashi (S), Shinobi Alliance Kankuro (S) e Shinobi Alliance Lee (S). A análise documentou a sequência de dano/roubo e execução de Kakashi, a relação dinâmica entre redução de dano e efeitos de Puppet Manipulation de Kankuro e as condições de escalonamento de Lee por baixas aliadas e vida perdida. A cobertura chegou a 858/1.031 habilidades (83,22%), distribuídas por 193/229 variantes, com 187 variantes completas. A camada contém 1.623 efeitos/condições, dos quais 1.566 revisados manualmente e 57 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 39)

Foram concluídos os kits de Shinobi Alliance Mei (S), Shinobi Alliance Sai (S) e Shinobi Alliance Sakura (S). A análise documentou os stacks de redução de dano e reaplicação de Acid Mud; os efeitos persistentes de Tiger Vision Staring Bullet/Kamikaze Birds com gatilhos de término; e os três selos de Sakura, incluindo consumo de stacks e as alterações condicionais de cura, dano e cooldown. A cobertura chegou a 870/1.031 habilidades (84,38%), distribuídas por 196/229 variantes, com 190 variantes completas. A camada contém 1.631 efeitos/condições, dos quais 1.578 revisados manualmente e 53 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 40)

Foram concluídos os kits de Shinobi Alliance Shino (S), Shinobi Alliance Temari (S) e Shinobi Alliance Tenten (S). A revisão registrou a cura condicional do alvo em Insect Coffin e o cuidado tático de não atacá-lo durante a marca; a redução de custos e dano permanente contra inimigos que agem em Temari; e os efeitos alternativos de Bashousen Strike conforme a preparação de Coil of Fire ou Coil of Wind. A cobertura chegou a 882/1.031 habilidades (85,55%), distribuídas por 199/229 variantes, com 193 variantes completas. A camada contém 1.640 efeitos/condições, dos quais 1.590 revisados manualmente e 50 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 41)

Foram concluídos os kits de Shinobi Alliance Tsunade (S), Shinobi War Tobi (S) e Shiore Orochimaru. A análise registrou os estados de fortalecimento de Tsunade e a exceção de Tsunade Protection; a geração/armazenamento de chakra e o vínculo de invulnerabilidade de Tobi; e as marcas persistentes de dano affliction, custo e roubo de vida de Shiore. A cobertura chegou a 894/1.031 habilidades (86,71%), distribuídas por 202/229 variantes, com 196 variantes completas. A camada contém 1.646 efeitos/condições, dos quais 1.602 revisados manualmente e 44 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 42)

Foram concluídos os kits de Shizune, Shodai Hokage e Susanoo Itachi (S). A análise documentou a vulnerabilidade condicional de Poison Mist; a sinergia de Birth of the Trees com as duas habilidades de madeira; e a transformação de Susanoo, sua defesa destrutível acumulada e a distinção entre ignorar efeitos nocivos e ignorar dano. A cobertura chegou a 906/1.031 habilidades (87,88%), distribuídas por 205/229 variantes, com 199 variantes completas. A camada contém 1.653 efeitos/condições, dos quais 1.614 revisados manualmente e 39 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 43)

Foram concluídos os kits de Tayuya, Temari e Tenten. A análise registrou as condições alternativas que aprimoram Doki Ghosts, os bônus de custo/duração de Temari preparados por Cutting Whirlwind e os stacks de Twin Rising Dragons consumidos por Trap, além dos três usos aprimorados de Full Release. A cobertura chegou a 918/1.031 habilidades (89,04%), distribuídas por 208/229 variantes, com 202 variantes completas. A camada contém 1.660 efeitos/condições, dos quais 1.626 revisados manualmente e 34 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 44)

Foram concluídos os kits de Touji Mizuki, True Form Sasori e Tsuchi Kin. A análise registrou os dois usos de Execution Shuriken e o cancelamento da preparação de Mizuki; a mudança de modo entre as habilidades de água e fogo de Sasori, além da postura de cem marionetes; e as condições temporais de bônus/controle no kit de Tsuchi Kin. A cobertura chegou a 930/1.031 habilidades (90,20%), distribuídas por 211/229 variantes, com 205 variantes completas. A camada contém 1.669 efeitos/condições, dos quais 1.638 revisados manualmente e 31 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 45)

Foram concluídos os kits de Tsunade, Edo Tensei Tayuya (S) e Aburame Torune (S). A análise cobriu a cura/remoção de affliction de Tsunade e sua habilidade de Creation Rebirth acionada automaticamente; a preparação e roubo de vida/chakra de Doki Ghost; e a aplicação/reaplicação de Venom Beetles, com dano affliction persistente e remoção de chakra escalada pelo número de marcas. A cobertura chegou a 935/1.031 habilidades (90,69%), distribuídas por 211/229 variantes, com 206 variantes completas. A camada contém 1.667 efeitos/condições, dos quais 1.637 revisados manualmente e 30 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 46)

Foram concluídos os kits de Tsurugi Misumi, Uchiha Itachi e Uchiha Obito. A análise registrou a reflexão condicional e o payoff de Tighten Joints; a postura Mangekyo com autopenalidade affliction, negação de cura e aprimoramento de Amaterasu/Tsukuyomi; e o Sharingan de Obito com redução de dano, desconto de custo ofensivo para aliados e ataques aprimorados. A cobertura chegou a 946/1.031 habilidades (91,76%), distribuídas por 213/229 variantes, com 209 variantes completas. A camada contém 1.677 efeitos/condições, dos quais 1.648 revisados manualmente e 29 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 9)

Foram concluídos os kits de Edo Tensei Jinpachi (S), Edo Tensei Kinkaku (S) e Edo Tensei Mangetsu (S). A revisão cobriu as preparações alternativas de Silent Explosion com dano perfurante ou affliction permanente e retaliação por destruição de defesa; os efeitos reativos e counters invisíveis de Kinkaku; e o kit de Mangetsu com regeneração acumulativa até o limite de cinco usos, roubo de vida e efeito aleatório das Sete Espadas. O estado consolidado do catálogo é de 966/1.031 habilidades revisadas (93,70%), distribuídas por 216/229 variantes, com 212 variantes completas. A camada contém 1.688 efeitos/condições, dos quais 1.668 revisados manualmente e 20 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 10)

Foram concluídos os kits de White Zetsu (S), Yahiko (S) e Yakushi Kabuto. A revisão cobriu geração/consumo de stacks e defesas por limiar, marcação e amplificação de dano de White Zetsu; reflexão condicional e proteção de aliados no kit de Yahiko; e pressão melee, aumento de custos, controle invisível e cura decrescente no kit de Kabuto. A cobertura chegou a 977/1.031 habilidades (94,76%), distribuídas por 217/229 variantes, com 215 variantes completas. A camada contém 1.696 efeitos/condições, dos quais 1.679 revisados manualmente e 17 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Lote de revisão — 03/12/2026 (continuação 11)

Foram concluídos os kits de Yakushi Kabuto (S), Yamanaka Ino, Yamanaka Ino (S), Yamanaka Inoichi (S) e Yamashiro Aoba (S). A revisão cobriu efeitos de alvo alternativo, cura e remoção de Affliction, sobrevivência condicional, controle com substituição de habilidade, armadilhas invisíveis, interrupção de habilidades atrasadas, cura condicional, conversão ofensiva em cura e punição de respostas defensivas. O catálogo registra 996/1.031 habilidades revisadas (96,61%). Todas as 220 variantes que possuem habilidades estão completas; nove entradas não possuem habilidades associadas. A camada contém 1.711 efeitos/condições, dos quais 1.698 revisados manualmente e 13 ainda candidatos. A validação de vínculos e evidências literais não encontrou erros.


### Marco concluído — Revisão integral de habilidades — 03/12/2026

Concluída a revisão manual individual de 1.031/1.031 habilidades (100%), cobrindo as 229 variantes catalogadas. 228 variantes possuem habilidades e estão completas; Roshi permanece registrado sem habilidades associadas no dataset. Todos os 1.733 efeitos e condições foram revisados manualmente, com evidência literal vinculada às descrições originais. Não há habilidades nem efeitos/condições candidatos pendentes. Validação final: 1.031 registros, sem IDs duplicados, vínculos de variante incorretos ou evidências fora da descrição; zero erros.


### Atualização de M1 e início de M2 — 03/12/2026

M1 concluído: 1.031/1.031 habilidades revisadas manualmente (100%), 1.733/1.733 efeitos/condições revisados e nenhuma pendência candidata. A validação confirmou 1.031 registros sem IDs duplicados, variantes incorretas ou evidências fora das descrições originais. A auditoria técnica identificou que parte dos registros usa efeitos compostos e alvos descritivos genéricos; esses registros foram revisados individualmente, mas precisam ser normalizados em componentes atômicos para ampliar a cobertura automática de relações sem perder as ressalvas semânticas. M2 está em expansão com quatro regras curadas, seis famílias de interação e oito tipos de provedor. O motor de candidatos cobre preparação por atordoamento, abertura de defesa, amplificação de dano recebido, marca, suporte de recurso, proteção de aliado, contrajogo reativo e suporte de recarga. Uma nova regra curada liga Tree Binding Death de Kurenai a Tsukuyomi de Itachi, exigindo classe Mental, mesmo alvo e janela de 2 turnos. Foram normalizados 590 escopos genéricos de destinatário, preservando 86 efeitos com múltiplos destinatários em `recipient_options`. A próxima tarefa é decompor tipos compostos em componentes atômicos onde isso aumentar a precisão do matcher, testar pares e controlar falsos positivos. Relações automáticas permanecem candidatas; não são confirmadas nem prova de vitória.


### Atualização de M2 — 03/12/2026

O banco de sinergias foi atualizado para a versão 3: quatro regras curadas e três exemplos manuais. O motor reconhece seis famílias de interação e oito tipos de provedor. A regra Kurenai → Itachi foi validada por classe: o efeito de Tree Binding Death dobra o dano de habilidades Mental no inimigo counterado, e Tsukuyomi é Mental; a aplicação exige counter bem-sucedido, mesmo alvo e janela temporal de 2 turnos. O escopo do provedor está limitado à habilidade exata de Kurenai.

A normalização de destinatários foi concluída para 590 efeitos que antes tinham alvo genérico; 86 mantêm múltiplos destinatários explicitados em `recipient_options`. Zero alvos genéricos permanecem. Os tipos de efeito compostos foram preservados quando contêm múltiplos resultados; a próxima auditoria deve decompor componentes atômicos apenas quando isso melhorar a precisão das relações. O workflow do GitHub Actions executa `node --check` da aplicação, valida as interpretações e valida referências/regras do banco de sinergias.


Documento de apoio M2: `docs/sinergias-curadas.md` descreve as quatro regras curadas, seus alvos, condições, janelas e limitações. O README aponta para esse documento e para o validador de sinergias.


### Início de M3 — Análise pair-first — 03/12/2026

O Montador passou a analisar as três duplas de uma equipe separadamente antes de apresentar a leitura global do trio. Cada par exibe regras semânticas revisadas aplicáveis, relações candidatas, funções detectadas e menções nominais cruzadas entre habilidades. A interface identifica explicitamente menções nominais como pistas, não como prova de sinergia. A análise de pares também detecta menções que podem encerrar/interferir em habilidades de outro kit e pressão explícita de custo sobre aliados, distinguindo aumento de custo de inimigo de bônus defensivo aplicado ao aliado. Próximas tarefas: ampliar conflitos de alvo/classe/janela e validar as interações em partidas controladas.


A validação de interpretações passou a exigir alvo/destinatário não vazio em cada efeito, rejeitar alvos genéricos não normalizados e validar `recipient_options` com pelo menos dois escopos. A verificação atual encontrou 1.728 efeitos com alvo preenchido, zero rótulos genéricos e zero opções de destinatário inválidas.


A etapa pair-first foi complementada por uma síntese do trio: agrega regras revisadas e provedores, candidatos, funções cobertas/lacunas, pressão de custo e possíveis interferências entre kits. O ranking não trata esses sinais como força comprovada; a síntese serve para explicar dependências e riscos antes de qualquer validação competitiva.


### Atualização de M3/M4 — 03/12/2026

M3 agora apresenta uma síntese do trio após a avaliação individual dos três pares: regras semânticas, provedores compatíveis, candidatos, cobertura, lacunas, pressão de custo e possíveis interferências explícitas. M4 já usa apenas personagens desbloqueados na coleção local, aplica ordenação lexicográfica transparente e mostra cobertura/lacunas e riscos nos cartões de sugestão. A análise detalhada é carregada no Montador. Permanecem pendentes testes de diversidade das três composições em coleções pequenas/médias/grandes e validação competitiva controlada; o recomendador não é tratado como preditor de vitória.


### Prontidão de M5 — 03/12/2026

A auditoria de prontidão está registrada em docs/simulador-prontidao.md. O catálogo de habilidade e custo/classe está completo, mas há sete cooldowns ausentes e a camada semântica ainda não estrutura todas as durações, gatilhos, valores e classes afetadas. A implementação do simulador permanece bloqueada até que esses dados e a ordem de resolução sejam verificados. O princípio obrigatório é retornar não simulável/indeterminado quando a regra não estiver comprovada, nunca preencher lacunas com suposições.


## Execução M2/M3 — grafo semântico de relações (03/12/2026)

- [x] Gerador reproduzível de relações candidatas: `scripts/gerar-grafo-sinergias.mjs`.
- [x] Grafo completo em `data/relacoes-sinergias-candidatas.json`, com IDs de habilidade, variante, evidências literais, justificativa, ressalvas e estado de revisão.
- [x] Testes de regressão em `scripts/testar-grafo-sinergias.mjs`: integridade referencial, lastro literal, separação entre variantes, caso positivo Konan (S) + provedor de stun e caso negativo para falsa amplificação de dano do Space-Time Marking de Minato.
- [x] Geração e testes executados no workflow oficial; execução 47195810646 concluída com sucesso.
- [x] Regras de amplificação restringidas a habilidades/classes explicitamente citadas pelo efeito provedor. O teste também impede regressão para cruzamento indiscriminado de qualquer ataque.
- [x] Geração determinística (sem timestamp variável) para evitar commits de snapshot idêntico e reduzir conflitos entre execuções concorrentes.

Snapshot anterior do grafo (03/12/2026) foi substituído pela revisão semântica atual. Snapshot vigente: 229 variantes, 1.031 habilidades, 1.031 interpretações revisadas e 4.023 relações candidatas em 117 variantes consumidoras. Distribuição: 1.825 proteção, 1.201 preparação por stun, 341 suporte de cooldown, 267 amplificação de dano, 154 preparação por marca, 96 janelas de disrupção defensiva, 66 suporte de recurso, 48 interferências em habilidades inimigas e 25 suporte de imunidade; limpeza de efeitos e payoff de counter/reflexão ficaram em zero pares cross-kit elegíveis.

**Importante:** os registros continuam como candidatos pendentes de revisão de par; não são sinergias confirmadas. O volume de candidatos de disrupção defensiva ainda exige refinamento de alvo, classe e janela. Próxima etapa: reduzir falsos positivos nessa família e ampliar regras específicas para cura, remoção de efeitos, counter/reflexão, imunidade, cooldown, cancelamento/substituição/supressão de habilidades, custos e sequências entre kits. O recomendador não deve tratar candidatos como confirmação até que a validação semântica e testes de jogo sustentem a relação.


## Reconciliação oficial — Major Update 2.1.4 (02/12/2026)

Fonte: [notícia Major Update 2.1.4](https://www.naruto-arena.site/news/major-update-214) e [balance changes Major Update 2.1.4](https://www.naruto-arena.site/balance-changes/major-update-214).

- [x] Transcritas as oito entradas de balanceamento (boosts, tweaks e nerfs) em `data/updates/major-update-2.1.4.json`, preservando valores anteriores e novos, variante exata e condições.
- [x] Registrados os oito personagens anunciados e cinco skins Road to Ninja como conteúdo anunciado, sem inventar habilidades ou missões ainda não verificadas nas fichas oficiais.
- [ ] Resolver o ID da habilidade passiva Jiongu Heart Collection de Edo Tensei Kakuzu (S) e vincular a redução da vida dos corações para 10 (antes 15).
- [ ] Aplicar os overrides na camada efetiva consumida pelo Montador, grafo semântico e recomendador; a transcrição não deve ser confundida com atualização automática de descrições históricas.
- [ ] Coletar fichas e habilidades completas dos oito novos personagens, bem como os requisitos exatos da missão da skin exclusiva de Edo Tensei Madara.

**Regra de versão:** análises e recomendações passam a considerar os overrides 2.1.4 quando disponíveis. Alterações condicionais, como Rehydration tornar-se Instant após Hydro Taijutsu, devem preservar a condição de sequência; não tratar a habilidade como Instant em todos os turnos. Rubber Wall agora concede redução de dano normal, portanto pode ser atravessada por efeitos de piercing; as demais proteções descritas não devem ser removidas sem evidência.


## Execução M2/M3 — refinamento de interações semânticas (03/12/2026)

- [x] A família ampla `defense_disruption` foi substituída por `defense_window_followup`: exige alvo inimigo explícito, bloqueio literal de redução de dano/invulnerabilidade, habilidade consumidora de dano não perfurante e classe Action/Delayed. Habilidades Instant e perfurantes não são cruzadas automaticamente com essa janela.
- [x] A análise de destinatário para relações defensivas deixou de aceitar `mixed` sem evidência textual explícita do inimigo; efeitos mistos sem escopo comprovado são excluídos.
- [x] Novas famílias candidatas: `cleanse_support`, `immunity_support`, `counter_reflection_payoff`, `cooldown_support` e `enemy_skill_interference`.
- [x] `enemy_skill_interference` é explicitamente sinalizada como possível conflito/contrajogo, não como sinergia positiva: suprimir/cancelar habilidade inimiga pode impedir o gatilho reativo de outro kit.
- [x] Testes de regressão adicionados para exigir classe/alvo compatíveis na janela defensiva, cooldown positivo e provedor de redução/reset aliado, imunidade compatível e limpeza destinada a aliado.
- [x] CI executada com sucesso; grafo regenerado e validado com 229 variantes, 1.031 habilidades e 1.031 interpretações revisadas.
- [x] A família de disrupção defensiva caiu de 3.697 para 96 candidatos (redução de 97,4%), agora restrita a ataques Action/Delayed não perfurantes que ainda não bloqueiam defesas nem incapacitam habilidades defensivas do alvo.
- [x] Snapshot semântico vigente: 229 variantes, 1.031 habilidades, 1.031 interpretações revisadas e 4.252 relações candidatas. Distribuição: 1.825 proteção, 1.201 preparação por stun, 380 suporte de cooldown, 286 amplificação de dano, 154 preparação por marca, 92 follow-ups em janela defensiva, 66 suporte de recurso, 27 payoff de counter/reflexão, 36 interferências por cancelamento de Delayed, 12 interações temporais por atraso de habilidade, 12 interações temporais por substituição externa, 12 conflitos por terminação nomeada Action/Control, 4 conflitos de follow-up por cura do alvo, 4 conflitos por lockout de Kushina, 2 follow-ups após remoção de habilidades por Dust Implode, 2 conflitos de gatilho por essa remoção, 13 setups por cooldown inimigo, 56 conflitos por supressão global de cura, 52 conflitos por supressão global de defesa destrutível, 18 suporte de imunidade e 0 pares específicos de cleanse.
- [x] Testes negativos impedem falsos positivos: habilidade já imune não é tratada como vulnerável; imunidade a efeitos nocivos que exclui dano não protege contra dano Affliction; imunidade pessoal não é atribuída ao aliado; remover Affliction não remove dano já recebido; counter nomeado exige o provedor exato; bloqueio defensivo não é classificado como supressão de habilidade; habilidades Instant, já auto-suficientes ou que já incapacitam defesas não são consumidores de uma segunda janela defensiva.
- [x] Grafo declara e aplica a versão de balanceamento 2.1.4, incluindo a mudança Action → Instant de Great Fire Annihilation e cooldowns atualizados.
- [x] Montador carrega o grafo candidato e mostra, em cada dupla da equipe, as evidências, justificativas e ressalvas dos candidatos correspondentes. Os candidatos não entram como sinergias confirmadas nem alteram a ordenação do recomendador.
- [x] O gerador passou a reconhecer alvos normalizados como `attacking_enemy`, `countered_enemy` e `random_enemy` como inimigos explícitos para provedores de counter/reflexão.
- [x] A busca de consumidores passou a incluir payoffs de counter/reflexão mesmo quando a habilidade não causa dano direto ou não pertence às famílias anteriores; counter próprio do kit não elimina um payoff separado que também pode ser ativado por aliado.
- [x] Adicionadas regressões positivas para o payoff de Chojuro (S) com Counter Punch de Maito Gai, Katsuyu Interception de Shizune (S) e Spiked Meat Tank de Chouji (S), preservando negativos para reflexão sem counter, redução de duração de counters e counter nomeado incompatível.
- [x] Counter e reflexão agora são compatibilizados separadamente; imunidade, bypass, redução da duração de counters e resolução interna do próprio counter não são aceitos como provedores/payoffs externos. A família foi refinada de 189 para 34 pares, todos concentrados no payoff de dano permanente de Chojuro (S).
- [x] O payoff de Chojuro mantém ressalvas explícitas: ainda é necessário testar se counters de qualquer aliado ativam o bônus ou se apenas o counter da própria Hiramekarei Kenjutsu o faz, além da ordem e janela de resolução.
- [x] Interferência em habilidades inimigas foi reduzida de 72 para 36 pares: somente 3 provedores de cancelamento/encerramento de habilidades Delayed cruzados com 12 consumidores reativos. Foram excluídos encerramento do próprio efeito, remoção de habilidades dos próprios aliados e counters, que pertencem a outras famílias.
- [x] Imunidade foi reduzida de 25 para 18 pares ao excluir Yota (S): ser atordoado é gatilho positivo de ganho de Rain Stack e cura, não vulnerabilidade que precise de imunidade.
- [x] Duração de imunidade passou a ser comparada com a duração do risco quando ambas são explícitas: Gate Release (6 turnos) com provedores de 3 turnos é marcado como proteção parcial, não cobertura integral.
- [x] Insect Coffin foi removida da família positiva de janela defensiva e gerou 4 conflitos condicionais: follow-up danoso/ação do aliado cura o alvo em 15 de vida.
- [x] Substituição/término: 75 registros de ability_replacement, mas apenas 1 substituição externa real (Mind Puppet Switch de Fu); 20 effect_termination, mas apenas 1 termina habilidades inimigas (Toad Oil Projectile em Action/Control marcadas por Wild Lion Mane). Os demais casos foram separados como sequências internas, término de armadilhas/efeitos ou outros gatilhos.
- [x] Janelas condicionais agora preservam pré-requisitos nomeados (Illusion Bell Needles; Change of Heart/Mind Body Disturbance) e custo próprio de Dead Demon Consuming Seal.
- [x] Toad Oil Projectile (Jiraiya) gerou 12 candidatos separados de conflito por terminação nomeada: apenas alvos marcados por Wild Lion Mane e habilidades Action/Control; ordem de resolução pendente de validação.
- [x] Contaminated Battlefield (Hanzo) gerou 56 conflitos com habilidades de cura e 52 com ganhos de defesa destrutível de aliados; o filtro exclui cura no inimigo e destruição de defesa inimiga.
- [x] Lightning Rain (Ameyuri) exige cooldown inimigo paralisado para o bônus de dano; apenas Lightning Blade e Flying Corrupt Chidori (Sasuke) atendem ao requisito. A regex de cooldown foi isolada por evidência para não confundir paralisia do personagem com cooldown paralisado.
- [x] White Rage (Kabuto) gerou 12 interações temporais com habilidades que reagem ao uso de nova habilidade ofensiva; atraso, paralisia e substituição da própria habilidade foram mantidos como operações distintas.
- [x] Plano de validação em partidas criado em `docs/plano-testes-partidas-disrupcao-2026-12-03.md`, com 13 cenários controlados para ordem de resolução, lockout, supressão global, cooldown, substituição e proteção de chakra.
- [x] Mind Puppet Switch (Fu) gerou 12 interações temporais com os mesmos gatilhos reativos; a primeira habilidade Física/Chakra é counterada e o kit do atacante é substituído por 2 turnos, sem classificar o efeito como cancelamento genérico.
- [x] Adamantine Sealing Chains (Kushina) foi classificada como lockout de follow-up devido à invulnerabilidade subsequente de 2 turnos; Dust Implode (Tsuchikage) foi separada entre follow-up de dano persistente e conflito com gatilhos que dependem de nova habilidade inimiga.
- [x] Limpeza de efeitos: 0 pares específicos cross-kit; criado `data/utilitarios-remocao-efeitos.json` com 13 utilitários estruturados (8 para aliado/modo aliado e 5 self-only), mantendo remoção de Affliction, dano Affliction, efeitos ofensivos e habilidades de dano em escopos separados. A suíte valida cada entrada contra a interpretação de origem.
- [x] Grafo completo revalidado por verificações de integridade, lastro literal, variantes e casos positivos/negativos; 4.237 relações candidatas no snapshot atual.
- [x] Suíte oficial Node/CI executada com sucesso nos workflows #241, #244, #250, #263, #265, #285, #292, #300 e #303; o #303 validou o escopo dos três provedores Delayed (Ino/Kabuto) e impediu que supressão de efeitos/cura fosse confundida com cancelamento de habilidade. Validação de interpretações, sinergias, cobertura, geração do grafo, regressões semânticas e Major Update 2.1.4 concluíram sem falhas.
- [ ] Revisar manualmente os 34 pares de counter/reflexão e 36 de interferência antes de qualquer promoção a sinergia confirmada.
- [ ] Próxima revisão: cruzar os 27 utilitários de disrupção com consumidores compatíveis por classe, alvo e duração; modelar substituição externa (Fu), terminação nomeada (Jiraiya) e supressão de efeitos sem confundir com cancelamento de habilidade; validar ordem de resolução em partidas controladas.

**Critério semântico:** não inferir que counter equivale a reflexão, que remoção de Affliction limpa stun/marca, que imunidade a um efeito protege contra outros, ou que cooldown inimigo é suporte para aliado. Cada relação mantém evidência literal, escopo, ressalvas e status pendente de revisão de par.


### Atualização M2/M3/M4 — 03/12/2026 (validação de conflitos e recomendador)

O snapshot vigente foi regenerado e contém **1.478 relações candidatas**, 229 variantes, 1.031 habilidades, 1.031 interpretações revisadas e 152 variantes consumidoras. Distribuição relevante da auditoria complementar:
- 27 candidatos de payoff de counter/reflexão, após excluir sete provedores com alvo fixo incompatível com Chojuro (S).
- 36 candidatos de interferência/cancelamento Delayed, 12 interações de atraso/substituição por Sage Art: White Rage e 12 interações de substituição do kit inimigo por Mind Puppet Switch (Fu S).
- 13 preparações por cooldown inimigo: 11 para Silent Dual Sword Rampage e 2 para Lightning Rain.
- 4 conflitos de invulnerabilidade subsequente de Kushina; 2 follow-ups condicionais após Dust Implode.
- 56 conflitos com supressão global de cura e 52 com supressão global de defesa destrutível de Hanzo.
- 0 pares específicos de limpeza, sem forçar consumidores incompatíveis.

O falso positivo de Dust Implode foi removido: a habilidade remove habilidades aliadas aplicadas ao inimigo marcado, não as habilidades próprias do inimigo; portanto, não impede o uso de novas habilidades de Gai Nunchaku Style ou Universal Pull.

M3 foi ampliado: os conflitos semânticos do grafo são contados na análise de pares e na síntese do trio, incluindo lockout, interferência, atraso de habilidade e supressão global. O ranking do M4 agora considera o número de conflitos do grafo após as sinergias revisadas e antes de candidatos heurísticos, preferindo composições com menos conflitos quando as regras revisadas empatam.

O recomendador foi corrigido para não convergir para apenas uma ou duas composições quando a busca gulosa gera combinações repetidas: se houver pelo menos quatro personagens desbloqueados, um fallback determinístico completa três trios distintos. O salvamento, a importação e a geração continuam restritos a personagens marcados como desbloqueados.

Foi criado `scripts/testar-montador-equipes.mjs`, executado no workflow oficial, com casos de 2, 3, 4 e 8 personagens, incluindo coleção parcialmente desbloqueada. O teste confirma: zero equipes com menos de três desbloqueados; uma única composição com exatamente três; três composições distintas com quatro; e nenhuma inclusão de personagem bloqueado. Também verifica exposição dos conflitos do grafo no ranking e na análise.

Workflow oficial **#295** passou com o novo teste do Montador; os workflows **#290** e **#292** também passaram para exclusões de counter e temporização de White Rage. Os candidatos seguem pendentes de confirmação em partidas reais. O simulador continua bloqueado pelas lacunas de duração, gatilho, valores, recursos, classes afetadas e sete cooldowns ausentes descritos em `docs/simulador-prontidao.md`.


A relação de Mind Puppet Switch foi validada em CI: countera a primeira habilidade ofensiva Physical/Chakra usada contra Fu/aliado e substitui o kit do atacante por 2 turnos. O Montador a apresenta como risco temporal, não cancelamento genérico. O workflow #302 também passou com os testes de M4 e com a exibição dos riscos de atraso/substituição na análise de equipes.


### Refinamento das famílias amplas — 03/12/2026

O grafo foi reduzido para **1.478 candidatos**, com 143 variantes consumidoras. A família `protection_window` foi reduzida de 1.825 para 252 ao exigir custo próprio real e cura explícita de aliado; defesa destrutível, redução de dano, invulnerabilidade, imunidade genérica e troca de vida deixaram de ser presumidas como mitigação do custo. A família `setup_payoff_stun` caiu de 1.201 para 28: dois consumidores genéricos (Finishing Raikiri e Sword of Paper) cruzados com 14 provedores de stun completo do personagem. Stun apenas de habilidades foi excluído.

As sequências Tayuya — Demonic Flute Illusion → Doki Ghosts e Izumo/Kotetsu (S) — Starch Syrup Capturing Field → Mace Crush são mantidas como combos internos, não como sinergias externas, e verificadas por teste automatizado.

Workflow oficial **#321** passou com as regressões de stun, custo próprio, Montador e combos internos. A próxima auditoria de M2 deve priorizar a família de amplificação de dano (286 candidatos), cooldown aliado (350) e preparação por marca (154), verificando classe, alvo, duração, custo e ordem antes de ampliar as regras confirmadas.


### Auditoria do simulador — 10/12/2026
- Corrigida a precedência lógica na validação de `damage_immunity`: evidência textual não pode contornar validação de alvo e duração.
- Adicionado teste de regressão para imunidade malformada com alvo inimigo e duração ausente; os casos válidos de imunidade total e Affliction permanecem cobertos pelos testes existentes.
- Próxima revisão: remoção de efeitos e escopos de remoção, mantendo casos com destinatário/escopo ambíguos fora do simulador até que a regra seja modelada integralmente.

### Auditoria do simulador — remoção de efeitos (10/12/2026)
- A rotina existente distingue remoção de habilidades ofensivas/defensivas da limpeza de efeitos ofensivos aplicados pelo time adversário.
- Corrigida a normalização permissiva: escopos restritos a Affliction, Physical, Mental, Chakra ou habilidades de aliados do alvo não podem ser convertidos em remoção de todas as habilidades ofensivas.
- Adicionada regressão para preservar a remoção geral de habilidades ofensivas próprias e rejeitar a ampliação indevida de remoção apenas de habilidades Affliction.
- Permanecem fora do simulador os gatilhos condicionais de Tobi Sharingan e Dust Implode, a remoção de habilidades de aliados do alvo, os escopos físicos/mentais de Kiba e os casos com evidência insuficiente de destinatário.
- A validação automatizada ainda precisa ser confirmada: não foi localizada execução de GitHub Actions para o commit de testes; não declarar CI aprovada até existir uma execução concluída.

### Auditoria do simulador — limites da limpeza por origem (10/12/2026)
- Revisadas as coleções de estado do runtime e a origem registrada em cada entrada. A limpeza atual remove estados rastreados como originados no time adversário; entradas sem origem identificável permanecem intactas.
- Adicionada regressão no mesmo alvo para garantir que estados de origem aliada e estados sem proveniência comprovada sobrevivam à limpeza, enquanto stun e supressão hostis são removidos.
- O runtime não deve ampliar a limpeza para históricos de counter, imunidades, proteções, alterações de kit/substituições ou estados de habilitação de habilidades sem confirmação de que essas categorias são removíveis pela mecânica oficial. Esses estados permanecem fora da lista de limpeza.
- A rotina de limpeza de efeitos não deve ser confundida com remoção de habilidades do personagem: são caminhos separados e possuem testes próprios.
- A execução do workflow continua pendente; o commit de regressão não retornou execução GitHub Actions associada.


### Auditoria do simulador — cooldowns (10/12/2026)
- Restrita a redução pontual de cooldown a valores inteiros positivos e destinatários aliados explícitos (ally/ally_abilities); valores zero/negativos e alvos inimigos ou próprios ficam fora do simulador.
- A paralisação de cooldown agora exige inimigo (individual ou grupo), duração finita e positiva, sem gatilho condicional. Duração zero, permanente ou alvo próprio não é aproximada como paralisação suportada.
- Preservada a distinção entre redução pontual, redução contínua temporizada, paralisação, aumento, reset e penalidade condicional. Efeitos compostos ainda não normalizados permanecem fora do simulador.
- Adicionadas regressões negativas para valor, alvo e duração inválidos, além de caso positivo para paralisação de todos os inimigos.
- Os arquivos foram relidos após os commits. A consulta de GitHub Actions não encontrou execução associada ao commit de testes; testes/CI ainda não podem ser declarados aprovados.
- Próxima revisão: aumento e reset de cooldown, especialmente efeitos sobre habilidade nomeada, habilidade recém-usada e gatilhos condicionais, sem generalizar para todo o kit.


### Auditoria do simulador — aumento e reset de cooldown (10/12/2026)
- Inventariados os registros explícitos de aumento/reset: Ash Pile Burning (alvos globais, duração não especificada), Black Panther Lightning (inimigo, +2 por 1 turno), Blazing Sword Stance (reset de duas habilidades nomeadas após gatilho ofensivo por 4 turnos), Spreading Amaterasu (reset após morte do alvo), Sasuke Mangekyo Sharingan (reset nomeado de Spreading Amaterasu), Clay Molds (reset após sequência), Izanami (aumento condicional do cooldown da habilidade counterada em +3), além de penalidades compostas de Itachi, Neji e Sakon.
- Nenhuma dessas operações é equivalente à redução pontual aliada ou à paralisação temporária já suportadas. O motor ainda não possui resolução confiável de habilidade nomeada, aumento do cooldown base versus cooldown ativo, nem aplicação após gatilho/counter/morte/sequência.
- Adicionadas regressões negativas explícitas para aumento global, aumento da habilidade counterada, reset de habilidade nomeada, reset após morte e reset após sequência. Esses casos permanecem inelegíveis até implementação com alvo, gatilho e temporização reproduzidos.
- Próxima implementação segura: modelar aumento pontual de cooldown ativo em habilidade nomeada/recém-usada, com escopo e turno de aplicação explícitos; depois tratar reset nomeado sem gatilho e, por último, gatilhos condicionais.


- [x] Implementado o reset imediato e nomeado de cooldown: `cooldown_reset` só é elegível para `self_ability` com nome explícito, evidência literal de reset e ausência de gatilho; o motor exige exatamente uma habilidade correspondente no kit e já validada.
- [x] Sasuke Mangekyo Sharingan agora reinicia apenas o cooldown ativo de Spreading Amaterasu, sem alterar cooldown base nem outras habilidades; cooldown inexistente/inativo não é criado nem modificado.
- [x] Adicionada regressão positiva de runtime para cooldown ativo, habilidade não relacionada e turno de prontidão, além de negativos para reset após morte e reset genérico.
- [ ] Próxima etapa: modelar separadamente o reset reativo de Blazing Sword Stance (Atsui), exigindo nova habilidade ofensiva que tenha Atsui como alvo durante a janela de 4 turnos; não confundir com o reset imediato já suportado.
- [ ] Testes/CI deste conjunto ainda precisam ser executados em ambiente com Node e workflow disponível.

- [x] Atsui (S) — Blazing Sword Stance: reset reativo dos cooldowns ativos de Blazing Sword Slash e Raging Inferno Sea implementado para nova habilidade ofensiva que tenha Atsui como alvo, durante a janela explícita de 4 turnos.
- [x] O reset reativo permanece armado durante a janela, não consome o gatilho após a primeira ativação e ignora habilidades não ofensivas; cooldowns inativos e outras habilidades não são alterados.
- [x] Catálogo enriquecido com `affected_abilities` explícito para os dois nomes; validação exige correspondência única e suporte válido de cada habilidade.
- [x] Adicionada regressão de runtime cobrindo armamento, não disparo por habilidade Helpful, disparo por ofensiva e preservação de cooldown não nomeado.
- [x] Regressão adicional confirma que uma habilidade ofensiva direcionada a outro aliado não dispara o reset de Atsui.
- [ ] Próxima etapa: reset condicional de Spreading Amaterasu quando o alvo morrer; modelar o evento de morte sem misturar com o reset reativo por alvo.
- [ ] Testes/CI deste conjunto ainda precisam ser executados em ambiente com Node e workflow disponível.


- [x] Susanoo Sasuke (S) — Spreading Amaterasu: reset condicional do cooldown da própria habilidade implementado quando o inimigo que recebeu a aplicação morre.
- [x] O gatilho fica vinculado ao ID do alvo escolhido; a morte de outro personagem não dispara o reset. A morte pode decorrer de qualquer fonte de dano, conforme a descrição ("se o inimigo for morto").
- [x] O evento é resolvido na transição vivo → morto em dano normal/Affliction e também em execução instantânea; o gatilho é consumido uma única vez.
- [x] O reset altera somente o cooldown ativo de Spreading Amaterasu, se ainda estiver ativo; não cria cooldown, não modifica cooldown base nem outras habilidades.
- [x] Adicionada regressão cobrindo armamento no alvo selecionado, sobrevivência sem reset, morte de alvo não marcado, morte do alvo marcado e consumo do gatilho.
- [ ] Testes/CI desta etapa ainda precisam ser executados em ambiente com Node e workflow disponível; nenhuma execução foi presumida.
