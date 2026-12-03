# Arena Hub — Modelo de dados inicial

**Status:** modelo aplicado no MVP v0.2 — M1 concluído; M2/M3 em expansão

## Princípios
- Cada personagem e cada variante são registros distintos.
- Habilidades pertencem a uma variante específica.
- Custos, tipos de chakra, efeitos, duração, cooldown, condições e timing são estruturados quando conhecidos.
- Toda informação de jogo registra fonte, data de consulta, versão e grau de confiança.
- Informação desconhecida permanece `null` ou `pending`; nunca é presumida.
- Mudanças de balanceamento preservam o histórico.
- Resultados simulados são separados de resultados observados em partidas reais.

## Entidades

### CharacterVariant
`id`, `base_name`, `variant_name`, `variant_code`, `village`, `status`, `sources`, `last_verified_at`.

Cada variante jogável é um registro próprio. Personagem normal e personagem (S) não são o mesmo registro.

### Ability
`id`, `character_variant_id`, `name`, `description_raw`, `chakra_cost`, `target`, `effect_type`, `duration`, `cooldown`, `conditions`, `timing`, `status`, `sources`.

Categorias de efeito podem incluir dano, stun, affliction, controle, proteção, cura, limpeza, drenagem e alteração de chakra. São classificações internas e não substituem o texto original do jogo.

### Mission
`id`, `name`, `description`, `requirements`, `required_characters`, `required_wins`, `reward_character_variant_id`, `status`, `sources`.

Não inferir missão pela cronologia do anime, aparência ou relações entre personagens.

### SourceRecord
`id`, `source_name`, `url`, `source_type`, `retrieved_at`, `game_version`, `notes`.

Tipos de fonte: `official`, `gameplay`, `community`, `user_report`.

### BalanceChange
`id`, `game_version`, `release_date`, `character_variant_id`, `ability_id`, `field_changed`, `old_value`, `new_value`, `source_id`.

## Evidência e confiança

### Evidência dos dados
- **Comprovada:** observada diretamente no jogo ou confirmada por fonte oficial confiável.
- **Documentada:** registrada em guia ou fonte comunitária identificável.
- **Relatada:** informada por jogador, ainda sem confirmação independente.
- **Pendente:** informação ainda não verificada.
- **Em disputa:** fontes confiáveis divergem.

### Evidência das equipes
- **Experimental:** hipótese de sinergia ou resultado preliminar de simulação.
- **Validada em simulação:** resultado repetido em cenários e amostras documentados.
- **Validada em partidas reais:** evidência de partidas reais, separada dos dados simulados.

Não converter automaticamente uma categoria em outra. Uma habilidade documentada não prova que uma equipe é competitiva.

## Integração com os módulos
| Módulo | Dados utilizados |
|---|---|
| Enciclopédia | Personagens, variantes e habilidades |
| Missões | Missões, requisitos e recompensas |
| Minha coleção | IDs das variantes desbloqueadas pelo usuário |
| Montador | Variantes válidas e habilidades |
| Sinergias | Efeitos, custos, condições, timing e evidências |
| Simulador | Regras verificadas, habilidades e histórico de balanceamento |
| Recomendações globais | Resultados simulados e evidências de partidas reais |

## Decisões técnicas
- IDs internos não dependem do nome traduzido ou da grafia exibida.
- Dados de jogo e dados pessoais do usuário ficam separados.
- A coleção pessoal pode ser armazenada localmente no navegador no MVP.
- A base global mantém histórico e versão para reproduzir recomendações antigas.
- O simulador só executa fielmente uma mecânica quando suas regras relevantes estiverem verificadas.

## Próxima etapa
1. Validar a qualidade das relações entre pares/trios com partidas controladas, sem tratar compatibilidade semântica como eficácia.
2. Expandir o recomendador com testes de diversidade em coleções de tamanhos diferentes.
3. Definir regras verificadas de resolução para o simulador antes de implementar mecânicas ainda desconhecidas.
4. Manter monitoramento de fontes e revalidar habilidades afetadas por balanceamento.

Este documento é uma proposta de estrutura, não uma base de dados preenchida nem uma afirmação de que habilidades e missões já foram verificadas.


## 8. Controle de atualização das fontes

A data de atualização do jogo e a data de atualização de uma ferramenta comunitária são informações diferentes e devem ser registradas separadamente.

