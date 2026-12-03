# Arena Hub

MVP gratuito para organizar informações e ferramentas de Naruto Arena Classic.

## Estrutura atual

- `index.html`: página e navegação principal.
- `assets/css/style.css`: identidade visual e layout responsivo.
- `assets/js/app.js`: carregamento dos conjuntos de dados, busca, filtros e fichas expansíveis.
- `data/personagens.json`: personagens e variantes jogáveis.
- `data/habilidades.json`: habilidades vinculadas ao ID exato da variante.
- `data/missoes.json`: missões, requisitos e recompensas de desbloqueio.
- `data/fontes.json`: fontes e evidências dos registros.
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

As habilidades oficiais já estão cadastradas e vinculadas a cada variante. O módulo Missões está ativo e dividido em duas sessões: Missões de personagens (206 registros) e Missões cosméticas (33 registros, incluindo skins, títulos/ranks e outras recompensas visuais). Ambas oferecem busca textual e visualização dos objetivos, pré-requisitos e personagens necessários. Minha coleção está ativa: o usuário marca manualmente os personagens desbloqueados, com persistência local no navegador e backup por exportação/importação JSON. O Montador está ativo para criar, salvar e excluir equipes de três ninjas, usando exclusivamente personagens desbloqueados na coleção. Coleção e equipes compartilham persistência local e backup JSON. Análise de equipes: o Montador classifica cobertura textual de dano, controle, proteção, sustentação, suporte à equipe e pressão em área. Também identifica referências explícitas entre habilidades dentro do kit de uma mesma variante. Sugestões de trios usam apenas personagens desbloqueados e priorizam cobertura de funções; não são simulações nem evidência de taxa de vitória. A base atual não contém combos cruzados entre personagens comprovados. Roshi está cadastrado com evidência reportada pelo usuário, aguardando reconciliação com o endpoint público.

## Fontes iniciais

- Site oficial do Naruto Arena Classic: https://www.naruto-arena.site/
- Arquivo oficial de atualizações: https://www.naruto-arena.site/news-archive
- Naruto Helper: https://na-helper.vercel.app/


### Sinergias semânticas
O Montador cruza condições e custos das habilidades com efeitos de outros personagens. As primeiras regras cobrem a preparação de alvos atordoados para Konan (S) e o suporte de recursos para os custos crescentes de Flying Thunder God de Namikaze Minato. Geração de chakra, redução de custo e remoção/roubo de chakra inimigo são categorias distintas. As sugestões mostram as descrições e fontes que justificam a relação; não representam taxa de vitória.


### Leitura tática das habilidades
A enciclopédia agora exibe sinais táticos candidatos em 11 dimensões, com trechos das descrições que justificam cada pista. Esses marcadores são heurísticos e exigem revisão; não são sinergias confirmadas. As regras estratégicas curadas continuam separadas em `data/sinergias.json`.


### Interpretação estrutural das habilidades
O projeto mantém uma camada separada de interpretações candidatas com alvo, destinatário, gatilho, duração e trecho de evidência. O analisador de equipes usa essa camada para evitar confundir, por exemplo, chakra recebido pelo próprio ninja com chakra concedido a um aliado, ou remoção de chakra inimigo com transferência de recurso. Em 03/12/2026, 21 habilidades já passaram por revisão manual individual. O cruzamento de parceiros do Montador agora considera somente efeitos marcados como `manually_reviewed`; candidatos heurísticos não são apresentados como compatibilidades confirmadas.
