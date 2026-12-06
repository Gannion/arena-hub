import fs from "node:fs";

const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8"));
const characters = read("../data/personagens.json").records || [];
const rawAbilities = read("../data/habilidades.json").records || [];
const interpretations = read("../data/interpretacoes-habilidades.json").records || [];
const balanceUpdate = read("../data/updates/major-update-2.1.4.json");
const balanceOverrides = new Map(
  ["boosts", "tweaks", "nerfs"].flatMap((group) => (balanceUpdate[group] || []).map((item) => [item.ability_id, { ...item, group }]))
);
const abilities = rawAbilities.map((ability) => {
  const override = balanceOverrides.get(ability.id);
  if (!override) return ability;
  const effectType = [...(ability.effect_type || [])];
  if (override.class) {
    const previous = String(override.previous_class || "").toLowerCase();
    const index = effectType.findIndex((value) => String(value).toLowerCase() === previous);
    if (index >= 0) effectType[index] = override.class;
    else if (!effectType.some((value) => String(value).toLowerCase() === String(override.class).toLowerCase())) effectType.push(override.class);
  }
  return {
    ...ability,
    effect_type: effectType,
    cooldown: override.cooldown != null ? String(override.cooldown) : ability.cooldown,
    balance_update: override,
    conditional_class: override.conditional_class || null,
    target_scope: override.target_scope || null
  };
});
const characterById = new Map(characters.map((item) => [item.id, item]));
const abilityById = new Map(abilities.map((item) => [item.id, item]));
const interpretationById = new Map(interpretations.map((item) => [item.ability_id, item]));
const reviewed = (abilityId) => {
  const item = interpretationById.get(abilityId);
  return item ? [...(item.effects || []), ...(item.conditions || [])].filter((effect) =>
    effect.review_status === "manually_reviewed" && effect.evidence &&
    abilityById.get(abilityId)?.description_raw?.includes(effect.evidence)) : [];
};
const norm = (value) => String(value || "").toLocaleLowerCase("pt-BR");
const enemyTargets = new Set(["enemy", "enemy_abilities", "all_enemies", "all_other_enemies", "primary_enemy", "mixed", "all_targets"]);
const allyTargets = new Set(["ally", "self_or_ally", "self_and_allies", "all_allies", "team", "marked_ally", "selected ally"]);
const enemyOnlyTargets = new Set(["enemy", "all_enemies", "all_other_enemies", "primary_enemy", "attacking_enemy", "countered_enemy", "enemy_countered", "random_enemy"]);
const hasDamage = (ability) => {
  const hasDamageClass = (ability.effect_type || []).some((value) => /physical|chakra|mental|melee|affliction/i.test(value));
  const hasDirectDamageTag = /<Damage>[\s\S]*?<Damage>/i.test(ability.description_raw || "");
  const hasReviewedDirectDamage = reviewed(ability.id).some((effect) => {
    const type = norm(effect.type);
    const directDamage = /(?:^|_)(?:damage|piercing_damage|affliction_damage|reactive_damage|damage_over_time|damage_stun|stun_and_damage)(?:_|$)/.test(type);
    const modifierOnly = /damage_(?:bonus|amplification|vulnerability|taken_increase|reduction|immunity|suppression|synergy|prevention)/.test(type);
    return directDamage && !modifierOnly && isExplicitEnemy(effect);
  });
  return hasDamageClass && (hasDirectDamageTag || hasReviewedDirectDamage);
};
const abilityClasses = (ability) => new Set((ability.effect_type || []).map((value) => norm(value)).filter((value) => !["instant", "passive", "delayed"].includes(value)));
const isEnemy = (effect) => enemyTargets.has(norm(effect.target));
const isAlly = (effect) => allyTargets.has(norm(effect.target)) || /ally|allies|aliad|team|equipe|self_and_allies/i.test(norm(effect.target));
const isExplicitEnemy = (effect) => enemyOnlyTargets.has(norm(effect.target)) ||
  (norm(effect.target) === "mixed" && /inimig|enemy|opponent/i.test(String(effect.evidence || "")));
const isExplicitAlly = (effect) => (isAlly(effect) && !/enemy|inimig/i.test(norm(effect.target))) || (norm(effect.target) === "mixed" && effect.type === "ally_healing_and_chakra_transfer_with_self_affliction_cost" && Array.isArray(effect.recipient_options) && effect.recipient_options.includes("ally") && /aliado será <Defense>curado|ally.{0,80}heal/i.test(String(effect.evidence || "")));
const hasPiercing = (ability) => /piercing|perfurante|dano perfurante/i.test([...(ability.effect_type || []), ability.description_raw].join(" "));
const isSlowClass = (ability) => (ability.effect_type || []).some((value) => /^(action|delayed)$/i.test(value)) &&
  !(ability.effect_type || []).some((value) => /instant/i.test(value));
const effectText = (effect) => [effect.type, effect.evidence, effect.trigger, ...(effect.limitations || [])].filter(Boolean).join(" ");
const hasNonAfflictionDamageEvidence = (effect, ability) => {
  const evidence = String(effect?.evidence || "");
  const taggedDamage = [...evidence.matchAll(/<Damage>([\s\S]*?)<Damage>/gi)].map((match) => match[1]);
  const damageParts = taggedDamage.length ? taggedDamage : [evidence];
  const explicitNonAffliction = damageParts.some((part) => {
    const withoutAffliction = part
      .replace(/\bdano\s+affliction\*?/gi, "")
      .replace(/\baffliction\s+damage\*?/gi, "")
      .replace(/\bdamage\s+affliction\*?/gi, "");
    return /\b(?:dano|damage)\b/i.test(withoutAffliction);
  });
  if (explicitNonAffliction) return true;
  if (/dano\s+affliction|affliction\s+damage/i.test(evidence)) return false;
  if (effect?.damage_type) return norm(effect.damage_type) !== "affliction";
  const type = norm(effect?.type);
  if (["damage", "piercing_damage"].includes(type)) return true;
  const classes = (ability?.effect_type || []).map(norm);
  return ["damage_over_time", "reactive_damage"].includes(type) &&
    !classes.some((value) => /affliction/.test(value));
};
const typeIs = (effect, pattern) => pattern.test(norm(effect.type));
const candidates = [];
const seen = new Set();
// Esses counters protegem exclusivamente outro personagem (Naruto, Sasuke, Guren, Kisame, Chouji ou Bee).
// Não podem ser selecionados para proteger Chojuro, consumidor do payoff de counter abaixo.
const chojuroFixedTargetCounterProviders = new Set([
  "sennin-naruto-s--rasengan-barrage-6",
  "hebi-sasuke-s--cursed-seal-automatic-protection-2",
  "guren-s--crystal-clone-3",
  "hoshigaki-kisame-s--samehada-guard-3",
  "shinobi-alliance-naruto-s--summoning-mayhem-3",
  "shinobi-alliance-chouji-s--human-bullet-tank-2",
  "shinobi-alliance-bee-s--sting-pierce-1"
]);
const counts = {
  damage_amplification: 0,
  protection_window: 0,
  resource_support: 0,
  immunity_support: 0,
  cleanse_support: 0,
  setup_payoff_stun: 0,
  defense_window_followup: 0,
  defense_window_followup_trigger_conflict: 0,
  counter_reflection_payoff: 0,
  enemy_skill_interference: 0,
  beneficial_effect_punishment_trigger_conflict: 0,
  enemy_cooldown_setup: 0,
  setup_payoff_mark: 0
};
const resolveConsumerEffect = (consumer, relation, supplied) => {
  const effects = reviewed(consumer.id);
  const exact = effects.find((effect) =>
    (supplied?.evidence && effect.evidence === supplied.evidence) ||
    (supplied?.type && effect.type === supplied.type &&
      (!supplied.target || effect.target === supplied.target) &&
      (!supplied.trigger || effect.trigger === supplied.trigger))
  );
  if (exact) return exact;
  const matchers = {
    damage_amplification: (effect) => /^(damage|piercing_damage|affliction_damage|reactive_damage|damage_over_time)$/.test(norm(effect.type)) && isExplicitEnemy(effect),
    setup_payoff_stun: (effect) => /conditional_damage_bonus|conditional_effect|damage_amplification/i.test(norm(effect.type)) && /stun|atordo/i.test([effect.trigger, effect.evidence, ...(effect.limitations || [])].join(" ")),
    setup_payoff_mark: (effect) => /conditional_damage_bonus|conditional_effect|damage_amplification/i.test(norm(effect.type)) && /mark|marcad/i.test([effect.trigger, effect.evidence, ...(effect.limitations || [])].join(" ")),
    enemy_skill_interference: (effect) => /reactive_damage|reactive_counter|conditional_effect_application|conditional_cost_increase|reactive_stack_application/i.test(norm(effect.type)),
    enemy_named_skill_termination_interference: (effect) => /reactive_damage|reactive_counter|conditional_effect_application|conditional_cost_increase|reactive_stack_application/i.test(norm(effect.type)),
    enemy_cooldown_setup: (effect) => /conditional_damage_bonus|conditional_effect/i.test(norm(effect.type)) && /cooldown|recarga/i.test([effect.trigger, effect.evidence, ...(effect.limitations || [])].join(" ")),
    resource_support: (effect) => /cost_increase|cost_escalation|conditional_cost_increase|resource_consumption/i.test(norm(effect.type)),
    protection_window: (effect) => /self_affliction|self_damage|self_health_cost|health_cost/i.test(norm(effect.type)),
    counter_reflection_payoff: (effect) => /counterado|countered|refletido|reflected/i.test([effect.target, effect.trigger, effect.evidence].join(" "))
  };
  return effects.find(matchers[relation] || (() => false)) || null;
};