### Naruto Arena Classic — fonte oficial
- Arquivo de notícias: https://www.naruto-arena.site/news-archive
- Última atualização identificada nesta consulta: **Balance Update 2.1.3 — 24/11/2026 às 19:00**.
- A versão oficial deve ser usada como referência para identificar mudanças de balanceamento e conteúdo.

### Naruto Helper — ferramenta auxiliar
- Endereço oficial divulgado pelo site do jogo: https://na-helper.vercel.app/
- A página pública consultada não exibe número de versão, changelog nem data de última atualização.
- Portanto, **não atribuir uma data de atualização ao Helper sem evidência verificável**.
- A consulta desta ferramenta deve ser registrada com a data em que o Arena Hub a verificou, sem confundir essa data com a data em que o próprio Helper foi atualizado.
- O Helper pode auxiliar na consulta e geração de equipes, mas não deve ser tratado como fonte primária de regras ou como prova de sinergia.

### Campos recomendados para monitoramento de fontes
Cada fonte externa pode manter:
- `last_checked_at`: quando o Arena Hub consultou a fonte pela última vez.
- `last_published_update_at`: data da última atualização publicada pela própria fonte, se disponível.
- `version_label`: versão informada pela fonte, se disponível.
- `update_detection_method`: changelog, arquivo oficial, commit público, metadado de implantação ou não identificável.
- `freshness_status`: `current`, `stale` ou `unknown`.

Nunca preencher `last_published_update_at` com `last_checked_at`. Quando a fonte não publica uma data ou versão, o status deve permanecer `unknown`.


## 9. Importação do Naruto Helper

O Helper atual é a referência comunitária escolhida para personagens e habilidades: https://na-helper.vercel.app/.

Foi localizado o repositório público histórico https://github.com/Patryqss/NA-Helper. O arquivo `frontend/src/allChars.json` contém 313 registros de personagens e 1.453 habilidades principais/alternativas, mas seu último commit é de 02/08/2022. Ele serve como referência para compreender o formato legado, não como fonte vigente para importar o elenco atual.

A página atual do Helper não apresentou, na consulta, exportação pública, changelog, número de versão ou data de atualização publicada. Não registrar a data de consulta como data de atualização da ferramenta.

A importação atual deverá aguardar um conjunto de dados público e verificável ou ser realizada em lotes a partir das fichas atuais. Regras detalhadas em `docs/importacao-naruto-helper.md`.


## 10. Análise tática e recomendações do MVP

O analisador atual trabalha somente com habilidades confirmadas vinculadas às variantes da equipe. Ele identifica, por padrões no texto oficial, seis dimensões: dano, controle, proteção, sustentação, suporte à equipe e pressão em área.

Essas dimensões são **indicadores textuais**, não uma simulação das regras completas. Cada equipe exibe a cobertura por função, as habilidades que justificam a classificação e as fontes associadas. Referências explícitas entre habilidades do mesmo personagem podem ser exibidas como interações internas do kit.

As sugestões automáticas consideram exclusivamente IDs marcados como desbloqueados na coleção local. A ordenação passou a priorizar, nesta ordem, relações com regras semânticas revisadas, relações candidatas explicitamente rotuladas como não revisadas, cobertura de funções e diversidade entre composições. O ranking é lexicográfico e explicável; não representa taxa de vitória, melhor equipe universal ou simulação. A base de relações cruzadas ainda é pequena e não cobre o elenco inteiro.

Evidência de habilidade e evidência de eficácia competitiva permanecem separadas. Nenhuma pontuação de cobertura substitui teste em partidas reais.


## 11. Interpretação semântica de sinergias

O arquivo `data/sinergias.json` registra regras estratégicas interpretadas, separadas dos dados brutos das habilidades. Cada regra identifica:
- personagem e habilidade que se beneficiam;
- condição necessária (por exemplo, alvo atordoado ou custo crescente de chakra);
- tipo de habilidade parceira capaz de preparar, habilitar ou sustentar a estratégia;
- relação estratégica, nível de evidência, confiança e ressalvas.

O MVP cruza essas regras com as habilidades confirmadas dos outros personagens presentes na equipe. Exemplo: a condição de dano adicional de Sword of Paper da Konan (S) é cruzada com habilidades dos aliados que atordoam inimigos. Para Minato, o custo adicional temporário de Flying Thunder God é cruzado com habilidades que concedem chakra a aliados ou reduzem seus custos.

