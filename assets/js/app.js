const $ = (selector) => document.querySelector(selector);

// Ponto de entrada prioritário: a exportação não depende da inicialização do restante do app.
window.ArenaHubExportCollection = () => exportCollection();
const earlyExportButton = document.getElementById("export-collection");
if (earlyExportButton) earlyExportButton.addEventListener("click", () => window.ArenaHubExportCollection());

let characters = [];
let gameImages = { characters: {}, abilities: {} };
let abilities = [];
let missions = [];
let sources = [];
let synergyRules = [];
let abilitySignalRecords = [];
let abilityInterpretations = [];
let balanceUpdate = null;
let synergyGraphCandidates = [];
let synergyGraphSummary = null;
let removalUtilityProviders = [];
let enemyDisruptionProviders = [];
let balanceOverridesByAbilityId = new Map();
let abilitiesByCharacterId = new Map();
let abilitiesById = new Map();
let interpretationsByAbilityId = new Map();
let activeMissionSection = "character";
const COLLECTION_STORAGE_KEY = "arenaHub.collection.v1";
let unlockedCharacterIds = new Set();
let inProgressCharacterIds = new Set();
let savedTeams = [];
let activeAnalysisTeamId = null;
let generatedSuggestions = [];
let synergyDiscoveryRun = 0;
let synergyDiscoveryCancelled = false;
let collectionStorageAvailable = true;
const DISCOVERY_HISTORY_KEY = "arenaHub.discoveryHistory.v1";
const BAN_SELECTION_KEY = "arenaHub.bannedCharacters.v1";
let discoveryHistory = [];
let bannedCharacterIds = new Set();

const statusLabels = {
  confirmed: "Confirmado",
  pending: "Pendente",
  disputed: "Em disputa",
  retired: "Retirado"
};

async function loadDiscoveryHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DISCOVERY_HISTORY_KEY) || "[]");
    discoveryHistory = Array.isArray(parsed) ? parsed.filter((item) =>
      item && Array.isArray(item.character_ids) && item.character_ids.length === 3
    ).slice(0, 30) : [];
  } catch { discoveryHistory = []; }
  try {
    const parsedBans = JSON.parse(localStorage.getItem(BAN_SELECTION_KEY) || "[]");
    bannedCharacterIds = new Set(Array.isArray(parsedBans) ? parsedBans.filter((id) => typeof id === "string") : []);
  } catch { bannedCharacterIds = new Set(); }
}

function saveDiscoveryHistory() {
  try {
    localStorage.setItem(DISCOVERY_HISTORY_KEY, JSON.stringify(discoveryHistory.slice(0, 30)));
    localStorage.setItem(BAN_SELECTION_KEY, JSON.stringify([...bannedCharacterIds]));
    return true;
  } catch { return false; }
}

function recordDiscoveryHistory(teams, metadata = {}) {
  const records = (teams || []).filter((team) => Array.isArray(team.ids) && team.ids.length === 3)
    .map((team) => ({
      id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 8),
      created_at: new Date().toISOString(),
      character_ids: team.ids.slice(),
      strategy: team.strategy?.label || team.strategy?.id || "Análise geral",
      source: metadata.source || "Recomendação"
    }));
  if (!records.length) return;
  discoveryHistory = [...records, ...discoveryHistory].slice(0, 30);
  saveDiscoveryHistory();
  renderDiscoveryHistory();
}

function renderDiscoveryHistory() {
  const target = $("#discovery-history");
  const count = $("#discovery-history-count");
  if (!target || !count) return;
  count.textContent = discoveryHistory.length + (discoveryHistory.length === 1 ? " registro" : " registros");
  if (!discoveryHistory.length) {
    target.innerHTML = '<p class="meta">As recomendações geradas aparecerão aqui para consulta posterior neste navegador.</p>';
    return;
  }
  target.innerHTML = '<div class="cards">' + discoveryHistory.map((item) => {
    const names = item.character_ids.map((id) => {
      const character = characters.find((entry) => entry.id === id);
      return character?.variant_name || character?.base_name || "Personagem indisponível";
    });
    const date = new Date(item.created_at);
    const dateLabel = Number.isNaN(date.getTime()) ? "Data não informada" : date.toLocaleString("pt-BR");
    return '<article class="card saved-team"><div class="card-topline"><span class="tag status-pending">' +
      escapeHtml(item.strategy || "Análise geral") + '</span></div><p class="meta">' + escapeHtml(dateLabel) +
      '</p><ol>' + names.map((name) => '<li>' + escapeHtml(name) + '</li>').join("") +
      '</ol><button class="action-button" type="button" data-history-use="' + escapeHtml(item.id) +
      '">Carregar no montador</button></article>';
  }).join("") + '</div>';
  target.querySelectorAll("[data-history-use]").forEach((button) => button.addEventListener("click", () => {
    const item = discoveryHistory.find((entry) => entry.id === button.dataset.historyUse);
    if (!item || !item.character_ids.every((id) => unlockedCharacterIds.has(id))) {
      window.alert("Essa equipe contém personagem que não está mais desbloqueado na sua coleção.");
      return;
    }
    $("#team-slot-1").value = item.character_ids[0];
    $("#team-slot-2").value = item.character_ids[1];
    $("#team-slot-3").value = item.character_ids[2];
    $("#team-name").value = "Histórico · " + (item.strategy || "Equipe").slice(0, 35);
    document.querySelector('[data-tab="builder"]')?.click();
  }));
}

window.ArenaHubRecordDiscovery = recordDiscoveryHistory;
window.ArenaHubGetBannedCharacterIds = () => new Set(bannedCharacterIds);

async function loadData() {
  const status = $("#data-status");
  status.textContent = "Carregando base de dados…";

  try {
    const coreFiles = ["personagens", "habilidades", "missoes"];
    const optionalFiles = ["fontes", "sinergias", "analise-habilidades", "interpretacoes-habilidades", "updates/major-update-2.1.4", "relacoes-sinergias-candidatas", "utilitarios-remocao-efeitos", "utilitarios-disrupcao-inimiga", "imagens"];
    const fetchDataset = async (name) => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch("./data/" + name + ".json", { signal: controller.signal, cache: "no-cache" });
        if (!response.ok) throw new Error(name + ": HTTP " + response.status);
        return await response.json();
      } catch (error) {
        if (error.name === "AbortError") throw new Error(name + ": tempo limite de 12 segundos excedido");
        throw error;
      } finally {
        window.clearTimeout(timeout);
      }
    };
    const [coreDatasets, optionalDatasets] = await Promise.all([
      Promise.all(coreFiles.map(fetchDataset)),
      Promise.all(optionalFiles.map(async (name) => {
        try {
          return await fetchDataset(name);
        } catch (error) {
          console.warn("Arquivo complementar indisponível:", error);
          return null;
        }
      }))
    ]);
    const datasets = [...coreDatasets, ...optionalDatasets];
    const missingOptional = optionalFiles.filter((name, index) => optionalDatasets[index] === null);
    characters = Array.isArray(datasets[0].records) ? datasets[0].records : [];
    abilities = Array.isArray(datasets[1].records) ? datasets[1].records : [];
    missions = Array.isArray(datasets[2].records) ? datasets[2].records : [];
    sources = Array.isArray(datasets[3]?.records) ? datasets[3].records : [];
    synergyRules = Array.isArray(datasets[4]?.rules) ? datasets[4].rules : [];
    abilitySignalRecords = Array.isArray(datasets[5]?.records) ? datasets[5].records : [];
    abilityInterpretations = Array.isArray(datasets[6]?.records) ? datasets[6].records : [];
    balanceUpdate = datasets[7] || null;
    synergyGraphCandidates = Array.isArray(datasets[8]?.candidates) ? datasets[8].candidates : [];
    synergyGraphSummary = datasets[8]?.summary || null;
    removalUtilityProviders = Array.isArray(datasets[9]?.providers) ? datasets[9].providers : [];
    enemyDisruptionProviders = Array.isArray(datasets[10]?.providers) ? datasets[10].providers : [];
    gameImages = datasets[11] || { characters: {}, abilities: {} };
    balanceOverridesByAbilityId = new Map();
    if (balanceUpdate) {
      ["boosts", "tweaks", "nerfs"].forEach((group) => (balanceUpdate[group] || []).forEach((item) => {
        if (item.ability_id) balanceOverridesByAbilityId.set(item.ability_id, { ...item, group, version: balanceUpdate.version });
      }));
      abilities = abilities.map((ability) => {
        const update = balanceOverridesByAbilityId.get(ability.id);
        if (!update) return ability;
        const effectType = [...(ability.effect_type || [])];
        if (update.class) {
          const previous = String(update.previous_class || "").toLowerCase();
          const index = effectType.findIndex((value) => String(value).toLowerCase() === previous);
          if (index >= 0) effectType[index] = update.class;
          else if (!effectType.some((value) => String(value).toLowerCase() === String(update.class).toLowerCase())) effectType.push(update.class);
        }
        return { ...ability, effect_type: effectType, balance_update: update };
      });
    }
    abilitiesById = new Map(abilities.map((ability) => [ability.id, ability]));
    abilitiesByCharacterId = new Map();
    abilities.forEach((ability) => {
      if (!abilitiesByCharacterId.has(ability.character_variant_id)) abilitiesByCharacterId.set(ability.character_variant_id, []);
      abilitiesByCharacterId.get(ability.character_variant_id).push(ability);
    });
    interpretationsByAbilityId = new Map(abilityInterpretations.map((record) => [record.ability_id, record]));

    status.textContent = "Base carregada · Naruto Arena " + (balanceUpdate?.version || "versão não informada") + " · " + characters.length + " personagens · " +
      abilities.length + " habilidades · " + missions.length + " missões" + (missingOptional.length ? " · " + missingOptional.length + " complemento(s) indisponível(is)" : "");
    status.classList.add("ok");
    loadCollection();
    loadDiscoveryHistory();
    renderCharacters();
    renderCollection();
    renderBuilder();
    window.ArenaHubDataReady = true;
    window.dispatchEvent(new CustomEvent("arenaHub:data-ready"));
  } catch (error) {
    status.textContent = "Não foi possível carregar a base de dados";
    status.classList.remove("ok");
    $("#result-count").textContent = "Indisponível";
    $("#results").innerHTML = '<div class="empty"><div class="empty-mark">!</div><h3>Falha ao carregar os dados</h3><p>Verifique os arquivos JSON da pasta /data e tente novamente.</p></div>';
    console.error(error);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatGameDescription(value) {
  // Os pares de tags do catálogo identificam semanticamente trechos da descrição.
  // A conversão gera spans próprios da interface, sem permitir HTML vindo dos dados.
  const palette = {
    Damage: "effect-damage",
    Defense: "effect-defense",
    Improvements: "effect-improvements",
    Effects: "effect-effects",
    Classes: "effect-classes",
    SkillName: "effect-skill-name",
    SkillText: "effect-skill-text",
    skillText: "effect-skill-text",
    classes: "effect-classes",
    Classe: "effect-classes",
    Invisible: "effect-invisible"
  };
  const raw = String(value ?? "");
  const paired = /<([A-Za-z][A-Za-z0-9_-]*)>([\s\S]*?)<\1>/g;
  let output = "";
  let cursor = 0;
  let match;
  while ((match = paired.exec(raw)) !== null) {
    output += escapeHtml(raw.slice(cursor, match.index)).replace(/&lt;br&gt;/gi, "<br>");
    const category = palette[match[1]];
    const content = escapeHtml(match[2]).replace(/&lt;br&gt;/gi, "<br>");
    output += category
      ? '<span class="effect-highlight ' + category + '">' + content + '</span>'
      : content;
    cursor = match.index + match[0].length;
  }
  output += escapeHtml(raw.slice(cursor)).replace(/&lt;br&gt;/gi, "<br>");
  // Remove apenas marcadores residuais desconhecidos; o conteúdo continua escapado.
  return output.replace(/&lt;\/?[A-Za-z][A-Za-z0-9_-]*&gt;/g, "");
}

function renderSources() {
  const term = ($("#source-search")?.value || "").trim().toLocaleLowerCase("pt-BR");
  const filtered = sources.filter((source) =>
    [source.source_name, source.id, source.url, source.game_version, source.notes]
      .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR").includes(term));
  $("#source-count").textContent = filtered.length + " referência(s)";
  $("#source-results").innerHTML = filtered.length
    ? '<div class="cards">' + filtered.map((source) =>
      '<article class="card"><h3>' + escapeHtml(source.source_name || source.id) + '</h3>' +
      '<p class="meta">' + escapeHtml(source.game_version ? "Versão " + source.game_version : source.retrieved_at || "Data não informada") + '</p>' +
      (source.notes ? '<p>' + escapeHtml(source.notes) + '</p>' : '') +
      '<a class="reference-link" href="' + escapeHtml(source.url) + '" target="_blank" rel="noopener noreferrer">Abrir fonte oficial ↗</a></article>'
    ).join("") + '</div>'
    : '<div class="empty"><h3>Nenhuma referência encontrada</h3><p>Tente outro termo.</p></div>';
}

function sourceFor(id) {
  return sources.find((source) => source.id === id);
}

function sourceList(ids) {
  const linked = (ids || []).map(sourceFor).filter(Boolean);
  if (!linked.length) return "<p class=\"meta\">Fonte ainda não vinculada.</p>";

  return '<ul>' + linked.map((source) =>
    '<li><a href="' + escapeHtml(source.url) + '" target="_blank" rel="noopener noreferrer">' +
    escapeHtml(source.source_name || source.id) + '</a><span class="meta"> · ' +
    escapeHtml(source.game_version ? "Versão " + source.game_version : source.retrieved_at || "Data não informada") +
    '</span>' + (source.notes ? '<p class="meta">' + escapeHtml(source.notes) + '</p>' : '') + '</li>'
  ).join("") + '</ul>';
}

function formatMissionRequirement(item) {
  const raw = String(item || "").trim();
  const objective = raw.match(/^Objetivo\s+win\s*[—-]\s*(\d+)\s*\[personagens\/condições:\s*(.*?)\]$/i);
  if (objective) {
    const people = objective[2].split(/,\s*/).filter(Boolean);
    return 'Vença ' + objective[1] + ' partida(s) usando ' + people.join(' e ') + '.';
  }
  if (/^Nível mínimo:/i.test(raw)) return raw;
  if (/^Concluir missão:/i.test(raw)) return 'Conclua a missão ' + raw.replace(/^Concluir missão:/i, '').trim() + '.';
  return raw.replace(/\s*\[personagens\/condições:[^\]]*\]/gi, '').trim();
}

function renderMission(mission) {
  const requirements = (mission.requirements || []).map((item) => "<li>" + escapeHtml(formatMissionRequirement(item)) + "</li>").join("");
  const requiredCharacters = (mission.required_characters || []).map((item) => "<li>" + escapeHtml(item) + "</li>").join("");
  const category = String(mission.description || "").match(/Categoria:\s*(.*?)\s*·/i)?.[1];
  return '<article class="record-detail"><strong>' + escapeHtml(mission.name) + '</strong>' +
    (category ? '<p class="meta">' + escapeHtml(category) + '</p>' : '') +
    (requirements ? '<p class="meta">Requisitos e objetivos</p><ul>' + requirements + '</ul>' : '') +
    (requiredCharacters ? '<p class="meta">Personagens necessários</p><ul>' + requiredCharacters + '</ul>' : '') +
    (mission.required_wins != null ? '<p class="meta">Vitórias necessárias: ' + escapeHtml(mission.required_wins) + '</p>' : '') +
    '</article>';
}

function cosmeticRewardLabel(rewardId) {
  const raw = String(rewardId || "");
  if (raw.startsWith("[PremiumSkin]")) return "Skin";
  if (raw.startsWith("[CustomRank]")) return "Título / rank";
  if (raw.toLowerCase().includes("border")) return "Borda";
  return "Recompensa cosmética";
}

function missionMinimumLevel(mission) {
  const requirement = (mission.requirements || []).find((item) => /nível mínimo/i.test(String(item)));
  const match = String(requirement || "").match(/nível mínimo:\s*(\d+)/i);
  return match ? Number(match[1]) : null;
}

function renderMissions() {
  // Os totais das abas vêm do catálogo carregado, nunca de números fixos no HTML.
  const characterMissionTotal = missions.filter((mission) => Boolean(mission.reward_character_variant_id)).length;
  const cosmeticMissionTotal = missions.filter((mission) =>
    !mission.reward_character_variant_id && Boolean(mission.reward_border_id)).length;
  const characterTabCount = document.querySelector('[data-mission-section="character"] span');
  const cosmeticTabCount = document.querySelector('[data-mission-section="cosmetic"] span');
  if (characterTabCount) characterTabCount.textContent = String(characterMissionTotal);
  if (cosmeticTabCount) cosmeticTabCount.textContent = String(cosmeticMissionTotal);

  const term = $("#mission-search").value.trim().toLocaleLowerCase("pt-BR");
  const filtered = missions.filter((mission) => {
    const isCharacterMission = Boolean(mission.reward_character_variant_id);
    const isCosmeticMission = !isCharacterMission && Boolean(mission.reward_border_id);
    const belongsToSection = activeMissionSection === "character" ? isCharacterMission : isCosmeticMission;
    if (!belongsToSection) return false;
    const rewardCharacter = characters.find((item) => item.id === mission.reward_character_variant_id);
    const searchable = [mission.name, mission.description, ...(mission.requirements || []),
      ...(mission.required_characters || []), rewardCharacter?.variant_name, mission.reward_border_id]
      .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
    return searchable.includes(term);
  });
  const sectionTotal = missions.filter((mission) => activeMissionSection === "character"
    ? Boolean(mission.reward_character_variant_id)
    : !mission.reward_character_variant_id && Boolean(mission.reward_border_id)).length;
  const currentLevelValue = Number($("#mission-current-level")?.value);
  const currentLevel = Number.isFinite(currentLevelValue) && currentLevelValue > 0 ? currentLevelValue : null;
  const categoryMissions = missions.filter((mission) => activeMissionSection === "character"
    ? Boolean(mission.reward_character_variant_id)
    : !mission.reward_character_variant_id && Boolean(mission.reward_border_id));
  const availableLevels = [...new Set(categoryMissions.map(missionMinimumLevel).filter((level) => level !== null))]
    .sort((a, b) => a - b);
  const nextLevel = currentLevel === null ? null : availableLevels.find((level) => level > currentLevel);
  const levelHint = $("#mission-level-hint");
  if (levelHint) {
    levelHint.textContent = currentLevel === null
      ? "Informe seu nível atual para destacar o próximo desbloqueio."
      : nextLevel !== undefined
        ? "Próximo nível com novas missões: " + nextLevel + " (faltam " + (nextLevel - currentLevel) + " nível(is))."
        : "Não há outro nível mínimo acima do seu nível atual nesta categoria.";
  }
  $("#result-count").textContent = filtered.length + " de " + sectionTotal + " missão(ões)";
  if (!filtered.length) {
    $("#mission-results").innerHTML = '<div class="empty"><div class="empty-mark">⌖</div><h3>Nenhuma missão encontrada</h3><p>Tente outro termo nesta categoria.</p></div>';
    return;
  }
  const groups = new Map();
  filtered.forEach((mission) => {
    const level = missionMinimumLevel(mission);
    const key = level === null ? "unknown" : String(level);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(mission);
  });
  const previouslyOpen = new Set(
    [...$("#mission-results").querySelectorAll(".mission-level-group[open]")].map((group) => group.dataset.levelKey)
  );
  const orderedGroups = [...groups.entries()].sort((a, b) => {
    if (a[0] === "unknown") return 1;
    if (b[0] === "unknown") return -1;
    return Number(a[0]) - Number(b[0]);
  });
  $("#mission-results").innerHTML = orderedGroups.map(([key, items]) => {
    const level = key === "unknown" ? null : Number(key);
    const isNext = currentLevel !== null && nextLevel !== undefined && level === nextLevel;
    const cards = items.map((mission) => {
      const rewardCharacter = characters.find((item) => item.id === mission.reward_character_variant_id);
      const reward = rewardCharacter ? "Desbloqueia: " + rewardCharacter.variant_name
        : cosmeticRewardLabel(mission.reward_border_id);
      const required = (mission.required_characters || []).length
        ? '<p class="meta">Personagens necessários: ' + escapeHtml(mission.required_characters.join(", ")) + '</p>' : "";
      const requirements = (mission.requirements || []).length
        ? '<details class="mission-requirements"><summary>Ver requisitos e objetivos (' + mission.requirements.length + ')</summary><ul>' +
          mission.requirements.map((item) => '<li>' + escapeHtml(formatMissionRequirement(item)) + '</li>').join("") + '</ul></details>' : "";
      const rewardTag = activeMissionSection === "character" ? "Desbloqueia personagem" : cosmeticRewardLabel(mission.reward_border_id);
      return '<article class="card"><h3>' + escapeHtml(mission.name) + '</h3>' +
        '<p class="meta"><strong>' + escapeHtml(rewardTag) + '</strong> · ' + escapeHtml(reward) + '</p>' + required + requirements + '</article>';
    }).join("");
    const title = level === null ? "Nível não informado" : "Nível " + level;
    const isOpen = previouslyOpen.has(key);
    return '<details class="mission-level-group' + (isNext ? ' is-next-level' : '') + '"' +
      ' data-level-key="' + escapeHtml(key) + '"' + (isOpen ? ' open' : '') + '>' +
      '<summary class="mission-level-heading"><span class="mission-level-badge">' + (level === null ? '—' : level) + '</span>' +
      '<span class="mission-level-title"><strong>' + title + '</strong><small>' + items.length + ' missão(ões)' +
      (isNext ? ' · Próximo desbloqueio' : '') + '</small></span><span class="mission-level-toggle" aria-hidden="true">⌄</span></summary>' +
      '<div class="cards mission-level-cards">' + cards + '</div></details>';
  }).join("");
}

function loadCollection() {
  try {
    const saved = localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (!saved) {
      unlockedCharacterIds = new Set();
      inProgressCharacterIds = new Set();
      savedTeams = [];
      collectionStorageAvailable = true;
      return;
    }
    const parsed = JSON.parse(saved);
    const validIds = new Set(characters.map((character) => character.id));
    if (Array.isArray(parsed)) {
      // Migração automática da primeira versão, que armazenava apenas uma lista de IDs.
      unlockedCharacterIds = new Set(parsed.filter((id) => typeof id === "string" && validIds.has(id)));
      inProgressCharacterIds = new Set();
      savedTeams = [];
    } else if (parsed && typeof parsed === "object" && Array.isArray(parsed.unlocked_character_ids)) {
      unlockedCharacterIds = new Set(parsed.unlocked_character_ids.filter((id) => typeof id === "string" && validIds.has(id)));
      inProgressCharacterIds = new Set((parsed.in_progress_character_ids || []).filter((id) => typeof id === "string" && validIds.has(id) && !unlockedCharacterIds.has(id)));
      const unlocked = unlockedCharacterIds;
      savedTeams = Array.isArray(parsed.saved_teams) ? parsed.saved_teams
        .filter((team) => team && typeof team.name === "string" && Array.isArray(team.character_ids) &&
          team.character_ids.length === 3 && new Set(team.character_ids).size === 3 &&
          team.character_ids.every((id) => validIds.has(id) && unlocked.has(id)))
        .map((team) => ({ id: String(team.id || Date.now()), name: team.name.slice(0, 50), character_ids: team.character_ids })) : [];
    } else {
      throw new Error("Formato de coleção inválido.");
    }
    collectionStorageAvailable = true;
  } catch (error) {
    collectionStorageAvailable = false;
    unlockedCharacterIds = new Set();
    inProgressCharacterIds = new Set();
    savedTeams = [];
    console.warn("Não foi possível ler a coleção salva.", error);
  }
}

function saveCollection() {
  try {
    localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify({
      format_version: 3,
      unlocked_character_ids: [...unlockedCharacterIds],
      in_progress_character_ids: [...inProgressCharacterIds],
      saved_teams: savedTeams
    }));
    collectionStorageAvailable = true;
    return true;
  } catch (error) {
    collectionStorageAvailable = false;
    console.error("Não foi possível salvar a coleção.", error);
    return false;
  }
}