const add = (consumer, provider, relation, consumerEffect, providerEffect, reason, caveats) => {
  if (consumer.character_variant_id === provider.character_variant_id) return;
  const key = [consumer.id, provider.id, relation].join("|");
  if (seen.has(key)) return;
  seen.add(key);
  const resolvedConsumerEffect = resolveConsumerEffect(consumer, relation, consumerEffect) || consumerEffect || {};
  candidates.push({
    id: "candidate-" + (candidates.length + 1).toString().padStart(6, "0"),
    consumer_character_variant_id: consumer.character_variant_id,
    consumer_ability_id: consumer.id,
    provider_character_variant_id: provider.character_variant_id,
    provider_ability_id: provider.id,
    relation,
    evidence_level: "candidate",
    review_status: "requires_manual_pair_review",
    consumer_evidence: consumerEffect?.evidence || resolvedConsumerEffect.evidence || null,
    consumer_effect_evidence: resolvedConsumerEffect.evidence || null,
    consumer_effect_type: resolvedConsumerEffect.type || null,
    consumer_effect_target: resolvedConsumerEffect.target || null,
    consumer_effect_trigger: resolvedConsumerEffect.trigger || null,
    consumer_effect_duration: resolvedConsumerEffect.duration || null,
    consumer_effect_amount: resolvedConsumerEffect.amount ?? null,
    consumer_effect_resource: resolvedConsumerEffect.resource || null,
    consumer_effect_scope: resolvedConsumerEffect.scope || resolvedConsumerEffect.classes || null,
    consumer_effect_limitations: resolvedConsumerEffect.limitations || [],
    consumer_ability_classes: (consumer.effect_type || []).map((value) => norm(value).replace(/[^a-z_]/g, "")).filter((value) => /^(physical|chakra|mental|affliction|melee)$/.test(value)),
    provider_evidence: providerEffect.evidence,
    provider_effect_component: providerEffect.amplification_component || null,
    provider_effect_recipient_options: providerEffect.recipient_options || null,
    provider_effect_type: providerEffect.type || null,
    provider_effect_target: providerEffect.target || null,
    provider_effect_trigger: providerEffect.trigger || null,
    provider_effect_duration: providerEffect.duration || null,
    provider_effect_amount: providerEffect.amount ?? null,
    provider_effect_multiplier: providerEffect.multiplier ?? null,
    provider_effect_resource: providerEffect.resource || null,
    provider_effect_scope: providerEffect.scope || providerEffect.classes || null,
    provider_effect_limitations: providerEffect.limitations || [],
    reason,
    caveats
  });
  counts[relation] = (counts[relation] || 0) + 1;
};

// Consumidoras reativas revisadas manualmente: só estas 12 entram no cruzamento de interferência/temporização.
const delayedSkillConsumers = [
  ["inuzuka-tsume-s--summon-kuromaru-1", "reactive_damage"],
  ["maki-s--weighted-net-scroll-3", "invisible_self_damage_reduction_and_reactive_enemy_damage_reduction"],
  ["orochimaru-s--snake-horde-2", "conditional_effect_application"],
  ["utakata-s--soap-bubble-1", "conditional_cost_increase"],
  ["true-art-deidara-s--c2-dragon-2", "reactive_damage"],
  ["sasori-of-the-red-sand-s--poison-gas-2", "reactive_damage"],
  ["sasori-of-the-red-sand-s--iron-sand-3", "reactive_damage"],
  ["deva-path-pein-s--universal-pull-3", "reactive_counter"],
  ["shinobi-alliance-kakashi-s--lightning-transmission-cable-3", "damage_reduction_reactive_piercing_retaliation_and_stacking_permanent_life_steal"],
  ["shinobi-alliance-kiba-s--three-headed-wolf-2", "reactive_damage"],
  ["edo-tensei-fuguki-s--ranged-supression-3", "reactive_stack_application"],
  ["edo-tensei-hanzo-s--poison-sickle-1", "reactive_damage"]
];
const delayedSkillConsumerIds = new Set(delayedSkillConsumers.map(([abilityId]) => abilityId));
const delayedSkillCancellationProviderIds = new Set([
  "yamanaka-ino-s--mind-body-switch-1",
  "sennin-kabuto-s--inorganic-reanimation-2",
  "sennin-kabuto-s--sage-art-mystical-palm-5"
]);
const stunPayoffConsumerIds = new Set([
  "hatake-kakashi-s--finishing-raikiri-5",
  "konan-s--sword-of-paper-1"
]);
const damageAmplificationProviderIds = new Set([
  "yuhi-kurenai--demonic-illusion-tree-binding-death-3",
  "tsuchi-kin--unnerving-bells-3",
  "shizune--poison-mist-2",
  "hatake-kakashi--summoning-ninja-dogs-2"
]);
const fullStunProviderIds = new Set([
  "yamanaka-ino--change-of-heart-2",
  "tsuchi-kin--needle-and-bell-trap-2",
  "shiore-orochimaru--giant-snake-bind-2",
  "kimimaro--dance-of-the-clematis-2",
  "tsurugi-misumi--tighten-joints-3",
  "orochimaru--constrict-and-bite-5",
  "sandaime-hokage--dead-demon-consuming-seal-2",
  "cursed-seal-sasuke--dark-void-5",
  "uchiha-itachi--tsukuyomi-3",
  "yamanaka-ino-s--mind-body-switch-1",
  "edo-tensei-kuriarare-s--wire-crucifixion-3",
  "edo-tensei-itachi-s--edo-tensei-mangekyou-sharingan-5",
  "edo-tensei-fuu-s--scale-powder-blinding-attack-3",
  "sennin-kabuto-s--sage-art-mystical-palm-5"
]);

