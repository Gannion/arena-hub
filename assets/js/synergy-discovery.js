(() => {
  "use strict";
  const start = document.querySelector("#start-synergy-search");
  if (!start) return;

  let activeRun = 0;
  let cancelled = false;
  let latestTeams = [];
  let expandedTeam = null;

  const $ = (selector) => document.querySelector(selector);
  const pairKey = (a, b) => [a, b].sort().join("|");
  const nameOf = (character) => character?.variant_name || character?.base_name || "Ninja";
  const labelFor = (relation, title) => title || ({
    damage_amplification: "Aumento de dano",
    cooldown_support: "Redução de tempo de recarga",
    protection_window: "Proteção para atacar",
    resource_support: "Ganho de chakra",
    immunity_support: "Imunidade a efeitos",
    cleanse_support: "Remoção de efeitos negativos",
    setup_payoff_stun: "Atordoamento seguido de ataque",
    defense_window_followup: "Ataque após abrir a defesa",
    counter_reflection_payoff: "Resposta com contra-ataque",
    enemy_skill_interference: "Interferência em habilidade inimiga",
    enemy_named_skill_termination_interference: "Encerramento que pode interromper um gatilho",
    enemy_cooldown_setup: "Aumento da recarga inimiga",
    enemy_skill_delay_timing_interaction: "Atraso de habilidade",
    enemy_ability_replacement_timing_interaction: "Substituição de habilidade",
    defense_disruption: "Quebra de defesa"
  }[relation] || String(relation || "Interação").replace(/[-_]+/g, " ").replace(/\\b\\w/g, (letter) => letter.toLocaleUpperCase("pt-BR")));

  function relationForRule(rule) {
    if (rule?.relation === "setup_payoff" && rule.provider_match?.kind === "enemy_stun") return "setup_payoff_stun";
    if (rule?.relation === "setup_payoff" && rule.provider_match?.kind === "enemy_damage_taken_amplification") return "damage_amplification";
    return rule?.relation || rule?.id || "reviewed_synergy";
  }

  function explainRelation(relation) {
    const provider = relation.providerAbilityName || "a habilidade de apoio";
    const consumer = (relation.consumerAbilityNames || [relation.consumerAbilityName || "a habilidade principal"]).join(", ");
    const type = relation.relation || "";
    if (/cooldown_support|cooldown/i.test(type)) {
      return provider + " pode reduzir ou reiniciar o tempo de recarga de " + consumer +
        ", permitindo tentar usá-la novamente mais cedo se o efeito alcançar esse aliado.";
    }
    if (/damage_amplification/i.test(type)) {
      return provider + " pode aumentar o dano causado por " + consumer + " quando as condições descritas na habilidade forem atendidas.";
    }
    if (/protection_window/i.test(type)) {
      return provider + " pode proteger o aliado durante a preparação ou execução de " + consumer + ".";
    }
    if (/resource_support/i.test(type)) {
      return provider + " pode fornecer chakra para ajudar a pagar o custo de " + consumer + ".";
    }
    if (/immunity_support/i.test(type)) {
      return provider + " pode proteger o aliado contra efeitos que atrapalhariam o uso de " + consumer + ".";
    }
    if (/cleanse_support/i.test(type)) {
      return provider + " pode remover um efeito negativo que esteja prejudicando o uso de " + consumer + ".";
    }
    if (/enemy_skill_interference|enemy_named_skill_termination_interference|enemy_skill_delay_timing_interaction|enemy_ability_replacement_timing_interaction/i.test(type)) {
      return provider + " pode interromper, atrasar ou substituir uma habilidade inimiga que também serve de gatilho para " + consumer + ". Isso pode impedir ou alterar a resolução esperada; trate como conflito potencial e confira a ordem dos efeitos.";
    }
    if (/enemy_cooldown_setup|enemy_ability_removal_followup/i.test(type)) {
      return provider + " pode limitar a resposta inimiga ou abrir uma janela para " + consumer + ", respeitando o alvo e a duração descritos.";
    }
    if (/setup_payoff_stun/i.test(type)) {
      return provider + " pode atordoar o alvo e criar uma oportunidade para usar " + consumer + ".";
    }
    if (/counter_reflection_payoff/i.test(type)) {
      return provider + " pode abrir uma oportunidade de resposta para " + consumer + ".";
    }
    return provider + " pode criar uma condição favorável para " + consumer + ". Confira o alcance, o alvo e a duração do efeito.";
  }

  const strategyDefinitions = [
    { id: "damage", label: "Amplificação e pressão", description: "Combina dano com vulnerabilidades ou abertura de defesa, sem presumir que todo bônus seja aplicável a qualquer classe.",
      relations: /damage_amplification|defense_disruption/ },
    { id: "control", label: "Preparação e controle", description: "Explora atordoamento, marcas, recarga e interferências que alteram a ação inimiga; condições e duração precisam coincidir.",
      relations: /setup_payoff_stun|setup_payoff_mark|enemy_cooldown_setup|enemy_ability_removal_followup/ },
    { id: "sustain", label: "Sustentação e proteção", description: "Reúne suporte de chakra, proteção, imunidade, limpeza e recarga para manter aliados ativos.",
      relations: /resource_support|protection_window|immunity_support|cleanse_support|cooldown_support/ },
    { id: "reactive", label: "Resposta reativa", description: "Aproveita counters, reflexões e gatilhos defensivos para responder às ações adversárias.",
      relations: /counter_reflection_payoff|defense_window_followup/ }
  ];

  function pairEvidenceScore(record, category) {
    if (!record) return 0;
    // Só pontua evidências da estratégia avaliada. Uma relação de atordoamento
    // não pode dar bônus oculto a equipes de dano, sustentação ou resposta reativa.
    return relationStrength(record, category);
  }

  function selectDiversePairSeeds(records, category, anchorId = "", limit = 24) {
    const remaining = records.filter((record) => relationStrength(record, category) > 0);
    const selected = [];
    const selectedKeys = new Set();
    const endpointCounts = new Map();
    const endpointUse = (record) => record.ids.filter((id) => id !== anchorId);
    // Seleção gulosa com penalidade de concentração: pares com força equivalente
    // alternam entre personagens em vez de favorecer sempre o mesmo consumidor
    // de uma regra revisada. A âncora fica fora da contagem, pois é obrigatória.
    while (selected.length < limit && remaining.length) {
      remaining.sort((a, b) => {
        const adjusted = (record) => {
          const endpoints = endpointUse(record);
          const concentration = endpoints.reduce((sum, id) => sum + (endpointCounts.get(id) || 0), 0);
          return relationStrength(record, category) / (1 + concentration);
        };
        return adjusted(b) - adjusted(a) ||
          relationStrength(b, category) - relationStrength(a, category) ||
          a.ids.slice().sort().join("|").localeCompare(b.ids.slice().sort().join("|"));
      });
      const next = remaining.shift();
      const key = next.ids.slice().sort().join("|");
      if (selectedKeys.has(key)) continue;
      selected.push(next);
      selectedKeys.add(key);
      endpointUse(next).forEach((id) => endpointCounts.set(id, (endpointCounts.get(id) || 0) + 1));
    }
    return selected;
  }

  function profileCacheFor(available) {
    const map = new Map();
    available.forEach((character) => map.set(character.id, profileCharacter(character)));
    return map;
  }

  function pairRecord(map, a, b) {
    const key = pairKey(a, b);
    if (!map.has(key)) map.set(key, { ids: [a, b], relations: [], reviewed: 0, conflicts: 0 });
    return map.get(key);
  }

  function teamUtilityRecords(ids) {
    const selected = new Set(ids);
    return {
      removal: (removalUtilityProviders || []).filter((item) => selected.has(item.character_variant_id)),
      disruption: (enemyDisruptionProviders || []).filter((item) => selected.has(item.character_variant_id))
    };
  }

  function teamUtilityScore(ids) {
    const utilities = teamUtilityRecords(ids);
    const removalTypes = new Set(utilities.removal.map((item) => item.utility_type));
    const safeDisruptionTypes = new Set(utilities.disruption
      .filter((item) => !/all_characters_including_allies|all_characters/i.test(String(item.target_scope || "")))
      .map((item) => item.operation));
    // Efeitos globais que também atingem aliados são risco misto, não utilidade positiva.
    return Math.min(3, removalTypes.size) + Math.min(3, safeDisruptionTypes.size);
  }

  function teamUtilityMarkup(ids) {
    const utilities = teamUtilityRecords(ids);
    const renderEntries = (items, kind) => items.map((item) => {
      const ability = abilitiesById.get(item.ability_id);
      const character = characters.find((entry) => entry.id === item.character_variant_id);
      const name = nameOf(character);
      const title = ability?.name || item.ability_name || item.ability_id;
      const scope = kind === "removal"
        ? (item.removal_scope || []).join(", ") + " · destinatário: " + (item.recipient_scope || "não especificado")
        : (item.operation || "disrupção") + " · alvo: " + (item.target_scope || "não especificado");
      const evidence = item.evidence || item.interpretation_notes || "";
      const caveats = [...(item.limitations || []), ...(item.caveats || []), ...(item.source_limitations || [])];
      const mixed = /all_characters_including_allies|all_characters/i.test(String(item.target_scope || ""));
      return '<li><b>' + escapeHtml(name + " — " + title) + '</b><p class="meta">' +
        escapeHtml(scope) + (mixed ? ' · <b>efeito global misto: também pode atingir aliados</b>' : '') +
        '</p><p class="meta">' + escapeHtml(evidence) + '</p>' +
        (caveats.length ? '<p class="meta">Limites: ' + escapeHtml(caveats.join("; ")) + '</p>' : '') +
        '</li>';
    }).join("");
    if (!utilities.removal.length && !utilities.disruption.length) {
      return '<section class="analysis-evidence"><strong>Utilidades táticas</strong><p class="meta">Nenhum utilitário de limpeza ou disrupção revisado foi identificado nos kits desta equipe. Isso não prova ausência de outras formas de resposta.</p></section>';
    }
    return '<section class="analysis-evidence"><strong>Utilidades táticas revisadas</strong>' +
      (utilities.removal.length ? '<h5>Remoção de efeitos negativos (' + utilities.removal.length + ')</h5><ul>' + renderEntries(utilities.removal, "removal") + '</ul>' : '') +
      (utilities.disruption.length ? '<h5>Disrupção contra inimigos (' + utilities.disruption.length + ')</h5><ul>' + renderEntries(utilities.disruption, "disruption") + '</ul>' : '') +
      '<p class="meta">Esses utilitários são exibidos separadamente das sinergias entre pares. Remover uma habilidade, remover dano Affliction, impedir efeitos benéficos, atrasar, encerrar e alterar a recarga são operações diferentes.</p></section>';
  }

  function addRelation(map, a, b, item) {
    if (!a || !b || a === b) return;
    const record = pairRecord(map, a, b);
    const signature = [item.relation, item.providerAbilityId, item.consumerAbilityId, item.reviewed ? "r" : "c"].join("|");
    if (record.relations.some((entry) => entry.signature === signature)) return;
    record.relations.push({ ...item, signature });
    if (item.reviewed) record.reviewed += 1;
    if (GRAPH_CONFLICT_RELATIONS.has(item.relation) || /conflict|suppression_conflict|trigger_conflict/i.test(item.relation || "")) record.conflicts += 1;
  }

  function relationCategory(relation) {
    const value = String(relation || "");
    return strategyDefinitions.find((strategy) => strategy.relations.test(value))?.id || "other";
  }

  function relationStrength(record, category) {
    if (!record) return 0;
    const strongestByRelation = new Map();
    record.relations.forEach((item) => {
      if (GRAPH_CONFLICT_RELATIONS.has(item.relation) || /conflict|suppression_conflict|trigger_conflict/i.test(item.relation || "")) return;
      const match = category ? Boolean(strategyDefinitions.find((strategy) => strategy.id === category)?.relations.test(item.relation || "")) : true;
      if (!match) return;
      // Evidência revisada vale mais, mas não pode dominar sozinha o ranking:
      // uma regra curada como exemplo não deve transformar seu consumidor em favorito.
      const strength = item.reviewed ? 2 : 1;
      strongestByRelation.set(item.relation, Math.max(strongestByRelation.get(item.relation) || 0, strength));
    });
    // Várias habilidades gerando candidatos da mesma família não devem inflar a nota do par.
    return [...strongestByRelation.values()].reduce((sum, strength) => sum + strength, 0);
  }

  function teamResourceConflictCount(ids, profiles) {
    if (typeof pairResourceConflicts !== "function") return 0;
    try {
      return pairResourceConflicts(ids.map((id) => profiles.get(id)).filter(Boolean)).length;
    } catch (error) {
      console.warn("Não foi possível avaliar conflitos de recurso da equipe:", error);
      return 0;
    }
  }

  function teamPairRecords(ids, pairMap) {
    return [[ids[0], ids[1]], [ids[0], ids[2]], [ids[1], ids[2]]]
      .map(([a, b]) => pairMap.get(pairKey(a, b))).filter(Boolean);
  }

  function teamCategoryScore(ids, pairMap, category) {
    return teamPairRecords(ids, pairMap).reduce((sum, record) => sum + relationStrength(record, category), 0);
  }

  function buildTeamSeeds(available, anchorId, pairMap, profiles, pinnedIds = []) {
    const availableIds = new Set(available.map((character) => character.id));
    const seeds = [];
    const categories = strategyDefinitions;
    if (pinnedIds.length === 2) {
      const thirdOptions = available.filter((character) => !pinnedIds.includes(character.id));
      categories.forEach((strategy) => {
        const ranked = thirdOptions.map((character) => {
          const ids = [...pinnedIds, character.id];
          const links = teamPairRecords(ids, pairMap);
          const conflicts = links.reduce((sum, record) => sum + record.conflicts, 0);
          const resourceConflicts = teamResourceConflictCount(ids, profiles);
          const roles = teamCoverage(ids.map((id) => profiles.get(id))).filter((role) => role.count > 0).length;
          const internal = ids.reduce((sum, id) => sum + explicitInternalCombos(id).length, 0);
          return { ids, score: teamCategoryScore(ids, pairMap, strategy.id) * 2 +
            roles * 2 + Math.min(internal, 4) + teamUtilityScore(ids) - conflicts * 8 - resourceConflicts * 10,
            resourceConflicts };
        }).sort((a, b) => b.score - a.score || a.ids[2].localeCompare(b.ids[2]));
        ranked.slice(0, 12).forEach((option) => seeds.push({ ...option, strategy }));
      });
      return seeds;
    }
    categories.forEach((strategy) => {
      const eligiblePairs = [...pairMap.values()].filter((record) =>
        record.ids.every((id) => availableIds.has(id)) &&
        (!anchorId || record.ids.includes(anchorId))
      );
      const candidatePairs = selectDiversePairSeeds(eligiblePairs, strategy.id, anchorId,
        anchorId ? 24 : 36); // Limite por família, com distribuição entre personagens em vez da ordem do JSON.
      if (!candidatePairs.length) return;
      for (const seed of candidatePairs) {
        const [a, b] = seed.ids;
        const thirdOptions = available.filter((character) =>
          character.id !== a && character.id !== b &&
          (!anchorId || a === anchorId || b === anchorId)
        ).map((character) => {
          const ids = [a, b, character.id];
          const links = teamPairRecords(ids, pairMap);
          const conflicts = links.reduce((sum, record) => sum + record.conflicts, 0);
          const resourceConflicts = teamResourceConflictCount(ids, profiles);
          const roles = teamCoverage(ids.map((id) => profiles.get(id))).filter((role) => role.count > 0).length;
          const internal = ids.reduce((sum, id) => sum + explicitInternalCombos(id).length, 0);
          return { character, ids, score:
            teamCategoryScore(ids, pairMap, strategy.id) * 10 +
            links.reduce((sum, record) => sum + pairEvidenceScore(record, strategy.id), 0) +
            roles * 2 + Math.min(internal, 4) + teamUtilityScore(ids) - conflicts * 8 - resourceConflicts * 10,
            resourceConflicts };
        }).sort((x, y) => y.score - x.score);
        thirdOptions.slice(0, 5).forEach((option) => {
          seeds.push({ ids: option.ids, strategy, score: option.score, resourceConflicts: option.resourceConflicts });
        });
      }
    });
    return seeds;
  }

  function makeFallbackTeams(available, anchorId, profiles, usedKeys, pinnedIds = []) {
    const ranked = available.map((character) => {
      const profile = profiles.get(character.id);
      return { character, roles: Object.keys(profile.roles).length,
        sequences: explicitInternalCombos(character.id).length,
        utilities: teamUtilityScore([character.id]), skills: profile.skills.length };
    }).sort((a, b) => b.roles - a.roles || b.utilities - a.utilities || b.sequences - a.sequences || b.skills - a.skills);
    const candidates = [];
    const addCandidate = (ids) => {
      if (ids.length !== 3 || new Set(ids).size !== 3) return;
      const key = ids.slice().sort().join("|");
      if (usedKeys.has(key) || candidates.some((item) => item.key === key)) return;
      const teamProfiles = ids.map((id) => profiles.get(id));
      const roles = teamCoverage(teamProfiles).filter((role) => role.count > 0).length;
      const utilities = teamUtilityScore(ids);
      const sequences = ids.reduce((sum, id) => sum + explicitInternalCombos(id).length, 0);
      const skills = teamProfiles.reduce((sum, profile) => sum + profile.skills.length, 0);
      const resourceConflicts = teamResourceConflictCount(ids, profiles);
      candidates.push({ key, ids, resourceConflicts,
        score: roles * 3 + utilities * 2 + Math.min(sequences, 6) + skills * 0.05 - resourceConflicts * 10 });
    };
    if (pinnedIds.length === 2) {
      ranked.filter((entry) => !pinnedIds.includes(entry.character.id)).slice(0, 24)
        .forEach((entry) => addCandidate([...pinnedIds, entry.character.id]));
    } else {
      const anchor = anchorId ? available.find((item) => item.id === anchorId) : null;
      const options = ranked.filter((entry) => !anchor || entry.character.id !== anchor.id)
        .slice(0, anchor ? 24 : 20).map((entry) => entry.character);
      if (anchor) {
        for (let i = 0; i < options.length; i += 1)
          for (let j = i + 1; j < options.length; j += 1) addCandidate([anchor.id, options[i].id, options[j].id]);
      } else {
        for (let i = 0; i < options.length; i += 1)
          for (let j = i + 1; j < options.length; j += 1)
            for (let k = j + 1; k < options.length; k += 1) addCandidate([options[i].id, options[j].id, options[k].id]);
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    return candidates.slice(0, 15).map((candidate, index) => ({
      ids: candidate.ids,
      strategy: { label: index === 0 ? "Cobertura complementar" : "Alternativa de cobertura",
        description: "Composição alternativa baseada na variedade de funções e recursos dos kits. Não foi encontrada evidência suficiente para classificá-la como sinergia confirmada." },
      score: candidate.score, resourceConflicts: candidate.resourceConflicts, fallback: true
    }));
  }

  function teamOverlapCount(a, b) {
    return a.ids.filter((id) => b.ids.includes(id)).length;
  }

  function selectionOverlapCount(a, b, anchorId, pinnedIds) {
    if (pinnedIds.length === 2) return teamOverlapCount(a, b);
    // Em busca focada, a âncora é comum por definição; medimos só a sobreposição
    // entre os outros dois integrantes para não repetir a mesma dupla com ela.
    if (anchorId) return a.ids.filter((id) => id !== anchorId && b.ids.includes(id)).length;
    return teamOverlapCount(a, b);
  }

  function selectThreeTeams(available, anchorId, pairMap, profiles, pinnedIds = []) {
    const seeds = buildTeamSeeds(available, anchorId, pairMap, profiles, pinnedIds);
    const unique = new Map();
    seeds.forEach((seed) => {
      const key = seed.ids.slice().sort().join("|");
      if (!unique.has(key) || unique.get(key).score < seed.score) unique.set(key, seed);
    });
    const ranked = [...unique.values()].sort((a, b) => b.score - a.score);
    const selected = [], extras = [], usedKeys = new Set(), usedStrategies = new Set();
    // As três sugestões principais devem ser composições realmente distintas.
    // Sem dupla obrigatória, nenhum integrante se repete entre as três equipes:
    // isso evita que um personagem favorecido por regras revisadas ou por heurísticas
    // genéricas ocupe várias vagas principais em toda busca.
    // Com dupla obrigatória, os dois fixados se repetem por definição; o terceiro varia.
    const primaryMaxOverlap = pinnedIds.length === 2 ? 2 : 0;
    for (const seed of ranked) {
      if (selected.length >= 3) break;
      const key = seed.ids.slice().sort().join("|");
      if (usedKeys.has(key) || usedStrategies.has(seed.strategy.id)) continue;
      if (selected.some((item) => selectionOverlapCount(item, seed, anchorId, pinnedIds) > primaryMaxOverlap)) continue;
      selected.push(seed); usedKeys.add(key); usedStrategies.add(seed.strategy.id);
    }
    const fallback = makeFallbackTeams(available, anchorId, profiles, usedKeys, pinnedIds);
    // Fallbacks também não repetem a dupla-base nas sugestões principais.
    for (const team of fallback) {
      if (selected.length >= 3) break;
      const key = team.ids.slice().sort().join("|");
      if (usedKeys.has(key) || selected.some((prior) => selectionOverlapCount(prior, team, anchorId, pinnedIds) > primaryMaxOverlap)) continue;
      selected.push(team); usedKeys.add(key);
    }
    for (const maxOverlap of [1, 2, 3]) {
      const remaining = ranked.filter((seed) => !usedKeys.has(seed.ids.slice().sort().join("|")));
      remaining.sort((a, b) => {
        const penalty = (team) => selected.concat(extras).reduce((sum, prior) => sum + teamOverlapCount(prior, team) * 8, 0);
        return (b.score - penalty(b)) - (a.score - penalty(a));
      });
      for (const seed of remaining) {
        if (selected.length + extras.length >= 18) break;
        if (selected.concat(extras).some((item) => teamOverlapCount(item, seed) > maxOverlap)) continue;
        extras.push(seed); usedKeys.add(seed.ids.slice().sort().join("|"));
      }
      if (selected.length + extras.length >= 18) break;
    }
    for (const maxOverlap of (pinnedIds.length === 2 ? [2, 3] : [1, 2, 3])) {
      for (const team of fallback) {
        if (selected.length + extras.length >= 18) break;
        const key = team.ids.slice().sort().join("|");
        if (usedKeys.has(key) || selected.concat(extras).some((prior) => teamOverlapCount(prior, team) > maxOverlap)) continue;
        extras.push(team); usedKeys.add(key);
      }
      if (selected.length + extras.length >= 18) break;
    }
    return selected.concat(extras).slice(0, 18);
  }

  const TEAM_EVIDENCE_KEY = "arenaHub:team-evidence:v1";
  function teamEvidenceFor(ids) {
    try {
      const key = ids.slice().sort().join("|");
      return JSON.parse(localStorage.getItem(TEAM_EVIDENCE_KEY) || "[]")
        .filter((item) => (item.teamIds || []).slice().sort().join("|") === key);
    } catch (_) { return []; }
  }
  function evidenceStatusMarkup(ids) {
    const records = teamEvidenceFor(ids);
    const simulated = records.filter((item) => item.kind === "simulation" || item.kind === "simulation_batch");
    const real = records.filter((item) => item.kind === "real_match" && item.evidenceReference);
    const simulationDetails = simulated.slice(0, 3).map((item) => {
      const summary = item.kind === "simulation_batch"
        ? item.count + " partidas · " + Number(item.winRate * 100).toFixed(1) + "% de vitórias simuladas · dano médio " + Number(item.metrics?.averageDamage || 0).toFixed(1)
        : "Partida manual · " + (item.outcome === "win" ? "vitória" : item.outcome === "loss" ? "derrota" : "empate") + " · " + item.rounds + " rodadas";
      return '<li class="meta">' + escapeHtml(new Date(item.simulatedAt).toLocaleString("pt-BR") + " · " + summary) + '</li>';
    }).join("");
    const realDetails = real.slice(0, 3).map((item) =>
      '<li class="meta">' + escapeHtml(item.date + " · " + (item.outcome === "win" ? "vitória" : item.outcome === "loss" ? "derrota" : "empate") +
        (item.opponent ? " · adversários: " + item.opponent : "") + " · " + item.notes + " · referência: " + item.evidenceReference) + '</li>'
    ).join("");
    return '<section class="analysis-evidence" data-evidence-status><strong>Estado das evidências desta composição</strong>' +
      '<p class="meta">Sugestão inicial · montada pela comparação das habilidades; ainda não foi comprovada em partidas.</p>' +
      (simulated.length ? '<p class="meta">Simulações · ' + simulated.length + ' registro(s) de simulação local. Resultados não equivalem a partidas reais.</p><ul>' + simulationDetails + '</ul>' :
        '<p class="meta">Simulações · ainda não há partidas simuladas registradas para esta equipe.</p>') +
      (real.length ? '<p class="meta">Partidas reais documentadas · ' + real.length + ' registro(s) informado(s) pelo jogador. Referências fornecidas não são verificadas automaticamente.</p><ul>' + realDetails + '</ul>' :
        '<p class="meta">Partidas reais · ainda não há registro documentado de uma partida desta equipe.</p>') +
      '</section>';
  }
  function recordRealMatch(detail, ids) {
    const form = detail.querySelector("[data-real-evidence-form]");
    if (!form) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = new FormData(form);
      const record = {
        kind: "real_match", teamIds: ids.slice().sort(), date: String(values.get("date") || ""),
        outcome: String(values.get("outcome") || ""), opponent: String(values.get("opponent") || "").trim(),
        notes: String(values.get("notes") || "").trim(),
        evidenceReference: String(values.get("evidenceReference") || "").trim(),
        recordedAt: new Date().toISOString(), source: "player_report"
      };
      if (!record.date || !record.notes || !record.evidenceReference) return;
      try {
        const records = JSON.parse(localStorage.getItem(TEAM_EVIDENCE_KEY) || "[]");
        records.unshift(record);
        localStorage.setItem(TEAM_EVIDENCE_KEY, JSON.stringify(records.slice(0, 200)));
        const status = detail.querySelector("[data-evidence-status]");
        if (status) status.outerHTML = evidenceStatusMarkup(ids);
        form.reset();
        const notice = detail.querySelector("[data-evidence-notice]");
        if (notice) notice.textContent = "Registro salvo neste navegador. A referência foi registrada, mas não verificada automaticamente.";
      } catch (error) {
        const notice = detail.querySelector("[data-evidence-notice]");
        if (notice) notice.textContent = "Não foi possível salvar o registro local.";
      }
    });
  }

  function renderTeams(teams, pairMap, profiles, anchorId, fullPool) {
    const target = $("#recommendations");
    latestTeams = teams;
    expandedTeam = null;
    if (!teams.length) {
      target.innerHTML = '<p class="meta">Não foi possível completar a equipe com os personagens desbloqueados. Confira sua coleção.</p>';
      return;
    }
    const extraCount = Math.max(0, teams.length - 3);
    target.innerHTML = '<p class="meta">' + (teams.length === 1
      ? 'Encontramos 1 opção para completar a dupla.'
      : 'Encontramos ' + teams.length + ' opções para comparar. As três primeiras são as sugestões principais. ' +
        (extraCount ? 'Há mais ' + extraCount + ' combinações alternativas disponíveis para explorar.' :
          'Não há outras combinações distintas com evidência ou cobertura suficiente nesta pool.')) +
      '</p><div class="synergy-team-grid">' + teams.map((team, index) => {
      const members = team.ids.map((id) => characters.find((character) => character.id === id)).filter(Boolean);
      return '<button class="synergy-team-card" type="button" data-team-index="' + index + '" aria-expanded="false"' +
        (index >= 3 ? ' hidden' : '') + '>' +
        '<div class="synergy-team-card-head"><strong>Equipe ' + (index + 1) + '</strong><span>' + escapeHtml(team.strategy.label) + '</span></div>' +
        '<div class="synergy-team-portraits">' + members.map((character) =>
          '<div class="synergy-team-member">' +
          (characterImage(character) ? imageMarkup(characterImage(character), nameOf(character), "synergy-team-portrait") :
            '<span class="synergy-team-placeholder">' + escapeHtml(nameOf(character).slice(0, 1)) + '</span>') +
          '<span>' + escapeHtml(nameOf(character)) + '</span></div>'
        ).join("") + '</div><span class="synergy-team-open">Ver estratégia e análise ↗</span></button>';
    }).join("") + '</div>' +
      (extraCount ? '<button class="action-button" type="button" data-toggle-more-teams aria-expanded="false">Ver mais combinações (' + extraCount + ')</button>' : '') +
      '<div id="synergy-team-detail" class="synergy-team-detail" hidden></div>' +
      '<p class="analysis-disclaimer">As equipes usam somente personagens desbloqueados. Alternativas de cobertura não são apresentadas como sinergias confirmadas; todas as combinações ainda precisam ser testadas em partidas.</p>';

    const moreButton = target.querySelector("[data-toggle-more-teams]");
    moreButton?.addEventListener("click", () => {
      const expanded = moreButton.getAttribute("aria-expanded") === "true";
      target.querySelectorAll("[data-team-index]").forEach((card) => {
        if (Number(card.dataset.teamIndex) >= 3) card.hidden = expanded;
      });
      moreButton.setAttribute("aria-expanded", String(!expanded));
      moreButton.textContent = expanded ? "Ver mais combinações (" + extraCount + ")" : "Mostrar menos combinações";
    });

    target.querySelectorAll("[data-team-index]").forEach((button) => {
      button.addEventListener("click", () => {
        const index = Number(button.dataset.teamIndex);
        const team = latestTeams[index];
        if (!team) return;
        const detail = $("#synergy-team-detail");
        if (expandedTeam === index) {
          expandedTeam = null;
          detail.hidden = true;
          detail.innerHTML = "";
          button.setAttribute("aria-expanded", "false");
          return;
        }
        expandedTeam = index;
        target.querySelectorAll("[data-team-index]").forEach((card) => card.setAttribute("aria-expanded", "false"));
        button.setAttribute("aria-expanded", "true");
        detail.hidden = false;
        const members = team.ids.map((id) => characters.find((character) => character.id === id));
        const links = teamPairRecords(team.ids, pairMap);
        const utilityMarkup = teamUtilityMarkup(team.ids);
        const relationMarkup = links.length ? links.map((record) => {
          const names = record.ids.map((id) => nameOf(characters.find((character) => character.id === id)));
          const grouped = new Map();
          record.relations.forEach((relation) => {
            const key = [relation.relation, relation.relationTitle || "", relation.providerAbilityId || relation.providerAbilityName || "", relation.reviewed ? "reviewed" : "candidate"].join("|");
            if (!grouped.has(key)) grouped.set(key, { ...relation, consumerAbilityNames: [], caveats: [] });
            const item = grouped.get(key);
            const consumerName = relation.consumerAbilityName || relation.consumerAbilityId;
            if (consumerName && !item.consumerAbilityNames.includes(consumerName)) item.consumerAbilityNames.push(consumerName);
            (relation.caveats || []).forEach((caveat) => { if (!item.caveats.includes(caveat)) item.caveats.push(caveat); });
          });
          const summaries = [...grouped.values()].slice(0, 5).map((relation) => {
            const status = relation.reviewed ? "Interação conferida nas descrições" : "Possível combinação";
            const abilities = relation.consumerAbilityNames.length
              ? " Pode ajudar nas habilidades " + relation.consumerAbilityNames.join(", ") + "."
              : "";
            const limits = relation.caveats?.length ? " Limite: " + relation.caveats.slice(0, 1).join(" ") : "";
            return status + ": " + (relation.providerAbilityName || "Habilidade de apoio") +
              abilities + " " + explainRelation(relation) + limits;
          });
          return '<div class="synergy-team-link"><strong>' + escapeHtml(names.join(" ↔ ")) +
            '</strong><p class="meta">' + escapeHtml(summaries.join(" ")) + '</p></div>';
        }).join("") : '<p class="meta">Não encontramos uma interação específica entre estes três personagens. A equipe foi montada porque seus personagens oferecem recursos diferentes; isso não significa que tenham um combo comprovado.</p>';
        let analysisMarkup = '';
        let analysisError = '';
        try {
          analysisMarkup = renderTeamAnalysis({ character_ids: team.ids });
        } catch (error) {
          console.error('Falha ao montar análise detalhada da equipe:', error);
          analysisError = '<section class="analysis-evidence"><strong>Análise detalhada indisponível</strong><p class="meta">O detalhamento automático encontrou um erro: ' +
            escapeHtml(error?.message || String(error)) +
            '. As relações listadas acima continuam disponíveis; este erro não deve impedir a abertura do restante da equipe.</p></section>';
        }
        detail.innerHTML = '<div class="synergy-team-detail-head"><div><h4>' + escapeHtml(team.strategy.label) +
          '</h4><p class="meta">' + escapeHtml(team.strategy.description) + '</p></div><button class="action-button" type="button" data-close-team>Fechar</button></div>' +
          '<div class="synergy-team-members-line">' + members.map((character) => '<span>' + escapeHtml(nameOf(character)) + '</span>').join(' · ') + '</div>' +
          '<section class="analysis-evidence"><strong>Plano estratégico da equipe</strong><p class="meta">' +
          escapeHtml(team.strategy.description) + '</p><p class="meta">' +
          (team.resourceConflicts ? '<b>Atenção:</b> foram identificados ' + team.resourceConflicts + ' conflito(s) de custo de recurso com base nas interpretações revisadas. ' : '') +
          (team.fallback ? 'Esta composição foi montada por cobertura dos kits; não foi encontrada evidência suficiente para classificá-la como sinergia confirmada.' :
            'A estratégia foi selecionada pelas relações registradas entre os integrantes e pela variedade de recursos encontrados nas habilidades.') +
          '</p></section><h5>Como as habilidades dos integrantes podem interagir</h5>' + relationMarkup +
          evidenceStatusMarkup(team.ids) +
          '<details class="analysis-evidence"><summary>Registrar evidência de partida real</summary>' +
          '<form data-real-evidence-form class="real-evidence-form">' +
          '<label>Data da partida<input class="field" type="date" name="date" required value="' + new Date().toISOString().slice(0,10) + '"></label>' +
          '<label>Resultado<select class="field" name="outcome"><option value="win">Vitória</option><option value="loss">Derrota</option><option value="draw">Empate</option></select></label>' +
          '<label>Equipe adversária (opcional)<input class="field" name="opponent" maxlength="120" placeholder="Nomes dos três ninjas"></label>' +
          '<label>O que aconteceu?<textarea class="field" name="notes" required minlength="8" placeholder="Descreva a interação observada e o resultado."></textarea></label>' +
          '<label>Referência da evidência<input class="field" name="evidenceReference" required placeholder="URL, nome do print ou identificador"></label>' +
          '<button class="action-button" type="submit">Salvar registro real</button><p class="meta" data-evidence-notice>O registro fica neste navegador e é informado pelo jogador; não há verificação automática.</p>' +
          '</form></details>' + utilityMarkup + analysisMarkup + analysisError +
          '<div class="synergy-team-actions"><button class="action-button primary-action" type="button" data-use-team>Usar no Montador</button>' +
          '<button class="action-button" type="button" data-test-team>Testar no simulador</button></div>';
        recordRealMatch(detail, team.ids);
        detail.querySelector("[data-close-team]")?.addEventListener("click", () => {
          expandedTeam = null;
          detail.hidden = true;
          detail.innerHTML = "";
          button.setAttribute("aria-expanded", "false");
        });
        detail.querySelector("[data-test-team]")?.addEventListener("click", () => {
          document.dispatchEvent(new CustomEvent("arenaHub:simulate-team", { detail: { teamIds: team.ids.slice() } }));
        });
        detail.querySelector("[data-use-team]")?.addEventListener("click", () => {
          team.ids.forEach((id, slot) => { $("#team-slot-" + (slot + 1)).value = id; });
          $("#team-name").value = "Equipe sugerida " + (index + 1);
          document.querySelector('[data-tab="builder"]')?.click();
          $("#team-name").focus();
        });
        detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  function runDiscovery() {
    const anchorId = $("#synergy-anchor")?.value || "";
    const pinnedIds = [$("#synergy-required-first")?.value || "", $("#synergy-required-second")?.value || ""].filter(Boolean);
    const fullPool = Boolean($("#synergy-full-pool")?.checked);
    const banMode = Boolean($("#synergy-ban-mode")?.checked);
    const bannedIds = banMode && typeof window.ArenaHubGetBannedCharacterIds === "function"
      ? window.ArenaHubGetBannedCharacterIds() : new Set();
    const available = characters.filter((character) =>
      unlockedCharacterIds.has(character.id) && !bannedIds.has(character.id));
    const target = $("#recommendations");
    const progress = $("#synergy-progress");
    const cancel = $("#cancel-synergy-search");

    if (banMode && (pinnedIds.some((id) => bannedIds.has(id)) || (anchorId && bannedIds.has(anchorId)))) {
      target.innerHTML = '<p class="meta">Um personagem obrigatório ou principal está marcado como banido. Retire-o da lista de banimentos ou escolha outro.</p>';
      return;
    }
    if (pinnedIds.length === 1) {
      target.innerHTML = '<p class="meta">Escolha os dois personagens obrigatórios ou limpe a seleção para usar a busca normal.</p>';
      return;
    }
    if (new Set(pinnedIds).size !== pinnedIds.length) {
      target.innerHTML = '<p class="meta">Escolha dois personagens diferentes para a missão.</p>';
      return;
    }
    if (pinnedIds.some((id) => !unlockedCharacterIds.has(id))) {
      target.innerHTML = '<p class="meta">Os dois personagens obrigatórios precisam estar desbloqueados na coleção.</p>';
      return;
    }
    if (pinnedIds.length === 2 ? available.length < 3 : available.length < 4) {
      target.innerHTML = pinnedIds.length === 2
        ? '<p class="meta">A dupla está definida, mas falta pelo menos um terceiro personagem desbloqueado para completar a equipe.</p>'
        : '<p class="meta">Marque pelo menos quatro ninjas como desbloqueados para comparar até três equipes diferentes.</p>';
      return;
    }
    if (!fullPool && !anchorId && pinnedIds.length !== 2) {
      target.innerHTML = '<p class="meta">Escolha um ninja principal ou ative a análise completa da pool.</p>';
      return;
    }
    if (anchorId && !unlockedCharacterIds.has(anchorId)) {
      target.innerHTML = '<p class="meta">O ninja principal precisa estar desbloqueado na Minha coleção.</p>';
      return;
    }

    const runId = ++activeRun;
    cancelled = false;
    start.disabled = true;
    cancel.hidden = false;
    progress.hidden = false;
    progress.textContent = pinnedIds.length ? "Preparando sugestões para a dupla obrigatória…" : (fullPool ? "Preparando análise completa da pool…" : "Preparando análise do ninja escolhido…");
    target.innerHTML = '<p class="meta">Vamos analisar as relações em pequenos lotes. Você pode navegar pelo Arena Hub enquanto o processamento continua.</p>';

    const unlockedIds = new Set(available.map((character) => character.id));
    const byId = new Map(available.map((character) => [character.id, character]));
    const graphTasks = synergyGraphCandidates.filter((item) =>
      unlockedIds.has(item.consumer_character_variant_id) &&
      unlockedIds.has(item.provider_character_variant_id) &&
      item.consumer_character_variant_id !== item.provider_character_variant_id &&
      // No modo focado, a âncora limita as equipes sugeridas, não as relações
      // avaliadas: também precisamos enxergar sinergias entre os outros dois integrantes.
      item.relation !== "cooldown_support"
    );
    const ruleTasks = [];
    synergyRules.forEach((rule) => {
      if (!unlockedIds.has(rule.consumer_character_variant_id)) return;
      available.forEach((provider) => {
        if (provider.id === rule.consumer_character_variant_id) return;
        if (rule.provider_match.required_character_variant_id &&
            provider.id !== rule.provider_match.required_character_variant_id) return;
        if (!fullPool && !pinnedIds.length && provider.id !== anchorId && rule.consumer_character_variant_id !== anchorId) return;
        ruleTasks.push({ rule, provider });
      });
    });

    const pairMap = new Map();
    let cursor = 0;
    const total = graphTasks.length + ruleTasks.length;
    const profiles = profileCacheFor(available);
    const batchSize = fullPool ? 36 : 20;

    const finish = () => {
      if (runId !== activeRun || cancelled) return;
      const teams = selectThreeTeams(available, pinnedIds.length ? "" : (fullPool ? "" : anchorId), pairMap, profiles, pinnedIds);
      renderTeams(teams, pairMap, profiles, pinnedIds.length ? "" : anchorId, fullPool);
      if (typeof window.ArenaHubRecordDiscovery === "function") {
        window.ArenaHubRecordDiscovery(teams.slice(0, 3), { source: banMode ? "Modo banimento" : "Busca de sinergias" });
      }
      start.disabled = false;
      cancel.hidden = true;
      progress.textContent = (pinnedIds.length ? "Busca da dupla concluída" : (fullPool ? "Análise completa concluída" : "Análise focada concluída")) +
        " · " + cursor.toLocaleString("pt-BR") + " relações verificadas · " + teams.length + " equipes montadas";
    };

    const processBatch = () => {
      if (runId !== activeRun || cancelled) return;
      const stopAt = Math.min(cursor + batchSize, total);
      while (cursor < stopAt) {
        if (cursor < graphTasks.length) {
          const item = graphTasks[cursor];
          addRelation(pairMap, item.consumer_character_variant_id, item.provider_character_variant_id, {
            relation: item.relation,
            providerAbilityId: item.provider_ability_id,
            consumerAbilityId: item.consumer_ability_id,
            providerAbilityName: abilitiesById.get(item.provider_ability_id)?.name || item.provider_ability_id,
            consumerAbilityName: abilitiesById.get(item.consumer_ability_id)?.name || item.consumer_ability_id,
            reason: item.reason,
            caveats: item.caveats || [],
            reviewed: false
          });
        } else {
          const task = ruleTasks[cursor - graphTasks.length];
          const consumer = byId.get(task.rule.consumer_character_variant_id);
          const provider = task.provider;
          const matches = semanticSynergyMatches([profiles.get(consumer.id), profiles.get(provider.id)]);
          matches.filter((match) => match.rule.id === task.rule.id).forEach((match) => {
            match.providerHits.forEach((hit) => addRelation(pairMap, consumer.id, provider.id, {
              relation: relationForRule(task.rule),
              relationTitle: task.rule.title,
              providerAbilityId: hit.ability.id,
              consumerAbilityId: match.consumerAbility.id,
              providerAbilityName: hit.ability.name,
              consumerAbilityName: match.consumerAbility.name,
              reason: task.rule.notes || task.rule.title,
              caveats: hit.effect.limitations || [],
              reviewed: true
            }));
          });
        }
        cursor += 1;
      }
      const percent = total ? Math.round(cursor / total * 100) : 100;
      progress.textContent = (pinnedIds.length ? "Analisando opções para a dupla obrigatória" : (fullPool ? "Analisando toda a pool" : "Analisando " + nameOf(byId.get(anchorId)))) +
        " · " + percent + "% · " + pairMap.size + " pares com relações";
      if (cursor < total) window.setTimeout(processBatch, 0);
      else finish();
    };

    if (!total) {
      finish();
      return;
    }
    window.setTimeout(processBatch, 0);
  }

  const requiredFirst = $("#synergy-required-first");
  const requiredSecond = $("#synergy-required-second");
  const refreshRequiredCharacters = () => {
    [requiredFirst, requiredSecond].forEach((select) => {
      if (!select) return;
      const previous = select.value;
      select.innerHTML = '<option value="">Não definido</option>' + characters
        .filter((character) => unlockedCharacterIds.has(character.id))
        .map((character) => '<option value="' + escapeHtml(character.id) + '">' + escapeHtml(nameOf(character)) + '</option>').join("");
      if ([...select.options].some((option) => option.value === previous)) select.value = previous;
      else select.value = "";
    });
  };
  refreshRequiredCharacters();
  window.addEventListener("arenaHub:data-ready", refreshRequiredCharacters);
  window.addEventListener("arenaHub:collection-updated", refreshRequiredCharacters);
  start.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    runDiscovery();
  }, true);

  $("#cancel-synergy-search")?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    cancelled = true;
    activeRun += 1;
    start.disabled = false;
    $("#cancel-synergy-search").hidden = true;
    $("#synergy-progress").textContent = "Análise pausada. A navegação continua disponível.";
  }, true);
})();