function toggleCollectionCharacter(id) {
  if (!characters.some((character) => character.id === id)) return;
  if (unlockedCharacterIds.has(id)) {
    const affectedTeams = savedTeams.filter((team) => team.character_ids.includes(id));
    if (affectedTeams.length && !window.confirm("Este personagem está em " + affectedTeams.length + " equipe(s) salva(s). Removê-lo da coleção também excluirá essas equipes. Continuar?")) return;
    unlockedCharacterIds.delete(id);
    inProgressCharacterIds.delete(id);
    savedTeams = savedTeams.filter((team) => !team.character_ids.includes(id));
  } else {
    unlockedCharacterIds.add(id);
    inProgressCharacterIds.delete(id);
  }
  const saved = saveCollection();
  generatedSuggestions = [];
  $("#recommendations").innerHTML = "";
  renderCollection();
  if (!$("#encyclopedia-panel").classList.contains("hidden")) renderCharacters();
  renderBuilder();
  window.dispatchEvent(new CustomEvent("arenaHub:collection-updated"));
  if (!saved) window.alert("O navegador não permitiu salvar a coleção. Verifique as permissões de armazenamento.");
}

function toggleInProgress(id) {
  if (unlockedCharacterIds.has(id)) return;
  if (inProgressCharacterIds.has(id)) inProgressCharacterIds.delete(id);
  else inProgressCharacterIds.add(id);
  saveCollection();
  renderCollection();
  renderCharacters();
}

function renderCollection() {
  if (!$("#collection-results")) return;
  const term = $("#collection-search").value.trim().toLocaleLowerCase("pt-BR");
  const filters = [...document.querySelectorAll("[data-progress-filter]:checked")].map((input) => input.value);
  const filtered = characters.filter((character) => {
    const unlocked = unlockedCharacterIds.has(character.id);
    const searchable = [character.base_name, character.variant_name, character.village, character.variant_code]
      .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
    return searchable.includes(term) &&
      (!filters.length || (unlocked && filters.includes("obtained")) || (!unlocked && inProgressCharacterIds.has(character.id) && filters.includes("in-progress")) || (!unlocked && !inProgressCharacterIds.has(character.id) && filters.includes("not-obtained")));
  });
  $("#collection-count").textContent = unlockedCharacterIds.size + " desbloqueado(s)";
  $("#collection-total").textContent = "de " + characters.length + " personagens";
  $("#result-count").textContent = filtered.length + " registro(s)";
  const notice = $("#collection-panel .notice");
  if (!collectionStorageAvailable && notice) {
    notice.innerHTML = '<strong>Armazenamento indisponível</strong> · Não foi possível acessar o armazenamento local. A coleção pode não persistir após fechar a página.';
  }
  if (!filtered.length) {
    $("#collection-results").innerHTML = '<div class="empty"><div class="empty-mark">▦</div><h3>' +
      (filters.length === 1 && filters[0] === "obtained" && !term ? "Sua coleção ainda está vazia" : "Nenhum personagem encontrado") +
      '</h3><p>Use o botão em cada personagem para marcar os desbloqueios.</p></div>';
    return;
  }
  // Preserve os grupos abertos quando a coleção for redesenhada após uma ação.
  const openEraGroups = new Set(
    [...$("#collection-results").querySelectorAll(".collection-era-group[open]")]
      .map((group) => group.dataset.eraGroup)
  );
  const eraGroups = [
    { id: "classic", label: "Clássico" },
    { id: "shippuden", label: "Shippuden" },
    { id: "shinobi-alliance", label: "Shinobi Alliance" },
    { id: "edo-tensei", label: "Edo Tensei" }
  ];
  const renderCharacterCard = (character) => {
    const unlocked = unlockedCharacterIds.has(character.id);
    const name = character.variant_name || character.base_name;
    const inProgress = inProgressCharacterIds.has(character.id);
    return '<article class="card collection-card">' +
      '<div class="collection-card-actions">' +
      (!unlocked ? '<button class="collection-icon-toggle progress-icon-toggle ' + (inProgress ? "is-in-progress" : "") +
      '" type="button" data-progress-toggle="' + escapeHtml(character.id) + '" aria-label="' +
      (inProgress ? "Remover " + name + " de em andamento" : "Marcar " + name + " em andamento") + '" title="Em andamento">' +
      (inProgress ? "…" : "◷") + '</button>' : '') + '</div>' +
      '<button class="collection-portrait-toggle" type="button" data-collection-toggle="' + escapeHtml(character.id) +
      '" aria-label="' + (unlocked ? "Remover " + name + " dos obtidos" : "Marcar " + name + " como obtido") +
      '" title="' + (unlocked ? "Obtido — tocar para remover" : "Toque na imagem para marcar como obtido") + '">' +
      imageMarkup(characterImage(character), name, "character-portrait") + '</button>' +
      '<span class="tag ' + (unlocked ? "status-confirmed" : inProgress ? "status-disputed" : "status-pending") + '">' +
      (unlocked ? "Obtido" : inProgress ? "Em andamento" : "Não obtido") + '</span>' +
      '<h3>' + escapeHtml(name) + '</h3></article>';
  };
  $("#collection-results").innerHTML = eraGroups.map((group) => {
    const allMembers = characters.filter((character) => (character.eras || []).includes(group.id));
    const members = filtered.filter((character) => (character.eras || []).includes(group.id));
    if (!members.length) return "";
    const unlockedInEra = allMembers.filter((character) => unlockedCharacterIds.has(character.id)).length;
    return '<details class="collection-era-group" data-era-group="' + group.id + '">' +
      '<summary><span>' + group.label + '</span><span class="collection-era-count">' +
      unlockedInEra + '/' + allMembers.length + '</span></summary>' +
      '<div class="cards">' + members.map(renderCharacterCard).join("") + '</div></details>';
  }).join("");
  $("#collection-results").querySelectorAll(".collection-era-group").forEach((group) => {
    group.open = openEraGroups.has(group.dataset.eraGroup);
  });

  $("#collection-results").querySelectorAll("[data-collection-toggle]").forEach((button) => {
    button.addEventListener("click", () => toggleCollectionCharacter(button.dataset.collectionToggle));
  });
  $("#collection-results").querySelectorAll("[data-progress-toggle]").forEach((button) => button.addEventListener("click", () => toggleInProgress(button.dataset.progressToggle)));
}

function collectionOrderSignature(ids) {
  let hash = 2166136261;
  ids.forEach((id) => {
    for (let i = 0; i < id.length; i++) {
      hash ^= id.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    hash ^= 0;
    hash = Math.imul(hash, 16777619);
  });
  return (hash >>> 0).toString(36);
}

function encodeIndexBits(ids, indexById, count) {
  const bytes = new Uint8Array(Math.ceil(count / 8));
  ids.forEach((id) => {
    const index = indexById.get(id);
    if (index !== undefined) bytes[index >> 3] |= 1 << (index & 7);
  });
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/=/g, "").replace(/\\+/g, "-").replace(/\\//g, "_");
}

function decodeIndexBits(encoded, count) {
  const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - encoded.length % 4) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  if (bytes.length !== Math.ceil(count / 8)) throw new Error("Código incompatível com a versão atual do catálogo.");
  const indexes = [];
  for (let i = 0; i < count; i++) if (bytes[i >> 3] & (1 << (i & 7))) indexes.push(i);
  return indexes;
}