A semântica de chakra é separada em três conceitos:
1. **Geração/transferência para aliado:** pode financiar usos futuros.
2. **Redução de custo:** diminui diretamente o recurso necessário.
3. **Remoção/roubo do inimigo:** é disrupção da economia adversária; não é tratada como chakra recebido pelo aliado, salvo quando o texto explicita transferência.

As regras curadas são uma camada auditável, não uma IA que inventa relações. O motor também pode localizar interações candidatas em outras variantes (por exemplo, uma habilidade condicionada a alvo atordoado ou um custo próprio crescente), mas essas relações aparecem separadas das regras revisadas e sempre exigem conferência de alvo, destinatário, classe, recurso, gatilho, duração e limitações. Compatibilidade sugerida não equivale a sinergia competitiva comprovada. O escopo do modelo inclui preparação/aproveitamento, suporte de recurso, suporte reativo, janelas de proteção, controle/contrajogo e sequências internas de kit.


## 12. Sinais táticos extraídos das habilidades

`data/analise-habilidades.json` contém uma leitura heurística de todas as 1.031 habilidades. O processo identificou trechos candidatos em 11 dimensões:
- atordoamento e controle;
- geração/concessão e remoção/roubo de chakra;
- alteração de custo de recurso;
- aumento de dano;
- cura e proteção;
- cooldown;
- dano contínuo;
- efeitos em múltiplos alvos;
- efeitos condicionais.

Cada sinal guarda o trecho literal que motivou a classificação e permanece marcado como `heuristic_candidate`, com revisão obrigatória. Isso permite localizar habilidades relevantes sem fingir que uma busca por palavras compreendeu alvo, duração, condição, classe, exceções ou transferência de recurso. A ficha do ninja exibe esses sinais para apoiar a leitura humana.

A interpretação estratégica definitiva continua em `data/sinergias.json`, que contém regras curadas com condição, habilidade beneficiada, parceiro procurado, evidência e ressalvas. Os sinais heurísticos não são automaticamente promovidos a sinergias.


## 13. Interpretações estruturadas das habilidades

`data/interpretacoes-habilidades.json` associa cada habilidade a efeitos candidatos com alvo/destinatário, condição, gatilho, duração, evidência literal e estado de revisão. A estrutura separa:
- atordoar um inimigo de exigir que o inimigo já esteja atordoado;
- chakra recebido pelo próprio usuário de chakra concedido a um aliado;
- seleção de alvo que pode ser aliado ou inimigo;
- roubo/remoção de chakra de geração ou transferência;
- redução de custo de aliados de redução de custo do próprio usuário.

As anotações automáticas permanecem `candidate` e exigem revisão. Interpretações revisadas individualmente recebem `review_status: manually_reviewed`, com confiança e ressalvas. A ausência de anotação não significa ausência do efeito: significa que o extrator ainda não o identificou com segurança.

O analisador de equipe só apresenta como parceiro compatível um efeito com `review_status: manually_reviewed`. Sinais automáticos ainda não revisados permanecem disponíveis para inspeção, mas não entram no cruzamento de sinergias. A interface mostra a descrição original, o trecho literal de evidência e as limitações da interação. A análise não afirma taxa de vitória ou eficácia competitiva.

Em 03/12/2026, foram revisadas manualmente 51 habilidades, incluindo fontes de atordoamento de Shikamaru, Tsunade, Dosu, Ino e Sai (S). Essas habilidades podem preparar o bônus condicional de dano de Konan (S), desde que o alvo seja o mesmo e o atordoamento ainda esteja ativo quando Sword of Paper for usada.


## 14. Cobertura e fila de revisão semântica

A revisão semântica deve abranger todas as variantes, não apenas personagens usados como exemplos iniciais. O arquivo `scripts/relatorio-revisao-semantica.mjs` gera um relatório por variante com quantidade de habilidades, habilidades revisadas manualmente, sinais heurísticos e efeitos candidatos ainda não revisados.

O relatório ordena primeiro as variantes sem revisão manual e, dentro desse grupo, aquelas com mais habilidades que apresentam sinais táticos. Essa ordenação é uma fila de trabalho, não uma nota de força. As categorias heurísticas servem para localizar possíveis interações; a revisão individual deve confirmar:
- quem recebe ou sofre o efeito;
- alvo único, múltiplos alvos ou equipe;
- classes de habilidade afetadas;
- condição e gatilho exatos;
- duração, cooldown e ordem necessária;
- custo e tipo de chakra;
- exceções, imunidades, counters e limitações;
- trecho literal que sustenta a interpretação.

