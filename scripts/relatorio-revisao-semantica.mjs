import { readFile } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const [charactersData, abilitiesData, analysisData, interpretationsData] = await Promise.all([
  readJson("../data/personagens.json"),
  readJson("../data/habilidades.json"),
  readJson("../data/analise-habilidades.json"),
  readJson("../data/interpretacoes-habilidades.json")
]);

const characters = charactersData.records || [];
const abilities = abilitiesData.records || [];
const analyses = new Map((analysisData.records || []).map((record) => [record.ability_id, record]));
const interpretations = new Map((interpretationsData.records || []).map((record) => [record.ability_id, record]));
const byCharacter = new Map(characters.map((character) => [character.id, {
  character_variant_id: character.id,
  character_name: character.variant_name || character.base_name,
  ability_count: 0,
  manually_reviewed_abilities: 0,
  abilities_with_candidate_signals: 0,
  unreviewed_candidate_effects: 0,
  signal_categories: {},
  candidate_effect_types: {}
}]));

for (const ability of abilities) {
  const summary = byCharacter.get(ability.character_variant_id);
  if (!summary) continue;
  summary.ability_count += 1;
  const interpretation = interpretations.get(ability.id);
  if (interpretation?.review_status === "manually_reviewed") summary.manually_reviewed_abilities += 1;
  const signals = analyses.get(ability.id)?.signals || [];
  if (signals.length) summary.abilities_with_candidate_signals += 1;
  for (const signal of signals) {
    summary.signal_categories[signal.category] = (summary.signal_categories[signal.category] || 0) + 1;
  }
  for (const effect of interpretation?.effects || []) {
    if (effect.review_status !== "manually_reviewed") {
      summary.unreviewed_candidate_effects += 1;
      summary.candidate_effect_types[effect.type] = (summary.candidate_effect_types[effect.type] || 0) + 1;
    }
  }
}

const variants = [...byCharacter.values()].sort((a, b) =>
  a.manually_reviewed_abilities - b.manually_reviewed_abilities ||
  b.abilities_with_candidate_signals - a.abilities_with_candidate_signals ||
  a.character_name.localeCompare(b.character_name, "pt-BR")
);
const totalManual = variants.reduce((sum, item) => sum + item.manually_reviewed_abilities, 0);
const totalCandidateSignals = Object.values(analysisData.records || {}).reduce((sum, record) =>
  sum + (record.signals || []).length, 0);
const categoryTotals = {};
for (const item of variants) {
  for (const [category, count] of Object.entries(item.signal_categories)) {
    categoryTotals[category] = (categoryTotals[category] || 0) + count;
  }
}
const report = {
  generated_at: new Date().toISOString(),
  totals: {
    character_variants: characters.length,
    abilities: abilities.length,
    manually_reviewed_abilities: totalManual,
    manual_review_percentage: abilities.length ? Number((totalManual / abilities.length * 100).toFixed(2)) : 0,
    abilities_with_candidate_signals: variants.reduce((sum, item) => sum + item.abilities_with_candidate_signals, 0),
    candidate_signal_count: totalCandidateSignals,
    candidate_signal_categories: categoryTotals
  },
  variants
};
console.log(JSON.stringify(report, null, 2));
