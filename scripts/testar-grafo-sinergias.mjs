import fs from "node:fs";
import assert from "node:assert/strict";

const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8"));
const graph = read("../data/relacoes-sinergias-candidatas.json");
const abilities = read("../data/habilidades.json").records || [];
const interpretations = read("../data/interpretacoes-habilidades.json").records || [];
const characters = read("../data/personagens.json").records || [];
const abilityById = new Map(abilities.map((item) => [item.id, item]));
const interpretationById = new Map(interpretations.map((item) => [item.ability_id, item]));
const characterIds = new Set(characters.map((item) => item.id));
const ids = new Set();

for (const candidate of graph.candidates) {
  assert.ok(!ids.has(candidate.id), "ID de candidato duplicado: " + candidate.id);
  ids.add(candidate.id);
  const consumer = abilityById.get(candidate.consumer_ability_id);
  const provider = abilityById.get(candidate.provider_ability_id);
  assert.ok(consumer && provider, "Habilidade ausente em " + candidate.id);
  assert.ok(characterIds.has(candidate.consumer_character_variant_id) && characterIds.has(candidate.provider_character_variant_id));
  assert.equal(consumer.character_variant_id, candidate.consumer_character_variant_id);
  assert.equal(provider.character_variant_id, candidate.provider_character_variant_id);
  assert.notEqual(consumer.character_variant_id, provider.character_variant_id, "Relação intrakit não pode entrar no grafo externo.");
  assert.ok(consumer.description_raw.includes(candidate.consumer_evidence), "Evidência consumidora sem lastro: " + candidate.id);
  assert.ok(provider.description_raw.includes(candidate.provider_evidence), "Evidência provedora sem lastro: " + candidate.id);
}

const konanSetup = graph.candidates.some((item) =>
  item.consumer_character_variant_id === "konan-s" &&
  item.consumer_ability_id === "konan-s--sword-of-paper-1" &&
  item.provider_ability_id === "uzumaki-naruto--rasengan-2" &&
  item.relation === "setup_payoff_stun");
assert.ok(konanSetup, "Caso positivo: Konan (S) + Rasengan de Naruto deve aparecer como candidato de stun.");

const falseDamageAmp = graph.candidates.some((item) =>
  item.consumer_ability_id === "namikaze-minato--space-time-marking-2" &&
  item.relation === "damage_amplification");
assert.equal(falseDamageAmp, false, "Caso negativo: habilidade de marcação sem dano direto não pode consumir amplificação de dano.");
assert.ok(graph.summary.relation_counts.damage_amplification < 2000, "Escopo de amplificação deve evitar cruzamento indiscriminado com qualquer habilidade que causa dano.");
assert.ok(graph.candidates.every((item) => item.consumer_character_variant_id !== item.provider_character_variant_id), "Nenhuma relação externa pode ser intrakit.");

for (const candidate of graph.candidates.filter((item) => item.relation === "resource_support")) {
  const providerEffects = [
    ...(interpretationById.get(candidate.provider_ability_id)?.effects || []),
    ...(interpretationById.get(candidate.provider_ability_id)?.conditions || [])
  ];
  const effect = providerEffects.find((item) => item.evidence === candidate.provider_evidence);
  assert.ok(effect, "Efeito provedor de recurso não encontrado.");
  assert.ok(["ally", "self_or_ally", "self_and_allies", "all_allies", "team", "marked_ally", "selected ally"].includes(String(effect.target || "").toLowerCase()),
    "Geração/redução de recurso em self não pode ser tratada como suporte externo.");
}

console.log("Grafo semântico validado:", graph.summary.candidate_relations, "candidatos; casos positivos/negativos e evidências aprovados.");
