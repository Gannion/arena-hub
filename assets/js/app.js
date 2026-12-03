const $ = (selector) => document.querySelector(selector);

let characters = [];
let sources = [];
let currentTab = "encyclopedia";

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
    const [charactersResponse, sourcesResponse] = await Promise.all([
      fetch("./data/personagens.json"),
      fetch("./data/fontes.json")
    ]);

    if (!charactersResponse.ok) throw new Error("Não foi possível carregar personagens.json");
    if (!sourcesResponse.ok) throw new Error("Não foi possível carregar fontes.json");

    const [characterData, sourceData] = await Promise.all([
      charactersResponse.json(),
      sourcesResponse.json()
    ]);

    characters = Array.isArray(characterData.records) ? characterData.records : [];
    sources = Array.isArray(sourceData.records) ? sourceData.records : [];

    status.textContent = "Base carregada · " + characters.length + " registros";
    status.classList.add("ok");
    renderCharacters();
  } catch (error) {
    status.textContent = "Não foi possível carregar a base de dados";
    status.classList.remove("ok");
    $("#result-count").textContent = "Indisponível";
    $("#results").innerHTML = '<div class="empty"><div class="empty-mark">!</div><h3>Falha ao carregar os dados</h3><p>Verifique os arquivos em /data e tente novamente.</p></div>';
    console.error(error);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function sourceFor(id) {
  return sources.find((source) => source.id === id);
}

function renderCharacters() {
  const term = $("#search").value.trim().toLocaleLowerCase("pt-BR");
  const status = $("#status-filter").value;

  const filtered = characters.filter((character) => {
    const searchable = [
      character.base_name,
      character.variant_name,
      character.village,
      character.variant_code
    ].filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");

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
    const sourceCount = Array.isArray(character.sources) ? character.sources.length : 0;

    return '<article class="card">' +
      '<div class="card-topline"><span class="tag status-' + escapeHtml(character.status || "pending") + '">' + escapeHtml(label) + '</span>' +
      '<span class="meta">' + sourceCount + ' fonte(s)</span></div>' +
      '<h3>' + escapeHtml(character.variant_name || character.base_name) + '</h3>' +
      '<div class="meta">' + escapeHtml(character.base_name) +
      (character.village ? " · " + escapeHtml(character.village) : "") + '</div>' +
      '<button class="text-button" type="button" data-details="' + safeId + '">Ver ficha e fontes <span aria-hidden="true">→</span></button>' +
      '<div class="character-details hidden" id="details-' + safeId + '"></div>' +
      '</article>';
  }).join("") + '</div>';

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

  const characterSources = (character.sources || []).map(sourceFor).filter(Boolean);
  const sourceMarkup = characterSources.length
    ? characterSources.map((source) =>
        '<li><a href="' + escapeHtml(source.url) + '" target="_blank" rel="noopener noreferrer">' +
        escapeHtml(source.title || source.source_name || source.id) + '</a><span class="meta"> · ' + escapeHtml(source.published_at || source.retrieved_at || "Data não informada") + '</span></li>'
      ).join("")
    : "<li>Fonte ainda não vinculada.</li>";

  const mission = character.mission;
  const missionMarkup = mission && mission.status === "verified"
    ? '<p>' + escapeHtml(mission.summary || "Consulte os requisitos registrados.") + '</p>'
    : '<p class="meta">Requisitos da missão ainda não cadastrados e verificados. Nenhum requisito será presumido.</p>';

  panel.innerHTML =
    '<div class="detail-block"><strong>Identificação</strong><p>' +
    escapeHtml(character.variant_name || character.base_name) + '</p></div>' +
    '<div class="detail-block"><strong>Missão de obtenção</strong>' + missionMarkup + '</div>' +
    '<div class="detail-block"><strong>Fontes de verificação</strong><ul>' + sourceMarkup + '</ul></div>' +
    '<div class="detail-block meta">Última verificação: ' + escapeHtml(character.last_verified_at || "Não informada") + '</div>';
}

document.querySelectorAll("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.disabled) return;

    document.querySelectorAll("[data-tab]").forEach((item) => {
      item.classList.toggle("active", item === button);
    });

    currentTab = button.dataset.tab;
    $("#section-title").textContent = currentTab === "encyclopedia" ? "Enciclopédia" : currentTab;
    $("#section-description").textContent = "Este módulo será conectado à base de dados em uma próxima etapa.";
    $("#encyclopedia-panel").classList.toggle("hidden", currentTab !== "encyclopedia");
    $("#coming-soon").classList.toggle("hidden", currentTab === "encyclopedia");
  });
});

$("#search").addEventListener("input", renderCharacters);
$("#status-filter").addEventListener("change", renderCharacters);
loadData();
