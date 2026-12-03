# Base de dados do Arena Hub

Esta pasta contém os conjuntos de dados versionados usados pela aplicação.

## Arquivos
- `personagens.json`: personagens e variantes jogáveis; cada variante possui um ID próprio.
- `habilidades.json`: habilidades vinculadas ao ID exato de uma variante.
- `missoes.json`: missões, requisitos e recompensas de desbloqueio.
- `fontes.json`: referências e evidências que sustentam os registros.

## Convenções
- Não cadastrar informação sem fonte rastreável.
- Usar `null` ou status pendente quando um campo ainda não foi confirmado.
- Não misturar variantes normais e `(S)`.
- Preservar o texto original da habilidade além de qualquer classificação interna.
- Não preencher este conjunto com exemplos fictícios: os registros devem corresponder ao jogo.
- Atualizações devem manter o formato JSON válido e incrementar a versão do esquema somente quando a estrutura mudar.

Os conjuntos começam vazios intencionalmente. A ausência de registros não significa que o jogo não possua esses conteúdos; significa que ainda não foram cadastrados e verificados no Arena Hub.
