import fs from "node:fs";

const readJson = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8"));
const characters = readJson("../data/personagens.json").records || [];
const abilities = readJson("../data/habilidades.json").records || [];
const synergies = readJson("../data/sinergias.json");
const synergySchema = readJson("../data/schemas/sinergias.schema.json");
const appSource = fs.readFileSync(new URL("../assets/js/app.js", import.meta.url), "utf8");
const errors = [];
const characterById = new Map(characters.map((item) => [item.id, item]));
const abilityById = new Map(abilities.map((item) => [item.id, item]));
const interpretationById = new Map((readJson("../data/interpretacoes-habilidades.json").records || []).map((item) => [item.ability_id, item]));
const familyIds = new Set(synergySchema.properties.rules.items.properties.relation.enum);
const providerKinds = new Set(synergySchema.properties.rules.items.properties.provider_match.properties.kind.enum);
const ruleIds = new Set();

for (const rule of synergies.rules || []) {
  if (!rule.id || ruleIds.has(rule.id)) errors.push(`ID de regra ausente/duplicado: ${rule.id || "(vazio)"}`);
  ruleIds.add(rule.id);
  const character = characterById.get(rule.consumer_character_variant_id);
  const ability = abilityById.get(rule.consumer_ability_id);
  if (!character) errors.push(`Personagem consumidor inexistente: ${rule.id}`);
  if (!ability) errors.push(`Habilidade consumidora inexistente: ${rule.id}`);
  else if (ability.character_variant_id !== rule.consumer_character_variant_id) {
    errors.push(`Habilidade consumidora pertence a outra variante: ${rule.id}`);
  }
  if (!familyIds.has(rule.relation)) errors.push(`Família de interação inválida: ${rule.id}`);
  if (!["direct", "semantic", "candidate"].includes(rule.evidence_level)) {
    errors.push(`Nível de evidência inválido: ${rule.id}`);
  }
  if (!["low", "medium", "high"].includes(rule.confidence)) errors.push(`Confiança inválida: ${rule.id}`);
  if (!providerKinds.has(rule.provider_match?.kind)) errors.push(`Tipo de provedor não suportado: ${rule.id}`);
  if (rule.provider_match?.required_character_variant_id && !characterById.has(rule.provider_match.required_character_variant_id)) {
    errors.push(`Variante provedora inexistente: ${rule.id}`);
  }
  if (rule.provider_match?.required_ability_id) {
    const providerAbility = abilityById.get(rule.provider_match.required_ability_id);
    if (!providerAbility) errors.push(`Habilidade provedora inexistente: ${rule.id}`);
    else if (rule.provider_match.required_character_variant_id && providerAbility.character_variant_id !== rule.provider_match.required_character_variant_id) {
      errors.push(`Habilidade provedora não pertence à variante definida: ${rule.id}`);
    }
  }
  if (rule.provider_match?.required_ability_id) {
    const providerAbility = abilityById.get(rule.provider_match.required_ability_id);
    const providerInterpretation = interpretationById.get(rule.provider_match.required_ability_id);
    const effects = [...(providerInterpretation?.effects || []), ...(providerInterpretation?.conditions || [])];
    const evidenceBacked = effects.filter((effect) =>
      effect.review_status === "manually_reviewed" && effect.evidence && providerAbility?.description_raw?.includes(effect.evidence)
    );
    const kind = rule.provider_match.kind;
    const kindSupported = evidenceBacked.some((effect) => {
      const type = String(effect.type || "").toLowerCase();
      if (kind === "enemy_stun") return type.includes("stun") && !type.includes("immunity");
      if (kind === "enemy_damage_taken_amplification") return /damage_taken_increase|damage_amplification|damage_vulnerability/.test(type);
      if (kind === "enemy_defense_disruption") return /defense_lock|defense_suppression|destroy_defense|bypass_invulnerability/.test(type);
      if (kind === "enemy_mark") return type.includes("mark");
      if (kind === "ally_chakra_supply_or_cost_reduction") return /chakra_gain|resource_gain|cost_reduction/.test(type);
      if (kind === "ally_protection_or_healing") return /damage_reduction|defense|invulnerability|healing|heal|immunity|protection/.test(type);
      if (kind === "ally_reactive_counter_or_reflect") return /counter|reflect|reactive/.test(type);
      if (kind === "ally_cooldown_support") return /cooldown_reduction|cooldown_reset|cooldown_suppression/.test(type);
      return false;
    });
    if (!kindSupported) errors.push(`Habilidade provedora sem efeito revisado compatível com o tipo de regra: ${rule.id}`);
  }
  if (!rule.consumer_condition?.description || !rule.provider_match?.description || !rule.notes) {
    errors.push(`Regra sem condição, provedor ou ressalva explicável: ${rule.id}`);
  }
  if (rule.consumer_condition?.evidence && ability && !ability.description_raw?.includes(rule.consumer_condition.evidence)) {
    errors.push(`Evidência do consumidor não encontrada na descrição: ${rule.id}`);
  }
  if (rule.consumer_condition?.damage_class && ability && !(ability.effect_type || []).includes(rule.consumer_condition.damage_class)) {
    errors.push(`Classe de dano do consumidor incompatível: ${rule.id}`);
  }
}

