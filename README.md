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

A investigação do Naruto Helper identificou um snapshot histórico de 2022 com 313 personagens e 1.453 habilidades, mas ele não será importado como base atual. A importação em massa aguarda acesso verificável aos dados atuais do Helper. Consulte `docs/importacao-naruto-helper.md`.

O cadastro de habilidades ainda está vazio intencionalmente. As missões têm registros-piloto documentados, com requisitos pendentes quando não foram publicados. Os módulos Missões, Minha coleção e Montador permanecem desativados até que seus fluxos estejam implementados e testados.

## Fontes iniciais

- Site oficial do Naruto Arena Classic: https://www.naruto-arena.site/
- Arquivo oficial de atualizações: https://www.naruto-arena.site/news-archive
- Naruto Helper: https://na-helper.vercel.app/
