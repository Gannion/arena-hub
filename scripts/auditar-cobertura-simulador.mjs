import fs from "node:fs";
import vm from "node:vm";

const readJson = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8"));
const characters = readJson("../data/personagens.json").records || [];
const abilities = readJson("../data/habilidades.json").records || [];
const interpretations = readJson("../data/interpretacoes-habilidades.json").records || [];

const context = {};
vm.runInNewContext(
  fs.readFileSync(new URL("../assets/js/simulator-engine.js", import.meta.url), "utf8"),
  context
);
const engine = context.ArenaSimulatorEngine;
if (!engine?.abilitySupport) throw new Error("Motor de simulação não expôs abilitySupport.");

const characterById = new Map(characters.map((item) => [item.id, item]));
const interpretationById = new Map(interpretations.map((item) => [item.ability_id, item]));
const supported = [];
const blocked = [];
const reasonGroups = new Map();
const effectGroups = new Map();
const blockedByCharacter = new Map();

for (const ability of abilities) {
  const interpretation = interpretationById.get(ability.id);
  const result = engine.abilitySupport(ability, interpretation);
  const character = characterById.get(ability.character_variant_id);
  const row = {
    ability_id: ability.id,
    ability_name: ability.name,
    character_id: ability.character_variant_id,
    character_name: character?.variant_name || character?.base_name || ability.character_variant_id,
    reason: result.reason
  };

  if (result.supported) {
    supported.push(row);
    continue;
  }

  blocked.push(row);
  const reasonKey = result.reason || "Motivo não informado";
  if (!reasonGroups.has(reasonKey)) reasonGroups.set(reasonKey, []);
  reasonGroups.get(reasonKey).push(row);

  const effects = interpretation?.effects || [];
  const unsupportedTypes = effects
    .filter((effect) => effect.review_status !== "manually_reviewed" ||
      !engine.abilitySupport({ ...ability, effect_type: ability.effect_type }, { effects: [effect] }).supported)
    .map((effect) => effect.type || "(sem tipo)");
  const uniqueTypes = [...new Set(unsupportedTypes.length ? unsupportedTypes : effects.map((effect) => effect.type || "(sem tipo)"))];
  uniqueTypes.forEach((type) => {
    if (!effectGroups.has(type)) effectGroups.set(type, []);
    effectGroups.get(type).push(row);
  });

  if (!blockedByCharacter.has(row.character_name)) blockedByCharacter.set(row.character_name, []);
  blockedByCharacter.get(row.character_name).push(row);
}

const sortGroups = (groups) => [...groups.entries()]
  .map(([name, rows]) => ({ name, count: rows.length, abilities: rows }))
  .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

const report = {
  generated_at: new Date().toISOString(),
  totals: {
    characters: characters.length,
    abilities: abilities.length,
    supported: supported.length,
    blocked: blocked.length,
    coverage_percent: abilities.length ? Number((supported.length / abilities.length * 100).toFixed(2)) : 0
  },
  blocked_by_reason: sortGroups(reasonGroups),
  blocked_by_effect_type: sortGroups(effectGroups),
  blocked_by_character: sortGroups(blockedByCharacter),
  supported_abilities: supported,
  blocked_abilities: blocked
};

console.log("AUDITORIA EM LOTE DO SIMULADOR");
console.log(JSON.stringify(report, null, 2));