function encodeCollectionCode() {
  const orderedIds = characters.map((character) => character.id);
  const indexById = new Map(orderedIds.map((id, index) => [id, index]));
  const payload = {
    v: 2,
    n: orderedIds.length,
    h: collectionOrderSignature(orderedIds),
    u: encodeIndexBits(unlockedCharacterIds, indexById, orderedIds.length),
    p: encodeIndexBits(inProgressCharacterIds, indexById, orderedIds.length),
    t: savedTeams.map((team) => [team.name, ...team.character_ids.map((id) => indexById.get(id))])
      .filter((team) => team.slice(1).every(Number.isInteger))
  };
  const binary = unescape(encodeURIComponent(JSON.stringify(payload)));
  return "AH2-" + btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function decodeCollectionCode(code) {
  const binary = atob(code.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - code.length % 4) % 4));
  const parsed = JSON.parse(decodeURIComponent(escape(binary)));
  if (parsed?.v !== 2 || parsed.n !== characters.length ||
      parsed.h !== collectionOrderSignature(characters.map((character) => character.id))) {
    throw new Error("Este código foi criado com outra versão do catálogo. Use um backup mais recente.");
  }
  const ids = characters.map((character) => character.id);
  const unlocked = decodeIndexBits(parsed.u, parsed.n).map((index) => ids[index]);
  const inProgress = decodeIndexBits(parsed.p, parsed.n).map((index) => ids[index]);
  const teams = Array.isArray(parsed.t) ? parsed.t.map((team) => ({
    name: team[0], character_ids: team.slice(1).map((index) => ids[index])
  })) : [];
  return { unlocked_character_ids: unlocked, in_progress_character_ids: inProgress, saved_teams: teams };
}
function showCollectionCopyFeedback(message, success = true) {
  const previous = document.getElementById("collection-copy-feedback");
  if (previous) previous.remove();
  const feedback = document.createElement("div");
  feedback.id = "collection-copy-feedback";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.textContent = (success ? "✓ " : "⚠ ") + message;
  Object.assign(feedback.style, {
    position: "fixed", left: "50%", bottom: "24px", transform: "translateX(-50%)",
    zIndex: "9999", maxWidth: "min(92vw, 440px)", padding: "12px 18px",
    borderRadius: "10px", background: success ? "#173d31" : "#59401b",
    color: "#fff", boxShadow: "0 8px 28px rgba(0,0,0,.28)",
    fontSize: "14px", fontWeight: "600", textAlign: "center"
  });
  document.body.appendChild(feedback);
  window.setTimeout(() => feedback.remove(), 3600);
}

function exportCollection() {
  const code = encodeCollectionCode();
  const previous = document.getElementById("collection-export-dialog");
  if (previous) previous.remove();

  const overlay = document.createElement("div");
  overlay.id = "collection-export-dialog";
  Object.assign(overlay.style, {
    position: "fixed", inset: "0", zIndex: "10000", background: "rgba(8,6,14,.78)",
    display: "grid", placeItems: "center", padding: "20px"
  });

  const panel = document.createElement("section");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-labelledby", "collection-export-title");
  Object.assign(panel.style, {
    width: "min(100%, 560px)", padding: "22px", borderRadius: "16px",
    background: "#17121f", color: "#fff", border: "1px solid #51445f",
    boxShadow: "0 20px 70px rgba(0,0,0,.45)"
  });

  const title = document.createElement("h2");
  title.id = "collection-export-title";
  title.textContent = "Backup da sua coleção";
  title.style.margin = "0 0 8px";

  const description = document.createElement("p");
  description.textContent = "Confira se o código começa com AH2-. Copie e guarde em um local seguro.";
  description.style.cssText = "margin:0 0 14px;color:#c9bfd3;font-size:14px;line-height:1.5";

  const field = document.createElement("textarea");
  field.id = "collection-export-code";
  field.value = code;
  field.readOnly = true;
  field.setAttribute("aria-label", "Código de backup do Arena Hub");
  Object.assign(field.style, {
    display: "block", width: "100%", minHeight: "116px", boxSizing: "border-box",
    padding: "12px", borderRadius: "9px", border: "1px solid #665675",
    background: "#0d0a14", color: "#fff", font: "12px/1.5 monospace",
    overflowWrap: "anywhere", resize: "vertical", marginBottom: "14px"
  });

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end";

  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = "Copiar código";
  copy.className = "action-button";
  copy.addEventListener("click", async () => {
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
        copy.textContent = "Copiado!";
      } else if (document.execCommand("copy")) {
        copy.textContent = "Copiado!";
      } else {
        copy.textContent = "Código selecionado — copie manualmente";
      }
    } catch {
      copy.textContent = "Código selecionado — copie manualmente";
    }
  });

  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Fechar";
  close.className = "action-button";
  close.addEventListener("click", () => overlay.remove());

  actions.append(copy, close);
  panel.append(title, description, field, actions);
  overlay.append(panel);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) overlay.remove();
  });
  document.body.append(overlay);
  field.focus();
  field.select();
}

// Registra o botão de backup junto da própria função, antes dos demais módulos.
// Assim, um erro posterior na inicialização de outra área não desativa a exportação.

async function importCollection(source) {
  if (!source) return;
  try {
    let raw = typeof source === "string" ? source.trim() : await source.text();
    let parsed;
    if (raw.startsWith("AH2-")) parsed = decodeCollectionCode(raw.slice(4));
    else {
      if (raw.startsWith("ARENA1-")) raw = decodeURIComponent(escape(atob(raw.slice(7))));
      parsed = JSON.parse(raw);
    }
    const ids = Array.isArray(parsed) ? parsed : parsed?.unlocked_character_ids;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
      throw new Error("O arquivo não tem o formato de backup do Arena Hub.");
    }
    const validIds = new Set(characters.map((character) => character.id));
    const accepted = ids.filter((id) => validIds.has(id));
    const rejected = ids.length - accepted.length;
    unlockedCharacterIds = new Set(accepted);
    const rawProgress = Array.isArray(parsed) ? [] : Array.isArray(parsed.in_progress_character_ids) ? parsed.in_progress_character_ids : [];
    inProgressCharacterIds = new Set(rawProgress.filter((id) => validIds.has(id) && !unlockedCharacterIds.has(id)));
    const rawTeams = Array.isArray(parsed) ? [] : Array.isArray(parsed.saved_teams) ? parsed.saved_teams : [];
    savedTeams = rawTeams.filter((team) => team && typeof team.name === "string" &&
      Array.isArray(team.character_ids) && team.character_ids.length === 3 &&
      new Set(team.character_ids).size === 3 &&
      team.character_ids.every((id) => validIds.has(id) && unlockedCharacterIds.has(id)))
      .map((team, index) => ({ id: String(team.id || Date.now() + "-" + index),
        name: team.name.slice(0, 50), character_ids: team.character_ids }));
    if (!saveCollection()) throw new Error("O navegador não permitiu salvar o backup importado.");
    renderCollection();
    renderCharacters();
    generatedSuggestions = [];
    $("#recommendations").innerHTML = "";
    renderBuilder();
    window.alert("Backup importado. " + accepted.length + " personagem(ns) e " + savedTeams.length +
      " equipe(s) reconhecidos." + (rejected ? " " + rejected + " registro(s) ignorado(s) por não corresponderem à base atual." : ""));
  } catch (error) {
    window.alert("Não foi possível importar o backup: " + error.message);
  } finally {
    const fileInput = $("#import-collection-file");
    if (fileInput) fileInput.value = "";
  }
}

const ROLE_DEFINITIONS = [
  { id: "damage", label: "Dano", pattern: /<Damage>[\s\S]*?(?:dano|damage)/i },
  { id: "control", label: "Controle", pattern: /atordo|stun|incapaz|imped.{0,20}habilidade|silenci|cegando|cegando|roubando? \d+ chakra|removendo? \d+ chakra|counterad/i },
  { id: "protection", label: "Proteção", pattern: /invulner|redução de dano|defesa destrutível|protegendo|proteger|counterad/i },
  { id: "sustain", label: "Sustentação", pattern: /curando|cura(?:r)?|recupera(?:r)? \d+ de vida|heal/i },
  { id: "teamSupport", label: "Suporte à equipe", pattern: /aliad|equipe|time/i, support: true },
  { id: "area", label: "Pressão em área", pattern: /todos os inimigos|todos inimigos|equipe inimiga|time inimigo|inimigos.{0,30}por \d+ turnos/i }
];

function profileCharacter(character) {
  const characterSkills = (abilitiesByCharacterId.get(character.id) || []).filter((ability) => ability.status === "confirmed");
  const matched = {};
  ROLE_DEFINITIONS.forEach((role) => {
    const hits = characterSkills.filter((ability) => {
      const description = ability.description_raw || "";
      if (role.support) return role.pattern.test(description) &&
        /cura|cur|defesa|redução|invulner|proteg|chakra|remov|ganhar|conced/i.test(description);
      return role.pattern.test(description);
    });
    if (hits.length) matched[role.id] = hits;
  });
  return { character, skills: characterSkills, roles: matched };
}

function teamProfiles(ids) {
  return ids.map((id) => {
    const character = characters.find((item) => item.id === id);
    return character ? profileCharacter(character) : null;
  }).filter(Boolean);
}

function teamCoverage(profiles) {
  return ROLE_DEFINITIONS.map((role) => ({
    ...role,
    count: profiles.filter((profile) => profile.roles[role.id]?.length).length,
    evidence: profiles.flatMap((profile) => (profile.roles[role.id] || []).map((ability) => ({
      character: profile.character.variant_name || profile.character.base_name,
      ability: ability.name,
      description: ability.description_raw
    })))
  }));
}

