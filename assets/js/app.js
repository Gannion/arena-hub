const $ = (selector) => document.querySelector(selector);

let characters = [];
let abilities = [];
let missions = [];
let sources = [];
let activeMissionSection = "character";
const COLLECTION_STORAGE_KEY = "arenaHub.collection.v1";
let unlockedCharacterIds = new Set();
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
      collectionStorageAvailable = true;
      return;
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Formato de coleção inválido.");
    const validIds = new Set(characters.map((character) => character.id));
    unlockedCharacterIds = new Set(parsed.filter((id) => typeof id === "string" && validIds.has(id)));
    collectionStorageAvailable = true;
  } catch (error) {
    collectionStorageAvailable = false;
    unlockedCharacterIds = new Set();
    console.warn("Não foi possível ler a coleção salva.", error);
  }
}

function saveCollection() {
  try {
    localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify([...unlockedCharacterIds]));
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
  if (unlockedCharacterIds.has(id)) unlockedCharacterIds.delete(id);
  else unlockedCharacterIds.add(id);
  const saved = saveCollection();
  renderCollection();
  if (!$("#encyclopedia-panel").classList.contains("hidden")) renderCharacters();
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
    format_version: 1,
    exported_at: new Date().toISOString(),
    unlocked_character_ids: [...unlockedCharacterIds]
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "arena-hub-minha-colecao.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function importCollection(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const ids = Array.isArray(parsed) ? parsed : parsed.unlocked_character_ids;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
      throw new Error("O arquivo não tem o formato de backup do Arena Hub.");
    }
    const validIds = new Set(characters.map((character) => character.id));
    const accepted = ids.filter((id) => validIds.has(id));
    const rejected = ids.length - accepted.length;
    unlockedCharacterIds = new Set(accepted);
    if (!saveCollection()) throw new Error("O navegador não permitiu salvar o backup importado.");
    renderCollection();
    renderCharacters();
    window.alert("Backup importado. " + accepted.length + " personagem(ns) reconhecido(s)." +
      (rejected ? " " + rejected + " registro(s) ignorado(s) por não corresponderem à base atual." : ""));
  } catch (error) {
    window.alert("Não foi possível importar o backup: " + error.message);
  } finally {
    $("#import-collection-file").value = "";
  }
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
    $("#section-title").textContent = isEncyclopedia ? "Enciclopédia" : isMissions ? "Missões" : isCollection ? "Minha coleção" : button.textContent.trim();
    $("#section-description").textContent = isEncyclopedia
      ? "Consulte personagens, variantes e habilidades cadastrados no jogo."
      : isMissions ? "Escolha entre missões para desbloquear personagens ou recompensas cosméticas."
      : isCollection ? "Gerencie seus personagens desbloqueados e mantenha um backup da coleção."
      : "Este módulo será conectado à base de dados em uma próxima etapa.";
    $("#encyclopedia-panel").classList.toggle("hidden", !isEncyclopedia);
    $("#missions-panel").classList.toggle("hidden", !isMissions);
    $("#collection-panel").classList.toggle("hidden", !isCollection);
    $("#coming-soon").classList.toggle("hidden", isEncyclopedia || isMissions || isCollection);
    if (isMissions) renderMissions();
    if (isCollection) renderCollection();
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
