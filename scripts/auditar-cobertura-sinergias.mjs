import { readFile } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const [charactersData, abilitiesData, interpretationsData, analysisData, synergyData, stagingData] = await Promise.all([
  readJson("../data/personagens.json"),
  readJson("../data/habilidades.json"),
  readJson("../data/interpretacoes-habilidades.json"),
  readJson("../data/analise-habilidades.json"),
  readJson("../data/sinergias.json"),
  readJson("../data/importacao-oficial/revisao-major-update-2.1.4.json")
]);

const errors = [];
const characters = charactersData.records || [];
const abilities = abilitiesData.records || [];
const interpretations = interpretationsData.records || [];
const characterIds = new Set(characters.map((item) => item.id));
const abilityById = new Map(abilities.map((item) => [item.id, item]));
const interpretationById = new Map();
const effectTypes = {};
const signalCategories = {};
let effectCount = 0;
let conditionCount = 0;
let reviewedEffectCount = 0;
let reviewedConditionCount = 0;
let candidateCount = 0;
let normalizedTargetCount = 0;
let mixedRecipientCount = 0;
let genericTargetCount = 0;
const characterByName = new Map(characters.map((item) => [item.variant_name, item]));
const slug = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const expectedPendingIds = new Set((stagingData.variants || []).flatMap((variant) => {
  const character = characterByName.get(variant.name);
  if (!character) {
    errors.push("Variante da fila de revisão ausente no catálogo: " + variant.name);
    return [];
  }
  return (variant.skills || []).map((skill) => character.id + "--" + slug(skill.name) + "-" + skill.slot);
}));
let pendingManualInterpretationCount = 0;

if (characterIds.size !== characters.length) errors.push("Há IDs de variantes duplicados.");
if (abilityById.size !== abilities.length) errors.push("Há IDs de habilidades duplicados.");
if (interpretations.length !== abilities.length) {
  errors.push(`Esperadas ${abilities.length} interpretações; encontradas ${interpretations.length}.`);
}

for (const record of interpretations) {
  if (interpretationById.has(record.ability_id)) errors.push(`Interpretação duplicada: ${record.ability_id}`);
  interpretationById.set(record.ability_id, record);
  const ability = abilityById.get(record.ability_id);
  if (!ability) {
    errors.push(`Interpretação sem habilidade correspondente: ${record.ability_id}`);
    continue;
  }
  if (!characterIds.has(record.character_variant_id)) errors.push(`Variante inexistente: ${record.character_variant_id}`);
  if (ability.character_variant_id !== record.character_variant_id) {
    errors.push(`Vínculo de variante divergente: ${record.ability_id}`);
  }
  if (record.review_status !== "manually_reviewed") {
    const explicitlyQueued = record.review_status === "pending_manual_interpretation" &&
      expectedPendingIds.has(record.ability_id) &&
      (record.effects || []).length === 0 && (record.conditions || []).length === 0;
    if (!explicitlyQueued) errors.push(`Habilidade não revisada fora da fila oficial: ${record.ability_id}`);
    else pendingManualInterpretationCount += 1;
  }

  for (const effect of record.effects || []) {
    effectCount += 1;
    const type = effect.type || "(sem tipo)";
    effectTypes[type] = (effectTypes[type] || 0) + 1;
    if (typeof effect.type !== "string" || !effect.type.trim()) errors.push(`Efeito sem tipo: ${record.ability_id}`);
    if (typeof effect.target !== "string" || !effect.target.trim()) errors.push(`Efeito sem escopo/destinatário: ${record.ability_id} / ${type}`);
    if (/^(as specified|as described)$/i.test(String(effect.target || ""))) {
      genericTargetCount += 1;
      errors.push(`Alvo genérico não normalizado: ${record.ability_id} / ${type}`);
    }
    if (effect.target_resolution === "normalized_from_literal_description_and_review_notes") normalizedTargetCount += 1;
    if (effect.recipient_options) {
      if (!Array.isArray(effect.recipient_options) || effect.recipient_options.length < 2) {
        errors.push(`recipient_options inválido: ${record.ability_id} / ${type}`);
      } else mixedRecipientCount += 1;
    }
    if (effect.review_status === "manually_reviewed") reviewedEffectCount += 1;
    else candidateCount += 1;
    if (effect.review_status === "manually_reviewed" && !effect.evidence) {
      errors.push(`Efeito revisado sem evidência: ${record.ability_id} / ${type}`);
    }
    if (effect.evidence && !ability.description_raw?.includes(effect.evidence)) {
      errors.push(`Evidência não literal: ${record.ability_id} / ${type}`);
    }
  }

  for (const condition of record.conditions || []) {
    conditionCount += 1;
    const type = condition.type || condition.kind || "(sem tipo)";
    if (condition.review_status === "manually_reviewed") reviewedConditionCount += 1;
    else candidateCount += 1;
    if (!condition.type && !condition.kind) errors.push(`Condição sem tipo: ${record.ability_id}`);
    if (condition.review_status === "manually_reviewed" && !condition.evidence) {
      errors.push(`Condição revisada sem evidência: ${record.ability_id} / ${type}`);
    }
    if (condition.evidence && !ability.description_raw?.includes(condition.evidence)) {
      errors.push(`Evidência de condição não literal: ${record.ability_id} / ${type}`);
    }
  }
}