function explicitInternalCombos(characterId) {
  const ownSkills = (abilitiesByCharacterId.get(characterId) || []).filter((ability) => ability.status === "confirmed");
  const names = new Map(ownSkills.map((ability) => [ability.name.toLocaleLowerCase("pt-BR"), ability]));
  const combos = [];
  ownSkills.forEach((ability) => {
        const references = [...(ability.description_raw || "").matchAll(/<SkillName>([\s\S]*?)<SkillName>/g)];
    references.forEach((match) => {
      const mentioned = match[1].replace(/['"]/g, "").trim();
      const target = names.get(mentioned.toLocaleLowerCase("pt-BR"));
      if (target && target.id !== ability.id && !combos.some((item) => item.from.id === target.id && item.to.id === ability.id)) {
        combos.push({ from: target, to: ability });
      }
    });
  });
  return combos;
}

function scoreProfiles(profiles) {
  const coverage = teamCoverage(profiles);
  const reviewedSynergies = semanticSynergyMatches(profiles)
    .reduce((total, match) => total + match.providerHits.length, 0);
  const candidateSynergies = candidateInteractionMatches(profiles).length;
  const graphConflicts = graphConflictCandidatesForPair(profiles).length;
  return {
    reviewedSynergies,
    graphConflicts,
    candidateSynergies,
    kitSequences: profiles.reduce((total, profile) => total + explicitInternalCombos(profile.character.id).length, 0),
    coveredRoles: coverage.filter((role) => role.count > 0).length,
    multiRoleDepth: coverage.reduce((sum, role) => sum + Math.max(0, role.count - 1), 0)
  };
}

function compareTeamScores(a, b) {
  if (a.reviewedSynergies !== b.reviewedSynergies) return a.reviewedSynergies - b.reviewedSynergies;
  if (a.graphConflicts !== b.graphConflicts) return b.graphConflicts - a.graphConflicts;
  for (const key of ["candidateSynergies", "kitSequences", "coveredRoles", "multiRoleDepth"]) {
    if (a[key] !== b[key]) return a[key] - b[key];
  }
  return 0;
}

function generateTeamSuggestions() {
  const available = characters.filter((character) => unlockedCharacterIds.has(character.id));
  if (available.length < 3) {
    generatedSuggestions = [];
    $("#recommendations").innerHTML = '<p class="meta">Marque pelo menos três personagens como desbloqueados para gerar sugestões.</p>';
    return;
  }

  // O cálculo anterior avaliava milhares de trios e reabria, em cada tentativa,
  // a análise completa de efeitos de todos os personagens. Isso bloqueava a thread
  // principal do navegador quando a coleção crescia.
  // A busca agora usa uma amostra limitada e métricas pré-calculadas por personagem.
  const profiles = available.map(profileCharacter);
  // A amostra de busca não pode excluir justamente quem participa de uma
  // sinergia revisada só por ter menos papéis genéricos no próprio kit.
  const relevanceByCharacter = new Map(profiles.map((profile) => [profile.character.id, 0]));
  semanticSynergyMatches(profiles).forEach((match) => {
    if (!match.providerHits.length) return;
    relevanceByCharacter.set(match.consumer.character.id,
      (relevanceByCharacter.get(match.consumer.character.id) || 0) + match.providerHits.length);
    match.providerHits.forEach((hit) => relevanceByCharacter.set(hit.characterId,
      (relevanceByCharacter.get(hit.characterId) || 0) + 1));
  });
  const rankedProfiles = profiles.map((profile) => ({
    profile,
    reviewedSynergyLinks: relevanceByCharacter.get(profile.character.id) || 0,
    roleCount: Object.keys(profile.roles).length,
    skillCount: profile.skills.length,
    kitSequences: explicitInternalCombos(profile.character.id).length
  })).sort((a, b) =>
    b.reviewedSynergyLinks - a.reviewedSynergyLinks ||
    b.roleCount - a.roleCount ||
    b.kitSequences - a.kitSequences ||
    b.skillCount - a.skillCount ||
    String(a.profile.character.id).localeCompare(String(b.profile.character.id))
  );

  const pool = rankedProfiles.slice(0, 24).map((item) => item.profile);
  // Calcula a evidência uma vez por dupla. Antes, o gerador rápido zerava
  // reviewedSynergies e candidateSynergies: as sugestões eram ordenadas por
  // cobertura genérica de papéis, não pelas sinergias que o Hub dizia analisar.
  const pairMetrics = new Map();
  for (let i = 0; i < pool.length; i += 1) {
    for (let j = i + 1; j < pool.length; j += 1) {
      const pair = [pool[i], pool[j]];
      const key = [pair[0].character.id, pair[1].character.id].sort().join("|");
      const reviewed = semanticSynergyMatches(pair)
        .reduce((total, match) => total + match.providerHits.length, 0);
      const candidatesCount = candidateInteractionMatches(pair).length;
      const graphItems = graphCandidatesForPair(pair);
      pairMetrics.set(key, {
        reviewedSynergies: reviewed,
        candidateSynergies: candidatesCount,
        graphConflicts: graphItems.filter((item) => GRAPH_CONFLICT_RELATIONS.has(item.relation)).length
      });
    }
  }
  const profileStats = new Map(rankedProfiles.map((item) => [item.profile.character.id, item]));
  const quickScore = (team) => {
    const coverage = teamCoverage(team);
    const coveredRoles = coverage.filter((role) => role.count > 0).length;
    const multiRoleDepth = coverage.reduce((sum, role) => sum + Math.max(0, role.count - 1), 0);
    const teamPairs = [];
    for (let i = 0; i < team.length; i += 1) {
      for (let j = i + 1; j < team.length; j += 1) {
        teamPairs.push([team[i], team[j]]);
      }
    }
    const pairTotals = teamPairs.reduce((totals, [a, b]) => {
      const metrics = pairMetrics.get([a.character.id, b.character.id].sort().join("|"));
      if (!metrics) return totals;
      totals.reviewedSynergies += metrics.reviewedSynergies;
      totals.candidateSynergies += metrics.candidateSynergies;
      totals.graphConflicts += metrics.graphConflicts;
      return totals;
    }, { reviewedSynergies: 0, candidateSynergies: 0, graphConflicts: 0 });
    const kitSequences = team.reduce((sum, profile) =>
      sum + (profileStats.get(profile.character.id)?.kitSequences || 0), 0);
    return { ...pairTotals, kitSequences, coveredRoles, multiRoleDepth };
  };

  const candidates = new Map();
  pool.forEach((first) => {
    let chosen = [first];
    while (chosen.length < 3) {
      let best = null;
      let bestScore = null;
      pool.forEach((candidate) => {
        if (chosen.some((item) => item.character.id === candidate.character.id)) return;
        const trial = [...chosen, candidate];
        const score = quickScore(trial);
        if (!bestScore || compareTeamScores(score, bestScore) > 0) {
          bestScore = score;
          best = candidate;
        }
      });
      if (!best) return;
      chosen = [...chosen, best];
    }
    const ids = chosen.map((profile) => profile.character.id);
    const key = [...ids].sort().join("|");
    if (!candidates.has(key)) candidates.set(key, { key, ids, score: quickScore(chosen), profiles: chosen });
  });

  const rankedCandidates = [...candidates.values()].sort((a, b) => compareTeamScores(b.score, a.score));
  generatedSuggestions = [];
  rankedCandidates.forEach((candidate) => {
    if (generatedSuggestions.length >= 3) return;
    const diverse = generatedSuggestions.every((selected) =>
      selected.ids.filter((id) => candidate.ids.includes(id)).length < 3);
    if (diverse) generatedSuggestions.push(candidate);
  });

  // Se a busca gulosa convergir para menos de três equipes, completa com trios
  // distintos do conjunto limitado, sem reprocessar o catálogo inteiro.
  if (generatedSuggestions.length < 3 && pool.length >= 4) {
    for (let i = 0; i < pool.length && generatedSuggestions.length < 3; i += 1) {
      for (let j = i + 1; j < pool.length && generatedSuggestions.length < 3; j += 1) {
        for (let k = j + 1; k < pool.length && generatedSuggestions.length < 3; k += 1) {
          const trio = [pool[i], pool[j], pool[k]];
          const ids = trio.map((profile) => profile.character.id);
          if (generatedSuggestions.some((item) => item.ids.every((id) => ids.includes(id)))) continue;
          generatedSuggestions.push({ key: [...ids].sort().join("|"), ids, score: quickScore(trio), profiles: trio });
        }
      }
    }
  }
  renderSuggestions();
}


const SYNERGY_RELATION_LABELS = {
  damage_amplification: "Amplificação de dano",
  stun_setup: "Preparação por atordoamento",
  cooldown_support: "Suporte de recarga",
  resource_support: "Suporte de recurso",
  defense_disruption: "Abertura de defesa",
  mark_setup: "Preparação por marca",
  healing_support: "Suporte de cura",
  counter_support: "Suporte reativo",
  setup_payoff: "Preparação e aproveitamento",
  control_counterplay: "Controle e contrajogo"
};

function renderSynergyDiscoveryResults(results, anchorId) {
  const target = $("#recommendations");
  if (!results.length) {
    target.innerHTML = '<p class="meta">' + (anchorId
      ? "Ainda não encontramos uma relação cadastrada para esse ninja com os personagens desbloqueados."
      : "A busca terminou sem encontrar relações cadastradas entre os personagens desbloqueados.") + '</p>';
    return;
  }
  target.innerHTML = '<div class="synergy-discovery-list">' + results.slice(0, 80).map((item) => {
    const consumerName = item.consumerName;
    const providerName = item.providerName;
    const relation = item.reviewed ? item.title : (SYNERGY_RELATION_LABELS[item.relation] || item.relation || "Possível interação");
    const status = item.reviewed ? "Regra revisada" : "Possível combinação";
    return '<article class="synergy-discovery-item"><div class="card-topline"><strong>' + escapeHtml(relation) +
      '</strong><span class="tag">' + status + '</span></div><h4>' + escapeHtml(providerName) +
      ' <span aria-hidden="true">→</span> ' + escapeHtml(consumerName) + '</h4><p><b>' +
      escapeHtml(item.providerAbilityName) + '</b> → <b>' + escapeHtml(item.consumerAbilityName) +
      '</b></p><p class="meta">' + escapeHtml(item.reason || item.description || "") + '</p>' +
      (item.providerEvidence ? '<div class="synergy-evidence"><b>Habilidade parceira</b><p>' +
        formatGameDescription(item.providerEvidence) + '</p></div>' : '') +
      (item.consumerEvidence ? '<div class="synergy-evidence"><b>O que a outra habilidade aproveita</b><p>' +
        formatGameDescription(item.consumerEvidence) + '</p></div>' : '') +
      (item.caveats?.length ? '<p class="meta"><b>Condições a conferir:</b> ' + escapeHtml(item.caveats.join(" ")) + '</p>' : '') +
      (item.notes ? '<p class="meta">' + escapeHtml(item.notes) + '</p>' : '') +
      '<button class="action-button add-synergy-pair" type="button" data-provider="' + escapeHtml(item.providerId) +
      '" data-consumer="' + escapeHtml(item.consumerId) + '">Usar esta dupla</button></article>';
  }).join("") + '</div>' + (results.length > 80 ? '<p class="meta">Mostrando as primeiras 80 relações encontradas. Refine a busca escolhendo um ninja principal.</p>' : '');
  target.querySelectorAll("[data-provider][data-consumer]").forEach((button) => {
    button.addEventListener("click", () => {
      const ids = [button.dataset.provider, button.dataset.consumer];
      const free = characters.filter((character) => unlockedCharacterIds.has(character.id) && !ids.includes(character.id));
      $("#team-slot-1").value = ids[0];
      $("#team-slot-2").value = ids[1];
      if (free.length) $("#team-slot-3").value = free[0].id;
      $("#team-name").value = "Sinergia: " + ids.map((id) => {
        const character = characters.find((entry) => entry.id === id);
        return character?.variant_name || character?.base_name || id;
      }).join(" + ");
      $("#team-name").focus();
    });
  });
}

function startSynergyDiscovery() {
  const available = characters.filter((character) => unlockedCharacterIds.has(character.id));
  const anchorId = $("#synergy-anchor")?.value || "";
  if (available.length < 2) {
    $("#recommendations").innerHTML = '<p class="meta">Marque pelo menos dois ninjas como desbloqueados na Minha coleção.</p>';
    return;
  }
  if (anchorId && !unlockedCharacterIds.has(anchorId)) return;

  const runId = ++synergyDiscoveryRun;
  synergyDiscoveryCancelled = false;
  const target = $("#recommendations");
  const progress = $("#synergy-progress");
  const cancel = $("#cancel-synergy-search");
  const start = $("#start-synergy-search");
  start.disabled = true;
  cancel.hidden = false;
  progress.hidden = false;
  progress.textContent = "Preparando a busca…";
  target.innerHTML = "";

  const unlockedIds = new Set(available.map((character) => character.id));
  const characterById = new Map(available.map((character) => [character.id, character]));
  const graphTasks = synergyGraphCandidates.filter((item) =>
    unlockedIds.has(item.consumer_character_variant_id) &&
    unlockedIds.has(item.provider_character_variant_id) &&
    item.consumer_character_variant_id !== item.provider_character_variant_id &&
    (!anchorId || item.consumer_character_variant_id === anchorId || item.provider_character_variant_id === anchorId)
  );
  const ruleTasks = [];
  synergyRules.forEach((rule) => {
    if (!unlockedIds.has(rule.consumer_character_variant_id)) return;
    if (anchorId && rule.consumer_character_variant_id !== anchorId) {
      // O ninja escolhido também pode ser o parceiro de uma habilidade que aproveita o efeito.
      if (rule.provider_match.required_character_variant_id &&
          rule.provider_match.required_character_variant_id !== anchorId) return;
    }
    const providers = available.filter((character) =>
      character.id !== rule.consumer_character_variant_id &&
      (!rule.provider_match.required_character_variant_id || character.id === rule.provider_match.required_character_variant_id) &&
      (!anchorId || character.id === anchorId || rule.consumer_character_variant_id === anchorId)
    );
    providers.forEach((provider) => ruleTasks.push({ rule, provider }));
  });

  const total = graphTasks.length + ruleTasks.length;
  if (!total) {
    start.disabled = false;
    cancel.hidden = true;
    progress.textContent = "Não há relações cadastradas para essa seleção entre os ninjas desbloqueados.";
    return;
  }
  const results = [];
  const seen = new Set();
  let cursor = 0;
  const batchSize = 24;
  const processBatch = () => {
    if (runId !== synergyDiscoveryRun || synergyDiscoveryCancelled) return;
    const stopAt = Math.min(cursor + batchSize, total);
    while (cursor < stopAt) {
      if (cursor < graphTasks.length) {
        const item = graphTasks[cursor];
        const key = item.consumer_ability_id + "|" + item.provider_ability_id + "|" + item.relation;
        if (!seen.has(key)) {
          seen.add(key);
          const consumer = characterById.get(item.consumer_character_variant_id);
          const provider = characterById.get(item.provider_character_variant_id);
          if (consumer && provider) results.push({
            consumerId: consumer.id, providerId: provider.id,
            consumerName: consumer.variant_name || consumer.base_name,
            providerName: provider.variant_name || provider.base_name,
            consumerAbilityName: abilitiesById.get(item.consumer_ability_id)?.name || item.consumer_ability_id,
            providerAbilityName: abilitiesById.get(item.provider_ability_id)?.name || item.provider_ability_id,
            relation: item.relation, reason: item.reason,
            providerEvidence: item.provider_evidence,
            consumerEvidence: item.consumer_evidence,
            caveats: item.caveats || [],
            notes: "Possível combinação ainda não confirmada. É preciso conferir alvo, tipo de habilidade, duração, custos e ordem de uso."
          });
        }
      } else {
        const task = ruleTasks[cursor - graphTasks.length];
        const consumer = characterById.get(task.rule.consumer_character_variant_id);
        const provider = task.provider;
        if (consumer && provider) {
          const matches = semanticSynergyMatches([profileCharacter(consumer), profileCharacter(provider)]);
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
      }
      cursor += 1;
    }
    results.sort((a, b) => Number(Boolean(b.reviewed)) - Number(Boolean(a.reviewed)));
    const percent = Math.round(cursor / total * 100);
    if (cursor === total || cursor % (batchSize * 4) === 0) renderSynergyDiscoveryResults(results, anchorId);
    progress.textContent = "Analisando relações: " + percent + "% · " + results.length + " combinação(ões) encontradas";
    if (cursor < total) {
      window.setTimeout(processBatch, 0);
    } else {
      start.disabled = false;
      cancel.hidden = true;
      progress.textContent = "Busca concluída · " + results.length + " combinação(ões) encontradas";
      if (!results.length) renderSynergyDiscoveryResults(results, anchorId);
    }
  };
  window.setTimeout(processBatch, 0);
}

function cancelSynergyDiscovery() {
  synergyDiscoveryCancelled = true;
  synergyDiscoveryRun += 1;
  $("#start-synergy-search").disabled = false;
  $("#cancel-synergy-search").hidden = true;
  $("#synergy-progress").textContent = "Busca pausada. Você pode navegar ou iniciar outra busca quando quiser.";
}

function teamPairRiskSummary(profiles) {
  let resourcePressure = 0;
  let explicitInterference = 0;
  let graphConflicts = 0;
  for (let i = 0; i < profiles.length; i += 1) {
    for (let j = i + 1; j < profiles.length; j += 1) {
      const pair = [profiles[i], profiles[j]];
      resourcePressure += pairResourceConflicts(pair).length;
      explicitInterference += explicitCrossCharacterReferences(pair).filter((item) => item.isTermination).length;
      graphConflicts += graphConflictCandidatesForPair(pair).length;
    }
  }
  return { resourcePressure, explicitInterference, graphConflicts };
}

function renderSuggestions() {
  if (!generatedSuggestions.length) {
    $("#recommendations").innerHTML = '<p class="meta">Nenhuma sugestão disponível. Verifique sua coleção.</p>';
    return;
  }
  $("#recommendations").innerHTML = '<div class="suggestion-list">' + generatedSuggestions.map((suggestion, index) => {
    const names = suggestion.profiles.map((profile) => profile.character.variant_name || profile.character.base_name);
    const roleCoverage = teamCoverage(suggestion.profiles);
    const roles = roleCoverage.filter((role) => role.count).map((role) => role.label);
    const missingRoles = roleCoverage.filter((role) => role.count === 0).map((role) => role.label);
    const pairRisks = teamPairRiskSummary(suggestion.profiles);
    const interactionSummary = [
      suggestion.score.reviewedSynergies ? suggestion.score.reviewedSynergies + " interação(ões) identificada(s)" : "",
      suggestion.score.candidateSynergies ? suggestion.score.candidateSynergies + " possível(is) combinação(ões), ainda não confirmada(s)" : "",
      suggestion.score.kitSequences ? suggestion.score.kitSequences + " combinação(ões) entre habilidades do mesmo personagem" : ""
    ].filter(Boolean).join(" · ") || (suggestion.score.analysisLimited
        ? "sinergias detalhadas não avaliadas nesta etapa" : "nenhuma interação entre personagens identificada");
    return '<article class="suggestion-item"><div class="card-topline"><strong>Composição ' + (index + 1) +
      '</strong><span class="meta">' + roles.length + '/6 papéis que a equipe consegue desempenhar</span></div><ol>' +
      names.map((name) => '<li>' + escapeHtml(name) + '</li>').join("") + '</ol><p class="meta">' +
      escapeHtml(roles.join(" · ")) + '</p><p class="meta">' + escapeHtml(interactionSummary) + '</p><p class="meta">Papéis que a equipe talvez não consiga desempenhar: ' +
      escapeHtml(missingRoles.length ? missingRoles.join(" · ") : "nenhuma função identificada") +
      '</p><p class="meta">Pontos de atenção: ' + pairRisks.resourcePressure + ' habilidade(s) que podem encarecer técnicas de aliados · ' +
      pairRisks.explicitInterference + ' efeito(s) que pode(m) atrapalhar habilidade(s) de aliado(s) · ' +
      pairRisks.graphConflicts + ' possível(is) conflito(s) entre efeitos, dependendo das condições</p><button class="action-button use-suggestion" type="button" data-suggestion-index="' +
      index + '">Usar no montador</button></article>';
  }).join("") + '</div><p class="analysis-disclaimer">Sugestões feitas pela comparação das descrições das habilidades. Ainda não foram testadas em partidas e não garantem vantagem ou vitória.</p>';
  $("#recommendations").querySelectorAll("[data-suggestion-index]").forEach((button) => {
    button.addEventListener("click", () => {
      const suggestion = generatedSuggestions[Number(button.dataset.suggestionIndex)];
      if (!suggestion) return;
      $("#team-name").value = "Sugestão " + (Number(button.dataset.suggestionIndex) + 1);
      suggestion.ids.forEach((id, index) => { $("#team-slot-" + (index + 1)).value = id; });
      $("#team-name").focus();
    });
  });
}

function interpretationFor(abilityId) {
  return interpretationsByAbilityId.get(abilityId) || null;
}

function effectMatchesProviderKind(effect, ability, kind, rule) {
  const enemyTarget = effectTargetsEnemy(effect, ability);
  const allyTarget = effectTargetsAlly(effect, ability);
  if (kind === "enemy_stun") return isStunEffect(effect) && enemyTarget;
  if (kind === "ally_chakra_supply_or_cost_reduction") {
    const supply = effectTypeIncludes(effect, ["chakra_gain", "resource_gain", "chakra_transfer"]) && effectExplicitlyGrantsAllyResource(effect, ability);
    const cost = effectTypeIncludes(effect, ["cost_reduction", "cost_decrease"]) && effectExplicitlyReducesAllyCost(effect, ability);
    const resource = rule?.consumer_condition?.resource;
    const matchesResource = !resource || !effect.resource || effect.resource === resource ||
      (resource === "chakra" && ["random_chakra", "random chakra"].includes(effect.resource));
    return (supply || cost) && matchesResource;
  }
  if (kind === "enemy_defense_disruption") return enemyTarget && isDefenseDisruptionEffect(effect);
  if (kind === "enemy_damage_taken_amplification") {
    return enemyTarget && effectTypeIncludes(effect, ["damage_taken_increase", "damage_vulnerability", "damage_amplification", "target_damage_amplification"]);
  }
  if (kind === "enemy_mark") return enemyTarget && effectTypeIncludes(effect, ["mark", "marca"]);
  if (kind === "ally_protection_or_healing") {
    return allyTarget && effectTypeIncludes(effect, ["damage_reduction", "defense", "invulnerability", "counter", "reflect", "healing", "heal", "immunity", "protection", "cura"]);
  }
  if (kind === "ally_reactive_counter_or_reflect") {
    return allyTarget && effectTypeIncludes(effect, ["counter", "reflect", "reactive_damage", "reactive_counter", "reactive_reflect"]);
  }
  if (kind === "ally_cooldown_support") {
    return allyTarget && effectTypeIncludes(effect, ["cooldown_reduction", "cooldown_reset", "cooldown_suppression"]);
  }
  return false;
}

function semanticSynergyMatches(profiles) {
  const matches = [];
  synergyRules.forEach((rule) => {
    const consumer = profiles.find((profile) => profile.character.id === rule.consumer_character_variant_id);
    if (!consumer) return;
    const consumerAbility = consumer.skills.find((ability) => ability.id === rule.consumer_ability_id);
    if (!consumerAbility) return;
    const requiredDamageClass = rule.consumer_condition?.damage_class;
    if (requiredDamageClass && !(consumerAbility.effect_type || []).includes(requiredDamageClass)) return;
    const providers = profiles.filter((profile) => profile.character.id !== consumer.character.id &&
      (!rule.provider_match.required_character_variant_id || profile.character.id === rule.provider_match.required_character_variant_id));
    const providerHits = [];
    providers.forEach((profile) => {
      profile.skills.forEach((ability) => {
        if (rule.provider_match.required_ability_id && ability.id !== rule.provider_match.required_ability_id) return;
        const interpretation = interpretationFor(ability.id);
        reviewedEffectsFor(ability).forEach((effect) => {
          if (effect.review_status !== "manually_reviewed" || !effect.evidence || !ability.description_raw?.includes(effect.evidence)) return;
          const compatible = effectMatchesProviderKind(effect, ability, rule.provider_match.kind, rule);
          if (compatible) providerHits.push({
            character: profile.character.variant_name || profile.character.base_name,
            characterId: profile.character.id,
            ability,
            effect,
            interpretation
          });
        });
      });
    });
    matches.push({ rule, consumer, consumerAbility, providerHits });
  });
  return matches;
}

function reviewedEffectsFor(ability) {
  const interpretation = interpretationFor(ability.id);
  return (interpretation?.effects || []).filter((effect) =>
    effect.review_status === "manually_reviewed" && effect.evidence &&
    ability.description_raw?.includes(effect.evidence)
  );
}

function effectTargetsEnemy(effect, ability) {
  if ((effect?.recipient_options || []).some((option) => /enemy|inimig|alvo/i.test(option))) return true;
  const target = String(effect?.target || "").toLocaleLowerCase("pt-BR");
  if (["enemy", "all_enemies", "conditional_enemy", "enemy_abilities", "enemy_skills", "all_other_enemies", "primary_enemy", "marked_enemy", "enemy_countered"].includes(target)) return true;
  if (/(enemy|inimigo|alvo)/i.test(target) && !/(self|ally|aliad)/i.test(target)) return true;
  const text = [effect?.evidence, ability?.description_raw].filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
  const type = String(effect?.type || "").toLocaleLowerCase("pt-BR");
  return /(?:inimigo|inimigos|enemy|enemies|alvo)/i.test(text) &&
    /(?:stun|atordo|damage|dano|counter|mark|marca|lock|defens|piercing|affliction|aflição|cooldown|recarga|chakra)/i.test(type);
}

function effectTargetsAlly(effect, ability) {
  if ((effect?.recipient_options || []).some((option) => /ally|aliad|team|equipe/i.test(option))) return true;
  const target = String(effect?.target || "").toLocaleLowerCase("pt-BR");
  if (["ally", "selected_ally", "ally_or_team", "ally_or_self", "self_or_ally", "self_and_ally", "self_and_allies", "team", "ally_abilities"].includes(target)) return true;
  if (/(ally|aliad|equipe|team)/i.test(target) && !/(enemy|inimig)/i.test(target)) return true;
  const text = [effect?.evidence, ability?.description_raw].filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
  const type = String(effect?.type || "").toLocaleLowerCase("pt-BR");
  return /(?:aliado|aliados|equipe|ally|allies|team)/i.test(text) &&
    /(?:chakra|resource|custo|cost|cura|heal|defesa|defense|proteg|counter|reflect|reflet|invulner|redução|reduction|imunidade|immunity)/i.test(type);
}

function hasExplicitAllyTarget(effect) {
  return ["ally", "selected_ally", "ally_or_team", "ally_or_self", "self_or_ally", "self_and_ally", "self_and_allies", "team", "ally_abilities"].includes(String(effect?.target || "").toLocaleLowerCase("pt-BR"));
}

function effectAllyClauses(effect, ability) {
  return [effect?.evidence, ability?.description_raw].filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("pt-BR")
    .split(/[.;\\n]+/)
    .filter((clause) => /aliad|equipe|\bally\b|\ballies\b|\bteam\b/i.test(clause));
}

function effectExplicitlyGrantsAllyResource(effect, ability) {
  if (hasExplicitAllyTarget(effect)) return true;
  return effectAllyClauses(effect, ability).some((clause) =>
    /chakra|resource|recurso/i.test(clause) && /ganha|ganhar|concede|conceder|recebe|receber|transfere|transferir|gain|grant|give|transfer/i.test(clause)
  );
}

function effectExplicitlyReducesAllyCost(effect, ability) {
  if (hasExplicitAllyTarget(effect)) return true;
  return effectAllyClauses(effect, ability).some((clause) =>
    /custo|cost/i.test(clause) && /reduz|reduzir|a menos|menos|diminu|reduce|lower|decrease|less/i.test(clause)
  );
}

function effectExplicitlyRaisesAllyCost(effect, ability) {
  if (hasExplicitAllyTarget(effect)) return true;
  return effectAllyClauses(effect, ability).some((clause) =>
    /custo|cost/i.test(clause) && /aument|adicional|a mais|mais|increase|higher|extra/i.test(clause)
  );
}

function effectTypeIncludes(effect, terms, excluded = []) {
  const type = String(effect?.type || "").toLocaleLowerCase("pt-BR");
  return terms.some((term) => type.includes(term)) && !excluded.some((term) => type.includes(term));
}

function isStunEffect(effect) {
  return effectTypeIncludes(effect, ["stun", "atordo"], ["immunity", "imunidade", "duration", "duração", "reduction", "redução"]);
}

function isDefenseDisruptionEffect(effect) {
  return effectTypeIncludes(effect, ["defense_lock", "defense_suppression", "destroy_defense", "defense_destruction", "disable_defense", "bypass_invulnerability", "damage_reduction_removal", "defensive_effect_bypass", "defense_lockout"]) ||
    /(?:não poderá|não pode|incapaz de).{0,60}(?:reduzir dano|se tornar invulnerável)|(?:ignora|ignorar|remove|destrói).{0,50}(?:invulnerabilidade|defesa destrutível|redução de dano)/i.test(effect?.evidence || "");
}

function candidateInteractionMatches(profiles) {
  const matches = [];
  const seen = new Set();
  profiles.forEach((consumerProfile) => {
    consumerProfile.skills.forEach((consumerAbility) => {
      const description = consumerAbility.description_raw || "";
      const consumerInterpretation = interpretationFor(consumerAbility.id);
      const consumerEffects = [...(consumerInterpretation?.effects || []), ...(consumerInterpretation?.conditions || [])];
      const notes = consumerInterpretation?.review_notes || "";
      const consumerText = (description + " " + notes).toLocaleLowerCase("pt-BR");
      const hasDamagePayoff = /(?:caus(?:a|ando|ar|ará)|receb(?:e|erá)|causar|causa).{0,45}(?:\d+\s+de\s+)?(?:dano|damage)|dano perfurante|piercing damage/i.test(description);
      const needsEnemyCooldownIncrease = /(?:dano adicional|additional damage).{0,100}(?:cooldowns?|tempos? de recarga|tempo de recarga).{0,55}(?:aumentad|increased)/i.test(description);
      const needsEnemyCooldownFreeze = /(?:dano adicional|additional damage).{0,100}(?:cooldowns?|tempos? de recarga|tempo de recarga).{0,55}(?:paralisad|frozen|freeze)/i.test(description);
      const hasStunnedTargetCondition =
        /(?:if|when|while).{0,55}(?:enemy|target).{0,35}stunned|(?:se|quando|enquanto).{0,70}(?:inimigo|alvo).{0,45}atordoado|(?:alvo|inimigo).{0,35}atordoado/i.test(consumerText);
      const hasMarkedTargetCondition = /(?:se|quando|enquanto).{0,70}(?:inimigo|alvo).{0,45}marcad|(?:if|when|while).{0,55}(?:enemy|target).{0,35}marked/i.test(consumerText);
      const hasDamageTakenCondition = consumerEffects.some((effect) =>
        effectTypeIncludes(effect, ["damage_taken_increase", "damage_vulnerability", "damage_amplification", "target_damage_amplification"]) &&
        effectTargetsEnemy(effect, consumerAbility)
      ) || /(?:receberá|recebe|receber|recebem).{0,35}(?:dano adicional|mais dano)|(?:take|receives).{0,35}additional damage/i.test(description);
      const costIncreaseSignal = consumerEffects.find((effect) =>
        effectTypeIncludes(effect, ["cost_increase", "cost_escalation", "conditional_cost_increase"]) &&
        /^(self|self_ability|self_abilities|self_all_abilities)$/i.test(String(effect.target || ""))
      );
      const needsResourceSupport = Boolean(costIncreaseSignal) ||
        /(?:essa habilidade|esta habilidade|suas habilidades|as habilidades de (?:\w+)).{0,100}(?:custará|custara|custam|custarão|custa|custam|costs?|cost).{0,70}(?:adicional|a mais|extra|increased|more)/i.test(description);
      const hasSelfCost = consumerEffects.some((effect) => {
        const type = String(effect.type || "").toLowerCase();
        const target = String(effect.target || "").toLowerCase();
        const explicitSelfCost = /self_affliction_damage|self_affliction_cost|self_affliction_increase|self_health_cost|life_cost|health_cost/.test(type);
        const directSelfDamage = /self_damage/.test(type) && !/reduction|immunity|defense|healing|removal/.test(type);
        const mixedSelfCost = target === "mixed" && /(?:também|also).{0,45}(?:recebe|sofre|receberá|sofrerá|takes|receives)/i.test(effect.evidence || "");
        return (/self|ally|aliad/i.test(target) || mixedSelfCost) && (explicitSelfCost || directSelfDamage);
      });
      const hasAllyTarget = /(?:um aliado|aliado escolhido|aliados|an ally|selected ally|allies)/i.test(description);
      const hasCooldownNeed = consumerEffects.some((effect) =>
        effectTypeIncludes(effect, ["cooldown_increase", "cooldown_penalty"]) &&
        /self_ability|self_abilities|self_all_abilities/i.test(String(effect.target || ""))
      ) || /(?:essa habilidade|esta habilidade|this ability).{0,80}(?:cooldown|tempo de recarga).{0,45}(?:aumentará|aumenta|increased|increases)/i.test(description);
      if (!hasDamagePayoff && !hasStunnedTargetCondition && !hasMarkedTargetCondition && !hasDamageTakenCondition && !needsResourceSupport && !hasSelfCost && !hasAllyTarget && !hasCooldownNeed && !needsEnemyCooldownIncrease && !needsEnemyCooldownFreeze) return;

      profiles.filter((profile) => profile.character.id !== consumerProfile.character.id).forEach((providerProfile) => {
        providerProfile.skills.forEach((providerAbility) => {
          reviewedEffectsFor(providerAbility).forEach((effect) => {
            const enemyTarget = effectTargetsEnemy(effect, providerAbility);
            const allyTarget = effectTargetsAlly(effect, providerAbility);
            const allySupply = effectTypeIncludes(effect, ["chakra_gain", "resource_gain", "chakra_transfer"]) && effectExplicitlyGrantsAllyResource(effect, providerAbility);
            const allyCostReduction = effectTypeIncludes(effect, ["cost_reduction", "cost_decrease"]) && effectExplicitlyReducesAllyCost(effect, providerAbility);
            const providerStun = isStunEffect(effect) && enemyTarget;
            const providerDefenseLock = isDefenseDisruptionEffect(effect) && enemyTarget;
            const providerDamageAmp = effectTypeIncludes(effect, ["damage_taken_increase", "damage_vulnerability", "damage_amplification", "target_damage_amplification"]) && enemyTarget;
            const providerMark = effectTypeIncludes(effect, ["mark", "marca"]) && enemyTarget;
            const allyHealing = allyTarget && effectTypeIncludes(effect, ["healing", "ally_heal", "conditional_heal"]);
            const cooldownSupport = effectTypeIncludes(effect, ["cooldown_reduction", "cooldown_reset", "cooldown_suppression"]) && allyTarget;
            const providerCooldownText = String(effect.evidence || "");
            const providerMixedEnemyCooldown = String(effect.target || "").toLowerCase() === "mixed" &&
              /(?:(?:inimig|enemy).{0,110}(?:habilidade|skill).{0,110}(?:cooldown|tempo de recarga).{0,45}(?:aumentad|adicional)|(?:habilidade|skill).{0,110}(?:inimig|enemy).{0,110}(?:cooldown|tempo de recarga).{0,45}(?:aumentad|adicional))/i.test(providerCooldownText);
            const enemyCooldownTarget = ["enemy", "all_enemies", "enemy skills", "enemy_active_cooldowns", "new_enemy_skills", "countered_ability"].includes(String(effect.target || "").toLowerCase()) || providerMixedEnemyCooldown;
            const providerCooldownIncrease = enemyCooldownTarget &&
              (effectTypeIncludes(effect, ["cooldown_increase"]) || /(?:cooldown|tempo de recarga).{0,35}(?:aumentad|adicional|extra)/i.test(providerCooldownText));
            const providerCooldownFreeze = enemyCooldownTarget && effectTypeIncludes(effect, ["cooldown_suppression", "cooldown_freeze"]);
            const reactiveSupport = allyTarget && effectTypeIncludes(effect, ["counter", "reflect", "reactive_damage", "reactive_counter", "reactive_reflect"]);
            const add = (relation, reason, family) => {
              const key = consumerAbility.id + "|" + providerAbility.id + "|" + relation;
              if (seen.has(key)) return;
              seen.add(key);
              matches.push({ relation, family, consumer: consumerProfile.character, consumerAbility, provider: providerProfile.character, providerAbility, effect, reason, evidenceLevel: "candidate" });
            };

            if (providerStun && hasStunnedTargetCondition && hasDamagePayoff) {
              add("preparação de alvo por atordoamento", "A habilidade beneficiada declara que o alvo precisa estar atordoado, e o parceiro pode aplicar stun. É necessário atingir o mesmo inimigo e manter a duração compatível.", "setup_payoff");
            }
            if (providerDefenseLock && hasDamagePayoff) {
              add("abertura de defesa", "O parceiro pode impedir defesa/redução de dano ou atravessar uma proteção no alvo; a outra habilidade causa dano. Confirmar mesmo alvo, classe, ordem e duração.", "control_counterplay");
            }
            if (providerDamageAmp && hasDamagePayoff) {
              add("amplificação de dano recebido", "O parceiro aumenta o dano recebido por um inimigo e esta habilidade causa dano. Confirmar se a amplificação cobre essa classe de dano e se ambos atingem o mesmo alvo na janela ativa.", "setup_payoff");
            }
            if (providerMark && hasMarkedTargetCondition) {
              add("preparação por marca", "A habilidade beneficiada depende de alvo marcado e o parceiro pode aplicar uma marca. Conferir se a marca é do tipo esperado, no mesmo alvo e dentro da duração.", "setup_payoff");
            }
            if (needsResourceSupport && (allySupply || allyCostReduction)) {
              const consumerResource = costIncreaseSignal?.resource;
              const resourceCompatible = !consumerResource || !effect.resource ||
                effect.resource === consumerResource ||
                (consumerResource === "chakra" && ["random_chakra", "random chakra"].includes(effect.resource));
              if (resourceCompatible) add("sustentação de recurso", "O parceiro concede recurso a um aliado ou reduz custo de habilidade aliada. Confirmar destinatário exato, tipo de chakra, custo, gatilho e duração; remoção de chakra inimigo não conta como geração.", "resource_support");
            }
            if (hasSelfCost && allyHealing) {
              add("cura para custo próprio", "Uma habilidade causa perda de vida no próprio usuário, e a outra pode curá-lo depois. É preciso conferir o alvo, a ordem, a quantidade e se a cura realmente pode ser aplicada.", "protection_window");
            }
            if ((hasAllyTarget || hasSelfCost) && reactiveSupport) {
              add("contrajogo reativo", "O parceiro possui counter/reflexão ou efeito reativo direcionado a aliado, enquanto a outra habilidade envolve aliado ou custo próprio. Confirmar o alvo protegido, a classe que aciona o gatilho e a janela de duração.", "reactive_support");
            }
            if (hasDamagePayoff && ((needsEnemyCooldownIncrease && providerCooldownIncrease) || (needsEnemyCooldownFreeze && providerCooldownFreeze))) {
              add("preparação por recarga inimiga", "A habilidade beneficiada exige que a recarga do inimigo esteja aumentada ou bloqueada; o parceiro aplica a operação correspondente. Confirme o mesmo alvo, a janela e se a operação altera a recarga da técnica ou uma recarga já ativa.", "control_counterplay");
            }
            if (hasCooldownNeed && cooldownSupport) {
              add("suporte de recarga", "Uma habilidade do parceiro reduz ou reinicia a recarga, enquanto o outro personagem depende desse recurso. Confirme se a técnica afetada é a mesma e se o efeito alcança outro personagem.", "resource_support");
            }
          });
        });
      });
    });
  });
  const curatedPairs = new Set();
  semanticSynergyMatches(profiles).forEach((match) => {
    match.providerHits.forEach((hit) => curatedPairs.add(match.consumerAbility.id + "|" + hit.ability.id));
  });
  return matches.filter((match) => !curatedPairs.has(match.consumerAbility.id + "|" + match.providerAbility.id));
}

function candidateInteractionMarkup(profiles) {
  const matches = candidateInteractionMatches(profiles);
  if (!matches.length) return "";
  const familyLabels = {
    setup_payoff: "Preparação e aproveitamento",
    resource_support: "Suporte de recurso",
    reactive_support: "Suporte reativo",
    protection_window: "Cura para custo próprio",
    control_counterplay: "Controle e contrajogo",
    kit_sequence: "Sequência interna de kit"
  };
  return '<section class="analysis-evidence"><strong>Possíveis combinações entre personagens</strong><p class="meta">Estas combinações parecem possíveis pelas descrições, mas ainda precisam ser conferidas em partida. Verifique se os alvos, custos, condições e duração permitem que as habilidades funcionem juntas.</p><ul>' +
    matches.map((match) => '<li><b>' + escapeHtml(match.provider.variant_name || match.provider.base_name) + ' — ' +
      escapeHtml(match.providerAbility.name) + '</b> → <b>' +
      escapeHtml(match.consumer.variant_name || match.consumer.base_name) + ' — ' +
      escapeHtml(match.consumerAbility.name) + '</b><p class="meta">Como as habilidades podem se relacionar: ' +
      escapeHtml(familyLabels[match.family] || match.family || "não classificada") + '. Relação identificada: ' +
      escapeHtml(match.relation) + '. ' + escapeHtml(match.reason) + '</p><p class="meta">Evidência do parceiro: ' +
      escapeHtml(match.effect.evidence) + '</p>' +
      (match.effect.trigger ? '<p class="meta">Condição para ativar: ' + escapeHtml(match.effect.trigger) + '</p>' : '') +
      (match.effect.scope ? '<p class="meta">Habilidades afetadas: ' + escapeHtml(match.effect.scope) + '</p>' : '') +
      (match.effect.duration ? '<p class="meta">Tempo de duração: ' + escapeHtml(match.effect.duration) + '</p>' : '') +
      (match.effect.limitations?.length ? '<p class="meta">Limitações: ' + escapeHtml(match.effect.limitations.join("; ")) + '</p>' : '') +
      '<p class="meta">Descrição da habilidade beneficiada: ' +
      formatGameDescription(match.consumerAbility.description_raw || "") + '</p></li>').join("") +
    '</ul></section>';
}

function semanticSynergyMarkup(profiles) {
  const matches = semanticSynergyMatches(profiles);
  if (!matches.length) return '<p class="meta">Nenhuma combinação descrita na base se aplica a esta equipe.</p>';
  const familyLabels = {
    setup_payoff: "Preparação e aproveitamento",
    resource_support: "Suporte de recurso",
    reactive_support: "Suporte reativo",
    protection_window: "Cura para custo próprio",
    control_counterplay: "Controle e contrajogo",
    kit_sequence: "Sequência interna de kit"
  };
  return matches.map(({ rule, consumer, consumerAbility, providerHits }) => {
    const consumerName = consumer.character.variant_name || consumer.character.base_name;
    const providers = profiles.filter((profile) => profile.character.id !== consumer.character.id);
    const sourcesUsed = [...new Set([...(consumerAbility.sources || []), ...providerHits.flatMap((hit) => hit.ability.sources || [])])];
    const providerMarkup = providerHits.length
      ? '<ul>' + providerHits.map((hit) => '<li><b>' + escapeHtml(hit.character) + ' — ' +
        escapeHtml(hit.ability.name) + '</b><p class="meta">' + formatGameDescription(hit.ability.description_raw || "") +
        '</p><p class="meta"><b>Trecho da habilidade:</b> ' + escapeHtml(hit.effect.evidence || "Trecho não disponível.") +
        '</p><p class="meta">Alvo: ' + escapeHtml(hit.effect.target) +
        (hit.effect.recipient_options?.length ? ' · Pode atingir: ' + escapeHtml(hit.effect.recipient_options.join(" ou ")) : '') +
        (hit.effect.scope ? ' · Habilidades afetadas: ' + escapeHtml(hit.effect.scope) : '') +
        (hit.effect.duration ? ' · Tempo de duração: ' + escapeHtml(hit.effect.duration) : '') +
        (hit.effect.trigger ? ' · Condição para ativar: ' + escapeHtml(hit.effect.trigger) : '') +
        (hit.effect.limitations?.length ? ' · Limitações: ' + escapeHtml(hit.effect.limitations.join("; ")) : '') +
        '</p></li>').join("") + '</ul>'
      : '<p class="meta">Nenhum efeito de outro personagem foi identificado como parceiro desta habilidade. A habilidade do próprio personagem pode oferecer suporte interno.</p>';
    let internalNote = "";
    if (rule.id === "minato-flying-thunder-god-resource-loop") {
      const internal = consumer.skills.filter((ability) =>
        (interpretationFor(ability.id)?.effects || []).some((effect) =>
          effect.type === "chakra_gain" && effect.target === "self"
        )
      );
      if (internal.length) internalNote = '<p><b>Suporte interno:</b> ' + internal.map((ability) =>
        escapeHtml(ability.name) + ' — ' + formatGameDescription(ability.description_raw || "")).join("<br>") +
        '</p><p class="meta">Esse ganho é destinado ao próprio Minato; não depende de outro integrante da equipe.</p>';
    }
    const disruption = rule.id === "minato-flying-thunder-god-resource-loop"
      ? providers.flatMap((profile) => profile.skills.filter((ability) =>
        /(?:rouba|roubar|roubando|remove|remover|removendo).{0,45}chakra|chakra.{0,45}(?:roub|remov)/i.test(ability.description_raw || "")
      ).map((ability) => ({ name: profile.character.variant_name || profile.character.base_name, ability })))
      : [];
    const disruptionMarkup = disruption.length
      ? '<div class="analysis-evidence"><strong>Pressão sobre o chakra inimigo (efeito diferente)</strong><ul>' +
        disruption.map((hit) => '<li>' + escapeHtml(hit.name) + ' — ' + escapeHtml(hit.ability.name) +
          '<p class="meta">' + formatGameDescription(hit.ability.description_raw || "") + '</p></li>').join("") +
        '</ul><p class="meta">Remover ou roubar chakra do adversário não reabastece Minato automaticamente. Só conte como geração se a descrição transferir chakra para um aliado.</p></div>'
      : "";
    return '<section class="semantic-synergy"><h5>' + escapeHtml(rule.title) + '</h5><p><b>Personagem que aproveita:</b> ' +
      escapeHtml(consumerName) + ' — ' + escapeHtml(consumerAbility.name) + '</p><p class="meta">Como as habilidades podem se relacionar: ' +
      escapeHtml(familyLabels[rule.relation] || rule.relation) + '</p><p class="meta">' +
      escapeHtml(rule.consumer_condition.description) + '</p><p><b>Efeitos de outros personagens que podem ajudar:</b></p>' +
      providerMarkup + internalNote + disruptionMarkup + '<p class="analysis-disclaimer">' +
      escapeHtml(rule.notes) + ' · Grau de confiança: ' + escapeHtml(rule.confidence) +
      ' · Base da análise: ' + escapeHtml(rule.evidence_level) + '</p><p class="meta">Fontes:</p>' +
      sourceList(sourcesUsed) + '</section>';
  }).join("");
}

function explicitCrossCharacterReferences(profiles) {
  const references = [];
  profiles.forEach((sourceProfile) => {
    profiles.filter((targetProfile) => targetProfile.character.id !== sourceProfile.character.id).forEach((targetProfile) => {
      const targetSkills = new Map(targetProfile.skills.map((ability) => [
        ability.name.toLocaleLowerCase("pt-BR"), ability
      ]));
      sourceProfile.skills.forEach((sourceAbility) => {
        const mentions = [...(sourceAbility.description_raw || "").matchAll(/<SkillName>([\s\S]*?)<SkillName>/g)];
        mentions.forEach((mention) => {
          const name = mention[1].replace(/['"]/g, "").trim();
          const targetAbility = targetSkills.get(name.toLocaleLowerCase("pt-BR"));
          if (!targetAbility) return;
          const key = sourceAbility.id + "|" + targetAbility.id;
          if (references.some((item) => item.key === key)) return;
          const contextStart = Math.max(0, mention.index - 100);
          const contextEnd = Math.min((sourceAbility.description_raw || "").length, mention.index + mention[0].length + 100);
          const context = (sourceAbility.description_raw || "").slice(contextStart, contextEnd);
          const isTermination = /(?:cancel|cancela|cancelar|termina|terminará|encerra|encerrar|remove|remover|destrói|destruir|desativa|desativar|substitui|substituir|impede)/i.test(context);
          references.push({
            key,
            sourceCharacter: sourceProfile.character.variant_name || sourceProfile.character.base_name,
            sourceAbility,
            targetCharacter: targetProfile.character.variant_name || targetProfile.character.base_name,
            targetAbility,
            evidence: mention[0],
            context,
            isTermination
          });
        });
      });
    });
  });
  return references;
}

function pairResourceConflicts(profiles) {
  const conflicts = [];
  profiles.forEach((sourceProfile) => {
    profiles.filter((targetProfile) => targetProfile.character.id !== sourceProfile.character.id).forEach((targetProfile) => {
      const costSkills = targetProfile.skills.filter((ability) => {
        const energy = ability.chakra_cost?.energy;
        return Array.isArray(energy) ? energy.length > 0 : Boolean(energy);
      });
      if (!costSkills.length) return;
      sourceProfile.skills.forEach((ability) => {
        reviewedEffectsFor(ability).forEach((effect) => {
          if (!effectTypeIncludes(effect, ["cost_increase", "offensive_cost_increase", "global_offensive_cost_increase"]) ||
              !effectExplicitlyRaisesAllyCost(effect, ability)) return;
          conflicts.push({
            sourceCharacter: sourceProfile.character.variant_name || sourceProfile.character.base_name,
            sourceAbility: ability,
            targetCharacter: targetProfile.character.variant_name || targetProfile.character.base_name,
            targetCostSkills: costSkills,
            effect
          });
        });
      });
    });
  });
  return conflicts;
}

const graphRelationLabels = {
  defense_window_followup: "Janela de disrupção defensiva",
  cleanse_support: "Limpeza de efeitos",
  immunity_support: "Suporte de imunidade",
  counter_reflection_payoff: "Aproveita contra-ataque ou reflexão",
  cooldown_support: "Suporte de recarga",
  enemy_cooldown_setup: "Preparação por aumento ou bloqueio da recarga inimiga",
  enemy_skill_interference: "Interferência em habilidade inimiga",
  enemy_skill_delay_timing_interaction: "Atraso de habilidade inimiga e janela reativa",
  enemy_ability_replacement_timing_interaction: "Substituição de habilidade inimiga e janela reativa",
  enemy_followup_lockout_conflict: "Conflito de invulnerabilidade na ação seguinte",
  enemy_ability_removal_followup: "Ação seguinte após remover efeitos de um aliado",
  global_healing_suppression_conflict: "Conflito com supressão global de cura",
  global_destructible_defense_suppression_conflict: "Conflito com supressão global de defesa destrutível",
  setup_payoff_stun: "Preparação por atordoamento",
  setup_payoff_mark: "Preparação por marca",
  damage_amplification: "Amplificação de dano",
  protection_window: "Janela de proteção",
  resource_support: "Suporte de recurso"
};

function graphCandidatesForPair(profiles) {
  const ids = new Set(profiles.map((profile) => profile.character.id));
  return synergyGraphCandidates.filter((item) =>
    item.relation !== "cooldown_support" &&
    ids.has(item.consumer_character_variant_id) && ids.has(item.provider_character_variant_id));
}

const GRAPH_CONFLICT_RELATIONS = new Set([
  "defense_window_followup_conflict",
  "enemy_skill_interference",
  "enemy_named_skill_termination_interference",
  "enemy_skill_delay_timing_interaction",
  "enemy_ability_replacement_timing_interaction",
  "enemy_followup_lockout_conflict",
  "global_healing_suppression_conflict",
  "global_destructible_defense_suppression_conflict"
]);

function graphConflictCandidatesForPair(profiles) {
  return graphCandidatesForPair(profiles).filter((item) => GRAPH_CONFLICT_RELATIONS.has(item.relation));
}

function graphCandidateEvidenceMarkup(items) {
  if (!items.length) return '<p class="meta">Não encontramos outra combinação registrada para esta dupla. Isso não significa que os personagens sejam incompatíveis.</p>';
  const visible = items.slice(0, 8);
  return '<details class="graph-candidate-details"><summary>Ver detalhes das possíveis combinações (' + items.length + ')</summary><ul>' +
    visible.map((item) => {
      const consumer = abilitiesById.get(item.consumer_ability_id);
      const provider = abilitiesById.get(item.provider_ability_id);
      const consumerCharacter = characters.find((character) => character.id === item.consumer_character_variant_id);
      const providerCharacter = characters.find((character) => character.id === item.provider_character_variant_id);
      return '<li><b>' + escapeHtml(graphRelationLabels[item.relation] || item.relation) + ':</b> ' +
        escapeHtml(consumerCharacter?.variant_name || consumerCharacter?.base_name || item.consumer_character_variant_id) +
        ' — ' + escapeHtml(consumer?.name || item.consumer_ability_id) + ' ← ' +
        escapeHtml(providerCharacter?.variant_name || providerCharacter?.base_name || item.provider_character_variant_id) +
        ' — ' + escapeHtml(provider?.name || item.provider_ability_id) +
        '<p class="meta">Habilidade que aproveita: ' + escapeHtml(item.consumer_evidence || "Evidência não disponível") +
        '</p><p class="meta">Habilidade que prepara: ' + escapeHtml(item.provider_evidence || "Evidência não disponível") +
        '</p><p class="meta">' + escapeHtml(item.reason || "") + '</p>' +
        ((item.provider_effect_duration || item.provider_effect_trigger || item.consumer_effect_duration || item.consumer_effect_trigger) ?
          '<p class="meta">Quando e por quanto tempo a interação pode acontecer: ' +
          (item.provider_effect_duration ? 'Habilidade que prepara: ' + escapeHtml(item.provider_effect_duration) : '') +
          (item.provider_effect_trigger ? ' · Condição da habilidade que prepara: ' + escapeHtml(item.provider_effect_trigger) : '') +
          (item.consumer_effect_duration ? ' · Habilidade que aproveita: ' + escapeHtml(item.consumer_effect_duration) : '') +
          (item.consumer_effect_trigger ? ' · Condição da habilidade que aproveita: ' + escapeHtml(item.consumer_effect_trigger) : '') +
          '</p>' : '') +
        (item.provider_effect_limitations?.length ? '<p class="meta">Limitações da habilidade que prepara: ' + escapeHtml(item.provider_effect_limitations.join("; ")) + '</p>' : '') +
        (item.caveats?.length ? '<p class="meta">Ressalvas: ' + escapeHtml(item.caveats.join("; ")) + '</p>' : '') +
        '</li>';
    }).join("") + '</ul>' +
    (items.length > visible.length ? '<p class="meta">Mostrando ' + visible.length + ' de ' + items.length + ' possíveis combinações desta dupla.</p>' : '') +
    '</details>';
}

function pairAnalysisMarkup(profiles) {
  const pairs = [];
  for (let i = 0; i < profiles.length; i += 1) {
    for (let j = i + 1; j < profiles.length; j += 1) {
      const pair = [profiles[i], profiles[j]];
      const reviewed = semanticSynergyMatches(pair).filter((match) => match.providerHits.length);
      const reviewedCount = reviewed.reduce((total, match) => total + match.providerHits.length, 0);
      const candidates = candidateInteractionMatches(pair);
      const graphCandidates = graphCandidatesForPair(pair);
      const roles = teamCoverage(pair).filter((role) => role.count > 0);
      const references = explicitCrossCharacterReferences(pair);
      const resourceConflicts = pairResourceConflicts(pair);
      const names = pair.map((profile) => profile.character.variant_name || profile.character.base_name);
      pairs.push({
        names,
        reviewed,
        reviewedCount,
        reviewedRuleCount: reviewed.length,
        candidates,
        graphCandidates,
        roles,
        references,
        resourceConflicts
      });
    }
  }
  return '<section class="analysis-evidence"><strong>Como cada dupla pode funcionar</strong><p class="meta">Cada dupla é avaliada separadamente antes da análise da equipe completa. Quando uma habilidade cita outra pelo nome, isso é uma pista para investigar, não uma confirmação de combo. Não encontrar uma combinação registrada não significa que os personagens sejam incompatíveis.</p>' +
    pairs.map((pair) => '<div class="pair-analysis"><b>' + escapeHtml(pair.names.join(" + ")) + '</b><p class="meta">Regras conferidas: ' + pair.reviewedRuleCount + ' · Habilidades que podem interagir: ' +
      pair.reviewedCount + ' · Possíveis combinações: ' + pair.candidates.length + ' · Tipos de recurso identificados: ' +
      (pair.roles.length ? pair.roles.map((role) => escapeHtml(role.label) + ' (' + role.count + '/2)').join(", ") : "nenhuma identificada") + '</p>' +
      (pair.reviewed.length ? '<p class="meta">Regras: ' + pair.reviewed.map((match) => escapeHtml(match.rule.title)).join("; ") + '</p>' : '') +
      '<p class="meta">Comparação adicional das habilidades ' + escapeHtml(synergyGraphSummary?.balance_version || balanceUpdate?.version || "sem versão") + ': ' + pair.graphCandidates.length + ' possível(is) combinação(ões) ainda não confirmada(s).</p>' +
      graphCandidateEvidenceMarkup(pair.graphCandidates) +
      (pair.references.length ? '<ul>' + pair.references.map((reference) => '<li>' +
        (reference.isTermination ? '<b>Possível encerramento/interferência:</b> ' : '<b>Menção nominal:</b> ') +
        escapeHtml(reference.sourceCharacter) + ' — ' + escapeHtml(reference.sourceAbility.name) +
        ' menciona ' + escapeHtml(reference.targetCharacter) + ' — ' + escapeHtml(reference.targetAbility.name) +
        '<p class="meta">Contexto: ' + escapeHtml(reference.context) + '</p></li>').join("") + '</ul>' : '<p class="meta">Nenhuma menção nominal entre habilidades desses dois kits foi encontrada no texto.</p>') +
      (pair.resourceConflicts.length ? '<p class="meta"><b>Pressão de custo sobre aliado:</b></p><ul>' +
        pair.resourceConflicts.map((conflict) => '<li>' + escapeHtml(conflict.sourceCharacter) + ' — ' +
          escapeHtml(conflict.sourceAbility.name) + ' pode aumentar custos do aliado ' +
          escapeHtml(conflict.targetCharacter) + '; esse aliado tem ' + conflict.targetCostSkills.length +
          ' habilidade(s) com custo de chakra no kit; verificar quais habilidades são afetadas. <span class="meta">Base da análise: ' + escapeHtml(conflict.effect.evidence) +
          (conflict.effect.duration ? ' · Tempo de duração: ' + escapeHtml(conflict.effect.duration) : '') +
          (conflict.effect.trigger ? ' · Condição para ativar: ' + escapeHtml(conflict.effect.trigger) : '') +
          (conflict.effect.limitations?.length ? ' · Limitações: ' + escapeHtml(conflict.effect.limitations.join("; ")) : '') +
          '</span></li>').join("") + '</ul>' : '') +
      '</div>').join("") + '</section>';
}

function trioSynthesisMarkup(profiles) {
  const reviewed = semanticSynergyMatches(profiles).filter((match) => match.providerHits.length);
  const reviewedProviders = reviewed.reduce((total, match) => total + match.providerHits.length, 0);
  const candidates = candidateInteractionMatches(profiles);
  const coverage = teamCoverage(profiles);
  const missingRoles = coverage.filter((role) => role.count === 0);
  const pairConflicts = [];
  const explicitInterferences = [];
  const graphConflicts = graphConflictCandidatesForPair(profiles);
  for (let i = 0; i < profiles.length; i += 1) {
    for (let j = i + 1; j < profiles.length; j += 1) {
      const pair = [profiles[i], profiles[j]];
      pairConflicts.push(...pairResourceConflicts(pair));
      explicitInterferences.push(...explicitCrossCharacterReferences(pair).filter((item) => item.isTermination));
    }
  }
  return '<section class="analysis-evidence"><strong>Visão geral da equipe</strong><p class="meta">Combinações conferidas: ' +
    reviewed.length + ' · Habilidades que podem interagir: ' + reviewedProviders +
    ' · Possíveis combinações: ' + candidates.length + ' · Tipos de recurso identificados: ' +
    coverage.filter((role) => role.count > 0).length + '/' + coverage.length + '</p>' +
    (missingRoles.length ? '<p class="meta"><b>Lacunas de função:</b> ' +
      missingRoles.map((role) => escapeHtml(role.label)).join(", ") + '</p>' :
      '<p class="meta">Há indícios textuais de todas as funções consideradas; isso não garante eficácia em partida.</p>') +
    (pairConflicts.length ? '<p class="meta"><b>Pressões de custo identificadas:</b> ' + pairConflicts.length +
      ' situação(ões) em que uma habilidade pode encarecer as técnicas de um aliado. Verifique quais técnicas são afetadas e por quanto tempo.</p>' : '') +
    (explicitInterferences.length ? '<p class="meta"><b>Possíveis interferências explícitas:</b> ' + explicitInterferences.length +
      ' menção(ões) de encerramento/remoção de habilidade de outro kit; revisar o contexto antes de concluir conflito.</p>' : '') +
    (graphConflicts.length ? '<p class="meta"><b>Possíveis conflitos entre efeitos:</b> ' + graphConflicts.length +
      ' dupla(s) com efeitos que podem bloquear ou atrapalhar outras habilidades. Confira os detalhes e as ressalvas de cada dupla.</p>' : '') +
    '<p class="analysis-disclaimer">Esta análise reúne interações possíveis e pontos que merecem atenção. Não é uma nota de força, uma simulação ou uma previsão de vitória.</p></section>';
}

function renderTeamAnalysis(team) {
  const profiles = teamProfiles(team.character_ids);
  const semanticSynergies = semanticSynergyMarkup(profiles);
  const candidateInteractions = candidateInteractionMarkup(profiles);
  const pairAnalysis = pairAnalysisMarkup(profiles);
  const trioSynthesis = trioSynthesisMarkup(profiles);
  const coverage = teamCoverage(profiles);
  const internalCombos = profiles.flatMap((profile) => explicitInternalCombos(profile.character.id).map((combo) => ({
    character: profile.character.variant_name || profile.character.base_name,
    from: combo.from.name,
    to: combo.to.name
  })));
  
  return '<div class="team-analysis"><h4>Recursos disponíveis na equipe</h4><div class="semantic-synergies"><h4>Combinações conferidas nas descrições</h4>' + semanticSynergies + '</div>' + candidateInteractions + pairAnalysis + trioSynthesis + '<div class="coverage-grid">' +
    coverage.map((role) => '<div class="coverage-item"><span>' + escapeHtml(role.label) + '</span><strong>' +
      role.count + '/3</strong><div class="coverage-track"><i style="width:' + (role.count / 3 * 100) + '%"></i></div></div>').join("") +
    '</div><div class="analysis-evidence"><strong>O que sustenta a leitura</strong>' +
    profiles.map((profile) => {
      const name = profile.character.variant_name || profile.character.base_name;
      const roles = coverage.filter((role) => role.count && profile.roles[role.id]);
      return '<p><b>' + escapeHtml(name) + '</b>: ' +
        (roles.length ? roles.map((role) => escapeHtml(role.label) + '<ul>' +
          profile.roles[role.id].slice(0, 2).map((ability) => '<li><b>' + escapeHtml(ability.name) + '</b><br><span class="meta">' +
            formatGameDescription(ability.description_raw || "Descrição não disponível.") + '</span></li>').join("") + '</ul>').join("")
          : 'nenhuma função identificada') + '</p>';
    }).join("") + '</div>' +
    '<div class="analysis-evidence"><strong>Interações explícitas dentro do kit</strong>' +
    (internalCombos.length ? '<ul>' + internalCombos.slice(0, 8).map((combo) => '<li>' +
      escapeHtml(combo.character) + ': ' + escapeHtml(combo.from) + ' → ' + escapeHtml(combo.to) + '</li>').join("") + '</ul>'
      : '<p>Nenhuma referência explícita entre habilidades da mesma variante foi identificada nesta equipe.</p>') +
    '</div><div class="analysis-evidence"><strong>Fonte das descrições</strong>' + sourceList(abilitySources) + '</div><p class="analysis-disclaimer">As funções são identificadas a partir dos textos das habilidades. Não mede velocidade, custo real em partida, counterplay ou taxa de vitória. As relações entre personagens são relações possíveis entre habilidades, não combos comprovados por partidas nem previsões de vitória.</p></div>';
}

function renderBuilder() {
  if (!$("#builder-panel")) return;
  const available = characters.filter((character) => unlockedCharacterIds.has(character.id));
  const selectMarkup = '<option value="">Selecione um personagem</option>' + available
    .map((character) => '<option value="' + escapeHtml(character.id) + '">' +
      escapeHtml(character.variant_name || character.base_name) + '</option>').join("");
  document.querySelectorAll(".team-select").forEach((select) => {
    const previous = select.value;
    select.innerHTML = selectMarkup;
    if (available.some((character) => character.id === previous)) select.value = previous;
    select.disabled = available.length < 3;
  });
  const banSelect = $("#synergy-banned");
  const banMode = $("#synergy-ban-mode");
  const banControls = $("#synergy-ban-controls");
  if (banSelect) {
    const previousBans = new Set([...banSelect.selectedOptions].map((option) => option.value));
    banSelect.innerHTML = available.map((character) => '<option value="' + escapeHtml(character.id) + '">' +
      escapeHtml(character.variant_name || character.base_name) + '</option>').join("");
    [...banSelect.options].forEach((option) => { option.selected = bannedCharacterIds.has(option.value) || previousBans.has(option.value); });
    if (banMode) banMode.checked = banMode.checked || bannedCharacterIds.size > 0;
    if (banControls) banControls.classList.toggle("hidden", !banMode?.checked);
    banSelect.disabled = !banMode?.checked;
  }
  const anchor = $("#synergy-anchor");
  if (anchor) {
    const previousAnchor = anchor.value;
    anchor.innerHTML = '<option value="">Ainda não sei — analisar minha coleção</option>' + selectMarkup.replace('<option value="">Selecione um personagem</option>', '');
    if (available.some((character) => character.id === previousAnchor)) anchor.value = previousAnchor;
    anchor.disabled = available.length < 2;
  }
  $("#team-name").disabled = available.length < 3;
  $("#save-team-button").disabled = available.length < 3;
  $("#builder-hint").textContent = available.length < 3
    ? "Marque pelo menos três personagens como desbloqueados para montar e salvar uma equipe."
    : available.length + " personagem(ns) disponíveis na sua coleção.";
  $("#saved-team-count").textContent = savedTeams.length + (savedTeams.length === 1 ? " equipe salva" : " equipes salvas");
  renderDiscoveryHistory();
  if (!savedTeams.length) {
    $("#saved-teams").innerHTML = '<div class="empty"><div class="empty-mark">⚔</div><h3>Nenhuma equipe salva</h3><p>Monte sua primeira equipe usando os personagens desbloqueados.</p></div>';
    return;
  }
  $("#saved-teams").innerHTML = '<div class="cards">' + savedTeams.map((team) => {
    const names = team.character_ids.map((id) => {
      const character = characters.find((item) => item.id === id);
      return character ? character.variant_name || character.base_name : "Personagem indisponível";
    });
    const analysis = activeAnalysisTeamId === team.id ? renderTeamAnalysis(team) : "";
    return '<article class="card saved-team"><div class="card-topline"><span class="tag status-confirmed">Equipe salva</span></div>' +
      '<h3>' + escapeHtml(team.name) + '</h3><ol>' + names.map((name) => '<li>' + escapeHtml(name) + '</li>').join("") +
      '</ol><button class="action-button analyze-team-button" type="button" data-analyze-team="' + escapeHtml(team.id) + '">' +
      (activeAnalysisTeamId === team.id ? "Ocultar análise" : "Analisar equipe") + '</button>' + analysis +
      '<button class="remove-team-button" type="button" data-remove-team="' + escapeHtml(team.id) + '">Excluir equipe</button></article>';
  }).join("") + '</div>';
  $("#saved-teams").querySelectorAll("[data-analyze-team]").forEach((button) => {
    button.addEventListener("click", () => {
      activeAnalysisTeamId = activeAnalysisTeamId === button.dataset.analyzeTeam ? null : button.dataset.analyzeTeam;
      renderBuilder();
    });
  });
  $("#saved-teams").querySelectorAll("[data-remove-team]").forEach((button) => {
    button.addEventListener("click", () => {
      savedTeams = savedTeams.filter((team) => team.id !== button.dataset.removeTeam);
      if (activeAnalysisTeamId === button.dataset.removeTeam) activeAnalysisTeamId = null;
      saveCollection();
      renderBuilder();
    });
  });
}

function saveTeam(event) {
  event.preventDefault();
  const name = $("#team-name").value.trim();
  const ids = [$("#team-slot-1").value, $("#team-slot-2").value, $("#team-slot-3").value];
  if (!name) {
    window.alert("Dê um nome para a equipe.");
    return;
  }
  if (ids.some((id) => !id) || new Set(ids).size !== 3) {
    window.alert("Selecione três personagens diferentes.");
    return;
  }
  if (ids.some((id) => !unlockedCharacterIds.has(id))) {
    window.alert("O Montador só aceita personagens marcados como desbloqueados na sua coleção.");
    renderBuilder();
    return;
  }
  savedTeams.push({ id: String(Date.now()) + "-" + savedTeams.length, name: name.slice(0, 50), character_ids: ids });
  if (!saveCollection()) {
    savedTeams.pop();
    window.alert("Não foi possível salvar a equipe no navegador.");
    return;
  }
  $("#team-form").reset();
  renderBuilder();
}

function imageKey(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function characterImage(character) {
  return gameImages.characters?.[imageKey(character.variant_name || character.base_name)] ||
    gameImages.characters?.[imageKey(character.base_name)] || "";
}

function abilityImage(ability) {
  const character = characters.find((item) => item.id === ability.character_variant_id);
  if (!character) return "";
  const key = imageKey(character.variant_name || character.base_name);
  return gameImages.abilities?.[key + "|" + imageKey(ability.name)] ||
    gameImages.abilities?.[imageKey(character.base_name) + "|" + imageKey(ability.name)] || "";
}

function imageMarkup(url, alt, className) {
  return url ? '<img class="' + className + '" src="' + escapeHtml(url) + '" alt="' + escapeHtml(alt) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.hidden=true">' : "";
}

function renderAbility(ability) {
  const update = ability.balance_update;
  const updateDetails = update ? [
    update.duration_turns != null ? "Duração atual: " + update.duration_turns + " turno(s)" : null,
    update.damage != null ? "Dano atual: " + update.damage : null,
    update.cooldown != null ? "Recarga atual: " + update.cooldown : null,
    update.target_scope === "any_ally_on_chojuro_team" ? "Alvo: qualquer integrante da equipe" : null,
    update.conditional_class ? "Classe Instant somente após " + String(update.condition || "").replace("used_after:", "") : null,
    update.damage_reduction_type === "normal" ? "Redução de dano normal (não impenetrável)" : null,
    update.class ? "Classe atual: " + update.class : null,
    update.heart_health != null ? "Vida de cada coração: " + update.heart_health : null
  ].filter(Boolean) : [];
  const updateMarkup = update ? '<div class="tactical-signals"><strong>Balanceamento oficial ' + escapeHtml(update.version) + '</strong><div class="signal-list">' +
    updateDetails.map((detail) => '<span class="tactical-signal">' + escapeHtml(detail) + '</span>').join("") +
    '</div><p class="meta">Valores vigentes conforme atualização oficial. A descrição original abaixo é preservada como registro histórico.</p></div>' : "";
  // Sinais automáticos de auditoria permanecem nos dados internos e não são exibidos na ficha pública.
  const signalMarkup = "";
  return '<article class="record-detail ability-detail">' + imageMarkup(abilityImage(ability), ability.name || "Ícone da habilidade", "ability-icon") + '<strong>' + escapeHtml(ability.name || "Habilidade sem nome cadastrado") + '</strong>' +
    '<p>' + formatGameDescription(ability.description_raw || "Descrição ainda não cadastrada.") + '</p>' + updateMarkup + signalMarkup +
    '</article>';
}


function effectCategoryMatches(category, type) {
  const value = String(type || "").toLowerCase();
  const patterns = {
    defense: /defen[cs]|damage_reduction|invulnerab|immunity|protection|destructible/,
    counter: /counter/,
    piercing: /piercing|bypass/,
    damage: /damage|affliction|execute|instant_kill/,
    healing: /healing|heal|health_restore|life_steal|regeneration|revival/,
    control: /stun|paraly|restriction|lock|silence|disable/,
    reflection: /reflect/,
    disruption: /removal|cancel|termination|suppression|negat|cooldown|replacement|steal|drain/
  };
  return Boolean(patterns[category]?.test(value));
}

function renderCharacters() {
  const term = $("#search").value.trim().toLocaleLowerCase("pt-BR");
  const filters = [...document.querySelectorAll("[data-progress-filter]:checked")].map((input) => input.value);
  const eraFilters = [...document.querySelectorAll("[data-era-filter]:checked")].map((input) => input.value);
  const selectedEffects = [...document.querySelectorAll("[data-effect-filter]:checked")].map((input) => input.value);
  const selectedAbilityClass = $("#ability-class-filter")?.value || "";
  const selectedChakra = $("#ability-chakra-filter")?.value || "";

  const filtered = characters.filter((character) => {
    const searchable = [character.base_name, character.variant_name, character.village, character.variant_code]
      .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
    const obtained = unlockedCharacterIds.has(character.id);
    const inProgress = inProgressCharacterIds.has(character.id);
    const statusMatches = !filters.length || (obtained && filters.includes("obtained")) || (!obtained && inProgress && filters.includes("in-progress")) || (!obtained && !inProgress && filters.includes("not-obtained"));
    const ownedAbilities = abilities.filter((ability) => ability.character_variant_id === character.id);
    const effectTypes = ownedAbilities.flatMap((ability) => (interpretationsByAbilityId.get(ability.id)?.effects || []).map((effect) => effect.type || ""));
    const effectMatches = !selectedEffects.length || selectedEffects.some((category) => effectTypes.some((type) => effectCategoryMatches(category, type)));
    const classMatches = !selectedAbilityClass || ownedAbilities.some((ability) =>
      (ability.effect_type || []).some((value) => String(value).replace(/[*]/g, "") === selectedAbilityClass));
    const chakraMatches = !selectedChakra || ownedAbilities.some((ability) => {
      const energy = ability.chakra_cost?.energy || [];
      return selectedChakra === "none" ? energy.length === 0 : energy.includes(selectedChakra);
    });
    const eraMatches = !eraFilters.length || eraFilters.some((era) => (character.eras || []).includes(era));
    return searchable.includes(term) && statusMatches && effectMatches && classMatches && chakraMatches && eraMatches;
  });

  $("#result-count").textContent = filtered.length + " registro(s)";

  if (!filtered.length) {
    $("#results").innerHTML = '<div class="empty"><div class="empty-mark">✦</div><h3>' +
      (characters.length ? "Nenhum ninja encontrado" : "Enciclopédia em preparação") +
      '</h3><p>' +
      (characters.length ? "Tente outro nome ou altere o filtro." : "Os personagens aparecerão aqui após cadastro e verificação das fontes.") +
      '</p></div>';
    return;
  }

  $("#results").innerHTML = '<div class="cards">' + filtered.map((character) => {
    const safeId = escapeHtml(character.id);
    const label = unlockedCharacterIds.has(character.id) ? "Obtido" : inProgressCharacterIds.has(character.id) ? "Em andamento" : "Não obtido";
    const abilityCount = abilities.filter((item) => item.character_variant_id === character.id).length;
    const missionCount = missions.filter((item) => item.reward_character_variant_id === character.id).length;
    const isUnlocked = unlockedCharacterIds.has(character.id);

    return '<article class="card character-card" data-card-details="' + safeId + '" tabindex="0" aria-label="Abrir ficha de ' + escapeHtml(character.variant_name || character.base_name) + '">' +
      '<button class="collection-icon ' + (isUnlocked ? 'is-unlocked' : '') + '" type="button" data-collection-toggle="' + safeId + '" aria-label="' + (isUnlocked ? 'Remover da coleção' : 'Adicionar à coleção') + '" title="' + (isUnlocked ? 'Na coleção' : 'Adicionar à coleção') + '">' + (isUnlocked ? '✓' : '+') + '</button>' +
      imageMarkup(characterImage(character), character.variant_name || character.base_name, "character-portrait") +
      '<div class="card-topline"><span class="tag status-' + escapeHtml(character.status || "pending") + '">' + escapeHtml(label) + '</span>' +
      '<span class="meta">' + abilityCount + ' hab.</span></div>' +
      '<h3>' + escapeHtml(character.variant_name || character.base_name) + '</h3>' +
      '<div class="character-details hidden" id="details-' + safeId + '"></div>' +
      '</article>';
  }).join("") + '</div>';

  $("#results").querySelectorAll("[data-collection-toggle]").forEach((button) => {
    button.addEventListener("click", () => toggleCollectionCharacter(button.dataset.collectionToggle));
  });
  $("#results").querySelectorAll("[data-card-details]").forEach((card) => {
    card.addEventListener("click", (event) => {
      if (event.target.closest("[data-collection-toggle], .character-details")) return;
      toggleDetails(card.dataset.cardDetails);
    });
    card.addEventListener("keydown", (event) => {
      if (event.target !== card || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      toggleDetails(card.dataset.cardDetails);
    });
  });
}

function toggleDetails(id) {
  const character = characters.find((item) => item.id === id);
  if (!character) return;

  const existing = document.getElementById("character-detail-overlay");
  if (existing) existing.remove();

  const characterAbilities = abilities.filter((item) => item.character_variant_id === id);
  const characterMissions = missions.filter((item) => item.reward_character_variant_id === id);
  const label = unlockedCharacterIds.has(id) ? "Obtido" : inProgressCharacterIds.has(id) ? "Em andamento" : "Não obtido";
  const overlay = document.createElement("div");
  overlay.id = "character-detail-overlay";
  overlay.className = "character-detail-overlay";

  const abilityButtons = characterAbilities.map((ability, index) => {
    const image = abilityImage(ability);
    return '<button class="ability-select' + (index === 0 ? ' active' : '') + '" type="button" data-ability-index="' + index + '" aria-label="' + escapeHtml(ability.name || ('Habilidade ' + (index + 1))) + '" title="' + escapeHtml(ability.name || ('Habilidade ' + (index + 1))) + '">' +
      (image ? imageMarkup(image, ability.name || "Habilidade", "ability-select-icon") : '<span class="ability-select-fallback">' + (index + 1) + '</span>') +
      '</button>';
  }).join("");

  const missionMarkup = characterMissions.length
    ? characterMissions.map(renderMission).join("")
    : '<p class="meta">Missão de obtenção ainda não cadastrada e verificada. Nenhum requisito será presumido.</p>';

  overlay.innerHTML =
    '<section class="character-detail-modal" role="dialog" aria-modal="true" aria-labelledby="character-detail-title">' +
      '<header class="character-sheet-header">' +
        imageMarkup(characterImage(character), character.variant_name || character.base_name, "character-detail-portrait") +
        '<div class="character-sheet-identity">' +
          '<span class="tag">' + escapeHtml(label) + '</span>' +
          '<h2 id="character-detail-title">' + escapeHtml(character.variant_name || character.base_name) + '</h2>' +
          '<p class="meta">' + escapeHtml(character.base_name) + (character.village ? " · " + escapeHtml(character.village) : "") + '</p>' +
          '<p class="meta">' + characterAbilities.length + ' habilidade(s) · ' + characterMissions.length + ' missão(ões)</p>' +
        '</div>' +
        '<button class="character-detail-close" type="button" aria-label="Fechar ficha">×</button>' +
      '</header>' +
      '<div class="character-sheet-tabs" role="tablist">' +
        '<button type="button" class="sheet-tab active" data-sheet-tab="abilities" role="tab" aria-selected="true">Habilidades</button>' +
        '<button type="button" class="sheet-tab" data-sheet-tab="missions" role="tab" aria-selected="false">Missões e desbloqueio</button>' +
      '</div>' +
      '<section class="character-sheet-panel" data-sheet-panel="abilities">' +
        '<div class="ability-select-strip" aria-label="Selecionar habilidade">' +
          (abilityButtons || '<p class="meta">Nenhuma habilidade cadastrada.</p>') +
        '</div>' +
        '<div class="selected-ability-content" id="selected-ability-content">' +
          (characterAbilities.length ? renderAbility(characterAbilities[0]) : '<p class="meta">Habilidades ainda não cadastradas e verificadas.</p>') +
        '</div>' +
      '</section>' +
      '<section class="character-sheet-panel hidden" data-sheet-panel="missions">' +
        '<div class="mission-sheet-content">' + missionMarkup + '</div>' +
      '</section>' +
    '</section>';

  document.body.appendChild(overlay);
  document.body.classList.add("detail-modal-open");

  overlay.querySelectorAll("[data-ability-index]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.abilityIndex);
      const ability = characterAbilities[index];
      if (!ability) return;
      overlay.querySelectorAll("[data-ability-index]").forEach((item) => item.classList.toggle("active", item === button));
      overlay.querySelector("#selected-ability-content").innerHTML = renderAbility(ability);
    });
  });

  overlay.querySelectorAll("[data-sheet-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      const tab = button.dataset.sheetTab;
      overlay.querySelectorAll("[data-sheet-tab]").forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-selected", String(active));
      });
      overlay.querySelectorAll("[data-sheet-panel]").forEach((panel) => panel.classList.toggle("hidden", panel.dataset.sheetPanel !== tab));
    });
  });

  const close = () => {
    overlay.remove();
    document.body.classList.remove("detail-modal-open");
    document.removeEventListener("keydown", onKeyDown);
  };
  const onKeyDown = (event) => {
    if (event.key === "Escape") close();
  };
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  overlay.querySelector(".character-detail-close").addEventListener("click", close);
  document.addEventListener("keydown", onKeyDown);
  overlay.querySelector(".character-detail-close").focus();
}

