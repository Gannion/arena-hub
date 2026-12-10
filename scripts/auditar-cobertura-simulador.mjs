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
if (!engine?.abilitySupport || !engine?.abilityClassProfile) {
  throw new Error("Motor de simulação não expôs abilitySupport/abilityClassProfile.");
}

const characterById = new Map(characters.map((item) => [item.id, item]));
const interpretationById = new Map(interpretations.map((item) => [item.ability_id, item]));
const supported = [];
const blocked = [];
const reasonGroups = new Map();
const effectGroups = new Map();
const blockedByCharacter = new Map();
const classTokenGroups = new Map();
const classDimensionGroups = new Map();
const unknownClassTokenGroups = new Map();
const exceptionalClassRows = [];
const abilityRows = [];

const addGroup = (groups, name, row) => {
  if (!groups.has(name)) groups.set(name, []);
  groups.get(name).push(row);
};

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

  const rawClasses = Array.isArray(ability.effect_type) ? ability.effect_type : [];
  const profile = engine.abilityClassProfile(ability);
  abilityRows.push({ ...row, raw_classes: rawClasses, profile });
  rawClasses.forEach((token) => addGroup(classTokenGroups, String(token), row));
  profile.families.forEach((token) => addGroup(classDimensionGroups, `family:${token}`, row));
  profile.traits.forEach((token) => addGroup(classDimensionGroups, `trait:${token}`, row));
  profile.classModifiers.forEach((token) => addGroup(classDimensionGroups, `modifier:${token}`, row));
  profile.unmodeledRules.forEach((token) => addGroup(classDimensionGroups, `unmodeled_rule:${token}`, row));
  (profile.unknownTokens || []).forEach((token) => addGroup(unknownClassTokenGroups, token, row));

  if (profile.classModifiers.length || profile.unmodeledRules.length) {
    exceptionalClassRows.push({ ...row, raw_classes: rawClasses, profile });
  }

  if (result.supported) {
    supported.push(row);
    continue;
  }

  blocked.push(row);
  const reasonKey = result.reason || "Motivo não informado";
  addGroup(reasonGroups, reasonKey, row);

  const effects = interpretation?.effects || [];
  const unsupportedTypes = effects
    .filter((effect) => effect.review_status !== "manually_reviewed" ||
      !engine.abilitySupport({ ...ability, effect_type: ability.effect_type }, { effects: [effect] }).supported)
    .map((effect) => effect.type || "(sem tipo)");
  const uniqueTypes = [...new Set(unsupportedTypes.length ? unsupportedTypes : effects.map((effect) => effect.type || "(sem tipo)"))];
  uniqueTypes.forEach((type) => addGroup(effectGroups, type, row));
  addGroup(blockedByCharacter, row.character_name, row);
}

const sortGroups = (groups) => [...groups.entries()]
  .map(([name, rows]) => ({ name, count: rows.length, abilities: rows }))
  .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

const abilityIds = new Set(abilities.map((item) => item.id));
const interpretationIds = interpretations.map((item) => item.ability_id);
const interpretationIdSet = new Set(interpretationIds);
const duplicateInterpretationIds = interpretationIds.filter((id, index) => interpretationIds.indexOf(id) !== index);
const missingInterpretations = abilities
  .filter((ability) => !interpretationIdSet.has(ability.id))
  .map((ability) => ({ ability_id: ability.id, ability_name: ability.name }));
const orphanInterpretations = interpretations
  .filter((item) => !abilityIds.has(item.ability_id))
  .map((item) => ({ ability_id: item.ability_id, ability_name: item.ability_name }));
const reviewedInterpretations = interpretations.filter((item) => item.review_status === "manually_reviewed");
const pendingInterpretations = interpretations
  .filter((item) => item.review_status !== "manually_reviewed")
  .map((item) => ({
    ability_id: item.ability_id,
    ability_name: item.ability_name,
    character_id: item.character_variant_id,
    review_status: item.review_status || "missing_review_status",
    effects_count: (item.effects || []).length
  }));
const interpretationAudit = {
  totals: {
    abilities: abilities.length,
    interpretation_records: interpretations.length,
    manually_reviewed: reviewedInterpretations.length,
    pending_manual_review: pendingInterpretations.length,
    coverage_percent: abilities.length
      ? Number((reviewedInterpretations.length / abilities.length * 100).toFixed(2))
      : 0,
    effects_without_literal_evidence: interpretations.reduce((count, item) =>
      count + (item.effects || []).filter((effect) => !effect.evidence).length, 0)
  },
  integrity: {
    missing_interpretations: missingInterpretations,
    orphan_interpretations: orphanInterpretations,
    duplicate_interpretation_ids: [...new Set(duplicateInterpretationIds)]
  },
  pending: pendingInterpretations
};

const interpretationIntegrityErrors = [
  ...(missingInterpretations.length ? [`${missingInterpretations.length} habilidades sem interpretação`] : []),
  ...(orphanInterpretations.length ? [`${orphanInterpretations.length} interpretações sem habilidade correspondente`] : []),
  ...(duplicateInterpretationIds.length ? [`${new Set(duplicateInterpretationIds).size} IDs de interpretação duplicados`] : []),
  ...(interpretationAudit.totals.effects_without_literal_evidence
    ? [`${interpretationAudit.totals.effects_without_literal_evidence} efeitos sem evidência literal`]
    : [])
];
if (interpretationIntegrityErrors.length) {
  throw new Error(`Integridade da auditoria de interpretações: ${interpretationIntegrityErrors.join("; ")}.`);
}

const report = {
  generated_at: new Date().toISOString(),
  totals: {
    characters: characters.length,
    abilities: abilities.length,
    supported: supported.length,
    blocked: blocked.length,
    coverage_percent: abilities.length ? Number((supported.length / abilities.length * 100).toFixed(2)) : 0
  },
  interpretation_audit: interpretationAudit,
  class_audit: {
    note: "Auditoria descritiva. Tokens de classe são preservados literalmente; presença de Action/Instant, Helpful/Harmful, Melee/Ranged ou asterisco não autoriza inferir mecânica ausente.",
    abilities_with_class_metadata: abilityRows.filter((row) => row.raw_classes.length > 0).length,
    abilities_without_class_metadata: abilityRows.filter((row) => row.raw_classes.length === 0).map((row) => row.ability_id),
    raw_class_tokens: sortGroups(classTokenGroups),
    normalized_dimensions: sortGroups(classDimensionGroups),
    unknown_tokens: sortGroups(unknownClassTokenGroups),
    exceptional_abilities: exceptionalClassRows
  },
  blocked_by_reason: sortGroups(reasonGroups),
  blocked_by_effect_type: sortGroups(effectGroups),
  blocked_by_character: sortGroups(blockedByCharacter),
  supported_abilities: supported,
  blocked_abilities: blocked
};

console.log("AUDITORIA EM LOTE DO SIMULADOR");
console.log(JSON.stringify(report, null, 2));
