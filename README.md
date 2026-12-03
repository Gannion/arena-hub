# Arena Hub

MVP gratuito para organizar informações e ferramentas de Naruto Arena Classic.

## Estrutura atual

- `index.html`: página e navegação principal.
- `assets/css/style.css`: identidade visual e layout responsivo.
- `assets/js/app.js`: carregamento, busca, filtros e ficha resumida da enciclopédia.
- `data/personagens.json`: registros de personagens/variantes.
- `data/fontes.json`: catálogo de fontes usadas para validar os registros.

## Princípios de dados

1. Não inventar habilidades, requisitos de missões, recompensas ou condições de desbloqueio.
2. Cada afirmação relevante deve apontar para uma fonte identificável.
3. Separar o personagem-base de suas variantes (incluindo versões normais e (S)).
4. Registrar a missão de obtenção na ficha do ninja: requisitos, personagens necessários, número de vitórias e recompensa/desbloqueio, somente quando verificados.
5. Não deduzir requisitos de missão pela ordem cronológica do anime.
6. Diferenciar informação confirmada, pendente, em disputa e retirada.
7. Priorizar recursos gratuitos durante o MVP. Os dados pessoais da coleção deverão permanecer no navegador nesta fase.

## Estado do MVP

A enciclopédia tem busca por nome/variante/vila, filtro por status e ficha expansível com fontes. Missões, coleção e montador permanecem desativados até que seus dados e fluxos estejam implementados e testados.

## Fontes iniciais

- Site oficial do Naruto Arena Classic: https://www.naruto-arena.site/
- Naruto Helper: https://na-helper.vercel.app/
