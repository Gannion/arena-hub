# Coleta de dados oficiais do Naruto Arena Classic

**Status:** coletor inicial implementado; execução real pendente.  
**Fonte primária:** https://www.naruto-arena.site/

## Objetivo

Obter os dados públicos que o próprio cliente do jogo utiliza, reduzindo a dependência do Naruto Helper e evitando snapshots históricos desatualizados.

## O que o coletor faz

Execute na raiz do repositório, com Node.js 18 ou superior:

```bash
node scripts/coletar-dados-oficiais.mjs
```

O script:

1. Consulta a página pública e identifica o build atual do Next.js.
2. Localiza o bundle da página de seleção e identifica a versão do catálogo, quando disponível.
3. Consulta `/api/selection-catalog`, endpoint documentado no projeto comunitário Naruto Arena Team Builder como a fonte do catálogo usado pelo jogo.
4. Localiza os dados de missões nos bundles públicos e converte apenas literais de dados para JSON, sem executar JavaScript do site.
5. Salva os resultados em `data/importacao-oficial/`.

Arquivos gerados:

- `catalogo-personagens.json`: snapshot bruto de personagens e habilidades.
- `missoes-extraidas.json`: grupos e missões extraídos do bundle, quando localizados.
- `resumo-coleta.json`: contagens, versão, duplicidades e avisos.
- `manifesto-coleta.json`: URLs e identificadores técnicos usados na coleta.

## Segurança e integridade

- Não solicita usuário ou senha.
- Não acessa dados de conta.
- Não executa os bundles do jogo; lê os arquivos como texto e converte literais reconhecidos.
- Não altera `data/personagens.json`, `data/habilidades.json`, `data/missoes.json` ou `data/fontes.json`.
- Os arquivos coletados são staging, não dados aprovados. Não devem ser publicados na enciclopédia sem comparação, normalização de variantes, validação das habilidades e vínculo com fontes.

## Limitações conhecidas

- O coletor foi implementado a partir da estrutura documentada publicamente pelo projeto comunitário [Naruto Arena Team Builder](https://github.com/Brunkx1/naruto-arena-team-builder), mas ainda precisa ser executado contra o site atual.
- O site pode alterar nomes de bundles, formato do catálogo ou estrutura das missões. Nesses casos, o script falha de forma explícita e preserva os JSONs canônicos.
- A identificação de versão depende do código público do cliente. Se não for encontrada, o snapshot registra a versão como desconhecida.
- Missões temporárias, skins e condições específicas precisam ser analisadas para não confundir recompensas cosméticas com desbloqueio de personagens.
- A coleta não substitui a conferência das notas oficiais de balanceamento.

## Próxima validação

Após executar o script, conferir:

1. Quantidade de personagens e nomes duplicados.
2. Se todas as variantes (normal e `(S)`) aparecem separadamente.
3. Se cada personagem contém as quatro habilidades esperadas e se os textos/custos/cooldowns estão preservados.
4. Quantidade de missões, grupos e objetivos.
5. Se as missões de desbloqueio, missões temporárias e Skin Missions estão representadas corretamente.
6. Diferenças entre o snapshot coletado e os registros já mantidos no Arena Hub.

Somente depois dessa revisão será criado o conversor para os schemas canônicos.