const reviewedResourceConsumers = [
  "akimichi-chouji--akimichi-pills-3",
  "cursed-seal-sasuke--cursed-seal-3",
  "uchiha-itachi--mangekyo-sharingan-1",
  "akatsuchi-s--high-speed-assault-1",
  "akatsuchi-s--golem-2",
  "raikage-s--lightning-release-1",
  "utakata-s--soap-bubble-1",
  "hiruko-sasori-s--poisonous-tail-stab-1",
  "white-zetsu-s--clones-assault-2",
  "edo-tensei-jinpachi-s--silent-explosion-2"
];
for (const abilityId of reviewedResourceConsumers) {
  const rule = (synergies.rules || []).find((item) =>
    item.consumer_ability_id === abilityId && item.relation === "resource_support");
  if (!rule) errors.push(`Regra de sustentação de chakra ausente: ${abilityId}`);
  else if (rule.consumer_condition?.resource !== "chakra" ||
    rule.provider_match?.kind !== "ally_chakra_supply_or_cost_reduction") {
    errors.push(`Regra de recurso sem escopo de chakra/aliado: ${abilityId}`);
  }
}
if ((synergies.rules || []).some((item) => item.consumer_ability_id === "utakata-s--bubble-prision-5" && item.relation === "resource_support")) {
  errors.push("Bubble Prision não consome o recurso aumentado; a penalidade pertence a Soap Bubble.");
}

for (const family of synergies.methodology?.coverage_policy?.interaction_families || []) {
  if (!familyIds.has(family.id)) errors.push(`Família desconhecida na metodologia: ${family.id}`);
}
for (const id of familyIds) {
  if (!(synergies.methodology?.coverage_policy?.interaction_families || []).some((item) => item.id === id)) {
    errors.push(`Família ausente da metodologia: ${id}`);
  }
}
for (const kind of providerKinds) {
  if (!appSource.includes(`kind === "${kind}"`)) errors.push(`Motor sem suporte declarado para o provedor: ${kind}`);
}
for (const functionName of [
  "semanticSynergyMatches",
  "candidateInteractionMatches",
  "explicitInternalCombos",
  "pairResourceConflicts",
  "pairAnalysisMarkup",
  "trioSynthesisMarkup",
  "teamPairRiskSummary",
  "renderSuggestions"
]) {
  if (!appSource.includes(`function ${functionName}`)) errors.push(`Motor sem função necessária: ${functionName}`);
}
for (const example of synergies.manual_examples || []) {
  if (!ruleIds.has(example.related_rule_id)) errors.push(`Exemplo manual aponta para regra inexistente: ${example.id}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Sinergias válidas: ${ruleIds.size} regras, ${familyIds.size} famílias, referências de personagem/habilidade consistentes.`);
}