document.querySelectorAll("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.disabled) return;
    document.querySelectorAll("[data-tab]").forEach((item) => item.classList.toggle("active", item === button));
    const isEncyclopedia = button.dataset.tab === "encyclopedia";
    const isMissions = button.dataset.tab === "missions";
    const isCollection = button.dataset.tab === "collection";
    const isBuilder = button.dataset.tab === "builder";
    const isSimulator = button.dataset.tab === "simulator";
    const isReferences = button.dataset.tab === "references";
    $("#section-title").textContent = isEncyclopedia ? "Enciclopédia" : isMissions ? "Missões" : isCollection ? "Minha coleção" : isBuilder ? "Montador" : isSimulator ? "Simulador" : isReferences ? "Referências" : button.textContent.trim();
    $("#section-description").textContent = isEncyclopedia
      ? "Consulte personagens, variantes e habilidades cadastrados no jogo."
      : isMissions ? "Escolha entre missões para desbloquear personagens ou recompensas cosméticas."
      : isCollection ? "Gerencie seus personagens desbloqueados e mantenha um backup da coleção."
      : isBuilder ? "Monte e salve equipes usando apenas seus personagens desbloqueados."
      : isSimulator ? "Teste equipes em cenários controlados, com mecânicas explicitamente suportadas."
      : isReferences ? "Fontes oficiais e registros usados para montar a base de dados."
      : "Este módulo será conectado à base de dados em uma próxima etapa.";
    $("#encyclopedia-panel").classList.toggle("hidden", !isEncyclopedia);
    $("#missions-panel").classList.toggle("hidden", !isMissions);
    $("#collection-panel").classList.toggle("hidden", !isCollection);
    $("#builder-panel").classList.toggle("hidden", !isBuilder);
    $("#simulator-panel").classList.toggle("hidden", !isSimulator);
    $("#references-panel").classList.toggle("hidden", !isReferences);
    $("#coming-soon").classList.toggle("hidden", isEncyclopedia || isMissions || isCollection || isBuilder || isSimulator || isReferences);
    if (isMissions) renderMissions();
    if (isCollection) renderCollection();
    if (isBuilder) renderBuilder();
    if (isReferences) renderSources();
  });
});

