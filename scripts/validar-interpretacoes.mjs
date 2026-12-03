import { readFile } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const [charactersData, abilitiesData, interpretations, interpretationSchema] = await Promise.all([
  readJson("../data/personagens.json"),
  readJson("../data/habilidades.json"),
  readJson("../data/interpretacoes-habilidades.json"),
  readJson("../data/schemas/interpretacoes-habilidades.schema.json")
]);

const characters = new Set(charactersData.records.map((item) => item.id));
const abilities = new Map(abilitiesData.records.map((item) => [item.id, item]));
const errors = [];

const effectSchema = interpretationSchema.properties.records.items.properties.effects.items;
if (!effectSchema.required?.includes("target")) errors.push("Schema de interpretações não exige target em effects.");
if (!effectSchema.properties?.recipient_options || effectSchema.properties.recipient_options.minItems < 2) {
  errors.push("Schema de interpretações não valida recipient_options com pelo menos dois destinatários.");
}

if (interpretations.records.length !== abilities.size) {
  errors.push(`Esperadas ${abilities.size} interpretações, encontradas ${interpretations.records.length}.`);
}

const seen = new Set();
for (const record of interpretations.records) {
  if (seen.has(record.ability_id)) errors.push(`Interpretação duplicada: ${record.ability_id}`);
  seen.add(record.ability_id);
  const ability = abilities.get(record.ability_id);
  if (!ability) {
    errors.push(`Habilidade inexistente: ${record.ability_id}`);
    continue;
  }
  if (!characters.has(record.character_variant_id)) errors.push(`Variante inexistente: ${record.character_variant_id}`);
  if (ability.character_variant_id !== record.character_variant_id) errors.push(`Vínculo de variante divergente: ${record.ability_id}`);

  for (const effect of [...(record.effects || []), ...(record.conditions || [])]) {
    if ((record.effects || []).includes(effect)) {
      if (typeof effect.type !== "string" || !effect.type.trim()) {
        errors.push(`Efeito sem tipo estruturado em ${record.ability_id}`);
      }
      if (typeof effect.target !== "string" || !effect.target.trim()) {
        errors.push(`Efeito sem destinatário/alvo em ${record.ability_id}: ${effect.type || "efeito"}`);
      }
      if (/^(as specified|as described)/i.test(effect.target || "")) {
        errors.push(`Alvo genérico não normalizado em ${record.ability_id}: ${effect.type || "efeito"}`);
      }
      if (effect.recipient_options && (!Array.isArray(effect.recipient_options) || effect.recipient_options.length < 2)) {
        errors.push(`recipient_options inválido em ${record.ability_id}: ${effect.type || "efeito"}`);
      }
    }
    if (effect.review_status === "manually_reviewed" && !effect.evidence) {
      errors.push(`Efeito revisado sem evidência literal em ${record.ability_id}: ${effect.type || effect.kind || "condição"}`);
    }
    if (effect.evidence && !ability.description_raw.includes(effect.evidence)) {
      errors.push(`Evidência não literal em ${record.ability_id}: ${effect.type || effect.kind || "condição"}`);
    }
    if (effect.review_status !== "manually_reviewed" && effect.review_required !== true) {
      errors.push(`Sinal não revisado sem flag review_required em ${record.ability_id}`);
    }
  }
}

const manualIds = interpretations.manual_review_summary?.reviewed_ability_ids || [];
if (new Set(manualIds).size !== manualIds.length) errors.push("IDs duplicados no resumo de revisão manual.");
for (const id of manualIds) {
  const record = interpretations.records.find((item) => item.ability_id === id);
  if (!record || record.review_status !== "manually_reviewed") errors.push(`Revisão manual sem registro correspondente: ${id}`);
}
const manuallyReviewedRecords = interpretations.records.filter((record) => record.review_status === "manually_reviewed");
const summarizedManualIds = new Set(manualIds);
for (const record of manuallyReviewedRecords) {
  if (!summarizedManualIds.has(record.ability_id)) errors.push(`Registro revisado ausente do resumo: ${record.ability_id}`);
}
if (manuallyReviewedRecords.length !== manualIds.length) errors.push("Quantidade de registros revisados diverge do resumo manual.");

const allEffects = interpretations.records.flatMap((record) => [...(record.effects || []), ...(record.conditions || [])]);
const effectsOnly = interpretations.records.flatMap((record) => record.effects || []);
const conditionsOnly = interpretations.records.flatMap((record) => record.conditions || []);
const manuallyReviewedEffects = allEffects.filter((effect) => effect.review_status === "manually_reviewed").length;
const normalizedTargets = allEffects.filter((effect) => effect.target_resolution === "normalized_from_literal_description_and_review_notes").length;
const genericTargets = effectsOnly.filter((effect) => /^(as specified|as described)/i.test(effect.target || "")).length;
const mixedRecipients = allEffects.filter((effect) => (effect.recipient_options || []).length > 1).length;
const quality = interpretations.manual_review_summary || {};
if (quality.reviewed_effects_count !== effectsOnly.length) errors.push("Contagem de efeitos diverge do resumo de qualidade.");
if (quality.reviewed_conditions_count !== conditionsOnly.length) errors.push("Contagem de condições diverge do resumo de qualidade.");
if (quality.reviewed_effects_and_conditions_count !== manuallyReviewedEffects) errors.push("Contagem de efeitos/condições revisados diverge do resumo de qualidade.");
if (quality.normalized_target_scopes !== normalizedTargets) errors.push("Contagem de destinatários normalizados diverge do resumo de qualidade.");
if (quality.generic_targets_remaining !== genericTargets || genericTargets !== 0) errors.push("Ainda existem alvos genéricos ou o resumo está divergente.");
if (quality.mixed_recipient_effects !== mixedRecipients) errors.push("Contagem de destinatários múltiplos diverge do resumo de qualidade.");

if (errors.length) {
  console.error("Validação das interpretações falhou:");
  errors.forEach((error) => console.error("- " + error));
  process.exitCode = 1;
} else {
  const effects = interpretations.records.reduce((total, record) => total + (record.effects || []).length, 0);
  console.log(`Interpretações válidas: ${seen.size} habilidades, ${effects} efeitos, ${conditionsOnly.length} condições, ${manualIds.length} habilidades revisadas manualmente.`);
}
