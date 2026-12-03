# Importação de dados do Naruto Helper

**Status:** investigação da fonte e preparação da importação  
**Decisão:** não importar snapshots antigos como se fossem dados atuais.

## Fonte de consulta atual

- Helper em uso: https://na-helper.vercel.app/
- A página pública consultada apresenta o catálogo de personagens e filtros por classes, energia e efeitos.
- Na consulta, a página não apresentou exportação pública de dados, número de versão, changelog ou data de atualização publicada.
- A data em que o Arena Hub consulta o Helper não deve ser tratada como data de atualização do próprio Helper.

## Repositório público histórico encontrado

- Código: https://github.com/Patryqss/NA-Helper
- Arquivo de dados: `frontend/src/allChars.json`
- Última alteração identificada nesse arquivo: **02/08/2022**.
- O snapshot contém 313 registros de personagens, 1.453 habilidades principais/alternativas e campos de missão em parte dos registros.
- O commit que adicionou o arquivo tem a mensagem `Remove API fetching; Upload all chars; Add notice`.

### Por que não importar esse arquivo diretamente

O snapshot é útil para entender o formato de dados utilizado por uma versão anterior do Helper, mas é antigo em relação às atualizações atuais do Naruto Arena Classic. Importá-lo como base vigente poderia registrar habilidades, personagens e missões desatualizados como se fossem atuais.

O arquivo também usa IDs numéricos/compostos próprios do Helper. Esses IDs não devem ser usados como IDs permanentes do Arena Hub sem uma tabela de correspondência e validação.

A comparação com o catálogo visível na página atual já demonstra a defasagem: variantes como `Shinobi Alliance Tsunade (S)` e `Shinobi Alliance Sakura (S)` aparecem no Helper atual, mas não existem no snapshot de 2022. Isso confirma que o arquivo antigo não cobre o elenco atual.

## Estratégia de importação

1. Usar a página atual do Helper como referência para personagens e habilidades.
2. Obter o conjunto atual de dados por um meio público e verificável, preferencialmente exportação disponibilizada pelo próprio projeto ou arquivo de dados publicado pelo mantenedor.
3. Se não houver exportação, capturar os dados por lotes a partir das fichas visíveis, mantendo o texto original e a variante exata.
4. Converter os dados para os schemas do Arena Hub, gerando IDs internos estáveis.
5. Vincular cada habilidade à variante correta, incluindo habilidades alternativas, custos, cooldowns, classes e descrições.
6. Registrar a origem, data de consulta e versão conhecida. Quando a versão do Helper não for publicada, manter essa informação como desconhecida.
7. Validar contagem de personagens, duplicidades, referências quebradas e amostras de habilidades antes de publicar cada lote.

## Regras de qualidade

- Personagens normais e versões `(S)` são variantes diferentes.
- Não preencher aldeia, classe ou requisito de missão por inferência.
- Não transformar os campos de missão do snapshot antigo em missões atuais sem validação.
- Preservar a descrição original da habilidade; classificações internas são complementares.
- Uma alteração detectada no Helper não substitui a verificação de mudanças oficiais de balanceamento.
- Manter histórico de importação para permitir comparar versões e corrigir divergências.

## Decisão atual

A coleta de dados deve priorizar a fonte primária do próprio jogo, não o Naruto Helper. Foi implementado `scripts/coletar-dados-oficiais.mjs`, que consulta o catálogo oficial e tenta extrair as missões dos bundles públicos, salvando tudo em staging sem alterar os JSONs canônicos. Consulte `docs/coleta-dados-oficiais.md`.

O Helper continua útil como fonte comunitária secundária para comparar descrições, filtros e eventuais divergências. O snapshot histórico de 2022 permanece descartado como base atual.
