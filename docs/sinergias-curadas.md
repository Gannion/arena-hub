# Sinergias curadas — Arena Hub

Atualizado em 04/12/2026.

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

### 5. Suporte de chakra — consumidores com custo adicional ou escalonado

Foram adicionadas regras semânticas específicas para dez habilidades consumidoras, além da regra existente de Minato:

- Akimichi Chouji — **Akimichi Pills**: +2 chakra aleatório por uso, limitado a três pílulas.
- Cursed Seal Sasuke — **Cursed Seal**: no turno seguinte, Corrupt Chidori custa 1 chakra aleatório; Katon: Goukakyuu no Jutsu fica gratuito.
- Uchiha Itachi — **Mangekyo Sharingan**: dobra os custos de Amaterasu e Tsukuyomi durante o aprimoramento.
- Akatsuchi (S) — **High Speed Assault**: +1 chakra aleatório por três turnos após o uso.
- Akatsuchi (S) — **Golem**: +1 chakra aleatório por três turnos após o uso.
- Raikage (S) — **Lightning Release**: +1 chakra aleatório a cada ativação.
- Utakata (S) — **Soap Bubble**: passa a custar 1 chakra aleatório após a primeira habilidade ofensiva do alvo, até seu próximo uso.
- Hiruko (Sasori) (S) — **Poisonous Tail Stab**: +1 chakra aleatório por um turno após o uso.
- White Zetsu (S) — **Clones Assault**: +1 chakra aleatório com 3, 6 ou 9 clones.
- Edo Tensei Jinpachi (S) — **Silent Explosion**: +1 chakra aleatório se Explosive Tag Primer foi usada no turno anterior.

**Provedores reconhecidos:** Obito Sharingan (redução condicional de custo de habilidades ofensivas), One's Own Life Reincarnation (1 chakra aleatório permanente após a morte de Chiyo), Final Command (1 chakra aleatório por turno durante 2 turnos, com Yahiko a 25 de vida ou menos e morte na ativação), Spore Technique (1 chakra aleatório quando a defesa destrutível do aliado é destruída) e Man Animal Tatics (redução de 1 chakra aleatório após habilidade ofensiva inimiga atingir Kiba ou o aliado escolhido).

**Limites:** o suporte só é compatível quando o destinatário é o consumidor correto e a janela coincide. Chakra aleatório não é convertido em tipo fixo. O custo de Soap Bubble não deve ser atribuído a Bubble Prision: esta última aplica o gatilho, mas a habilidade que efetivamente recebe o custo é Soap Bubble. A lista de 50 cruzamentos candidatos corresponde a 10 consumidores × 5 provedores; não representa 50 sinergias confirmadas independentes.

## Utilitários independentes integrados ao detalhe das equipes

Os índices de utilidade são distintos das sinergias entre pares e agora são carregados pelo Montador e exibidos no detalhe das equipes:

- **13 provedores de remoção/limpeza**, separados por tipo: remoção de habilidades Affliction, remoção de dano Affliction, remoção de efeitos ofensivos, remoção de habilidades de dano e limpeza self-only.
- **28 provedores de disrupção contra inimigos**, cobrindo aumento/paralisação de cooldown, supressão de efeitos não-danosos, encerramento/cancelamento de habilidades, remoção/substituição de habilidades e supressão de cura/defesa.
- Destinatário e escopo são preservados. Limpeza self-only não é apresentada como suporte a aliado.
- Operações globais que também atingem aliados recebem aviso de efeito misto; não são tratadas como suporte exclusivamente ofensivo.
- Os utilitários contribuem para a cobertura tática das equipes, mas permanecem separados de relações de sinergia confirmadas. Não é criada uma habilidade consumidora artificial para justificar uma limpeza genérica.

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
