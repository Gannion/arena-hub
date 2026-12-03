# Refinamento da auditoria de janelas defensivas — 03/12/2026

## Reconciliação do estado

A contagem de **3.697 candidatos** mencionada durante a retomada não corresponde ao snapshot atualmente versionado em `main`. O arquivo `data/relacoes-sinergias-candidatas.json` contém **2.401 relações candidatas** no total.

Dentro dele, a família de janela defensiva contém:
- **92** relações `defense_window_followup`;
- **4** relações `defense_window_followup_conflict`;
- **96** pares no total;
- **24** provedores distintos;
- **4** consumidoras distintas.

Portanto, 3.697 deve ser tratado como contagem de uma varredura intermediária não persistida ou de outro conjunto, e não como número atual do grafo. Não foi encontrado artefato versionado que permita reconstruir essa lista bruta com segurança.

## Achado 1 — a família positiva está excessivamente generalizada

O gerador cruza cada uma das 24 provedoras com as mesmas quatro consumidoras:
- Rock Lee — High Speed Taijutsu;
- Jiraiya — Toad Oil Flame Bullet;
- Maito Gai (S) — Gai Nunchaku Style;
- Deva Path Pein (S) — Universal Pull.

Isso produz a matriz completa de 24 × 4. A compatibilidade real, porém, não é idêntica para as quatro consumidoras.

As três primeiras têm dano persistente (dano por 3, 2 e 3 turnos, respectivamente). Universal Pull é diferente: seu dano reativo de 20 só ocorre se o inimigo marcado usar uma nova habilidade ofensiva durante a janela de 1 turno. Assim, a relação com Universal Pull precisa verificar também se a provedora impede o inimigo de agir, e não apenas se remove redução de dano/invulnerabilidade.

## Achado 2 — conflito de gatilho não modelado

A matriz atual classifica como follow-up positivo todos os pares de Universal Pull, inclusive provedores que também atordoam o mesmo inimigo.

Casos que exigem reclassificação ou teste específico:
- **Yamanaka Ino — Change of Heart:** o alvo fica atordoado por 3 turnos. Isso conflita diretamente com a condição de Universal Pull, que exige que o alvo use uma nova habilidade ofensiva durante 1 turno.
- **Sandaime Hokage — Dead Demon Consuming Seal:** o alvo recebe atordoamento recorrente junto com o bloqueio defensivo. O gatilho de Universal Pull pode ficar indisponível durante a janela coincidente.
- **Tsuchi Kin — Needle and Bell Trap:** o alvo é atordoado por 1 turno; o bloqueio defensivo de 2 turnos depende de sequência com Illusion Bell Needles. A sobreposição com a janela reativa de Universal Pull precisa ser testada.
- **Sai (S) — Great Beast Painting: Snake:** atordoa habilidades Physical e Chakra por 1 turno. Como Universal Pull é Chakra, há conflito de classe durante a janela, embora o inimigo ainda possa ter outras classes de habilidade disponíveis.

Os casos de Ino e Sandaime são fortes candidatos a conflito de gatilho; Tsuchi Kin e Sai exigem ressalva de duração/classe. Não promover nenhum deles a regra confirmada sem validar a ordem no jogo.

## Achado 3 — rastreabilidade insuficiente do lado consumidor

Nos 96 pares, o campo `consumer_evidence` guarda somente um fragmento de dano (por exemplo, “causa 10 de dano”), enquanto `consumer_effect_type`, `consumer_effect_target`, `consumer_effect_trigger` e `consumer_effect_duration` ficam nulos.

Isso é insuficiente para auditar a janela:
- High Speed Taijutsu e Toad Oil Flame Bullet precisam manter o tipo de dano persistente e sua duração;
- Gai Nunchaku Style precisa distinguir o dano persistente do gatilho reativo contra inimigo que usa Physical contra Gai;
- Universal Pull precisa preservar o gatilho de nova habilidade ofensiva e a duração de 1 turno.

A relação deve apontar para o efeito manual revisado correto, não apenas para um trecho de dano encontrado na descrição.

## Critérios para o próximo refinamento

1. Separar a matriz em dois grupos: consumidores de dano persistente e consumidoras reativas.
2. Para dano persistente, exigir evidência estruturada de dano, destinatário inimigo, duração e compatibilidade de janela; manter Affliction separado de dano Physical/Chakra/Mental.
3. Para consumidoras reativas, verificar se o provedor paralisa o inimigo, atordoa a classe exigida ou remove a condição necessária para o gatilho.
4. Registrar conflitos de gatilho em família própria, sem convertê-los em sinergias positivas.
5. Preencher os campos de efeito do consumidor com os registros revisados manualmente correspondentes.
6. Manter candidatos sem evidência temporal suficiente como pendentes, em vez de presumir duração a partir de efeitos compostos.

## Status desta etapa

- Snapshot atual lido diretamente do GitHub.
- 96 pares defensivos reconciliados e agrupados.
- Quatro consumidoras e 24 provedoras identificadas.
- Lacuna de modelagem reativa identificada, com quatro provedores de atenção.
- Nenhuma relação foi promovida a sinergia confirmada.
- Nenhum dado do grafo foi alterado nesta etapa; a correção exige ajustar o gerador e adicionar regressões para impedir falsos positivos por atordoamento e evidência consumidora truncada.

## Próxima execução

Corrigir `scripts/gerar-grafo-sinergias.mjs` para:
- usar o efeito revisado específico da consumidora, preservando tipo, alvo, gatilho e duração;
- não classificar como follow-up positivo um provedor que impeça o gatilho reativo da consumidora;
- gerar uma relação de conflito condicional quando a janela defensiva vier acompanhada de stun incompatível;
- acrescentar testes para Change of Heart, Dead Demon Consuming Seal, Needle and Bell Trap e Great Beast Painting: Snake contra Universal Pull.

Em seguida, regenerar o grafo, validar os totais e executar a suíte de regressão antes de atualizar os relatórios gerais.


## Atualização de implementação — após a auditoria

O gerador `scripts/gerar-grafo-sinergias.mjs` foi atualizado:
- adiciona a família `defense_window_followup_trigger_conflict`;
- separa o gatilho reativo de Universal Pull da simples existência de dano;
- reclassifica como conflito os casos em que o provedor atordoa completamente o mesmo inimigo;
- mantém fora dessa reclassificação o atordoamento parcial de Sai (S), restrito a habilidades Physical/Chakra;
- passa o objeto de efeito revisado da consumidora para o grafo, preservando tipo, alvo e gatilho, em vez de enviar somente `{ evidence }`.

A suíte `scripts/testar-grafo-sinergias.mjs` foi ampliada para exigir:
- evidência/tipo/alvo consumidor preenchidos nas relações de janela defensiva;
- três conflitos de gatilho de Universal Pull com Change of Heart, Needle and Bell Trap e Dead Demon Consuming Seal;
- ausência desses mesmos pares na família positiva;
- ausência de falso conflito total com Great Beast Painting: Snake.

**Estado de validação:** os commits já dispararam o workflow oficial do GitHub Actions. A geração do grafo e a suíte de regressão ainda aguardam conclusão; os totais pós-regeneração não devem ser tratados como confirmados até o workflow terminar com sucesso.
