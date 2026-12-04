(() => {
  "use strict";
  const button = document.querySelector("#start-synergy-search");
  if (!button) return;

  // Intercepta o clique antes do listener antigo e mantém a navegação livre entre lotes.
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    runAnchoredDiscovery();
  }, true);

  function runAnchoredDiscovery() {
    const anchorId = document.querySelector("#synergy-anchor")?.value || "";
    const available = characters.filter((character) => unlockedCharacterIds.has(character.id));
    const target = document.querySelector("#recommendations");
    const progress = document.querySelector("#synergy-progress");
    const cancel = document.querySelector("#cancel-synergy-search");
    const start = document.querySelector("#start-synergy-search");

    if (!anchorId) {
      target.innerHTML = '<p class="meta">Escolha um ninja principal. A busca focada evita varrer toda a coleção e reduz o tempo de processamento.</p>';
      return;
    }
    if (!unlockedCharacterIds.has(anchorId)) {
      target.innerHTML = '<p class="meta">O ninja principal precisa estar marcado como desbloqueado na Minha coleção.</p>';
      return;
    }
    if (available.length < 2) {
      target.innerHTML = '<p class="meta">Marque pelo menos dois ninjas como desbloqueados para procurar parceiros.</p>';
      return;
    }

    const runId = ++synergyDiscoveryRun;
    synergyDiscoveryCancelled = false;
    start.disabled = true;
    cancel.hidden = false;
    progress.hidden = false;
    progress.textContent = "Preparando a busca focada…";
    target.innerHTML = '<p class="meta">A análise pode levar algum tempo. Ela continuará em pequenos lotes; você pode navegar pelo Arena Hub enquanto isso.</p>';

    const byId = new Map(available.map((character) => [character.id, character]));
    const graphTasks = synergyGraphCandidates.filter((item) =>
      item.consumer_character_variant_id !== item.provider_character_variant_id &&
      (item.consumer_character_variant_id === anchorId || item.provider_character_variant_id === anchorId) &&
      byId.has(item.consumer_character_variant_id) && byId.has(item.provider_character_variant_id)
    );
    const ruleTasks = [];
    synergyRules.forEach((rule) => {
      const consumerId = rule.consumer_character_variant_id;
      if (!byId.has(consumerId)) return;
      if (consumerId !== anchorId && rule.provider_match.required_character_variant_id !== anchorId) return;
      const providers = available.filter((character) =>
        character.id !== consumerId &&
        (!rule.provider_match.required_character_variant_id ||
          character.id === rule.provider_match.required_character_variant_id) &&
        (character.id === anchorId || consumerId === anchorId)
      );
      providers.forEach((provider) => ruleTasks.push({ rule, provider }));
    });

    const total = graphTasks.length + ruleTasks.length;
    if (!total) {
      start.disabled = false;
      cancel.hidden = true;
      progress.textContent = "Busca concluída · nenhuma relação cadastrada para esse ninja entre os desbloqueados.";
      target.innerHTML = '<p class="meta">Não há relações cadastradas para esse ninja com os parceiros atualmente desbloqueados. Isso não significa que ele não tenha combinações possíveis; significa que a base ainda não registra uma relação verificável.</p>';
      return;
    }

    const profileCache = new Map();
    const getProfile = (id) => {
      if (!profileCache.has(id)) profileCache.set(id, profileCharacter(byId.get(id)));
      return profileCache.get(id);
    };
    const results = [];
    const seen = new Set();
    let cursor = 0;
    const batchSize = 4;

    const finish = (message) => {
      start.disabled = false;
      cancel.hidden = true;
      progress.textContent = message;
      if (!results.length) renderSynergyDiscoveryResults([], anchorId);
    };

    const processBatch = () => {
      if (runId !== synergyDiscoveryRun || synergyDiscoveryCancelled) return;
      const stopAt = Math.min(cursor + batchSize, total);
      while (cursor < stopAt) {
        if (cursor < graphTasks.length) {
          const item = graphTasks[cursor];
          const key = item.consumer_ability_id + "|" + item.provider_ability_id + "|" + item.relation;
          if (!seen.has(key)) {
            seen.add(key);
            const consumer = byId.get(item.consumer_character_variant_id);
            const provider = byId.get(item.provider_character_variant_id);
            results.push({
              consumerId: consumer.id, providerId: provider.id,
              consumerName: consumer.variant_name || consumer.base_name,
              providerName: provider.variant_name || provider.base_name,
              consumerAbilityName: abilitiesById.get(item.consumer_ability_id)?.name || item.consumer_ability_id,
              providerAbilityName: abilitiesById.get(item.provider_ability_id)?.name || item.provider_ability_id,
              relation: item.relation, reason: item.reason,
              providerEvidence: item.provider_evidence, consumerEvidence: item.consumer_evidence,
              caveats: item.caveats || [],
              notes: "Relação candidata; confira alvo, classe, duração, custos e sequência."
            });
          }
        } else {
          const task = ruleTasks[cursor - graphTasks.length];
          const consumer = byId.get(task.rule.consumer_character_variant_id);
          const provider = task.provider;
          const matches = semanticSynergyMatches([getProfile(consumer.id), getProfile(provider.id)]);
          matches.filter((match) => match.rule.id === task.rule.id).forEach((match) => {
            match.providerHits.forEach((hit) => {
              const key = match.consumerAbility.id + "|" + hit.ability.id + "|reviewed";
              if (seen.has(key)) return;
              seen.add(key);
              results.push({
                reviewed: true, title: task.rule.title,
                consumerId: consumer.id, providerId: provider.id,
                consumerName: consumer.variant_name || consumer.base_name,
                providerName: provider.variant_name || provider.base_name,
                consumerAbilityName: match.consumerAbility.name,
                providerAbilityName: hit.ability.name,
                description: task.rule.consumer_condition.description,
                reason: task.rule.notes,
                providerEvidence: hit.effect.evidence,
                consumerEvidence: match.consumerAbility.description_raw,
                caveats: hit.effect.limitations || [],
                notes: "Grau de confiança: " + task.rule.confidence + ". Base: " + task.rule.evidence_level + "."
              });
            });
          });
        }
        cursor += 1;
      }
      results.sort((a, b) => Number(Boolean(b.reviewed)) - Number(Boolean(a.reviewed)));
      if (cursor === total || cursor % 20 === 0) renderSynergyDiscoveryResults(results, anchorId);
      progress.textContent = "Analisando " + (byId.get(anchorId).variant_name || byId.get(anchorId).base_name) +
        " · " + Math.round(cursor / total * 100) + "% · " + results.length + " relação(ões) encontradas";
      if (cursor < total) window.setTimeout(processBatch, 0);
      else finish("Busca concluída · " + results.length + " relação(ões) encontradas");
    };
    window.setTimeout(processBatch, 0);
  }

  // O botão de cancelamento também interrompe imediatamente o próximo lote.
  const cancel = document.querySelector("#cancel-synergy-search");
  cancel?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    synergyDiscoveryCancelled = true;
    synergyDiscoveryRun += 1;
    document.querySelector("#start-synergy-search").disabled = false;
    cancel.hidden = true;
    document.querySelector("#synergy-progress").textContent =
      "Busca pausada. A navegação continua disponível; você pode iniciar outra busca quando quiser.";
  }, true);
})();