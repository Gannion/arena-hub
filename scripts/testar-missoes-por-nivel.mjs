import fs from "node:fs";

const read = (path) => JSON.parse(fs.readFileSync(new URL("../" + path, import.meta.url), "utf8"));
const missions = read("data/missoes.json").records || [];
const official = read("data/importacao-oficial/missoes-extraidas.json").missions || [];
const characters = read("data/personagens.json").records || [];
const app = fs.readFileSync(new URL("../assets/js/app.js", import.meta.url), "utf8");
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../assets/css/style.css", import.meta.url), "utf8");
const fail = (message) => { console.error("Falha na organização das missões: " + message); process.exitCode = 1; };

const minLevel = (mission) => {
  const line = (mission.requirements || []).find((item) => /nível mínimo/i.test(String(item)));
  const match = String(line || "").match(/nível mínimo:\s*(\d+)/i);
  return match ? Number(match[1]) : null;
};
const levels = [...new Set(missions.map(minLevel).filter((level) => level !== null))].sort((a, b) => a - b);
const counts = new Map();
missions.forEach((mission) => {
  const level = minLevel(mission);
  const key = level === null ? "unknown" : String(level);
  counts.set(key, (counts.get(key) || 0) + 1);
});
const nextLevel = (current, available) => available.find((level) => level > current);
const characterIds = new Set(characters.map((character) => character.id));
const missingRewards = missions.filter((mission) =>
  mission.reward_character_variant_id && !characterIds.has(mission.reward_character_variant_id));
const newCharacterMissionIds = [
  "mitarashi-anko-s", "edo-tensei-hizashi-s", "shinobi-alliance-ohnoki-s",
  "shinobi-alliance-ay-s", "edo-tensei-han-s", "edo-tensei-utakata-s",
  "edo-tensei-madara-s", "et-susanoo-madara-s"
];
const newCharacterMissions = missions.filter((mission) => newCharacterMissionIds.includes(mission.reward_character_variant_id));
const recentlyAddedOfficialMissionNames = [
  "A Careful Jounin", "The Return of the Third", "The Usurper",
  "Kazekage in the Cold", "Hat with Blood Stains"
];
const recentlyAddedOfficialMissions = missions.filter((mission) => recentlyAddedOfficialMissionNames.includes(mission.name));


if (missions.length !== official.length) fail("contagem canônica diverge do snapshot oficial.");
if (missingRewards.length) fail("recompensas sem variante cadastrada: " + missingRewards.map((item) => item.name).join(", "));
if (!levels.length || levels.some((level, index) => index && level <= levels[index - 1])) fail("níveis mínimos não estão ordenáveis.");
if (nextLevel(25, levels) !== 26) fail("próximo nível após 25 deveria ser 26.");
if (nextLevel(31, levels) !== 36) fail("próximo nível após 31 deveria ser 36.");
if (nextLevel(36, levels) !== undefined) fail("não deveria haver nível posterior a 36.");
if (!app.includes("function missionMinimumLevel") || !app.includes("mission-level-group") ||
    !app.includes("is-next-level") || !app.includes("categoryMissions.map(missionMinimumLevel)")) {
  fail("interface não agrupa por nível ou não calcula próximo nível de forma independente da busca.");
}
if (!app.includes('querySelectorAll(".mission-level-group[open]")') ||
    !app.includes('class="mission-level-heading"') ||
    !app.includes('class="mission-level-badge"') ||
    !app.includes('class="mission-level-title"') ||
    !app.includes('(isOpen ? \' open\' : \'\')') ||
    !app.includes('class="mission-level-toggle"')) {
  fail("grupos devem iniciar recolhidos em cards compactos por nível, com badge, contagem e expansão acessível; grupos abertos devem preservar estado ao atualizar a busca.");
}
if (!html.includes('id="mission-current-level"') || !html.includes('id="mission-level-hint"')) {
  fail("controle de nível atual não encontrado no HTML.");
}
if (!css.includes("#mission-results {") ||
    !css.includes("grid-template-columns: repeat(2, minmax(0, 1fr));") ||
    !css.includes(".mission-level-group[open]") ||
    !css.includes("grid-column: 1 / -1;") ||
    !css.includes(".mission-level-group.is-next-level .mission-level-badge") ||
    !css.includes("@media (max-width: 680px)") ||
    !css.includes(".mission-level-cards {")) {
  fail("níveis devem formar uma grade compacta em duas colunas, expandir o grupo selecionado em largura total e voltar a uma coluna no celular.");
}
if (newCharacterMissions.length !== newCharacterMissionIds.length) {
  fail("missões de desbloqueio de personagens recentes ausentes: " +
    newCharacterMissionIds.filter((id) => !newCharacterMissions.some((mission) => mission.reward_character_variant_id === id)).join(", "));
}
if (recentlyAddedOfficialMissions.length !== recentlyAddedOfficialMissionNames.length) {
  fail("missões cosméticas oficiais recentes ausentes: " +
    recentlyAddedOfficialMissionNames.filter((name) => !recentlyAddedOfficialMissions.some((mission) => mission.name === name)).join(", "));
}

if (!process.exitCode) {
  console.log("Missões organizadas por nível: " + missions.length + " registros; níveis " +
    levels.join(", ") + "; " + newCharacterMissions.length + " missões recentes de personagens verificadas.");
  console.log("Distribuição: " + [...counts.entries()].map(([level, count]) => level + "=" + count).join(", "));
}
