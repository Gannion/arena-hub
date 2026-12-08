# Auditoria — remoção de habilidades (2026-12-08)

## O que foi implementado

A mecânica `effect_removal` agora distingue três operações diferentes:

- `all_offensive_effects`: limpeza de estados/efeitos ofensivos rastreados por origem. Mantém o comportamento anterior; não remove habilidades do repertório.
- `offensive_abilities`: remove permanentemente do repertório da unidade as habilidades classificadas pelo perfil de classe do motor como ofensivas.
- `defensive_abilities`: remove permanentemente as habilidades que trazem a classe explícita `Helpful`. Essa é a interpretação conservadora disponível no catálogo: não presume que toda habilidade Mental ou toda habilidade sem dano seja defensiva.

As habilidades removidas:
- deixam de aparecer em `availableSkills`;
- não são escolhidas pela IA;
- são recusadas pelo resolvedor de ações, mesmo se a interface enviar manualmente o ID removido.

A normalização reconhece evidências literais de “habilidades ofensivas” e “habilidades defensivas”, além de preservar “efeitos ofensivos” como limpeza de estados.

## Casos oficiais contemplados

- **Sennin Naruto (S) — Sage Revitalization:** remove habilidades ofensivas próprias e cura. O escopo “habilidades ofensivas próprias” agora é interpretado como remoção de habilidades, não como limpeza de efeitos.
- **Uzumaki Kushina — Adamantine Sealing Chains:** remove habilidades defensivas do inimigo. A remoção é limitada a habilidades explicitamente marcadas como `Helpful`; outras classes não são inferidas como defensivas.

## Limitações mantidas de propósito

- Remoção condicional, temporária, por uso ou por alvo ainda não é simulada por este suporte; o escopo implementado é remoção imediata e permanente.
- “Defensiva” não é inferida de palavras no nome, cura, ausência de dano ou classe Mental. Só a classe `Helpful` é considerada evidência suficiente neste primeiro recorte.
- Não se confunde remoção de habilidade com stun, cooldown, substituição ou limpeza de efeitos ativos.
- Dano próprio condicionado a cada habilidade futura permanece fora do escopo; o motor agora o rejeita em vez de cobrar o dano imediatamente. Isso mantém Fifth Gate Opening fora da lista de habilidades simuláveis até que o gatilho e a proteção não letal sejam modelados em conjunto.
- O catálogo completo precisa passar pela validação de elegibilidade; esta implementação não autoriza marcar automaticamente todas as habilidades que mencionem remoção como simuláveis.

## Testes de regressão adicionados

- Normalização e elegibilidade da remoção de habilidades ofensivas próprias.
- Normalização e elegibilidade da remoção de habilidades defensivas.
- Remoção efetiva de habilidade ofensiva própria.
- Remoção de habilidade Helpful inimiga sem remover habilidade ofensiva.
- Bloqueio de tentativa de reutilização de habilidade removida.

## Validação

Commit de validação mais recente: `dc0db7f10ece8a966425b64d25d1cf205d7c65e3`.

GitHub Actions: **12/12 verificações aprovadas**, incluindo o teste que garante que dano próprio condicionado a habilidade futura não seja cobrado imediatamente.

GitHub Actions: **12/12 verificações aprovadas**, incluindo `testar-simulador` e `cobertura-simulador`.