for (const ability of abilities) {
  if (!characterIds.has(ability.character_variant_id)) errors.push(`Habilidade aponta para variante inexistente: ${ability.id}`);
  if (!interpretationById.has(ability.id)) errors.push(`Habilidade sem interpretação: ${ability.id}`);
}

for (const record of analysisData.records || []) {
  for (const signal of record.signals || []) {
    signalCategories[signal.category] = (signalCategories[signal.category] || 0) + 1;
  }
}

const summary = interpretationsData.manual_review_summary || {};
const manuallyReviewedAbilityCount = interpretations.filter((item) => item.review_status === "manually_reviewed").length;
if (summary.reviewed_count !== manuallyReviewedAbilityCount) errors.push("Resumo de revisão diverge da quantidade de habilidades revisadas manualmente.");
const reviewedQueuedCount = interpretations.filter((item) =>
  expectedPendingIds.has(item.ability_id) && item.review_status === "manually_reviewed").length;
if (pendingManualInterpretationCount + reviewedQueuedCount !== expectedPendingIds.size) {
  errors.push("Fila oficial de interpretação manual incompleta ou divergente.");
}
if (expectedPendingIds.size !== 40) errors.push("A fila oficial da Major Update 2.1.4 deve conter 40 habilidades.");
if (summary.reviewed_effects_count !== effectCount) errors.push("Resumo de revisão diverge da quantidade de efeitos.");
if (summary.reviewed_conditions_count !== conditionCount) errors.push("Resumo de revisão diverge da quantidade de condições.");
if (summary.reviewed_effects_and_conditions_count !== reviewedEffectCount + reviewedConditionCount) {
  errors.push("Resumo de revisão diverge da quantidade de efeitos/condições revisados.");
}
if (summary.normalized_target_scopes !== normalizedTargetCount) errors.push("Contagem de escopos normalizados divergente.");
if (summary.mixed_recipient_effects !== mixedRecipientCount) errors.push("Contagem de destinatários múltiplos divergente.");
if (summary.generic_targets_remaining !== genericTargetCount || genericTargetCount !== 0) {
  errors.push("Há divergência ou alvos genéricos remanescentes.");
}
if (candidateCount !== 0) errors.push(`Há ${candidateCount} efeitos/condições candidatos pendentes.`);

const signalCount = Object.values(signalCategories).reduce((sum, count) => sum + count, 0);
const report = {
  variants: characters.length,
  abilities: abilities.length,
  manually_reviewed_abilities: manuallyReviewedAbilityCount,
  pending_manual_interpretation_abilities: pendingManualInterpretationCount,
  effects: effectCount,
  conditions: conditionCount,
  manually_reviewed_effects_and_conditions: reviewedEffectCount + reviewedConditionCount,
  pending_candidates: candidateCount,
  normalized_target_scopes: normalizedTargetCount,
  mixed_recipient_effects: mixedRecipientCount,
  heuristic_signals: signalCount,
  heuristic_categories: signalCategories,
  top_effect_types: Object.entries(effectTypes).sort((a, b) => b[1] - a[1]).slice(0, 15)
};

if (errors.length) {
  console.error("Auditoria de cobertura semântica falhou:");
  errors.forEach((error) => console.error("- " + error));
  process.exitCode = 1;
} else {
  console.log("Auditoria de cobertura semântica aprovada:");
  console.log(JSON.stringify(report, null, 2));
}
