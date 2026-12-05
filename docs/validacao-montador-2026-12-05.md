# Validação do Montador — 05/12/2026

## Resultado

A validação estrutural do novo motor de descoberta foi concluída no GitHub Actions em 05/12/2026.

- Workflow de validação: [#47557593320](https://github.com/Gannion/arena-hub/actions/runs/47557593320) — sucesso.
- O build e a publicação do GitHub Pages foram disparados para o mesmo commit; verificar a conclusão do deploy no workflow correspondente.
- O teste novo `scripts/testar-discovery-sinergias.mjs` passou junto com sintaxe, interpretações, cobertura semântica, regras, grafo, Montador anterior e Major Update 2.1.4.

## Problemas encontrados e corrigidos

### 1. Regras curadas não entravam corretamente no ranking por estratégia

O catálogo usa a família semântica genérica `setup_payoff`, mas o ranking do Montador separa relações mais específicas, como `setup_payoff_stun` e `damage_amplification`. As regras curadas de Konan (S), Kakashi (S) e Kurenai + Itachi podiam aparecer como revisadas no detalhe, mas não contribuíam para as estratégias correspondentes.

Correção: normalizar a família no momento em que a regra é incorporada ao grafo do Montador, preservando o schema canônico:
- Konan (S) → `setup_payoff_stun`
- Kakashi (S) → `setup_payoff_stun`
- Kurenai + Itachi → `damage_amplification`

### 2. Busca gulosa examinava somente o primeiro par por estratégia

A construção de equipes encerrava a busca após o primeiro par elegível em cada estratégia. Isso podia ignorar parceiros alternativos com relações revisadas e combinações melhores com o terceiro integrante.

Correção: avaliar até 12 pares candidatos mais fortes por estratégia e comparar as opções de terceiro integrante antes de selecionar as equipes. O limite mantém o custo controlado na análise completa da pool.

### 3. Cobertura de testes do novo Montador

O teste anterior `testar-montador-equipes.mjs` cobria principalmente o gerador legado em `app.js`. Foi adicionado um teste específico para `synergy-discovery.js`, cobrindo:
- normalização de regras curadas para as categorias do ranking;
- peso superior para relações revisadas;
- avaliação de mais de um parceiro para a mesma estratégia;
- seleção de alternativas em uma pool controlada.

## Pendências que não podem ser declaradas concluídas

### Validação em partidas reais

Continuam pendentes os 28 casos do plano `plano-validacao-em-partida-2026-12-03.md`:
- P0: 10 casos de risco alto de ordem, duração, counter e imunidade;
- P1: 10 casos de cooldown e recurso;
- P2: 8 casos de dependências, supressão, cancelamento e substituição.

Esses casos exigem executar partidas e registrar resultados. Testes de código ou descrições de habilidades não substituem essa evidência. Nenhum caso foi marcado como confirmado nesta auditoria.

### Cobertura do catálogo pós-2.1.4

O catálogo canônico continua com 228 variantes, enquanto o snapshot oficial de staging registra 236. As oito variantes novas permanecem em fila de revisão e não devem ser tratadas como disponíveis pelo motor até passarem pela revisão de habilidades e relações.

## Critério de conclusão

O Montador está aprovado nos testes estruturais atuais, mas não está certificado quanto à eficácia competitiva. As recomendações continuam sendo hipóteses apoiadas por evidência textual e semântica até a conclusão dos testes em partidas reais.
