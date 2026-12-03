# Arena Hub — Modelo de dados inicial

**Status:** proposta técnica v0.1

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
1. Revisar este modelo à luz das regras reais do jogo.
2. Criar os arquivos de dados versionados no repositório.
3. Cadastrar um pequeno lote-piloto de variantes e habilidades com fontes.
4. Validar a estrutura antes de ampliar para o elenco completo.

Este documento é uma proposta de estrutura, não uma base de dados preenchida nem uma afirmação de que habilidades e missões já foram verificadas.
