import fs from "node:fs";
import assert from "node:assert/strict";

const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8"));
const update = read("../data/updates/major-update-2.1.4.json");
const characters = read("../data/personagens.json").records || [];
const abilities = read("../data/habilidades.json").records || [];
const characterIds = new Set(characters.map((item) => item.id));
const abilityById = new Map(abilities.map((item) => [item.id, item]));
const stagingReview = read("../data/importacao-oficial/revisao-major-update-2.1.4.json");
assert.equal(stagingReview.status, "pending_manual_interpretation");

// Regressão de catálogo: a Anko Classic já existente e a nova variante Shippuden
// devem coexistir; os oito nomes da 2.1.4 precisam estar representados no catálogo.
const ankoClassic = characters.find((item) => item.id === "mitarashi-anko");
const ankoShippuden = characters.find((item) => item.id === "mitarashi-anko-s");
assert.ok(ankoClassic, "Mitarashi Anko Classic deve permanecer no catálogo.");
assert.equal(ankoClassic.status, "confirmed", "A Anko Classic já confirmada não pode ser rebaixada.");
assert.ok(ankoShippuden, "Mitarashi Anko (S) deve estar incluída no catálogo.");
assert.equal(ankoShippuden.status, "pending", "Anko (S) deve aguardar a revisão de suas habilidades.");
assert.ok(update.new_characters.every((name) => characters.some((item) => item.variant_name === name)),
  "Todos os oito personagens da Major Update 2.1.4 devem constar no catálogo.");
assert.deepEqual(stagingReview.variants.map((item) => item.name).sort(), update.new_characters.slice().sort(),
  "Os oito personagens anunciados devem permanecer na fila de revisão até interpretação manual.");
assert.equal(stagingReview.variants.reduce((total, item) => total + item.skills.length, 0), 40,
  "A fila da 2.1.4 deve preservar as 40 habilidades dos oito personagens novos.");
assert.ok(stagingReview.variants.every((item) => item.skills.every((skill) =>
  skill.review_status === "pending_manual_interpretation")),
  "Nenhuma habilidade nova pode ser promovida automaticamente a interpretação revisada.");
assert.ok(stagingReview.variants.every((item) => {
  const character = characters.find((entry) => entry.variant_name === item.name);
  return character && character.status === "pending" && character.evidence === "official";
}), "Os oito nomes oficiais devem aparecer na enciclopédia como pendentes, sem promoção a confirmados.");
const stagedIds = stagingReview.variants.map((item) => {
  const character = characters.find((entry) => entry.variant_name === item.name);
  return character?.id;
}).filter(Boolean);
assert.equal(new Set(stagedIds).size, 8, "Cada personagem em staging deve corresponder a uma variante identificável.");
const stagedAbilities = abilities.filter((ability) => stagedIds.includes(ability.character_variant_id));
assert.equal(stagedAbilities.length, 40,
  "As 40 habilidades oficiais devem aparecer no catálogo para consulta.");
assert.ok(stagedAbilities.every((ability) => ability.status === "confirmed" &&
  ability.evidence === "proven" && ability.sources.includes("major-update-2.1.4")),
  "As habilidades devem preservar a origem oficial sem confundir importação com revisão semântica.");
const interpretationData = read("../data/interpretacoes-habilidades.json");
const pendingInterpretations = interpretationData.records.filter((record) => stagedIds.includes(record.character_variant_id));
assert.equal(pendingInterpretations.length, 40,
  "Cada habilidade importada precisa ter um registro de interpretação na fila.");
const manuallyReviewedNew = pendingInterpretations.filter((record) => record.review_status === "manually_reviewed");
const stillPendingNew = pendingInterpretations.filter((record) => record.review_status === "pending_manual_interpretation");
assert.equal(manuallyReviewedNew.length, 8,
  "As oito habilidades simples revisadas manualmente devem estar identificadas.");
assert.equal(stillPendingNew.length, 32,
  "As 32 habilidades complexas devem continuar na fila de revisão.");
assert.ok(stillPendingNew.every((record) => record.effects.length === 0),
  "Habilidades ainda não revisadas não podem receber efeitos presumidos.");
assert.equal(interpretationData.manual_review_summary.reviewed_count, 1039,
  "O resumo deve contar apenas as habilidades efetivamente revisadas.");
assert.equal(stagedAbilities.find((ability) => ability.name === "Draconic Flame Assault").cooldown, null,
  "Cooldown ausente não pode ser substituído por zero.");

assert.equal(update.version, "2.1.4");
assert.equal(update.published_at, "2026-12-02T18:00:00");
const entries = [...(update.boosts || []), ...(update.tweaks || []), ...(update.nerfs || [])];
assert.equal(entries.length, 8, "A atualização deve conter as oito mudanças de balanceamento transcritas.");
const ids = new Set();
for (const item of entries) {
  assert.ok(item.ability_id, "Mudança sem ability_id: " + item.ability_name);
  assert.ok(!ids.has(item.ability_id), "Mudança duplicada: " + item.ability_id);
  ids.add(item.ability_id);
  assert.ok(characterIds.has(item.character_variant_id), "Variante ausente: " + item.character_variant_id);
  const ability = abilityById.get(item.ability_id);
  assert.ok(ability, "Habilidade ausente: " + item.ability_id);
  assert.equal(ability.character_variant_id, item.character_variant_id, "Habilidade vinculada à variante errada: " + item.ability_id);
}
const byName = new Map(entries.map((item) => [item.ability_name, item]));
assert.equal(byName.get("Ash Pile Diversion").duration_turns, 3);
assert.equal(byName.get("Crow Assault").damage, 10);
assert.equal(byName.get("Crow Assault").duration_turns, 3);
assert.equal(byName.get("Crow Assault").cooldown, 1);
assert.equal(byName.get("Hiramekarei Kenjutsu").target_scope, "any_ally_on_chojuro_team");
assert.equal(byName.get("Rehydration").conditional_class, "Instant");
assert.equal(byName.get("Rubber Wall").damage_reduction_type, "normal");
assert.equal(byName.get("Communication Telepathy").cooldown, 0);
assert.equal(byName.get("Great Fire Annihilation").class, "Instant");
assert.equal(byName.get("Passive: Jiongu Heart Collection").heart_health, 10);
assert.equal(update.new_characters.length, 8);
assert.equal(update.skins.length, 5);
console.log("Major Update 2.1.4 validada: 8 alterações de balanceamento, 8 personagens/40 habilidades preservados em staging para revisão manual e 5 skins.");