Em 03/12/2026, a base contém 229 variantes, 1.031 habilidades e 1.031 habilidades revisadas manualmente (100%). Os 1.733 efeitos e condições da camada de interpretação também foram revisados manualmente; não restam candidatos pendentes nessa camada. A base heurística separada continua contendo sinais que exigem interpretação e não são promovidos automaticamente a fatos.

O motor só trata como relação revisada o efeito parceiro com `review_status: manually_reviewed` e evidência literal presente na descrição da habilidade. As relações candidatas são exibidas em área separada e não podem ser descritas como sinergias confirmadas. O banco possui quatro regras curadas, seis famílias de interação e oito tipos de provedor. O motor de candidatos verifica preparação por stun, abertura de defesa, amplificação de dano recebido, marca, suporte de recurso, proteção de aliado, contrajogo reativo e suporte de recarga. A análise de equipes avalia pares antes do trio, mostra lacunas e sinaliza pressão explícita de custo sobre aliados e possíveis interferências nominais.


A revisão ampliada de 03/12/2026 incluiu, além dos primeiros casos, Akimichi Chouji (Akimichi Pills), Hatake Kakashi (S) (Finishing Raikiri), Akatsuchi (S) (High Speed Assault e Golem), Raikage (S) (Lightning Release) e White Zetsu (S) (Clones Assault). Essa rodada corrigiu leituras candidatas que confundiam custo adicional da própria habilidade com custo imposto ao inimigo, além de registrar condições de alvo atordoado e pré-requisito de habilidade no turno anterior.


A rodada de 03/12/2026 também distinguiu custos impostos ao inimigo de custos adicionais do próprio usuário: Hidden Mist Technique (Zabuza) e Mind Shatter (Inoichi S) aumentam custos inimigos por classe; Raiton Gian (Kakuzu S) aumenta o custo das habilidades do inimigo atingido. Em contraste, Lava Wall (Mizukage S), Animal Path Summoning (Female Animal Path Pein S) e Human Bullet Tank (Shinobi Alliance Chouji S) possuem custos/efeitos ligados ao próprio usuário ou às habilidades do próprio personagem. Essas distinções impedem que disrupção inimiga seja confundida com suporte de recurso para aliados.


A detecção de referências internas entre habilidades foi corrigida em 03/12/2026. A leitura atual identifica 331 referências explícitas a outra habilidade em 133 variantes. Cada referência é uma pista de pré-requisito, aprimoramento ou sequência; ainda é necessário interpretar direção, condição, ordem e possibilidade de uso conjunto antes de tratá-la como combo funcional.


A rodada complementar de 03/12/2026 revisou integralmente as quatro habilidades de Abumi Zaku, as cinco habilidades de Aburame Shino (S), as cinco habilidades de Aburame Torune (S) e as quatro habilidades de Akadou Yoroi. A auditoria posterior confirmou 51 habilidades revisadas em 32 variantes (4,95% de 1.031), com evidências presentes literalmente nas descrições. A periodicidade dos 12 pontos de vida de Draining Assault de Akadou Yoroi não foi presumida, pois o texto não a define inequivocamente.


## 15. Estado consolidado — 03/12/2026

- Revisão manual de habilidades: 1.031/1.031 (100%).
- Efeitos: 1.728; condições: 5; total revisado: 1.733/1.733.
- Destinatários/alvos normalizados: 590; efeitos com múltiplos destinatários preservados em `recipient_options`: 86; alvos genéricos restantes: 0.
- Variantes catalogadas: 229; 228 possuem habilidades associadas e estão completas; Roshi permanece sem habilidades associadas no catálogo.
- Banco de sinergias: quatro regras curadas, seis famílias e oito tipos de provedor.
- Recomendador: usa apenas a coleção desbloqueada, ordenação lexicográfica e exibição de lacunas/riscos; eficácia competitiva ainda não validada.
- Simulador: ainda não implementado; só deve modelar mecânicas com regras verificadas.

A revisão individual das habilidades está concluída. Os tipos de efeito compostos foram preservados quando descrevem vários resultados da mesma habilidade; sua decomposição em componentes atômicos será feita apenas quando aumentar a precisão do motor, sem perder condições ou ressalvas.
