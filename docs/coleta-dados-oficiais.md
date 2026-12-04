# Coleta de dados oficiais do Naruto Arena Classic

**Status:** primeira execução real validada em 03/12/2026; snapshots em staging, promoção para os dados canônicos pendente.  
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

- O coletor foi implementado a partir da estrutura documentada publicamente pelo projeto comunitário [Naruto Arena Team Builder](https://github.com/Brunkx1/naruto-arena-team-builder) e executado com sucesso contra o site atual em 03/12/2026. Mudanças futuras na estrutura do site ainda podem exigir ajustes.
- O site pode alterar nomes de bundles, formato do catálogo ou estrutura das missões. Nesses casos, o script falha de forma explícita e preserva os JSONs canônicos.
- A identificação de versão depende do código público do cliente. Se não for encontrada, o snapshot registra a versão como desconhecida.
- Missões temporárias, skins e condições específicas precisam ser analisadas para não confundir recompensas cosméticas com desbloqueio de personagens.
- A coleta não substitui a conferência das notas oficiais de balanceamento.

## Próxima validação

Após cada execução, conferir:

1. Quantidade de personagens e nomes duplicados.
2. Se todas as variantes (normal e `(S)`) aparecem separadamente.
3. Se cada personagem contém as quatro habilidades esperadas e se os textos/custos/cooldowns estão preservados.
4. Quantidade de missões, grupos e objetivos.
5. Se as missões de desbloqueio, missões temporárias e Skin Missions estão representadas corretamente.
6. Diferenças entre o snapshot coletado e os registros já mantidos no Arena Hub.

Somente depois dessa revisão será criado o conversor para os schemas canônicos.


## Primeira execução validada — 03/12/2026

A coleta foi executada com sucesso no GitHub Actions, sem exigir computador local. O workflow verificou a sintaxe do script, consultou o site oficial e salvou os snapshots em `data/importacao-oficial/`.

Identificadores observados:

- Build do site: `aTMGsfcl-sS_HOxFtYPht`
- Versão do catálogo: `9f0bdafd370987e702632bd47ec5d724c20e3684`
- Chunk de personagens: `static/chunks/pages/ingame-862df5e9bf30cf64.js`
- Chunk de missões: `static/chunks/6876-d5078ed822418b60.js`

Contagens obtidas:

| Conjunto | Resultado |
|---|---:|
| Personagens/variantes | 228 |
| Habilidades no catálogo | 1.031 |
| Personagens sem array de habilidades | 0 |
| Nomes duplicados no catálogo | 0 |
| Missões extraídas | 239 |
| Missões com recompensa de personagem | 206 |
| Missões com recompensa de borda de perfil | 33 |
| Missões com pré-requisitos registrados | 169 |
| Grupos de missão | 34 |
| Tipos de objetivo encontrados | 2 (`win`, `useSkill`) |

As missões estão distribuídas em 10 categorias gerais, incluindo `Skin Missions`. Os 34 grupos são chaves da estrutura de agrupamento do jogo; não devem ser confundidos com as 10 categorias.

A amostra foi conferida para variantes importantes: Tsunade, Tsunade (S), Shinobi Alliance Tsunade (S), Haruno Sakura, Haruno Sakura (S) e Shinobi Alliance Sakura (S) aparecem como registros distintos, cada um com seu conjunto próprio de habilidades.

### O que esses números significam — e o que não significam

- A coleta técnica funcionou e os dados atuais foram obtidos diretamente do site oficial.
- Os 1.031 registros de habilidade são a soma das habilidades presentes nos 228 personagens; não representam necessariamente 1.031 habilidades únicas.
- Os 239 registros incluem missões de desbloqueio, missões de skins e recompensas de borda de perfil. Nem todas desbloqueiam personagens.
- O catálogo retornou 4 a 8 habilidades por personagem. Não se deve impor automaticamente um limite fixo de quatro.
- A coleta não confirma, por si só, que cada missão esteja ativa hoje ou que seus requisitos sejam os mesmos de patches anteriores.
- O snapshot continua em staging e ainda não foi promovido para os JSONs canônicos do Arena Hub.

### Próxima etapa

Construir um conversor com IDs internos estáveis, preservar textos originais e metadados do jogo, separar missões de personagem/skin/borda, mapear recompensas e pré-requisitos, e validar os dados contra os schemas antes de importar qualquer registro canônico.


### Estado atual do staging — 03/12/2026

A execução real foi concluída e os snapshots estão versionados em `data/importacao-oficial/`. O catálogo bruto retornou 228 variantes e 1.031 habilidades; a base canônica contém 229 variantes, incluindo Roshi sem array de habilidades. Essa diferença deve ser reconciliada antes da promoção. As 239 missões extraídas incluem recompensas de personagem, borda e missões de skin, portanto ainda precisam ser separadas e verificadas por tipo de recompensa, pré-requisito e grupo. A coleta técnica está concluída; a conversão/validação semântica das missões e a promoção controlada para os arquivos canônicos permanecem pendentes.


## Atualização após Major Update 2.1.4 — 04/12/2026

A coleta oficial executada em 04/12/2026 concluiu com sucesso no GitHub Actions. O novo snapshot registra **236 variantes e 253 missões** (35 grupos), no build de catálogo `712c45bec73c34cec9261733dfea36dd8ee0cee5`.

A comparação nominal com os 228 registros canônicos identificou oito variantes novas, todas anunciadas na Major Update 2.1.4: Mitarashi Anko (S), Shinobi Alliance Ohnoki (S), Shinobi Alliance Ay (S), Edo Tensei Hizashi (S), Edo Tensei Han (S), Edo Tensei Utakata (S), Edo Tensei Madara (S) e ET Susanoo Madara (S). Elas somam **40 habilidades**.

Os 8 personagens e 40 conjuntos de habilidades foram preservados em `data/importacao-oficial/revisao-major-update-2.1.4.json`, com estado `pending_manual_interpretation`. **Não foram inseridos no catálogo canônico nem no grafo de sinergias**: cada habilidade precisa receber interpretação individual de efeitos, destinatários, classes, gatilhos, duração e condições, seguida dos validadores. Assim, os 1.031 registros atualmente revisados continuam íntegros, mas não representam ainda cobertura completa do roster pós-2.1.4.