$("#search").addEventListener("input", renderCharacters);
$("#source-search").addEventListener("input", renderSources);
document.querySelectorAll("[data-progress-filter], [data-effect-filter]").forEach((input) => input.addEventListener("change", () => { renderCharacters(); renderCollection(); }));
$("#ability-class-filter")?.addEventListener("change", renderCharacters);
$("#ability-chakra-filter")?.addEventListener("change", renderCharacters);
$("#mission-search").addEventListener("input", renderMissions);
$("#mission-current-level")?.addEventListener("input", renderMissions);
document.querySelectorAll("[data-mission-section]").forEach((button) => {
  button.addEventListener("click", () => {
    activeMissionSection = button.dataset.missionSection;
    document.querySelectorAll("[data-mission-section]").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
    });
    renderMissions();
  });
});

loadData();

$("#collection-search").addEventListener("input", renderCollection);

$("#import-collection-button").addEventListener("click", () => {
  const code = window.prompt("Cole aqui o código de backup do Arena Hub:");
  if (code) importCollection(code);
});
$("#import-collection-file")?.addEventListener("change", (event) => importCollection(event.target.files[0]));

$("#synergy-ban-mode")?.addEventListener("change", (event) => {
  const controls = $("#synergy-ban-controls");
  const select = $("#synergy-banned");
  if (controls) controls.classList.toggle("hidden", !event.target.checked);
  if (select) select.disabled = !event.target.checked;
  if (!event.target.checked) {
    bannedCharacterIds.clear();
    if (select) [...select.options].forEach((option) => { option.selected = false; });
  }
  saveDiscoveryHistory();
});
$("#synergy-banned")?.addEventListener("change", (event) => {
  bannedCharacterIds = new Set([...event.target.selectedOptions].map((option) => option.value));
  saveDiscoveryHistory();
});
$("#team-form").addEventListener("submit", saveTeam);
$("#start-synergy-search")?.addEventListener("click", startSynergyDiscovery);
$("#cancel-synergy-search")?.addEventListener("click", cancelSynergyDiscovery);
