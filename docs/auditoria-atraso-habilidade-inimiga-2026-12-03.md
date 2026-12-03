# Auditoria de atraso de habilidade inimiga — 03/12/2026

## Descoberta

A habilidade **Sage Art: White Rage**, de Sennin Kabuto (S), não apenas aumenta cooldowns e paralisa os inimigos. Durante sua janela, se um inimigo usar uma nova habilidade ofensiva, essa habilidade é atrasada por 1 turno e, no turno seguinte, substituída por **Sage Art: Mystical Palm**.

Isso não deve ser confundido com cancelamento imediato de habilidade Delayed. O evento altera a janela de resolução e pode deslocar ou substituir uma habilidade depois de iniciada.

## Relações identificadas

Foram gerados **12 candidatos** na família `enemy_skill_delay_timing_interaction`, cruzando White Rage com os mesmos consumidores que reagem ao uso de uma nova habilidade ofensiva:

- Inuzuka Tsume (S) — Summon: Kuromaru
- Maki (S) — Weighted Net Scroll
- Orochimaru (S) — Snake Horde
- Utakata (S) — Soap Bubble
- True Art Deidara (S) — C2: Dragon
- Sasori of the Red Sand (S) — Poison Gas
- Sasori of the Red Sand (S) — Iron Sand
- Deva Path Pein (S) — Universal Pull
- Shinobi Alliance Kakashi (S) — Lightning Transmission Cable
- Shinobi Alliance Kiba (S) — Three Headed Wolf
- Edo Tensei Fuguki (S) — Ranged Supression
- Edo Tensei Hanzo (S) — Poison Sickle

## Interpretação

A relação é de risco temporal, não de sinergia positiva automática:
- Se o gatilho reativo é registrado no início do uso da habilidade inimiga, o efeito pode ocorrer antes do atraso.
- Se o gatilho só é registrado na resolução, o atraso pode deslocar o evento para outro turno.
- A substituição no turno seguinte pode impedir a resolução original ou alterar o efeito que seria aplicado.
- A paralisia de 1 turno pode impedir o inimigo de iniciar a habilidade durante a janela.

## Salvaguardas

- Atraso não é cancelamento: a habilidade pode ainda resolver depois de 1 turno.
- Não misturar a família com `enemy_skill_interference`, que cobre cancelamento/terminação de habilidades Delayed.
- Não misturar com `enemy_named_skill_termination_interference`, que cobre a terminação condicional de habilidades Action/Control por Toad Oil Projectile.
- A família foi adicionada aos riscos semânticos exibidos pelo Montador e à síntese de conflitos/temporização do trio.

## Testes

O teste de regressão verifica os 12 consumidores e exige que cada relação preserve a descrição completa de White Rage, incluindo atraso de 1 turno e substituição por Sage Art: Mystical Palm. O workflow oficial #292 terminou com sucesso após gerar e validar o grafo.

## Teste em partida necessário

Para cada tipo de gatilho reativo, testar:
1. Ativar a consumidora antes de White Rage.
2. Aplicar White Rage e fazer o inimigo iniciar uma habilidade ofensiva.
3. Verificar se o gatilho reativo ocorre no uso, no atraso ou na resolução.
4. Verificar se a habilidade original resolve no turno seguinte ou se Sage Art: Mystical Palm a substitui.
5. Repetir com habilidades Action, Delayed e Instant, sem extrapolar a regra de uma classe para outra.
