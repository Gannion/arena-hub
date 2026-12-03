# Sinergias curadas — Arena Hub

Atualizado em 03/12/2026.

Este documento registra as regras semânticas curadas do motor. Uma regra descreve compatibilidade entre efeitos; não comprova taxa de vitória nem garante que a sequência seja executável em qualquer partida.

## Níveis de evidência

- **Direct:** a descrição nomeia explicitamente a outra habilidade ou o efeito.
- **Semantic:** a compatibilidade é inferida de efeitos revisados, classes, alvos e condições com justificativa explícita.
- **Candidate:** há um encaixe plausível, mas alvo, ordem, recurso, classe ou duração ainda precisam ser testados.

## Regras atuais

### 1. Konan (S) — Sword of Paper + atordoamento

- Consumidora: Konan (S), **Sword of Paper**.
- Condição: causa 10 de dano adicional se o inimigo estiver atordoado.
- Provedor aceito: qualquer habilidade revisada que atordoe habilidades do inimigo.
- Família: preparação e aproveitamento.
- Evidência: condição e bônus constam na descrição de Sword of Paper.
- Limite: o stun precisa atingir o mesmo inimigo e continuar ativo no momento do ataque. Confirmar as classes afetadas pelo stun provedor.

### 2. Namikaze Minato — Flying Thunder God + suporte de chakra

- Consumidora: Namikaze Minato, **Flying Thunder God**.
- Condição: após o uso, custa 1 chakra aleatório adicional pelos próximos 3 turnos e causa 15 de dano adicional.
- Provedor aceito: habilidade que concede chakra a um aliado ou reduz o custo de habilidades de um aliado.
- Família: suporte de recurso.
- Evidência: custo crescente explícito em Flying Thunder God.
- Limite: Space-Time Kunai Scatter é sustentação interna do próprio Minato. Roubar/remover chakra do inimigo não é geração para Minato, salvo transferência expressa. Conferir tipo de chakra, destinatário e duração.

### 3. Hatake Kakashi (S) — Finishing Raikiri + atordoamento

- Consumidora: Hatake Kakashi (S), **Finishing Raikiri**.
- Condição: +10 dano se o mesmo inimigo estiver atordoado ou se Lightning Beast Fang tiver sido usada nele no turno anterior.
- Provedor aceito: habilidade de outro personagem que atordoe o inimigo.
- Família: preparação e aproveitamento.
- Evidência: bônus condicional explícito na descrição de Finishing Raikiri.
- Limite: o stun deve afetar o mesmo alvo e estar ativo no momento do ataque. Lightning Beast Fang é uma rota alternativa interna ao kit de Kakashi (S), não um parceiro externo.

### 4. Yuhi Kurenai + Uchiha Itachi — Tree Binding Death + Tsukuyomi

- Consumidora: Uchiha Itachi, **Tsukuyomi** (Mental, 20 de dano).
- Provedora: Yuhi Kurenai, **Demonic Illusion: Tree Binding Death**.
- Condição: após Kurenai counterar com sucesso a primeira habilidade Physical ou Chakra usada nela ou em um aliado, o inimigo counterado recebe o dobro de dano de habilidades Mental por 2 turnos.
- Família: preparação e aproveitamento.
- Evidência: Tsukuyomi é classificada como Mental e causa dano; Tree Binding Death especifica a amplificação de dano Mental.
- Limite: Kurenai precisa obter o counter bem-sucedido; Itachi precisa atingir exatamente o inimigo counterado dentro da janela de 2 turnos. A regra restringe o provedor à habilidade exata de Kurenai.

## Famílias cobertas pelo motor

1. Preparação e aproveitamento.
2. Suporte de recurso.
3. Suporte reativo.
4. Janela de proteção.
5. Controle e contrajogo.
6. Sequência interna de kit.

O motor também suporta oito tipos de provedor: stun inimigo, recurso/custo para aliado, ruptura de defesa inimiga, amplificação de dano recebido, marca inimiga, proteção/cura de aliado, counter/reflexão reativa e suporte de cooldown para aliado.

## Limitações e validação

- Relações automáticas continuam classificadas como candidatas.
- A mesma habilidade precisa atingir o alvo esperado e respeitar classe, custo, duração e ordem.
- Variantes normais e (S) são personagens distintos.
- Compatibilidade semântica não equivale a eficácia competitiva.
- O script scripts/validar-sinergias.mjs valida IDs, variantes, classes, evidências e suporte do motor; o GitHub Actions executa essa validação junto com a checagem de sintaxe da aplicação e o validador de interpretações.