for (const consumer of abilities) {
  if (consumer.status !== "confirmed") continue;
  const ci = interpretationById.get(consumer.id);
  if (!ci) continue;
  const ce = reviewed(consumer.id);
  const description = norm(consumer.description_raw);
  const conditionalBonus = ce.filter((e) => typeIs(e, /conditional_damage_bonus|ability_damage_amplification/));
  const targetStatusNeed = ce.filter((e) => typeIs(e, /conditional_damage_bonus|conditional_effect/) &&
    /stun|atordo|mark|marcad/i.test([e.trigger, e.evidence, ...(e.limitations || [])].join(" ")));
  const resourceSupportExcludedConsumerIds = new Set([
    // Bubble Prision aplica o aumento de custo à habilidade irmã Soap Bubble; o custo pertence ao consumidor Soap Bubble.
    "utakata-s--bubble-prision-5"
  ]);
  const costNeed = resourceSupportExcludedConsumerIds.has(consumer.id) ? [] : ce.filter((e) =>
    typeIs(e, /cost_increase|cost_escalation|conditional_cost_increase/) &&
    /self|ability/i.test(norm(e.target)));
  const damageNeed = ce.filter((e) => {
    const type = norm(e.type);
    const directDamage = /(?:^|_)(?:damage|piercing_damage|affliction_damage|reactive_damage|damage_over_time|damage_stun|stun_and_damage)(?:_|$)/.test(type);
    const modifierOnly = /damage_(?:bonus|amplification|vulnerability|taken_increase|reduction|immunity|suppression|synergy|prevention)/.test(type);
    return directDamage && !modifierOnly && isExplicitEnemy(e);
  });
  const defenseDamageNeed = ce.filter((e) =>
    typeIs(e, /^(damage|piercing_damage|affliction_damage|reactive_damage|damage_over_time)$/) && isExplicitEnemy(e));
  const selfCostNeed = ce.filter((e) => {
    const type = norm(e.type);
    const target = norm(e.target);
    const explicitSelfCost = /self_affliction_damage|self_affliction_cost|self_affliction_increase|self_health_cost|life_cost|health_cost/.test(type);
    const directSelfDamage = /self_damage/.test(type) && !/reduction|immunity|defense|healing|removal/.test(type);
    const mixedSelfCost = target === "mixed" && /(?:também|also).{0,45}(?:recebe|sofre|receberá|sofrerá|takes|receives)/i.test(e.evidence || "");
    return (/self|ally|aliad/i.test(target) || mixedSelfCost || (target === "mixed" && explicitSelfCost)) && (explicitSelfCost || directSelfDamage);
  });
  const needsStun = stunPayoffConsumerIds.has(consumer.id);
  const consumerDescriptionPlain = String(consumer.description_raw || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const namedMarkRequirements = [...consumerDescriptionPlain.matchAll(/(?:marcad[oa]s?|marked)\s+por\\s*['"]([^'"]+)['"]/gi)]
    .map((match) => norm(match[1]).replace(/['’"]/g, "").trim())
    .filter(Boolean);
  const genericMarkCondition = /\\b(?:se|quando|enquanto|if|when|while)\s+(?:(?:esse|este|the|this)\s+)?(?:inimigo|alvo|enemy|target)\\b.{0,65}\\b(?:estiver|for|is|be|becomes)?\\s*(?:marcado|marked)\\b/i.test(consumerDescriptionPlain) ||
    targetStatusNeed.some((effect) => /mark|marcad/i.test([effect.trigger, effect.evidence].join(" ")) && namedMarkRequirements.length === 0);
  const needsMark = namedMarkRequirements.length > 0 || genericMarkCondition;
  const needsDamageAmp = damageNeed.length > 0;
  const needsResource = costNeed.length > 0 || /(?:custo|custará|custam|cost).{0,50}(?:adicional|a mais|extra|increase)/i.test(description);
  const counterPayoffNeed = ce.find((effect) => {
    const conditionText = [effect.target, effect.trigger].join(" ");
    const payoffText = [effect.type, effect.trigger, effect.evidence].join(" ");
    const refersToCounteredTarget = /(?:enemy_countered|counterado|countered|refletido|reflected)/i.test(conditionText);
    const hasPayoff = /damage|dano|stun|atordo|bonus|amplif|receber|ganhar|curar|heal|cooldown/i.test(payoffText);
    const isSameSkillResolution = /^(skill_application|cooldown_increase)$/i.test(norm(effect.type)) &&
      /counter bem-sucedido|counter success/i.test(norm(effect.trigger)) &&
      /enemy_countered|countered_ability/i.test(norm(effect.target));
    return !/(counter|reflect)/i.test(norm(effect.type)) && refersToCounteredTarget && hasPayoff && !isSameSkillResolution;
  });
  const consumerCooldownText = [consumer.description_raw, ...ce.map(effectText)].join("\n"); // Não permitir que regex una cláusulas/evidências diferentes.
  const needsEnemyCooldownIncrease = /(?:dano adicional|damage bonus|additional damage).{0,100}(?:cooldowns?|tempos? de recarga|tempo de recarga).{0,55}(?:aumentad|increased)/i.test(consumerCooldownText);
  const needsEnemyCooldownFreeze = /(?:dano adicional|damage bonus|additional damage).{0,100}(?:cooldowns?|tempos? de recarga|tempo de recarga).{0,55}(?:paralisad|frozen|freeze)/i.test(consumerCooldownText);
  const consumerReactive = delayedSkillConsumerIds.has(consumer.id);
  if (!needsStun && !needsMark && !needsDamageAmp && !needsResource && !selfCostNeed.length &&
      !counterPayoffNeed && !needsEnemyCooldownIncrease && !needsEnemyCooldownFreeze && !consumerReactive) continue;

  for (const provider of abilities) {
    if (provider.status !== "confirmed" || provider.character_variant_id === consumer.character_variant_id) continue;
    for (const pe of reviewed(provider.id)) {
      if (needsStun && fullStunProviderIds.has(provider.id) && isEnemy(pe)) {
        const cevidence = consumer.description_raw;
        add(consumer, provider, "setup_payoff_stun", { evidence: cevidence }, pe,
          "A habilidade consumidora apresenta condição/benefício ligado a alvo atordoado e a provedora aplica atordoamento a inimigo.",
          ["Somente provedores de atordoamento do personagem inteiro entram; stun de habilidades Physical/Chakra/Mental não satisfaz a condição de inimigo atordoado.", "Confirmar mesmo inimigo, duração ativa e ordem de resolução.", "Finishing Raikiri também possui sequência interna com Lightning Beast Fang; este par cobre apenas o ramo de alvo já atordoado."]);
      }
      const providerMarkType = norm(pe.type);
      const providerMarkEvidence = String(pe.evidence || "");
      const providerAppliesExplicitEnemyMark =
        /\\bmarc(?:a|ando|ado|ada|ados|adas)\\b|\\bmark(?:s|ed|ing)?\\b/i.test(providerMarkEvidence) &&
        !/venom|beetle|mark_duration|mark_bonus|mark_consumption|katsu_mark/i.test(providerMarkType) &&
        !/\\b(?:alveja|alvejar|targets?|targeting)\\b/i.test(providerMarkEvidence) &&
        isExplicitEnemy(pe);
      const namedMarkProviderMatches = namedMarkRequirements.length === 0 ||
        namedMarkRequirements.some((requiredName) => requiredName === norm(provider.name).replace(/['’"]/g, "").trim());
      if (needsMark && providerAppliesExplicitEnemyMark && namedMarkProviderMatches) {
        add(consumer, provider, "setup_payoff_mark", { evidence: consumer.description_raw }, pe,
          namedMarkRequirements.length
            ? "A consumidora exige marca aplicada por habilidade nominal específica; a provedora corresponde ao nome exigido."
            : "A consumidora depende de um inimigo com marca explícita e a provedora aplica uma marca de inimigo compatível.",
          [
            namedMarkRequirements.length
              ? "A marca nominal não é intercambiável com outras marcas; validar mesma habilidade de origem, mesmo alvo e duração."
              : "Confirmar que a marca é um estado explícito no inimigo, não apenas alvo selecionado, Venom Beetle, bônus de marca ou consumo de marca.",
            "Confirmar mesmo inimigo, duração e ordem de resolução; marcas aplicadas a aliados ou a outros alvos não satisfazem o requisito."
          ]);
      }
      if (needsDamageAmp && damageAmplificationProviderIds.has(provider.id) && isEnemy(pe) && /damage_taken_increase|damage_vulnerability|damage_amplification|target_damage_amplification/.test(norm(pe.type))) {
        const scopeText = [pe.evidence, pe.trigger, ...(pe.limitations || [])].join(' ');
        const namedSkill = [...scopeText.matchAll(/<SkillName>(.*?)<SkillName>/gi)].map((match) => norm(match[1]).replace(/['’]/g, '').trim());
        const classTags = [...scopeText.matchAll(/<Classes>([^<]+)<Classes>/gi)].map((match) => match[1].trim());
        const classScopeText = classTags[classTags.length - 1] || "";
        const classScope = classScopeText
          ? classScopeText.replace(/habilidades?|skills?/gi, "").replace(/não[-\\s]?affliction/gi, "non_affliction")
            .split(/,| e | ou /i).map((value) => norm(value).trim()).filter(Boolean)
          : [];
        const explicitlyGeneric = /todas as habilidades|qualquer habilidade|all (?:of the )?abilities|all skills/i.test(scopeText);
        const namedSkillIsPrerequisite = /se usado.{0,35}após|if used.{0,35}after|one turn after|um turno após/i.test(scopeText);
        const namedMatch = !namedSkillIsPrerequisite &&
          namedSkill.some((name) => norm(consumer.name).replace(/['’]/g, '').trim() === name);
        const consumerClasses = [...abilityClasses(consumer)].map(norm);
        const nonAfflictionScope = /não[-\s]?affliction|non[-\s]?affliction/i.test(classScopeText);
        const classMatchOk = nonAfflictionScope
          ? (!consumerClasses.includes("affliction") || ["physical", "chakra", "mental"].some((value) => consumerClasses.includes(value)))
          : classScope.length > 0 && consumerClasses.some((value) => classScope.some((scope) => scope.includes(value) || value.includes(scope)));
        const matchedConsumerDamage = damageNeed.find((effect) =>
          !(nonAfflictionScope && (
            /^affliction_damage(?:_|$)/.test(norm(effect.type)) ||
            !hasNonAfflictionDamageEvidence(effect, consumer)
          ))
        );
        if (provider.id === "shizune--poison-mist-2" &&
            ["hachibi-bee-s--hachibi-tailed-beast-bomb-3","shinobi-alliance-tenten-s--bashousen-coil-of-fire-1"].includes(consumer.id)) {
          console.log("DEBUG_POISON", JSON.stringify({consumer:consumer.id,status:consumer.status,needsDamageAmp,providerType:pe.type,providerTarget:pe.target,nonAfflictionScope,classScopeText,classMatchOk,hasDamage:hasDamage(consumer),damageNeed:damageNeed.map((effect)=>({type:effect.type,target:effect.target,evidence:effect.evidence})),matched:matchedConsumerDamage?.evidence,namedMatch,explicitlyGeneric}));
        }
        if ((namedMatch || classMatchOk || explicitlyGeneric) && hasDamage(consumer) && matchedConsumerDamage) {
          const amplificationCaveats = [
            'A correspondência de classe/nome não prova identidade do alvo: confirmar se ambas atingem o mesmo inimigo.',
            'Conferir duração, gatilho e se o bônus se aplica à classe específica de dano.'
          ];
          const consumerHasAfflictionClass = (consumer.effect_type || []).some((value) => /affliction/i.test(norm(value)));
          const consumerHasNonAfflictionClass = (consumer.effect_type || []).some((value) => /physical|chakra|mental|melee/i.test(norm(value)));
          if (consumerHasAfflictionClass && consumerHasNonAfflictionClass) {
            if (provider.id === "shizune--poison-mist-2") {
              amplificationCaveats.push("A consumidora tem classes Affliction e não-Affliction; Poison Mist só amplifica a parcela não-Affliction. Não atribuir bônus ao componente Affliction sem confirmação da resolução de classes em partida.");
            } else if (provider.id === "tsuchi-kin--unnerving-bells-3") {
              amplificationCaveats.push("A consumidora também possui classe Affliction; Unnerving Bells amplifica apenas o componente Melee, não o componente Affliction.");
            } else if (provider.id === "hatake-kakashi--summoning-ninja-dogs-2") {
              amplificationCaveats.push("A consumidora também possui classe Affliction; Summoning: Ninja Dogs amplifica apenas o componente Chakra, não o componente Affliction.");
            }
          }
          if (provider.id === "yuhi-kurenai--demonic-illusion-tree-binding-death-3") {
            amplificationCaveats.push("O bônus só começa após Kurenai counterar com sucesso a primeira habilidade Physical/Chakra usada nela ou em aliado; confirmar que o inimigo consumidor é o counterado.");
          }
          if (provider.id === "tsuchi-kin--unnerving-bells-3") {
            amplificationCaveats.push("Unnerving Bells só ativa o bônus se for usada um turno após Illusion Bell Needles; a vulnerabilidade Melee resultante é permanente.");
          }
          if (provider.id === "shizune--poison-mist-2") {
            amplificationCaveats.push("O inimigo precisa usar nova habilidade ofensiva durante os 3 turnos de Poison Mist; depois disso, a vulnerabilidade não-Affliction dura apenas 1 turno.");
          }
          if (provider.id === "hatake-kakashi--summoning-ninja-dogs-2") {
            amplificationCaveats.push("O stun afeta habilidades não-Mental, mas a amplificação de dano é exclusivamente para habilidades Chakra.");
          }
          const amplificationScope = nonAfflictionScope ? ["non_affliction"] : classScope;
          const amplificationProfile = {
            "shizune--poison-mist-2": {
              component: "non_affliction_damage_vulnerability", amount: 10, duration: "1 turn",
              trigger: "Após o inimigo afetado usar uma nova habilidade ofensiva durante a janela de Poison Mist."
            },
            "tsuchi-kin--unnerving-bells-3": {
              component: "melee_non_affliction_damage_vulnerability", amount: 5, duration: "permanent",
              trigger: "Somente se Unnerving Bells for usada um turno após Illusion Bell Needles."
            },
            "hatake-kakashi--summoning-ninja-dogs-2": {
              component: "chakra_damage_amplification", amount: 5, duration: "1 turn",
              trigger: "Ativo por 1 turno após Summoning: Ninja Dogs atingir o inimigo."
            },
            "yuhi-kurenai--demonic-illusion-tree-binding-death-3": {
              component: "mental_damage_amplification", multiplier: 2, duration: "2 turns",
              trigger: "Após counter bem-sucedido da primeira habilidade Physical/Chakra usada em Kurenai ou aliado."
            }
          }[provider.id] || {};
          const providerEffectForGraph = {
            ...pe,
            scope: amplificationScope,
            amplification_component: amplificationProfile.component || null,
            amount: amplificationProfile.amount ?? pe.amount,
            multiplier: amplificationProfile.multiplier ?? null,
            duration: amplificationProfile.duration || pe.duration || null,
            trigger: amplificationProfile.trigger || pe.trigger || null,
            recipient_options: pe.recipient_options || ["enemy"]
          };
          add(consumer, provider, 'damage_amplification', { evidence: matchedConsumerDamage.evidence }, providerEffectForGraph,
            'A habilidade consumidora causa dano e corresponde ao escopo explícito de habilidade/classe amplificado pela provedora.',
            amplificationCaveats);
        }
      }
      const providerText = effectText(pe);
      const explicitDefenseLock = /não poderá.{0,70}(reduzir dano|ficar invulnerável|se tornar invulnerável)|incapaz.{0,50}(reduzir dano|invulnerável)|cannot.{0,70}(reduce damage|become invulnerable)|ignore todos os efeitos defensivos|ignorar todos os efeitos defensivos/i.test(providerText) ||
        /defense_lock|damage_reduction_suppression|invulnerability_suppression/.test(norm(pe.type));
      const consumerAlreadyHasDefenseLock = ce.some((effect) =>
        /defense_lock|damage_reduction_suppression|invulnerability_suppression/i.test(norm(effect.type)) ||
        /não poderá.{0,70}(reduzir dano|ficar invulnerável|se tornar invulnerável)|cannot.{0,70}(reduce damage|become invulnerable)/i.test(effectText(effect)));
      const consumerAlreadyDisablesDefenses = ce.some((effect) => {
        const scopeText = [effectText(effect), effect.scope, ...(effect.scope || [])].join(" ");
        return /stun|restriction|ability_suppression|mechanic_suppression/i.test(norm(effect.type)) &&
          /enemy|inimig/i.test(norm(effect.target)) &&
          /defensiv|defensiv|habilidades do alvo|todas as habilidades|all defensive|all abilities/i.test(scopeText);
      });
      const providerPunishesAllyFollowup = /conditional_target_healing|conditional_enemy_healing_on_ally_action/i.test(norm(pe.type)) &&
        /ally|aliad/i.test(providerText) && /heal|cura|curará|curará/i.test(providerText);
      const reactiveTriggerEffect = ce.find((effect) =>
        /reactive_counter|reactive_damage/.test(norm(effect.type)) &&
        /nova habilidade ofensiva|new offensive skill/i.test(norm(effect.trigger || effect.evidence)));
      const providerBlocksReactiveAction = Boolean(reactiveTriggerEffect) &&
        reviewed(provider.id).some((effect) => {
          const text = String(effect.evidence || "");
          const plainText = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
          return isExplicitEnemy(effect) &&
            /stun|atordo/i.test(norm(effect.type + " " + plainText)) &&
            /(?:será|é|ficará) atordoado|will be stunned/i.test(plainText) &&
            !/habilidades physical e chakra|habilidades defensivas|physical and chakra abilities|defensive abilities/i.test(plainText) &&
            // O atordoamento só conflita se ocorrer dentro da janela reativa; stun no turno seguinte não bloqueia o gatilho atual.
            !/(?:no|durante o) turno seguinte.{0,120}(?:atordoado|stunned)|(?:next turn|following turn).{0,120}stunned/i.test(plainText);
        });
      const defenseWindowEligible = defenseDamageNeed.length > 0 && isExplicitEnemy(pe) && explicitDefenseLock && hasDamage(consumer) &&
        !hasPiercing(consumer) && isSlowClass(consumer) && !consumerAlreadyHasDefenseLock &&
        !consumerAlreadyDisablesDefenses;
      const consumerWindowEffect = reactiveTriggerEffect
        ? { ...defenseDamageNeed[0], trigger: reactiveTriggerEffect.trigger || reactiveTriggerEffect.evidence }
        : defenseDamageNeed[0];
      if (defenseWindowEligible && providerPunishesAllyFollowup) {
        add(consumer, provider, "defense_window_followup_conflict", consumerWindowEffect, pe,
          "O follow-up ofensivo no mesmo alvo ativa uma cura condicional do inimigo; a janela de bloqueio defensivo não é uma sinergia positiva automática.",
          ["O alvo inimigo recupera vida quando o aliado usa habilidade danosa ou nova ação nele durante o efeito.",
           "A cura pode neutralizar parte ou todo o dano do follow-up; confirmar valor, ordem e duração antes de atacar.",
           "Classificado como conflito condicional, não como proibição absoluta de atacar."]);
      } else if (defenseWindowEligible && providerBlocksReactiveAction) {
        add(consumer, provider, "defense_window_followup_trigger_conflict", consumerWindowEffect, pe,
          "A provedora abre uma janela de bloqueio defensivo, mas também atordoa completamente o mesmo inimigo; isso pode impedir a nova habilidade ofensiva exigida pelo gatilho reativo da consumidora.",
          ["Conflito condicional de gatilho, não sinergia positiva: o inimigo precisa conseguir usar uma nova habilidade ofensiva durante a janela de Universal Pull.",
           "O atordoamento pode impedir a ação que acionaria o counter e o dano reativo; confirmar duração e ordem de resolução em partida.",
           "Não generalizar este conflito a consumidores de dano persistente, que não dependem de uma nova ação do inimigo."]);
      } else if (defenseWindowEligible) {
        const defenseWindowCaveats = [
          "Candidato restrito a ataques Action/Delayed não perfurantes; ataques Instant e perfurantes foram excluídos por menor dependência dessa janela.",
          "Confirmar mesmo alvo, ordem de resolução, duração restante e se a janela cobre o momento em que a habilidade consumidora resolve."
        ];
        const conditionalDefenseWindow = /se usado.{0,120}após|se esse inimigo.{0,120}usar uma nova habilidade ofensiva|if used.{0,120}after|if the enemy.{0,120}uses a new offensive skill/i.test(providerText);
        if (conditionalDefenseWindow) {
          const namedSequenceSkills = [...providerText.matchAll(/<SkillName>(.*?)<SkillName>/gi)]
            .map((match) => match[1].replace(/['"]/g, "").trim());
          defenseWindowCaveats.push(`Janela condicional: confirme o gatilho e a sequência${namedSequenceSkills.length ? " com " + namedSequenceSkills.join(", ") : ""} antes de contar com o bloqueio defensivo.`);
        }
        if (/sandaime também.{0,80}(dano affliction|atordoado)|self_damage|self_affliction/i.test(providerText)) {
          defenseWindowCaveats.push("A provedora também impõe dano Affliction/atordoamento ao próprio usuário; avaliar esse custo antes de recomendar a janela.");
        }
        add(consumer, provider, "defense_window_followup", consumerWindowEffect, pe,
          "A habilidade consumidora causa dano não perfurante e pertence à classe Action/Delayed; a provedora abre uma janela explícita em que o mesmo inimigo não pode reduzir dano ou ficar invulnerável.",
          defenseWindowCaveats);
      }

      const consumerText = ce.map(effectText).join(" ");
      const counterPayoffEffect = counterPayoffNeed;
      // Um kit pode ter counter próprio e, ainda assim, possuir payoff separado que também
      // é ativado por counters de aliados. A existência do counter próprio não invalida esse payoff.
      const consumerNeedsCountered = Boolean(counterPayoffEffect);
      const payoffConditionText = [counterPayoffEffect?.target, counterPayoffEffect?.trigger, counterPayoffEffect?.evidence].join(" ");
      const payoffNeedsCounter = /counterado|countered/i.test(payoffConditionText);
      const payoffNeedsReflection = /refletido|reflected/i.test(payoffConditionText);
      const providerType = norm(pe.type);
      const providerCanCounter = /counter/i.test(providerType) &&
        !/counter_damage|counter_duration_reduction|counter_immunity|counter_reflect_immunity|counter_reflect_suppression|counter_reflection_bypass|counter_bypass|immunity|imunidade|ignore_counter|uncounterable|unreflectable|suppression/i.test(providerType);
      const providerCanReflect = /reflect/i.test(providerType) &&
        !/counter_damage|counter_duration_reduction|counter_immunity|counter_reflect_immunity|counter_reflect_suppression|counter_reflection_bypass|reflection_bypass|reflect_immunity|unreflectable|suppression/i.test(providerType);
      const mechanicMatches = (payoffNeedsCounter && providerCanCounter) ||
        (payoffNeedsReflection && providerCanReflect);
      const namedCounterSkill = String(counterPayoffEffect?.trigger || "").match(/(?:counterado|countered|refletido|reflected) por ['"]?([^.;,]+)/i)?.[1]?.trim();
      const namedProviderMatches = !namedCounterSkill ||
        norm(provider.name).replace(/['"]/g, "").trim() === norm(namedCounterSkill).replace(/['"]/g, "").trim();
      const fixedTargetMismatch = consumer.id === "chojuro-s--hiramekarei-kenjutsu-3" && chojuroFixedTargetCounterProviders.has(provider.id);
      if (consumerNeedsCountered && mechanicMatches && namedProviderMatches && !fixedTargetMismatch &&
          (isExplicitEnemy(pe) || isExplicitAlly(pe))) {
        const counterProviderDescription = String(provider.description_raw || "");
        const counterProviderScopeText = [counterProviderDescription, providerText].join(" ");
        const counterProviderProtectsAlly = /proteg(?:e|er|endo).{0,90}(?:aliad|si mesmo|si mesma|self)|(?:aliad|ally).{0,90}(?:proteg|counterad|anulad)|usada nele mesmo ou em um aliado|used on self or an ally/i.test(counterProviderScopeText);
        const counterProviderSelectsEnemy = /(?:escolhe|seleciona|marca|prende|alveja).{0,55}inimigo|(?:choose|select|mark|trap|target).{0,55}enemy/i.test(counterProviderScopeText);
        const counterPairCaveats = [];
        if (counterProviderProtectsAlly && counterProviderSelectsEnemy) {
          counterPairCaveats.push("O provedor tem modos/escopos distintos: para a rota de proteção, Chojuro precisa ser o aliado protegido; para a rota de armadilha, o inimigo selecionado precisa ser o mesmo que usa a habilidade em Chojuro.");
        } else if (counterProviderProtectsAlly) {
          counterPairCaveats.push("Chojuro precisa ser o próprio aliado protegido/selecionado pelo provedor; counterar ataque usado em outro aliado não ativa o payoff de Chojuro.");
        } else {
          counterPairCaveats.push("O inimigo marcado/selecionado pelo provedor precisa ser o mesmo inimigo que usa a habilidade contra Chojuro; se atacar outro personagem, o payoff de Chojuro não é ativado.");
        }
        const counterProviderPhysicalOnly = /habilidade física ofensiva|habilidades físicas|physical.{0,35}(?:ou|or).{0,35}chakra|não[-\\s]?mentais|non[-\\s]?mental/i.test(counterProviderScopeText);
        if (counterProviderPhysicalOnly) {
          counterPairCaveats.push("Interseção de classe com Hiramekarei Kenjutsu: somente habilidades Physical satisfazem o par; habilidades Chakra são excluídas pelo requisito não-Chakra de Chojuro.");
        } else if (/ofensiva.{0,45}(?:dano|cause dano)|habilidade de dano ofensiva/i.test(counterProviderScopeText)) {
          counterPairCaveats.push("O gatilho do provedor exige habilidade ofensiva que cause dano e não-Chakra para coincidir com Chojuro; habilidades não-danosas ou Chakra não ativam este par.");
        } else {
          counterPairCaveats.push("A habilidade inimiga precisa respeitar o gatilho literal do provedor e também ser não-Chakra, conforme a janela de Chojuro.");
        }
        counterPairCaveats.push("Os dois counters podem disputar a mesma ação. Não presumir que ambos serão registrados nem que o payoff acumulará; confirmar a ordem de resolução em partida.");
        add(consumer, provider, "counter_reflection_payoff", { evidence: consumer.description_raw, type: counterPayoffEffect?.type, target: counterPayoffEffect?.target, trigger: counterPayoffEffect?.trigger }, pe,
          "O inimigo counterado pelo provedor pode ser o mesmo que teve uma habilidade não-Chakra usada em Chojuro; o payoff de Chojuro aumenta permanentemente o dano recebido desse inimigo pelas habilidades de Chojuro.",
          counterPairCaveats);
      }

      const consumerSelfStatus = ce.filter((e) => {
        const statusText = [e.type, e.evidence, e.scope].join(" ");
        const isNegativeStatus = /stun|atordo|affliction|aflição|debuff|harmful_effect|negative_effect/i.test(statusText);
        const isAlreadyProtected = /immunity|imune|imune|ignorar|ignore|invulner|damage_reduction|protection|proteção|defense|defesa|removal|remov|cleanse/i.test(norm(e.type));
        const isDamageOrCost = /damage|dano|cost|custo|life|vida|health/i.test(statusText);
        return /self|ally|aliad/i.test(norm(e.target)) && isNegativeStatus && !isAlreadyProtected && !isDamageOrCost;
      });
      const consumerSelfDamageRisk = ce.filter((e) => {
        const type = norm(e.type);
        const explicitSelfCost = /self_affliction_damage|self_affliction_cost|self_affliction_increase|self_health_cost|life_cost|health_cost/.test(type);
        const directSelfDamage = /self_damage/.test(type) && !/reduction|immunity|defense|healing|removal/.test(type);
        const target = norm(e.target);
        const mixedSelfCost = target === "mixed" && /(?:também|also).{0,45}(?:recebe|sofre|receberá|sofrerá|takes|receives)/i.test(e.evidence || "");
        return /self|ally|aliad/i.test(target) || mixedSelfCost || (target === "mixed" && explicitSelfCost) ? (explicitSelfCost || directSelfDamage) : false;
      });

      const providerCleanse = /(remov|cleanse)/i.test(norm(pe.type)) &&
        !/chakra_removal|stack_removal|cooldown_removal/i.test(norm(pe.type)) &&
        /remov|remove|limpa|cleanse/i.test(providerText) && isExplicitAlly(pe);
      const riskStatusText = consumerSelfStatus.map(effectText).join(" ");
      const cleansesAffliction = /affliction|aflição/i.test(riskStatusText) && /affliction|aflição/i.test(providerText);
      const cleansesStun = /stun|atordo/i.test(riskStatusText) && /stun|atordo/i.test(providerText);
      const cleansesAllHarmful = /todos os efeitos nocivos|all harmful effects|all negative effects/i.test(providerText);
      if (consumerSelfStatus.length && providerCleanse &&
          (cleansesAffliction || cleansesStun || cleansesAllHarmful)) {
        add(consumer, provider, "cleanse_support", consumerSelfStatus[0], pe,
          "A consumidora possui um efeito negativo não-danoso explicitamente aplicado a si/aliado e a provedora remove o mesmo tipo de efeito.",
          ["A compatibilidade é específica: remoção de Affliction não limpa stun, marcas ou dano já recebido.",
           "Confirmar que o efeito está no destinatário selecionável e permanece ativo quando a limpeza resolve."]);
      }

      const riskKinds = consumerSelfStatus.map(effectText).join(" ");
      const damageRiskKinds = consumerSelfDamageRisk.map(effectText).join(" ");
      const needsAfflictionDamageImmunity = /affliction|aflição/i.test(damageRiskKinds);
      const needsStunImmunity = /stun|atordo/i.test(riskKinds);
      const needsStatusAfflictionImmunity = /affliction|aflição/i.test(riskKinds);
      const providerImmunityType = norm(pe.type);
      const compatibleImmunity = (needsAfflictionDamageImmunity &&
          /affliction_immunity|damage_immunity/.test(providerImmunityType) &&
          /affliction|aflição/i.test(providerText)) ||
        (needsStunImmunity && /stun_immunity|harmful_effect_immunity|effect_immunity/.test(providerImmunityType)) ||
        (needsStatusAfflictionImmunity && /affliction_immunity|harmful_effect_immunity|effect_immunity/.test(providerImmunityType));
      const immunityClause = String(pe.evidence || "").split(/[.;]/)
        .find((clause) => /imun|immune|ignorar dano|ignore damage/i.test(clause)) || String(pe.evidence || "");
      const immunityRecipientExplicit = /self_and_allies|self and allies|self_or_ally|selected_ally|ally_or_team|all_allies|team/i.test(norm(pe.target)) ||
        /aliad|ally|equipe|team/i.test(immunityClause);
      if ((consumerSelfStatus.length || consumerSelfDamageRisk.length) && compatibleImmunity &&
          isExplicitAlly(pe) && immunityRecipientExplicit) {
        const risk = consumerSelfStatus[0] || consumerSelfDamageRisk[0];
        const parseTurnCount = (value) => {
          const match = String(value || "").match(/(?:por|for)?\s*(\d+)\s*turnos?/i);
          return match ? Number(match[1]) : null;
        };
        const consumerRiskDuration = parseTurnCount(consumerSelfDamageRisk[0]?.duration) ??
          parseTurnCount(consumerSelfStatus[0]?.duration) ??
          parseTurnCount(consumer.description_raw);
        const providerImmunityDuration = parseTurnCount(pe.duration) ??
          parseTurnCount((pe.limitations || []).join(" ")) ??
          parseTurnCount(pe.evidence);
        const immunityCaveats = [
          "Imunidade a efeitos nocivos não equivale a imunidade a dano; dano Affliction exige imunidade explícita a dano Affliction.",
          "Quando o risco é custo próprio da habilidade consumidora, a imunidade precisa proteger o usuário que paga o custo, não apenas o inimigo afetado ou o aliado beneficiário.",
          "A imunidade precisa corresponder ao tipo de risco e estar ativa no momento em que ele ocorreria."
        ];
        if (consumer.id === "karin-s--chakra-transfer-3") {
          immunityCaveats.push("Em Chakra Transfer, Karin recebe os 5 de dano Affliction; o aliado que a morde recebe a cura. Para cobrir o custo, Kankuro (S) ou Dodai precisa conceder imunidade à própria Karin.");
        }
        if (norm(risk.target) === "mixed") {
          immunityCaveats.push("O efeito também atinge um inimigo; para neutralizar o custo próprio, o aliado protegido precisa ser o usuário da habilidade consumidora, não o inimigo alvo.");
        }
        if (consumer.id === "akimichi-chouji--akimichi-pills-3") {
          immunityCaveats.push("Akimichi Pills aumenta em 5 o dano Affliction de cada uso adicional e pode ser usada até três vezes; a imunidade precisa permanecer ativa em cada ativação que se pretende proteger.");
        }
        if (provider.id === "kankuro-s--sanshouo-shield-3") {
          immunityCaveats.push("Sanshouo Shield termina se Kankuro morrer, mesmo antes de completar os 3 turnos; a proteção não deve ser presumida após esse encerramento.");
        }
        immunityCaveats.push("Imunidade previne o dano Affliction enquanto estiver ativa; não recupera vida já perdida por um custo anterior.");
        if (consumerRiskDuration && providerImmunityDuration && providerImmunityDuration < consumerRiskDuration) {
          immunityCaveats.push(`A imunidade cobre ${providerImmunityDuration} turnos, mas o risco próprio descrito pode durar ${consumerRiskDuration} turnos; proteção parcial.`);
        }
        add(consumer, provider, "immunity_support", risk, pe,
          "A consumidora documenta risco específico e a provedora concede imunidade compatível ao aliado.",
          immunityCaveats);
      }

      const providerCooldownText = [pe.type, pe.evidence, pe.trigger, ...(pe.limitations || [])].join(" ");
      const providerCooldownTarget = ["enemy", "all_enemies", "enemy skills", "enemy_active_cooldowns", "new_enemy_skills", "countered_ability"].includes(norm(pe.target)) ||
        (norm(pe.target) === "mixed" && /inimig|enemy|opponent/i.test(providerCooldownText));
      const providerMixedEnemyCooldown = norm(pe.target) === "mixed" &&
        /(?:(?:inimig|enemy).{0,110}(?:habilidade|skill).{0,110}(?:cooldown|tempo de recarga).{0,45}(?:aumentad|increased)|(?:habilidade|skill).{0,110}(?:inimig|enemy).{0,110}(?:cooldown|tempo de recarga).{0,45}(?:aumentad|increased))/i.test(providerCooldownText);
      const providerIncreasesEnemyCooldown = (/cooldown_increase|cooldown.{0,35}(increase|aument|adicional|extra)|recarga.{0,35}aument/i.test(providerCooldownText) &&
        norm(pe.target) !== "mixed") || providerMixedEnemyCooldown;
      const providerFreezesEnemyCooldown = /cooldown_suppression|cooldown_freeze/i.test(providerCooldownText);
      const cooldownMechanicMatches =
        (needsEnemyCooldownIncrease && providerIncreasesEnemyCooldown) ||
        (needsEnemyCooldownFreeze && providerFreezesEnemyCooldown);
      if ((needsEnemyCooldownIncrease || needsEnemyCooldownFreeze) && cooldownMechanicMatches && providerCooldownTarget) {
        const enemyCooldownCaveats = [
          "Confirmar que provedor e consumidora atingem o mesmo inimigo.",
          "Cooldown aumentado e cooldown paralisado são operações diferentes; só a condição explicitamente exigida pela consumidora foi pareada.",
          "Validar duração, janela, condição de ativação e se o aumento afeta a habilidade usada ou o cooldown ativo do alvo.",
          "Efeitos condicionais ou aplicados a novas habilidades podem expirar/ser consumidos antes da resolução da consumidora."
        ];
        if (["kidoumaru--summoning-kyodaigumo-2", "kisame-body-double-s--explosive-water-shock-wave-3"].includes(provider.id)) {
          enemyCooldownCaveats.push("O aumento só é aplicado quando o inimigo usa uma nova habilidade depois da ativação do provedor; a consumidora precisa atingir o alvo após esse evento e dentro da janela.");
        }
        if (provider.id === "karatachi-yagura--bloodshed-2") {
          enemyCooldownCaveats.push("Bloodshed só aumenta cooldown se o inimigo não usar uma nova habilidade durante a condição; se ele agir, ocorre o ramo alternativo de cura permanente e não o aumento de cooldown.");
        }
        if (provider.id === "edo-tensei-kinkaku-s--bashosen-coil-of-fire-2") {
          enemyCooldownCaveats.push("Bashosen: Coil of Fire termina no inimigo quando ele usa uma nova habilidade; confirmar se o cooldown aumentado permanece aplicado antes do término e se ainda está ativo quando Ameyuri ataca.");
        }
        if (provider.id === "edo-tensei-itachi-s--izanami-7") {
          enemyCooldownCaveats.push("Izanami aumenta somente o cooldown atual da habilidade que foi counterada com sucesso; não significa aumento global de todos os cooldowns do inimigo.");
        }
        if (provider.id === "sennin-kabuto-s--sage-art-white-rage-3") {
          enemyCooldownCaveats.push("White Rage aumenta cooldown em 1; a paralisia do personagem é um efeito separado e não deve ser interpretada como cooldown paralisado.");
        }
        add(consumer, provider, "enemy_cooldown_setup", { evidence: consumer.description_raw }, pe,
          "A consumidora explicita bônus condicionado ao cooldown aumentado/paralisado do inimigo, e a provedora aplica a mesma operação a inimigo.",
          enemyCooldownCaveats);
      }

      const providerTypeForInterference = norm(pe.type);
      const providerSkillSuppression = delayedSkillCancellationProviderIds.has(provider.id) &&
        /delayed_skill_termination|delayed_skill_cancellation|skill_cancellation/i.test(providerTypeForInterference) &&
        /habilidade|habilidades|skill|skills/i.test(providerText) &&
        /anulad|remov|cancel|termin/i.test(providerText);
      if (consumerReactive && providerSkillSuppression && isExplicitEnemy(pe)) {
        add(consumer, provider, "enemy_skill_interference", { evidence: consumer.description_raw }, pe,
          "A consumidora reage ao uso de nova habilidade ofensiva pelo inimigo; a provedora pode cancelar, terminar, remover ou substituir uma habilidade inimiga antes de sua resolução.",
          ["Classificado como interação potencial de conflito/contrajogo, não como sinergia positiva automática.",
           "A supressão pode impedir o gatilho da consumidora; validar a ordem de resolução e o efeito exato.",
           "Os provedores Delayed identificados só interferem em habilidades atrasadas; não extrapolar para Action ou Instant."]);
      }
      const providerNamedTerminationText = norm([pe.evidence, pe.trigger, pe.scope, ...(pe.limitations || [])].join(" "));
      const providerNamedSkillTermination = /effect_termination/.test(providerTypeForInterference) &&
        /marked.?enemies|enemy/.test(norm(pe.target)) &&
        /action.{0,30}control|control.{0,30}action/i.test(providerNamedTerminationText) &&
        /wild lion mane/i.test(providerNamedTerminationText);
      if (consumerReactive && providerNamedSkillTermination) {
        add(consumer, provider, "enemy_named_skill_termination_interference", { evidence: consumer.description_raw }, pe,
          "A consumidora reage ao uso de nova habilidade ofensiva; a provedora pode encerrar habilidades Action/Control do mesmo inimigo quando ele está marcado por Wild Lion Mane.",
          ["Interação potencial de conflito/contrajogo, não sinergia positiva automática.",
           "Só afeta habilidades Action e Control em alvos marcados por Wild Lion Mane; não extrapolar para Instant ou Delayed.",
           "Validar a ordem de resolução: o gatilho reativo pode ocorrer antes ou depois da terminação da habilidade."]);
      }
      const providerResourceText = String(pe.evidence || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const providerSelfAbilityCostOnly = /(?:essa|esta) habilidade (?:irá|vai)\s+custar|this ability will cost/i.test(providerResourceText) &&
        !/(?:habilidades|skills) (?:dele|deles|do aliado|dos aliados|of the ally|of allies)/i.test(providerResourceText);
      if (needsResource && typeIs(pe, /chakra_gain|resource_gain|cost_reduction|cost_decrease/) && isAlly(pe) && !providerSelfAbilityCostOnly) {
        const resourceSupportCaveats = [
          "Não considerar roubo/remoção de chakra inimigo como geração para aliado.",
          "Conferir tipo de chakra, destinatário, quantidade, duração e custo da provedora."
        ];
        // Preservar gatilhos e limitações literais: geração de chakra pode ser tardia ou depender de sacrifício/defesa destruída.
        if (pe.trigger) resourceSupportCaveats.push(`O suporte só fica disponível quando esta condição ocorrer: ${pe.trigger}.`);
        if (pe.limitations?.length) resourceSupportCaveats.push(...pe.limitations);
        if (provider.id === "uchiha-obito--obito-sharingan-3") {
          resourceSupportCaveats.push("Obito só reduz o custo das habilidades ofensivas do aliado por 1 turno após esse aliado usar nova habilidade durante a janela de Sharingan; não reduz habilidades defensivas.");
          resourceSupportCaveats.push("A habilidade termina se Obito morrer e não pode ser ativada duas vezes seguidas no mesmo aliado.");
        }
        if (provider.id === "chiyo-s--one-s-own-life-reincarnation-5") {
          resourceSupportCaveats.push("O aliado escolhido recebe 1 chakra aleatório pelo resto do jogo somente depois de Chiyo transferir sua vida restante e morrer; pode ser usado em aliado morto.");
        }
        if (provider.id === "yahiko-s--final-command-3") {
          resourceSupportCaveats.push("Yahiko precisa ter 25 de vida ou menos e morre ao executar o comando; o aliado escolhido ganha 1 chakra aleatório por turno durante 2 turnos.");
        }
        if (provider.id === "zetsu-s--spore-technique-1") {
          resourceSupportCaveats.push("O chakra só é concedido quando a defesa destrutível aplicada ao aliado é destruída; não é geração imediata.");
        }
        if (provider.id === "shinobi-alliance-kiba-s--man-animal-tatics-3") {
          resourceSupportCaveats.push("Kiba e um aliado recebem redução de custo somente depois que uma nova habilidade ofensiva inimiga é usada em um deles; o personagem consumidor precisa ser Kiba ou o aliado escolhido.");
        }
        const providerSuppliesChakra = typeIs(pe, /chakra_gain|resource_gain/);
        const providerReducesAllyCost = typeIs(pe, /cost_reduction|cost_decrease/);
        const resourceReason = providerSuppliesChakra
          ? "A habilidade consumidora apresenta custo adicional de chakra; a provedora concede chakra aleatório a um aliado."
          : providerReducesAllyCost
            ? "A habilidade consumidora apresenta custo adicional de chakra; a provedora reduz condicionalmente o custo de habilidades do aliado."
            : "A habilidade consumidora apresenta uma condição de custo de chakra compatível com o efeito de recurso revisado da provedora.";
        add(consumer, provider, "resource_support", { evidence: costNeed[0]?.evidence || consumer.description_raw }, pe,
          resourceReason,
          resourceSupportCaveats);
      }
      if (selfCostNeed.length && isExplicitAlly(pe) && typeIs(pe, /healing|ally_heal|conditional_heal/)) {
        const protectionWindowCaveats = [
          "Cura não impede o custo: precisa resolver depois dele e atingir o mesmo personagem.",
          "A cura pode compensar apenas parte do custo; comparar quantidade, repetição e duração.",
          "Confirmar se o destinatário ainda pode receber cura e se a ordem de resolução permite recuperar a vida perdida."
        ];
        if (pe.trigger) protectionWindowCaveats.push(`A cura é condicional: só ocorre quando ${pe.trigger}; não conte com recuperação imediata antes desse gatilho.`);
        if (pe.limitations?.length) protectionWindowCaveats.push(...pe.limitations);
        if (norm(pe.target) === "mixed" && Array.isArray(pe.recipient_options) && pe.recipient_options.some((recipient) => /ally|aliad/i.test(norm(recipient)))) {
          protectionWindowCaveats.push("O efeito tem destinatários mistos; usar o modo aliado e selecionar o personagem que sofreu o custo, não o modo inimigo.");
        }
        if (provider.id === "karin-s--chakra-transfer-3") {
          protectionWindowCaveats.push("Chakra Transfer cura o aliado escolhido em 35, mas Karin paga 5 de dano Affliction; o destinatário da cura precisa ser o personagem que sofreu o custo da habilidade consumidora.");
        }
        add(consumer, provider, "protection_window", { evidence: selfCostNeed[0].evidence }, pe,
          "A consumidora sofre dano/perda de vida própria e a provedora pode curar o mesmo aliado, recuperando parte do custo após sua aplicação.",
          protectionWindowCaveats);
      }
    }
  }
}

// Regras de par revisadas manualmente: remoção/lockout muda se o follow-up pode resolver.
const addReviewedPair = (consumerId, providerId, consumerEffectType, providerEffectType, relation, reason, caveats) => {
  const consumer = abilityById.get(consumerId);
  const provider = abilityById.get(providerId);
  const consumerEffect = reviewed(consumerId).find((effect) => effect.type === consumerEffectType);
  const providerEffect = reviewed(providerId).find((effect) => effect.type === providerEffectType);
  if (consumer && provider && consumerEffect && providerEffect) {
    add(consumer, provider, relation, consumerEffect, providerEffect, reason, caveats);
  }
};
// Conflito específico: supressão de buffs pode impedir o gatilho de punição de Konohamaru (S).
addReviewedPair(
  "sarutobi-konohamaru-s--shuriken-shadow-clone-barrage-3",
  "young-konan-s--winding-paper-shuriken-1",
  "area_damage_over_time_and_enemy_beneficial_effect_punishment",
  "damage_beneficial_effect_suppression",
  "beneficial_effect_punishment_trigger_conflict",
  "A consumidora pune o inimigo quando ele recebe uma nova habilidade benéfica de um membro da própria equipe; a provedora faz o alvo ignorar efeitos benéficos por 1 turno, podendo impedir novas aplicações que acionariam o dano de punição.",
  [
    "Conflito de composição, não sinergia positiva: exige que Konohamaru e Young Konan estejam no mesmo time e atinjam o mesmo inimigo.",
    "A supressão de Young Konan dura 1 turno, enquanto a punição de Konohamaru dura 2 turnos; o conflito só existe na sobreposição dessas janelas.",
    "Ignorar efeitos benéficos não remove efeitos já aplicados; o conflito afeta novas aplicações durante a janela.",
    "Validar a ordem de resolução e se a habilidade benéfica é considerada aplicada antes da supressão."
  ]
);
addReviewedPair(
  "sarutobi-konohamaru-s--shuriken-shadow-clone-barrage-3",
  "yamashiro-aoba-s--chakra-imbued-kunai-3",
  "area_damage_over_time_and_enemy_beneficial_effect_punishment",
  "invisible_conditional_beneficial_effect_immunity_and_damage_amplification",
  "beneficial_effect_punishment_trigger_conflict",
  "A consumidora pune novas aplicações de habilidades benéficas ao inimigo; a provedora pode fazer o mesmo alvo ignorar efeitos benéficos por 1 turno após um gatilho defensivo específico, reduzindo os gatilhos subsequentes da punição.",
  [
    "Conflito condicional, não sinergia positiva: exige que Konohamaru e Aoba estejam no mesmo time e atinjam o mesmo inimigo.",
    "A supressão de Aoba só começa depois que uma nova habilidade de counter, reflexão ou invulnerabilidade é usada no alvo; ela não bloqueia necessariamente esse primeiro evento.",
    "A supressão dura 1 turno e só pode impedir aplicações benéficas posteriores dentro da janela de punição de 2 turnos de Konohamaru.",
    "Ignorar efeitos benéficos não remove efeitos já aplicados; validar ordem de resolução e sobreposição das janelas."
  ]
);
const highSpeedTaijutsu = "rock-lee--high-speed-taijutsu-1";
const toadOilFlameBullet = "jiraiya--toad-oil-flame-bullet-5";
const gaiNunchakuStyle = "maito-gai-s--gai-nunchaku-style-1";
const universalPull = "deva-path-pein-s--universal-pull-3";
const kushinaChains = "uzumaki-kushina--adamantine-sealing-chains-3";
const dustImplode = "tsuchikage-s--dust-implode-5";

for (const consumerId of [highSpeedTaijutsu, toadOilFlameBullet, gaiNunchakuStyle, universalPull]) {
  const consumerEffectType = consumerId === gaiNunchakuStyle ? "reactive_damage" :
    consumerId === universalPull ? "reactive_counter" : "damage_over_time";
  addReviewedPair(consumerId, kushinaChains, consumerEffectType, "invulnerability",
    "enemy_followup_lockout_conflict",
    "Kushina remove as habilidades defensivas, mas depois torna o alvo invulnerável a quaisquer outras habilidades por 2 turnos; um follow-up no mesmo alvo pode não resolver.",
    ["Conflito condicional à ordem: habilidades aplicadas antes do lockout podem continuar seus efeitos; novas habilidades usadas durante a invulnerabilidade não devem ser presumidas como válidas.",
     "A invulnerabilidade dura 2 turnos; fora dessa janela, a remoção defensiva pode ter valor próprio.",
     "Não tratar a remoção inicial de defesas como janela ofensiva sem considerar a invulnerabilidade subsequente."]);
}
for (const consumerId of [highSpeedTaijutsu, toadOilFlameBullet]) {
  addReviewedPair(consumerId, dustImplode, "damage_over_time", "effect_removal",
    "enemy_ability_removal_followup",
    "Dust Implode remove habilidades aliadas aplicadas ao inimigo marcado por Detachment of Primitive World; um ataque posterior pode se beneficiar se entre elas houver uma defesa ou proteção ativa.",
    ["Exige que o mesmo alvo esteja afetado por Detachment of Primitive World quando Dust Implode resolve.",
     "O efeito remove habilidades aliadas aplicadas ao alvo; não remove as habilidades próprias do inimigo nem impede que ele use novas habilidades.",
     "O benefício ofensivo só existe se houver uma defesa/proteção aliada removível ativa no alvo; confirmar o efeito removido.",
     "Toad Oil Flame Bullet atinge todos os inimigos; o benefício específico é apenas no alvo marcado."]);
}
// Efeitos globais de Hanzo também atingem aliados: registrar conflitos com curas e defesa destrutível do próprio time.
const contaminatedBattlefieldId = "edo-tensei-hanzo-s--passive-contaminated-battlefield-5";
const contaminatedBattlefield = abilityById.get(contaminatedBattlefieldId);
const contaminatedEffects = reviewed(contaminatedBattlefieldId);
const globalHealingSuppression = contaminatedEffects.find((effect) => effect.type === "healing_suppression");
const globalDefenseSuppression = contaminatedEffects.find((effect) => effect.type === "destructible_defense_suppression");
const selfHealingExceptions = new Set([
  "sakon--parasite-demon-technique-2",
  "drunken-lee--unpredictable-assault-1",
  "hachibi-bee-s--lariat-2",
  "hachibi-bee-s--hachibi-tailed-beast-bomb-3",
  "karatachi-yagura--isobu-tailed-beast-bomb-1",
  "kakuzu-s--heart-steal-3",
  "white-snake-kabuto-s--snake-coil-1",
  "nii-yugito-s--nibi-transformation-1"
]);
const excludedHealingUtilityIds = new Set([
  "shinobi-alliance-shino-s--insect-coffin-2",
  "yakushi-kabuto-s--dead-soul-jutsu-2"
]);
const reviewedEffectsFor = (abilityId) => {
  const record = interpretationById.get(abilityId);
  return [...(record?.effects || []), ...(record?.conditions || [])]
    .filter((effect) => effect.review_status === "manually_reviewed");
};
for (const ability of abilities) {
  if (!contaminatedBattlefield || ability.character_variant_id === contaminatedBattlefield.character_variant_id) continue;
  const effects = reviewedEffectsFor(ability.id);
  const healingEffect = effects.find((effect) => {
    const type = norm(effect.type || "");
    const evidence = norm(effect.evidence || "");
    const target = norm(effect.target || "");
    if (/healing_suppression|healing_immunity|health_swap|health_set|health_snapshot/.test(type)) return false;
    if (excludedHealingUtilityIds.has(ability.id)) return false;
    if (!/healing|heal|regenerat|health_restore|life_heal|cura|curar|recuperar|restaurar/.test(type + " " + evidence)) return false;
    const teamRecipient = /self|ally|team|mixed|marked_ally/.test(target);
    return teamRecipient || selfHealingExceptions.has(ability.id);
  });
  if (healingEffect && globalHealingSuppression) {
    add(ability, contaminatedBattlefield, "global_healing_suppression_conflict", healingEffect, globalHealingSuppression,
      "Contaminated Battlefield ignora efeitos de cura de todos os personagens; se Hanzo estiver no mesmo time, o componente de cura desta habilidade fica indisponível.",
      ["Conflito de composição de equipe: o campo global também afeta os aliados de Hanzo enquanto ele estiver vivo.",
       "Somente o componente de cura é suprimido; dano, remoção de efeitos e outros componentes podem continuar resolvendo.",
       "Curas condicionais só são afetadas quando o gatilho de cura ocorre durante a presença do campo."]);
  }
  const defenseGainEffect = effects.find((effect) => {
    const type = norm(effect.type || "");
    const evidence = norm(effect.evidence || "");
    const target = norm(effect.target || "");
    if (!/destructible_defense/.test(type) || /destruction|suppression|removal/.test(type)) return false;
    const teamRecipient = /self|ally|team|mixed|marked_ally/.test(target);
    const characterTokens = norm(ability.character_variant_id || "").split(/[-_\s]+/).filter((token) => token.length >= 4);
    const evidenceMentionsUser = characterTokens.some((token) => evidence.includes(token));
    const evidenceShowsGain = /ganha|ganham|ganhando|recebe|recebem|concede|concedendo|conceder|gains|gain|grants|grant/.test(evidence);
    return teamRecipient || (evidenceMentionsUser && evidenceShowsGain);
  });
  if (defenseGainEffect && globalDefenseSuppression) {
    add(ability, contaminatedBattlefield, "global_destructible_defense_suppression_conflict", defenseGainEffect, globalDefenseSuppression,
      "Contaminated Battlefield suprime defesa destrutível de todos os personagens; se Hanzo estiver no mesmo time, o ganho de defesa desta habilidade não pode ser considerado disponível.",
      ["Conflito de composição de equipe: a supressão global também atinge os aliados de Hanzo enquanto ele estiver vivo.",
       "Somente o componente de ganho de defesa destrutível é suprimido; dano, controle e outros efeitos podem continuar resolvendo.",
       "Habilidades que destroem defesa inimiga não são classificadas como conflito de ganho de defesa."]);
  }
}

// White Rage atrasa habilidades ofensivas inimigas; cruzar separadamente com gatilhos reativos, sem chamar atraso de cancelamento.
const whiteRageId = "sennin-kabuto-s--sage-art-white-rage-3";
const whiteRage = abilityById.get(whiteRageId);
const whiteRageEffect = reviewed(whiteRageId).find((effect) =>
  effect.type === "global_cooldown_increase_paralysis_delayed_skill_and_replacement");
for (const [consumerId, effectType] of delayedSkillConsumers) {
  const consumer = abilityById.get(consumerId);
  const consumerEffect = reviewed(consumerId).find((effect) => effect.type === effectType);
  if (consumer && whiteRage && consumerEffect && whiteRageEffect) {
    add(consumer, whiteRage, "enemy_skill_delay_timing_interaction", consumerEffect, whiteRageEffect,
      "A consumidora reage ao uso de uma nova habilidade ofensiva; White Rage paralisa os inimigos e atrasa por 1 turno habilidades ofensivas usadas durante sua janela, podendo deslocar o gatilho ou a resolução.",
      ["Atraso não é cancelamento: a habilidade inimiga ainda pode resolver após 1 turno.",
       "Validar se o gatilho da consumidora é registrado no uso da habilidade ou apenas na resolução.",
       "A paralisia de 1 turno de White Rage pode impedir o inimigo de iniciar a habilidade durante a janela."]);
  }
}
// Mind Puppet Switch substitui o kit do atacante counterado; modelar a janela reativa sem presumir cancelamento.
const mindPuppetSwitchId = "yamanaka-fu-s--mind-puppet-switch-3";
const mindPuppetSwitch = abilityById.get(mindPuppetSwitchId);
const mindPuppetSwitchEffect = reviewed(mindPuppetSwitchId).find((effect) =>
  effect.type === "ability_replacement" && effect.target === "attacking_enemy");
for (const [consumerId, effectType] of delayedSkillConsumers) {
  const consumer = abilityById.get(consumerId);
  const consumerEffect = reviewed(consumerId).find((effect) => effect.type === effectType);
  if (consumer && mindPuppetSwitch && consumerEffect && mindPuppetSwitchEffect) {
    add(consumer, mindPuppetSwitch, "enemy_ability_replacement_timing_interaction", consumerEffect, mindPuppetSwitchEffect,
      "A consumidora reage ao uso de nova habilidade ofensiva; Mind Puppet Switch countera a primeira habilidade Física/Chakra contra Fu ou aliado e substitui todas as habilidades do atacante por 2 turnos, alterando a sequência reativa.",
      ["A substituição só ocorre após o counter da primeira habilidade ofensiva Física ou de Chakra usada contra Fu/aliado dentro da janela de 1 turno.",
       "A substituição das habilidades do atacante permanece por 2 turnos.",
       "Validar se o gatilho reativo registra o uso da habilidade counterada ou a resolução da habilidade substituta.",
       "A habilidade substituta pode não atender aos requisitos de classe de consumidores específicos, como Physical-only; não tratar como cancelamento genérico."]);
  }
}

const previousGraph = read("../data/relacoes-sinergias-candidatas.json");
const expectedPoisonPairs = (previousGraph.candidates || []).filter((item) =>
  item.relation === "damage_amplification" && item.provider_ability_id === "shizune--poison-mist-2");
const generatedPoisonIds = new Set(candidates.filter((item) =>
  item.relation === "damage_amplification" && item.provider_ability_id === "shizune--poison-mist-2")
  .map((item) => item.consumer_ability_id));
console.log("POISON_DIFF", JSON.stringify(expectedPoisonPairs
  .filter((item) => !generatedPoisonIds.has(item.consumer_ability_id))
  .map((item) => ({id:item.consumer_ability_id,evidence:item.consumer_effect_evidence}))));
const byConsumer = {};
for (const item of candidates) {
  byConsumer[item.consumer_character_variant_id] = (byConsumer[item.consumer_character_variant_id] || 0) + 1;
}
const output = {
  version: 1,
  methodology: {
    scope: "Catálogo completo; pares entre variantes distintas; somente efeitos/condições revisados manualmente com evidência literal.",
    status: "Candidatos heurísticos rastreáveis; não são sinergias confirmadas nem recomendações automáticas.",
    balance_version: balanceUpdate.version,
    balance_source: balanceUpdate.source,
    reviewed_interaction_families: ["defense window", "defense follow-up conflict", "effect removal/cleanse", "counter/reflection", "immunity", "cooldown", "skill termination/cancellation/replacement/suppression", "global healing suppression conflict", "global destructible defense suppression conflict", "beneficial-effect punishment trigger conflict"],
    exclusions: ["Roubo/remoção de chakra inimigo não é geração de recurso para aliado.", "Efeitos self não são tratados como suporte a outro personagem.", "Escopos mixed só entram quando a evidência literal identifica o inimigo/aliado.", "Ataques Instant e perfurantes não entram na família de janela de disrupção defensiva; o benefício é restrito a ataques Action/Delayed não perfurantes.", "Um counter próprio não invalida payoff separado explicitamente condicionado a inimigo counterado/refletido; o provedor externo ainda precisa corresponder à mecânica exata exigida.", "Bloqueio de redução de dano/invulnerabilidade não é classificado como supressão/cancelamento de habilidades.", "Provedores que curam o alvo quando um aliado faz follow-up ofensivo são conflitos condicionais, não sinergias positivas de janela defensiva.", "Supressões globais que também atingem aliados geram conflitos apenas com componentes explícitos de cura/ganho de defesa do time; remoção ou destruição de defesa inimiga não é tratada como ganho aliado.", "Supressão de efeitos benéficos só conflita com gatilhos que dependem literalmente da aplicação de nova habilidade benéfica; supressão de efeitos não-danosos da habilidade usada pelo próprio inimigo não é equivalente."],
    review_dimensions: ["alvo", "destinatário", "classe", "recurso", "gatilho", "duração", "ordem", "custo", "limitações"]
  },
  summary: {
    character_variants: characters.length,
    abilities: abilities.length,
    reviewed_interpretations: interpretations.filter((item) => item.review_status === "manually_reviewed").length,
    candidate_relations: candidates.length,
    consumer_variants_with_candidates: Object.keys(byConsumer).length,
    relation_counts: counts
  },
  candidates
};
fs.writeFileSync(new URL("../data/relacoes-sinergias-candidatas.json", import.meta.url), JSON.stringify(output, null, 2) + "\n");
console.log("Grafo candidato gerado:", JSON.stringify(output.summary));
