(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  let initialized = false;
  let data = null;
  let match = null;
  let selectedTeams = null;
  let seedCounter = 101;
  let lastRecordedMatch = null;
  const EVIDENCE_KEY = "arenaHub:team-evidence:v1";
  function saveTeamEvidence(record) {
    try {
      const records = JSON.parse(localStorage.getItem(EVIDENCE_KEY) || "[]");
      records.unshift(record);
      localStorage.setItem(EVIDENCE_KEY, JSON.stringify(records.slice(0, 200)));
    } catch (error) { console.warn("Não foi possível salvar evidência local:", error); }
  }

  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const characterName = (id) => data?.characters.find((item) => item.id === id)?.variant_name ||
    data?.characters.find((item) => item.id === id)?.base_name || id;
  const teamIds = (prefix) => [1, 2, 3].map((n) => $("#sim-" + prefix + "-" + n)?.value).filter(Boolean);
  const selectedHealth = () => Math.max(1, Math.min(500, Number($("#sim-health").value) || 100));
  const selectedRounds = () => Math.max(1, Math.min(50, Number($("#sim-round-limit").value) || 20));

  function initialize() {
    if (initialized || !window.ArenaSimulatorEngine) return;
    initialized = true;
    data = {
      characters,
      abilities,
      interpretations: new Map(abilityInterpretations.map((record) => [record.ability_id, record]))
    };
    populateTeams();
    $("#sim-mode").addEventListener("change", updateMode);
    $("#sim-opponent-mode").addEventListener("change", updateOpponentMode);
    $("#sim-start").addEventListener("click", startManual);
    $("#sim-auto-match").addEventListener("click", startAutomatic);
    $("#sim-run-batch").addEventListener("click", runBatch);
    $("#sim-confirm-turn").addEventListener("click", confirmTurn);
    document.addEventListener("arenaHub:simulate-team", (event) => {
      const ids = event.detail?.teamIds || [];
      if (ids.length !== 3 || new Set(ids).size !== 3) return;
      [1, 2, 3].forEach((slot) => { $("#sim-a-" + slot).value = ids[slot - 1]; });
      $("#sim-mode").value = "manual";
      updateMode();
      $("#sim-setup-hint").textContent = "Equipe sugerida carregada na Equipe A. Você pode sortear adversários ou escolher uma composição específica/meta.";
      $("#sim-summary").innerHTML = "";
      $("#sim-match").classList.add("hidden");
      document.querySelector('[data-tab="simulator"]')?.click();
      $("#sim-b-1")?.focus();
    });
    $("#sim-setup-hint").textContent = "O simulador só habilita habilidades cujos efeitos revisados podem ser reproduzidos pelo motor atual.";
    updateMode();
    updateOpponentMode();
  }

  function populateTeams() {
    const all = characters.filter((item) => item.status === "confirmed");
    const owned = all.filter((item) => unlockedCharacterIds.has(item.id));
    ["a", "b"].forEach((side) => [1, 2, 3].forEach((slot) => {
      const select = $("#sim-" + side + "-" + slot);
      const options = side === "a" ? owned : all;
      select.innerHTML = '<option value="">Selecione um ninja</option>' + options
        .map((item) => '<option value="' + escape(item.id) + '">' +
          escape(item.variant_name || item.base_name) + '</option>').join("");
    }));
    $("#sim-setup-hint").textContent = owned.length
      ? "Equipe A: " + owned.length + " personagem(ns) desbloqueado(s) disponíveis. Equipe B: catálogo confirmado."
      : "Marque seus ninjas em Minha coleção para montar a Equipe A. A simulação não altera sua coleção.";
  }

  function randomOpponentTeam(exclude = []) {
    const pool = characters.filter((item) => item.status === "confirmed" && !exclude.includes(item.id));
    if (pool.length < 3) return [];
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 3).map((item) => item.id);
  }

  function updateOpponentMode() {
    const random = $("#sim-opponent-mode").value === "random";
    $("#sim-opponent-team-wrap").hidden = random;
    $("#sim-setup-hint").textContent = random
      ? "Adversário aleatório: uma equipe diferente será sorteada a cada partida do lote, usando o catálogo confirmado."
      : "Adversário definido manualmente: escolha qualquer equipe do catálogo confirmado, inclusive uma composição meta.";
  }

  function updateMode() {
    const automatic = $("#sim-mode").value === "auto";
    $("#sim-start").hidden = automatic;
    $("#sim-batch-wrap").hidden = !automatic;
    $("#sim-run-batch").hidden = !automatic;
    $("#sim-team-a-label").textContent = automatic ? "Pool selecionada" : "Sua equipe";
    $("#sim-match").classList.add("hidden");
    $("#sim-summary").innerHTML = "";
    match = null;
  }

  function validateTeams() {
    const a = teamIds("a");
    const randomOpponent = $("#sim-opponent-mode").value === "random";
    const b = randomOpponent ? randomOpponentTeam(a) : teamIds("b");
    if (a.length !== 3 || b.length !== 3) return { error: "Selecione os três ninjas da sua equipe e, no modo manual, os três adversários." };
    if (new Set(a).size !== 3 || new Set(b).size !== 3) return { error: "Não repita o mesmo ninja dentro de uma equipe." };
    if (a.some((id) => !unlockedCharacterIds.has(id))) return { error: "A Equipe A deve conter somente personagens marcados como obtidos em Minha coleção." };
    if (randomOpponent) [1, 2, 3].forEach((slot) => { $("#sim-b-" + slot).value = b[slot - 1]; });
    return { a, b, randomOpponent };
  }

  function supportedCounts(ids) {
    let total = 0, supported = 0;
    ids.forEach((id) => abilities.filter((item) => item.character_variant_id === id).forEach((ability) => {
      total += 1;
      const result = ArenaSimulatorEngine.abilitySupport(ability, data.interpretations.get(ability.id));
      if (result.supported) supported += 1;
    }));
    return { total, supported, excluded: total - supported };
  }

  function startManual() {
    const validated = validateTeams();
    if (validated.error) { $("#sim-setup-hint").textContent = validated.error; return; }
    const readiness = combatReadiness(validated.a, validated.b);
    if (readiness) { $("#sim-setup-hint").textContent = readiness; return; }
    selectedTeams = validated;
    lastRecordedMatch = null;
    match = ArenaSimulatorEngine.createMatch({
      teamA: validated.a, teamB: validated.b, nameB: validated.randomOpponent ? "Adversários sorteados" : "Adversários escolhidos", data, maxHealth: selectedHealth(),
      maxRounds: selectedRounds(), seed: seedCounter++
    });
    $("#sim-summary").innerHTML = "";
    $("#sim-match").classList.remove("hidden");
    renderMatch();
  }

  function offensiveCoverage(ids) {
    const candidates = [], supported = [];
    ids.forEach((id) => abilities.filter((ability) => ability.character_variant_id === id).forEach((ability) => {
      const interpretation = data.interpretations.get(ability.id);
      const rawEffects = interpretation?.effects || [];
      const potentialOffense = rawEffects.some((effect) =>
        /damage|dano|piercing|affliction/i.test(String(effect.type || "")) ||
        /<Damage>|causando \d+ de dano|\d+ de dano perfurante/i.test(String(effect.evidence || "")));
      if (!potentialOffense) return;
      const result = ArenaSimulatorEngine.abilitySupport(ability, interpretation);
      const executableDamage = result.supported && (result.effects || []).some((effect) =>
        ["damage", "piercing_damage", "affliction_damage", "delayed_damage", "conditional_damage"].includes(effect.type));
      const item = { name: ability.name, reason: result.reason };
      candidates.push(item);
      if (executableDamage) supported.push(item);
    }));
    return { total: candidates.length, supported: supported.length,
      blocked: candidates.filter((item) => !supported.some((entry) => entry.name === item.name)) };
  }

  function combatReadiness(a, b) {
    const coverageA = offensiveCoverage(a), coverageB = offensiveCoverage(b);
    if (coverageA.supported && coverageB.supported) return null;
    const explain = (label, coverage) => label + ": " + coverage.supported + "/" + coverage.total +
      " habilidades ofensivas reproduzidas" +
      (coverage.blocked.length ? " (exemplos fora do motor: " +
        coverage.blocked.slice(0, 4).map((item) => item.name + " — " + item.reason).join("; ") + ")" : "");
    return "Confronto bloqueado para evitar um resultado enganoso. " + explain("Equipe A", coverageA) +
      ". " + explain("Equipe B", coverageB) +
      ". Parte das habilidades ofensivas dessas equipes ainda não foi implementada no simulador.";
  }

  function startAutomatic() {
    const validated = validateTeams();
    if (validated.error) { $("#sim-setup-hint").textContent = validated.error; return; }
    const readiness = combatReadiness(validated.a, validated.b);
    if (readiness) { $("#sim-setup-hint").textContent = readiness; return; }
    lastRecordedMatch = null;
    match = ArenaSimulatorEngine.createMatch({
      teamA: validated.a, teamB: validated.b,
      nameB: validated.randomOpponent ? "Adversários sorteados" : "Adversários escolhidos",
      data, maxHealth: selectedHealth(), maxRounds: selectedRounds(), seed: seedCounter++
    });
    $("#sim-summary").innerHTML = "";
    $("#sim-match").classList.remove("hidden");
    let safety = match.maxRounds * 2 + 2;
    while (!match.finished && safety-- > 0) {
      const side = match.activeSide;
      const actions = ArenaSimulatorEngine.chooseAiActions(match, side);
      ArenaSimulatorEngine.commitTurn(match, side, actions);
    }
    if (!match.finished) {
      match.finished = true;
      match.winner = null;
      match.finishReason = "Limite de segurança da simulação";
    }
    renderMatch();
  }

  function targetChoices(unit, skill) {
    const effect = (skill.support.effects || skill.interpretation.effects).find((entry) => /enemy|ally|team/.test(String(entry.target || "").toLowerCase())) || (skill.support.effects || skill.interpretation.effects)[0];
    const target = String(effect.target || "").toLowerCase();
    // all_enemies não exige alvo; all_other_enemies exige escolher qual
    // inimigo será poupado, pois o motor aplica o efeito aos demais.
    if (/all_enemies/.test(target)) return [];
    if (/all_other_enemies/.test(target)) return match.teams[1].members.filter((item) => item.alive);
    if (/enemy/.test(target)) return match.teams[1].members.filter((item) => item.alive);
    if (/ally|team/.test(target)) return match.teams[0].members.filter((item) => item.alive);
    return [unit];
  }

  function defaultTarget(unit, skill) {
    const effect = (skill.support.effects || skill.interpretation.effects).find((entry) => /enemy|ally|team/.test(String(entry.target || "").toLowerCase())) || (skill.support.effects || skill.interpretation.effects)[0];
    const target = String(effect.target || "").toLowerCase();
    if (/enemy/.test(target)) return match.teams[1].members.find((item) => item.alive)?.id || "";
    if (/ally/.test(target)) return match.teams[0].members.filter((item) => item.alive).sort((a, b) => a.hp - b.hp)[0]?.id || unit.id;
    return unit.id;
  }

  function renderMatch() {
    if (!match) return;
    const engine = ArenaSimulatorEngine;
    const side = match.activeSide;
    const team = match.teams[side];
    const chakra = engine.CHAKRA.map((key) => key + " " + team.chakra[key]).join(" · ");
    $("#sim-turn-label").textContent = "Rodada " + match.round + " · " + team.name;
    $("#sim-chakra-label").textContent = "Chakra: " + chakra + " · Total " + engine.totalChakra(team);
    $("#sim-team-board").innerHTML = match.teams.map((entry) =>
      '<div class="sim-side"><strong>' + escape(entry.name) + '</strong>' +
      entry.members.map((unit) => '<div class="sim-unit ' + (unit.alive ? "" : "is-defeated") + '">' +
        '<span>' + escape(unit.name) + '</span><span>' + unit.hp + '/' + unit.maxHp + ' HP</span>' +
        (unit.shield ? '<small>Escudo ' + unit.shield + '</small>' : '') +
        (unit.damageReduction ? '<small>Redução ' + unit.damageReduction + '</small>' : '') +
        (unit.stunned.some((effect) => effect.until >= match.round) ? '<small>Atordoado</small>' : '') +
        (unit.reactiveEffects.some((effect) => !effect.consumed && effect.until >= match.round) ? '<small>Gatilho reativo ativo</small>' : '') +
        '</div>').join("") + '</div>'
    ).join("");
    if (match.finished) {
      $("#sim-action-editor").innerHTML = "";
      $("#sim-confirm-turn").hidden = true;
      $("#sim-summary").innerHTML = renderOutcome();
    } else {
      $("#sim-confirm-turn").hidden = false;
      renderActionEditor();
    }
    renderLog();
  }

  function renderActionEditor() {
    const team = match.teams[0];
    const html = team.members.filter((unit) => unit.alive).map((unit) => {
      const available = ArenaSimulatorEngine.availableSkills(match, 0, unit);
      const supported = unit.skills.filter((item) => item.support.supported).length;
      const options = '<option value="">Não usar habilidade</option>' + available.map((item) =>
        '<option value="' + escape(item.ability.id) + '">' + escape(item.ability.name) +
        ' · custo ' + escape((item.ability.chakra_cost.energy || []).join(" + ") || "zero") +
        ' · recarga ' + escape(item.ability.cooldown) + '</option>').join("");
      const targets = available.flatMap((item) => targetChoices(unit, item));
      const uniqueTargets = [...new Map(targets.map((target) => [target.id, target])).values()];
      return '<div class="sim-action-row"><div><strong>' + escape(unit.name) + '</strong>' +
        '<small>' + available.length + ' habilidade(s) disponível(is) · ' + supported + ' reproduzida(s) no motor</small></div>' +
        '<select class="field" data-sim-skill="' + escape(unit.id) + '">' + options + '</select>' +
        '<select class="field" data-sim-target="' + escape(unit.id) + '">' +
        '<option value="' + escape(defaultTarget(unit, available[0] || { interpretation: { effects: [{ target: "self" }] } })) + '">Alvo automático</option>' +
        uniqueTargets.map((target) => '<option value="' + escape(target.id) + '">' + escape(target.name) + '</option>').join("") +
        '</select><select class="field" data-sim-order="' + escape(unit.id) + '" aria-label="Ordem de resolução">' +
        '<option value="1">Ordem 1</option><option value="2">Ordem 2</option><option value="3">Ordem 3</option></select></div>';
    }).join("");
    const excluded = team.members.flatMap((unit) => unit.skills.filter((item) => !item.support.supported)
      .map((item) => ({ name: unit.name + " — " + item.ability.name, reason: item.support.reason })));
    $("#sim-action-editor").innerHTML = '<h3>Escolha até uma habilidade por ninja</h3>' +
      '<p class="meta">Se confirmar sem selecionar uma habilidade, o ninja não age neste turno. Use “Simular partida automaticamente” para deixar as duas equipes sob controle da IA.</p>' +
      (html || '<p class="meta">Nenhum ninja disponível.</p>') +
      '<details class="sim-unsupported"><summary>' + excluded.length + ' habilidade(s) fora do escopo atual</summary><ul>' +
      excluded.slice(0, 40).map((item) => '<li><strong>' + escape(item.name) + '</strong><small>' + escape(item.reason) + '</small></li>').join("") +
      '</ul></details>';
    $("#sim-action-editor").querySelectorAll("[data-sim-skill]").forEach((select) => {
      select.addEventListener("change", () => {
        const unitId = select.dataset.simSkill;
        const rowTarget = $("#sim-action-editor [data-sim-target='" + unitId + "']");
        const unit = team.members.find((item) => item.id === unitId);
        const selected = unit.skills.find((item) => item.ability.id === select.value);
        if (!selected) return;
        const choices = targetChoices(unit, selected);
        rowTarget.innerHTML = '<option value="' + escape(defaultTarget(unit, selected)) + '">Alvo automático</option>' +
          choices.map((target) => '<option value="' + escape(target.id) + '">' + escape(target.name) + '</option>').join("");
      });
    });
  }

  function confirmTurn() {
    if (!match || match.finished || match.activeSide !== 0) return;
    const actions = [];
    $("#sim-action-editor").querySelectorAll("[data-sim-skill]").forEach((select) => {
      if (!select.value) return;
      const id = select.dataset.simSkill;
      const target = $("#sim-action-editor [data-sim-target='" + id + "']");
      const order = Number($("#sim-action-editor [data-sim-order='" + id + "']")?.value || 1);
      actions.push({ characterId: id, abilityId: select.value, targetId: target?.value || "", order });
    });
    actions.sort((a, b) => a.order - b.order);
    const hasAvailableAction = match.teams[0].members.some((unit) =>
      ArenaSimulatorEngine.availableSkills(match, 0, unit).length > 0);
    if (!actions.length && hasAvailableAction) {
      $("#sim-setup-hint").textContent = "Nenhuma habilidade foi selecionada. Escolha ao menos uma ação ou use “Simular partida automaticamente” para deixar a IA controlar sua equipe.";
      return;
    }
    ArenaSimulatorEngine.commitTurn(match, 0, actions);
    if (!match.finished) {
      const aiActions = ArenaSimulatorEngine.chooseAiActions(match, 1);
      ArenaSimulatorEngine.commitTurn(match, 1, aiActions);
    }
    renderMatch();
  }

  function renderOutcome() {
    if (lastRecordedMatch !== match) {
      lastRecordedMatch = match;
      saveTeamEvidence({
        kind: "simulation", teamIds: match.teams[0].members.map((unit) => unit.id).sort(),
        opponentMode: $("#sim-opponent-mode").value,
        opponentIds: match.teams[1].members.map((unit) => unit.id).sort(),
        outcome: match.winner == null ? "draw" : match.winner === 0 ? "win" : "loss",
        rounds: Math.min(match.round, match.maxRounds), simulatedAt: new Date().toISOString(),
        metrics: match.teams.map((team) => ({ damage: team.damageDealt, damageTaken: team.damageTaken,
          chakraSpent: team.chakraSpent, skillsUsed: team.skillsUsed, knockouts: team.knockouts,
          survivors: ArenaSimulatorEngine.alive(team).length }))
      });
    }
    const winner = match.winner == null ? "Empate" : match.teams[match.winner].name + " venceu";
    return '<div class="card simulator-result"><h3>' + escape(winner) + '</h3>' +
      '<p>Rodadas: ' + Math.min(match.round, match.maxRounds) + '</p>' +
      match.teams.map((team) => '<p>' + escape(team.name) + ': ' + team.skillsUsed + ' habilidade(s), ' +
        team.damageDealt + ' dano causado, ' + team.chakraSpent + ' chakra gasto, ' +
        team.knockouts + ' nocaute(s), ' + ArenaSimulatorEngine.alive(team).length + ' sobrevivente(s).</p>').join("") +
      '<p class="meta">Resultado simulado no escopo atual. Não é uma vitória registrada no Naruto Arena.</p></div>';
  }

  function renderLog() {
    $("#sim-log").innerHTML = match.log.slice(-35).map((entry) => {
      if (entry.type === "turn") return '<li><strong>' + escape(entry.text) + '</strong></li>';
      if (entry.type === "warning") return '<li class="sim-warning">' + escape(entry.text) + '</li>';
      if (entry.type === "reactive") return '<li class="sim-reactive">' + escape(entry.text) + '</li>';
      const outcomes = (entry.outcomes || []).map((outcome) =>
        escape(outcome.target) + ": " + escape(outcome.effect) + " (" + escape(outcome.value) + ")").join("; ");
      return '<li>' + escape(entry.actor) + " usou " + escape(entry.ability) +
        (outcomes ? " — " + outcomes : "") + '</li>';
    }).join("");
  }

  function renderSimulationComparison(opponentIds) {
    let records = [];
    try { records = JSON.parse(localStorage.getItem(EVIDENCE_KEY) || "[]"); } catch (_) {}
    const opponentKey = opponentIds.slice().sort().join("|");
    const comparable = records.filter((item) => item.kind === "simulation_batch" &&
      (item.opponentIds || []).slice().sort().join("|") === opponentKey).slice(0, 12);
    if (!comparable.length) return "";
    return '<section class="card simulator-comparison"><h3>Comparação das equipes contra os mesmos adversários</h3>' +
      '<p class="meta">Execute lotes para as outras sugestões mantendo a Equipe B igual. Cada linha representa um lote independente; resultados simulados não são taxa de vitória real.</p>' +
      '<div class="table-scroll"><table><thead><tr><th>Equipe</th><th>Vitórias</th><th>Dano médio</th><th>Dano recebido</th><th>Chakra gasto</th><th>Sobreviventes</th></tr></thead><tbody>' +
      comparable.map((item) => '<tr><td>' + escape((item.teamIds || []).map(characterName).join(" · ")) + '</td>' +
        '<td>' + Number(item.winRate * 100).toFixed(1) + '% (' + item.wins + '/' + item.count + ')</td>' +
        '<td>' + Number(item.metrics?.averageDamage || 0).toFixed(1) + '</td>' +
        '<td>' + Number(item.metrics?.averageDamageTaken || 0).toFixed(1) + '</td>' +
        '<td>' + Number(item.metrics?.averageChakraSpent || 0).toFixed(1) + '</td>' +
        '<td>' + Number(item.metrics?.averageSurvivors || 0).toFixed(1) + '</td></tr>').join("") +
      '</tbody></table></div></section>';
  }

  async function runBatch() {
    const validated = validateTeams();
    if (validated.error) { $("#sim-setup-hint").textContent = validated.error; return; }
    const count = Math.max(10, Math.min(1000, Number($("#sim-batch-count").value) || 100));
    const button = $("#sim-run-batch");
    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = "Executando…";
    $("#sim-summary").innerHTML = "";
    $("#sim-match").classList.add("hidden");
    $("#sim-setup-hint").textContent = "Simulando 0/" + count + " partidas. Você pode navegar pela aplicação enquanto o lote avança.";
    try {
      const result = await ArenaSimulatorEngine.runBatchAsync({
        teamA: validated.a, teamB: validated.b, randomOpponent: validated.randomOpponent,
        opponentPool: characters.filter((item) => item.status === "confirmed" && !validated.a.includes(item.id)).map((item) => item.id),
        data, maxHealth: selectedHealth(),
        maxRounds: selectedRounds(), count, seed: seedCounter++
      }, (done, total) => {
        $("#sim-setup-hint").textContent = "Simulando " + done + "/" + total + " partidas…";
      });
      saveTeamEvidence({
        kind: "simulation_batch", teamIds: validated.a.slice().sort(),
        opponentMode: validated.randomOpponent ? "random" : "manual",
        opponentIds: validated.randomOpponent ? [] : validated.b.slice().sort(),
        count: result.count, wins: result.winsA, losses: result.winsB, draws: result.draws,
        winRate: result.winRateA, simulatedAt: new Date().toISOString(),
        metrics: { averageDamage: result.averageDamageA, averageDamageTaken: result.averageDamageTakenA,
          averageChakraSpent: result.averageChakraSpentA, averageKnockouts: result.averageKnockoutsA,
          averageSurvivors: result.averageSurvivorsA, averageRounds: result.averageRounds }
      });
      const supportA = supportedCounts(validated.a), supportB = validated.randomOpponent
        ? { supported: 0, total: 0 } : supportedCounts(validated.b);
      $("#sim-summary").innerHTML =
        '<div class="card simulator-result"><h3>Resultado de ' + result.count + ' partidas simuladas</h3>' +
        '<p class="meta">Habilidades cobertas pelo motor: Equipe A ' + supportA.supported + '/' + supportA.total +
        (validated.randomOpponent ? ' · Equipe B: composição variável por partida' : ' · Equipe B ' + supportB.supported + '/' + supportB.total) + '</p>' +
        '<div class="sim-result-grid"><div><strong>' + (result.winRateA * 100).toFixed(1) + '%</strong><small>Vitórias da Equipe A</small></div>' +
        '<div><strong>' + (result.winRateB * 100).toFixed(1) + '%</strong><small>Vitórias da Equipe B</small></div>' +
        '<div><strong>' + (result.drawRate * 100).toFixed(1) + '%</strong><small>Empates</small></div></div>' +
        '<p>Rodadas médias: ' + result.averageRounds.toFixed(1) + ' · Dano médio A/B: ' +
        result.averageDamageA.toFixed(1) + '/' + result.averageDamageB.toFixed(1) + ' · Dano recebido A/B: ' +
        result.averageDamageTakenA.toFixed(1) + '/' + result.averageDamageTakenB.toFixed(1) + ' · Habilidades A/B: ' +
        result.averageSkillsA.toFixed(1) + '/' + result.averageSkillsB.toFixed(1) + ' · Nocautes A/B: ' +
        result.averageKnockoutsA.toFixed(1) + '/' + result.averageKnockoutsB.toFixed(1) +
        ' · Chakra gasto médio A/B: ' + result.averageChakraSpentA.toFixed(1) + '/' + result.averageChakraSpentB.toFixed(1) +
        ' · Sobreviventes médios A/B: ' + result.averageSurvivorsA.toFixed(1) + '/' + result.averageSurvivorsB.toFixed(1) + '</p>' +
        '<p class="meta">IA heurística: prioriza dano direto, cura e proteção simples. ' +
        (validated.randomOpponent ? 'Cada partida recebeu uma equipe adversária sorteada do catálogo confirmado. ' : '') +
        'As taxas não representam win rate real e não devem ser usadas como prova competitiva.</p>' +
        '<details><summary>Causas de nocaute observadas no lote</summary><ul>' +
        Object.entries(result.eliminationCauses).sort((a,b)=>b[1]-a[1]).slice(0,8)
          .map(([cause,count])=>'<li>'+escape(cause)+': '+count+'</li>').join("") +
        '</ul></details></div>' + (validated.randomOpponent ? "" : renderSimulationComparison(validated.b));
      $("#sim-setup-hint").textContent = "Lote concluído: " + result.count + " partidas processadas. " +
        (validated.randomOpponent ? "Cada partida enfrentou uma equipe aleatória; repita o lote para uma nova amostra." : "Para comparar sugestões, repita o lote mantendo a Equipe B igual.");
    } catch (error) {
      $("#sim-setup-hint").textContent = "Falha ao executar o lote: " + (error?.message || "erro inesperado");
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }

  window.addEventListener("arenaHub:data-ready", initialize);
  window.addEventListener("arenaHub:collection-updated", () => { if (initialized) populateTeams(); });
  if (window.ArenaHubDataReady) initialize();
})();