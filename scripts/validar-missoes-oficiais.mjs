import fs from "node:fs";

const read = (file) => JSON.parse(fs.readFileSync(new URL("../" + file, import.meta.url), "utf8"));
const official = read("data/importacao-oficial/missoes-extraidas.json");
const canonical = read("data/missoes.json").records || [];
const characters = read("data/personagens.json").records || [];
const fail = (message) => { console.error("Falha na integridade das missões: " + message); process.exitCode = 1; };
const officialMissions = official.missions || [];
const canonicalByName = new Map(canonical.map((item) => [String(item.name).toLocaleLowerCase("en"), item]));
const characterIds = new Set(characters.map((item) => item.id));
const duplicateNames = officialMissions.map((item) => item.name)
  .filter((name, index, all) => all.indexOf(name) !== index);
const missing = officialMissions.filter((item) => !canonicalByName.has(item.name.toLocaleLowerCase("en")));
const unresolvedRewards = canonical.filter((item) =>
  item.reward_character_variant_id && !characterIds.has(item.reward_character_variant_id));
const emptyRequirements = canonical.filter((item) => !Array.isArray(item.requirements) || !item.requirements.length);
const countMismatch = officialMissions.length !== canonical.length;

if (officialMissions.length < 1) fail("snapshot oficial vazio.");
if (duplicateNames.length) fail("nomes duplicados no snapshot: " + duplicateNames.join(", "));
if (missing.length) fail("missões oficiais ausentes na base: " + missing.map((item) => item.name).join(", "));
if (unresolvedRewards.length) fail("recompensas sem personagem válido: " + unresolvedRewards.map((item) => item.name).join(", "));
if (emptyRequirements.length) fail("missões sem requisitos: " + emptyRequirements.map((item) => item.name).join(", "));
if (countMismatch) fail("quantidade divergente: oficial=" + officialMissions.length + ", base=" + canonical.length);

if (!process.exitCode) {
  console.log("Missões oficiais validadas: " + canonical.length + "/" + officialMissions.length +
    "; recompensas de personagens resolvidas; sem duplicatas ou requisitos vazios.");
}
