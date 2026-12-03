const $ = (selector) => document.querySelector(selector);

let characters = [];
let abilities = [];
let missions = [];
let sources = [];
let activeMissionSection = "character";
const COLLECTION_STORAGE_KEY = "arenaHub.collection.v1";
let unlockedCharacterIds = new Set();
let savedTeams = [];
let collectionStorageAvailable = true;

const statusLabels = {
  confirmed: "Confirmado",
  pending: "Pendente",
  disputed: "Em disputa",
  retired: "Retirado"
};

async function loadData() {
  const status = $("#data-status");
  status.textContent = "Carregando base de dados…";

  try {
    const files = ["personagens", "habilidades", "missoes", "fontes"];
    const responses = await Promise.all(files.map((name) => fetch("./data/" + name + ".json")));
    const failed = responses.find((response) => !response.ok);
    if (failed) throw new Error("Falha ao carregar um dos arquivos de dados.");

    const datasets = await Promise.all(responses.map((response) => response.json()));
    characters = Array.isArray(datasets[0].records) ? datasets[0].records : [];
    abilities = Array.isArray(datasets[1].records) ? datasets[1].records : [];
    missions = Array.isArray(datasets[2].records) ? datasets[2].records : [];
    sources = Array.isArray(datasets[3].records) ? datasets[3].records : [];

    status.textContent = "Base carregada · " + characters.length + " personagens · " +
      abilities.length + " habilidades · " + missions.length + " missões";
    status.classList.add("ok");
    loadCollection();
    renderCharacters();
    renderCollection();
    renderBuilder();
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

function renderMission(mission) {
  const requirements = (mission.requirements || []).map((item) => "<li>" + escapeHtml(item) + "</li>").join("");
  const requiredCharacters = (mission.required_characters || []).map((item) => "<li>" + escapeHtml(item) + "</li>").join("");
  return '<article class="record-detail"><strong>' + escapeHtml(mission.name) + '</strong>' +
    (mission.description ? '<p>' + escapeHtml(mission.description) + '</p>' : '') +
    (requirements ? '<p class="meta">Requisitos</p><ul>' + requirements + '</ul>' : '') +
    (requiredCharacters ? '<p class="meta">Personagens necessários</p><ul>' + requiredCharacters + '</ul>' : '') +
    '<p class="meta">Vitórias necessárias: ' + (mission.required_wins == null ? "Não informado" : escapeHtml(mission.required_wins)) +
    ' · Status: ' + escapeHtml(statusLabels[mission.status] || mission.status || "Pendente") + '</p>' +
    '<p class="meta">Fontes:</p>' + sourceList(mission.sources) + '</article>';
}


function cosmeticRewardLabel(rewardId) {
  const raw = String(rewardId || "");
  if (raw.startsWith("[PremiumSkin]")) return "Skin";
  if (raw.startsWith("[CustomRank]")) return "Título / rank";
  if (raw.toLowerCase().includes("border")) return "Borda";
  return "Recompensa cosmética";
}

function renderMissions() {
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
  $("#result-count").textContent = filtered.length + " de " + sectionTotal + " missão(ões)";
  if (!filtered.length) {
    $("#mission-results").innerHTML = '<div class="empty"><div class="empty-mark">⌖</div><h3>Nenhuma missão encontrada</h3><p>Tente outro termo nesta categoria.</p></div>';
    return;
  }
  $("#mission-results").innerHTML = '<div class="cards">' + filtered.map((mission) => {
    const rewardCharacter = characters.find((item) => item.id === mission.reward_character_variant_id);
    const reward = rewardCharacter ? "Desbloqueia: " + rewardCharacter.variant_name
      : cosmeticRewardLabel(mission.reward_border_id) + ": " + mission.reward_border_id;
    const required = (mission.required_characters || []).length
      ? '<p class="meta">Personagens necessários: ' + escapeHtml(mission.required_characters.join(", ")) + '</p>' : "";
    const wins = mission.required_wins == null ? "Ver objetivos detalhados" : mission.required_wins + " vitória(s)";
    const requirements = (mission.requirements || []).length
      ? '<details class="mission-requirements"><summary>Ver requisitos e objetivos (' + mission.requirements.length + ')</summary><ul>' +
        mission.requirements.map((item) => '<li>' + escapeHtml(item) + '</li>').join("") + '</ul></details>' : "";
    const rewardTag = activeMissionSection === "character" ? "Desbloqueio de personagem" : cosmeticRewardLabel(mission.reward_border_id);
    return '<article class="card"><div class="card-topline"><span class="tag status-confirmed">Confirmada</span><span class="meta">' + escapeHtml(wins) + '</span></div>' +
      '<h3>' + escapeHtml(mission.name) + '</h3><p class="meta"><strong>' + escapeHtml(rewardTag) + '</strong> · ' + escapeHtml(reward) + '</p>' + required + requirements +
      '<p class="meta">Fonte oficial vinculada</p></article>';
  }).join("") + '</div>';
}

function loadCollection() {
  try {
    const saved = localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (!saved) {
      unlockedCharacterIds = new Set();
      savedTeams = [];
      collectionStorageAvailable = true;
      return;
    }
    const parsed = JSON.parse(saved);
    const validIds = new Set(characters.map((character) => character.id));
    if (Array.isArray(parsed)) {
      // Migração automática da primeira versão, que armazenava apenas uma lista de IDs.
      unlockedCharacterIds = new Set(parsed.filter((id) => typeof id === "string" && validIds.has(id)));
      savedTeams = [];
    } else if (parsed && typeof parsed === "object" && Array.isArray(parsed.unlocked_character_ids)) {
      unlockedCharacterIds = new Set(parsed.unlocked_character_ids.filter((id) => typeof id === "string" && validIds.has(id)));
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
    savedTeams = [];
    console.warn("Não foi possível ler a coleção salva.", error);
  }
}

function saveCollection() {
  try {
    localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify({
      format_version: 2,
      unlocked_character_ids: [...unlockedCharacterIds],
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
    savedTeams = savedTeams.filter((team) => !team.character_ids.includes(id));
  } else {
    unlockedCharacterIds.add(id);
  }
  const saved = saveCollection();
  renderCollection();
  if (!$("#encyclopedia-panel").classList.contains("hidden")) renderCharacters();
  renderBuilder();
  if (!saved) window.alert("O navegador não permitiu salvar a coleção. Verifique as permissões de armazenamento.");
}

function renderCollection() {
  if (!$("#collection-results")) return;
  const term = $("#collection-search").value.trim().toLocaleLowerCase("pt-BR");
  const filter = $("#collection-filter").value;
  const filtered = characters.filter((character) => {
    const unlocked = unlockedCharacterIds.has(character.id);
    const searchable = [character.base_name, character.variant_name, character.village, character.variant_code]
      .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
    return searchable.includes(term) &&
      (filter === "all" || (filter === "unlocked" && unlocked) || (filter === "locked" && !unlocked));
  });
  $("#collection-count").textContent = unlockedCharacterIds.size + " desbloqueado(s)";
  $("#collection-total").textContent = "de " + characters.length + " personagens";
  $("#result-count").textContent = filtered.length + " registro(s)";
  const notice = $("#collection-panel .notice");
  if (!collectionStorageAvailable) {
    notice.innerHTML = '<strong>Armazenamento indisponível</strong> · Não foi possível acessar o armazenamento local. A coleção pode não persistir após fechar a página.';
  }
  if (!filtered.length) {
    $("#collection-results").innerHTML = '<div class="empty"><div class="empty-mark">▦</div><h3>' +
      (filter === "unlocked" && !term ? "Sua coleção ainda está vazia" : "Nenhum personagem encontrado") +
      '</h3><p>Use o botão em cada personagem para marcar os desbloqueios.</p></div>';
    return;
  }
  $("#collection-results").innerHTML = '<div class="cards">' + filtered.map((character) => {
    const unlocked = unlockedCharacterIds.has(character.id);
    const name = character.variant_name || character.base_name;
    return '<article class="card collection-card"><div class="card-topline"><span class="tag ' +
      (unlocked ? "status-confirmed" : "status-pending") + '">' + (unlocked ? "Desbloqueado" : "Não desbloqueado") +
      '</span><span class="meta">' + escapeHtml(character.base_name) + '</span></div><h3>' + escapeHtml(name) +
      '</h3><button class="collection-toggle ' + (unlocked ? "is-unlocked" : "") + '" type="button" data-collection-toggle="' +
      escapeHtml(character.id) + '">' + (unlocked ? "Remover da coleção" : "Adicionar à coleção") + '</button></article>';
  }).join("") + '</div>';
  $("#collection-results").querySelectorAll("[data-collection-toggle]").forEach((button) => {
    button.addEventListener("click", () => toggleCollectionCharacter(button.dataset.collectionToggle));
  });
}

function exportCollection() {
  const backup = {
    app: "Arena Hub",
    format_version: 2,
    exported_at: new Date().toISOString(),
    unlocked_character_ids: [...unlockedCharacterIds],
    saved_teams: savedTeams
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "arena-hub-backup.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function importCollection(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const ids = Array.isArray(parsed) ? parsed : parsed?.unlocked_character_ids;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
      throw new Error("O arquivo não tem o formato de backup do Arena Hub.");
    }
    const validIds = new Set(characters.map((character) => character.id));
    const accepted = ids.filter((id) => validIds.has(id));
    const rejected = ids.length - accepted.length;
    unlockedCharacterIds = new Set(accepted);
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
    renderBuilder();
    window.alert("Backup importado. " + accepted.length + " personagem(ns) e " + savedTeams.length +
      " equipe(s) reconhecidos." + (rejected ? " " + rejected + " registro(s) ignorado(s) por não corresponderem à base atual." : ""));
  } catch (error) {
    window.alert("Não foi possível importar o backup: " + error.message);
  } finally {
    $("#import-collection-file").value = "";
  }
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
  $("#team-name").disabled = available.length < 3;
  $("#save-team-button").disabled = available.length < 3;
  $("#builder-hint").textContent = available.length < 3
    ? "Você precisa marcar pelo menos três personagens como desbloqueados na Minha coleção para montar uma equipe."
    : available.length + " personagem(ns) disponíveis na sua coleção.";
  $("#saved-team-count").textContent = savedTeams.length + (savedTeams.length === 1 ? " equipe salva" : " equipes salvas");
  if (!savedTeams.length) {
    $("#saved-teams").innerHTML = '<div class="empty"><div class="empty-mark">⚔</div><h3>Nenhuma equipe salva</h3><p>Monte sua primeira equipe usando os personagens desbloqueados.</p></div>';
    return;
  }
  $("#saved-teams").innerHTML = '<div class="cards">' + savedTeams.map((team) => {
    const names = team.character_ids.map((id) => {
      const character = characters.find((item) => item.id === id);
      return character ? character.variant_name || character.base_name : "Personagem indisponível";
    });
    return '<article class="card saved-team"><div class="card-topline"><span class="tag status-confirmed">Equipe salva</span></div>' +
      '<h3>' + escapeHtml(team.name) + '</h3><ol>' + names.map((name) => '<li>' + escapeHtml(name) + '</li>').join("") +
      '</ol><button class="remove-team-button" type="button" data-remove-team="' + escapeHtml(team.id) + '">Excluir equipe</button></article>';
  }).join("") + '</div>';
  $("#saved-teams").querySelectorAll("[data-remove-team]").forEach((button) => {
    button.addEventListener("click", () => {
      savedTeams = savedTeams.filter((team) => team.id !== button.dataset.removeTeam);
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

function renderAbility(ability) {
  return '<article class="record-detail"><strong>' + escapeHtml(ability.name || "Habilidade sem nome cadastrado") + '</strong>' +
    '<p>' + escapeHtml(ability.description_raw || "Descrição ainda não cadastrada.") + '</p>' +
    '<p class="meta">Status: ' + escapeHtml(statusLabels[ability.status] || ability.status || "Pendente") +
    ' · Tipos: ' + escapeHtml((ability.effect_type || []).join(", ") || "Não classificados") + '</p>' +
    '<p class="meta">Fontes:</p>' + sourceList(ability.sources) + '</article>';
}

function renderCharacters() {
  const term = $("#search").value.trim().toLocaleLowerCase("pt-BR");
  const status = $("#status-filter").value;

  const filtered = characters.filter((character) => {
    const searchable = [character.base_name, character.variant_name, character.village, character.variant_code]
      .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
    return searchable.includes(term) && (!status || character.status === status);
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
    const label = statusLabels[character.status] || "Sem classificação";
    const abilityCount = abilities.filter((item) => item.character_variant_id === character.id).length;
    const missionCount = missions.filter((item) => item.reward_character_variant_id === character.id).length;
    const isUnlocked = unlockedCharacterIds.has(character.id);

    return '<article class="card">' +
      '<div class="card-topline"><span class="tag status-' + escapeHtml(character.status || "pending") + '">' + escapeHtml(label) + '</span>' +
      '<span class="meta">' + abilityCount + ' habilidade(s)</span></div>' +
      '<h3>' + escapeHtml(character.variant_name || character.base_name) + '</h3>' +
      '<div class="meta">' + escapeHtml(character.base_name) +
      (character.village ? " · " + escapeHtml(character.village) : "") + '</div>' +
      '<div class="meta card-submeta">' + missionCount + ' missão(ões) vinculada(s)</div>' +
      '<button class="text-button" type="button" data-details="' + safeId + '">Ver ficha completa <span aria-hidden="true">→</span></button>' +
      '<button class="collection-inline ' + (isUnlocked ? 'is-unlocked' : '') + '" type="button" data-collection-toggle="' + safeId + '">' + (isUnlocked ? '✓ Na minha coleção' : '+ Adicionar à coleção') + '</button>' +
      '<div class="character-details hidden" id="details-' + safeId + '"></div>' +
      '</article>';
  }).join("") + '</div>';

  $("#results").querySelectorAll("[data-collection-toggle]").forEach((button) => {
    button.addEventListener("click", () => toggleCollectionCharacter(button.dataset.collectionToggle));
  });
  $("#results").querySelectorAll("[data-details]").forEach((button) => {
    button.addEventListener("click", () => toggleDetails(button.dataset.details));
  });
}

function toggleDetails(id) {
  const character = characters.find((item) => item.id === id);
  const panel = document.getElementById("details-" + id);
  if (!character || !panel) return;

  const willOpen = panel.classList.contains("hidden");
  panel.classList.toggle("hidden", !willOpen);
  if (!willOpen) return;

  const characterAbilities = abilities.filter((item) => item.character_variant_id === id);
  const characterMissions = missions.filter((item) => item.reward_character_variant_id === id);
  const abilityMarkup = characterAbilities.length
    ? characterAbilities.map(renderAbility).join("")
    : '<p class="meta">Habilidades ainda não cadastradas e verificadas.</p>';
  const missionMarkup = characterMissions.length
    ? characterMissions.map(renderMission).join("")
    : '<p class="meta">Missão de obtenção ainda não cadastrada e verificada. Nenhum requisito será presumido.</p>';

  panel.innerHTML =
    '<div class="detail-block"><strong>Identificação</strong><p>' +
    escapeHtml(character.variant_name || character.base_name) + '</p></div>' +
    '<div class="detail-block"><strong>Habilidades</strong>' + abilityMarkup + '</div>' +
    '<div class="detail-block"><strong>Missões e desbloqueio</strong>' + missionMarkup + '</div>' +
    '<div class="detail-block"><strong>Fontes do personagem</strong>' + sourceList(character.sources) + '</div>' +
    '<div class="detail-block meta">Última verificação: ' + escapeHtml(character.last_verified_at || "Não informada") + '</div>';
}

document.querySelectorAll("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.disabled) return;
    document.querySelectorAll("[data-tab]").forEach((item) => item.classList.toggle("active", item === button));
    const isEncyclopedia = button.dataset.tab === "encyclopedia";
    const isMissions = button.dataset.tab === "missions";
    const isCollection = button.dataset.tab === "collection";
    const isBuilder = button.dataset.tab === "builder";
    $("#section-title").textContent = isEncyclopedia ? "Enciclopédia" : isMissions ? "Missões" : isCollection ? "Minha coleção" : isBuilder ? "Montador" : button.textContent.trim();
    $("#section-description").textContent = isEncyclopedia
      ? "Consulte personagens, variantes e habilidades cadastrados no jogo."
      : isMissions ? "Escolha entre missões para desbloquear personagens ou recompensas cosméticas."
      : isCollection ? "Gerencie seus personagens desbloqueados e mantenha um backup da coleção."
      : isBuilder ? "Monte e salve equipes usando apenas seus personagens desbloqueados."
      : "Este módulo será conectado à base de dados em uma próxima etapa.";
    $("#encyclopedia-panel").classList.toggle("hidden", !isEncyclopedia);
    $("#missions-panel").classList.toggle("hidden", !isMissions);
    $("#collection-panel").classList.toggle("hidden", !isCollection);
    $("#builder-panel").classList.toggle("hidden", !isBuilder);
    $("#coming-soon").classList.toggle("hidden", isEncyclopedia || isMissions || isCollection || isBuilder);
    if (isMissions) renderMissions();
    if (isCollection) renderCollection();
    if (isBuilder) renderBuilder();
  });
});

$("#search").addEventListener("input", renderCharacters);
$("#status-filter").addEventListener("change", renderCharacters);
$("#mission-search").addEventListener("input", renderMissions);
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
$("#collection-filter").addEventListener("change", renderCollection);
$("#export-collection").addEventListener("click", exportCollection);
$("#import-collection-button").addEventListener("click", () => $("#import-collection-file").click());
$("#import-collection-file").addEventListener("change", (event) => importCollection(event.target.files[0]));

$("#team-form").addEventListener("submit", saveTeam);
