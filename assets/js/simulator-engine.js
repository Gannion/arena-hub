(() => {
  "use strict";

  const CHAKRA = ["Tai", "Blood", "Nin", "Gen"];
  const RANDOM = "Random";
  const norm = (value) => String(value ?? "").toLowerCase();
  const DAMAGE_EFFECT_TYPES = new Set(["damage", "piercing_damage", "affliction_damage", "self_damage",
    "damage_over_time", "delayed_damage", "conditional_damage", "conditional_damage_bonus",
    "reactive_damage", "execute", "instant_kill", "area_damage_over_time", "counter_damage", "life_steal"]);
  const number = (value) => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && /^\s*\d+(?:\.\d+)?\s*$/.test(value)) return Number(value);
    return null;
  };
  const duration = (value) => {
    const text = norm(value);
    if (/permanent|permanente|pelo resto do jogo/.test(text)) return 99;
    if (/turno seguinte|pr[oó]ximo turno|next turn/.test(text)) return 1;
    const match = text.match(/(\d+)\s*(?:turno|turn)/);
    return match ? Number(match[1]) : null;
  };
  const costOf = (ability) => {
    const energy = ability?.chakra_cost?.energy;
    return Array.isArray(energy) ? energy.slice() : null;
  };
  const targetKind = (effect) => {
    const target = norm(effect.target);
    if (target === "enemies") return "all_enemies";
    if (target === "random ally") return "random_ally";
    if (target === "self and allies") return "self_and_allies";
    if (target === "self or ally") return "self_or_ally";
    return target;
  };

  // Classes are kept as separate dimensions: effect family (Physical/Chakra/
  // Mental/Affliction), timing (Instant/Action/Passive), reach (Melee/Ranged)
  // and behavior tags (Control/Helpful/Harmful). Unknown tags are preserved.
  const normalizeAbilityClass = (value) => norm(value).trim().replace(/[ -]+/g, "_");
  const normalizeStunScopes = (scope) => {
    const values = Array.isArray(scope) ? scope : scope ? [scope] : [];
    return values.flatMap((value) => {
      const text = String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[ -]+/g, "_");
      if (/nao_mentais?/.test(text)) return ["non_mental"];
      if (/physical.*chakra|chakra.*physical/.test(text)) return ["physical", "chakra"];
      if (/physical.*mental|mental.*physical/.test(text)) return ["physical", "mental"];
      if (/harmful|ofensiv/.test(text)) return ["offensive"];
      if (/nao_chakra|non_chakra/.test(text)) return ["non_chakra"];
      if (/nao_physical|non_physical/.test(text)) return ["non_physical"];
      if (/nao_affliction|non_affliction/.test(text)) return ["non_affliction"];
      if (/todas_as_habilidades|all_abilities|^all$/.test(text)) return ["all"];
      return [normalizeAbilityClass(text)];
    });
  };
  function abilityClassProfile(ability) {
    const rawClasses = Array.isArray(ability?.effect_type) ? ability.effect_type.map((item) => String(item || "").trim()).filter(Boolean) : [];
    const normalized = [...new Set(rawClasses.map(normalizeAbilityClass).filter(Boolean))];
    const recognized = new Set([
      "physical", "chakra", "mental", "affliction",
      "instant", "action", "delayed", "passive",
      "melee", "ranged", "control", "helpful", "harmful", "unique"
    ]);
    // Only known vocabulary participates in class-scope matching. Markup
    // placeholders and unknown metadata remain auditable but are not classes.
    const classes = normalized.filter((item) => recognized.has(item));
    const families = ["physical", "chakra", "mental", "affliction"].filter((item) => classes.includes(item));
    const traits = classes.filter((item) => !families.includes(item));
    // Asterisk modifiers remain literal and never equal the unstarred token.
    const classModifiers = rawClasses.filter((item) => /^\*|\*$/.test(item));
    const knownSpecialRules = /CanOnlyBeStunnedByHelpfulStuns|enemyBypass|allyBypass/i;
    const unmodeledRules = rawClasses.filter((item) => knownSpecialRules.test(item));
    const unknownTokens = rawClasses.filter((item) => {
      const token = normalizeAbilityClass(item);
      return !recognized.has(token) &&
        !/^\*?(?:physical|chakra|mental|affliction|instant|action|melee|ranged)\*?$/.test(token) &&
        !knownSpecialRules.test(item);
    });
    return {
      classes,
      families,
      traits,
      classModifiers,
      unmodeledRules,
      unknownTokens,
      offensive: families.length > 0 && !classes.includes("passive") &&
        !classes.includes("control") && !classes.includes("helpful")
    };
  }
  function abilityMatchesClassScope(ability, scope) {
    const profile = abilityClassProfile(ability);
    const token = normalizeAbilityClass(scope);
    if (!token) return false;
    if (token === "all") return true;
    if (token === "offensive" || token === "new_offensive") return profile.offensive;
    if (token === "helpful" || token === "defensive") return profile.traits.includes("helpful");
    if (token.startsWith("non_")) return !profile.classes.includes(token.slice(4));
    // Starred modifiers are opaque tokens: exact literal match only.
    return profile.classes.includes(token) ||
      profile.classModifiers.some((modifier) => normalizeAbilityClass(modifier) === token);
  }
  const supportedEffect = (effect, ability) => {
    const type = norm(effect.type);
    const target = targetKind(effect);
    if (["damage", "piercing_damage", "affliction_damage"].includes(type)) {
      return number(effect.amount) !== null && ["enemy", "all_enemies", "primary_enemy", "all_other_enemies"].includes(target);
    }
    if (type === "self_damage") return target === "self" && !effect.trigger && number(effect.amount) !== null && effect.amount > 0 &&
      ["damage", "piercing", "affliction"].includes(norm(effect.damage_type || "damage"));
    if (type === "healing") {
      return number(effect.amount) !== null && /self|ally|team/.test(target);
    }
    if (type === "invulnerability") {
      const scope = Array.isArray(effect.scope) ? effect.scope.map(norm) : effect.scope ? [norm(effect.scope)] : [];
      const validScope = scope.length === 0 || scope.every((item) => ["all", "offensive", "helpful", "defensive"].includes(item));
      const helpfulLock = scope.some((item) => ["helpful", "defensive"].includes(item));
      return duration(effect.duration) !== null && (/self|ally/.test(target) || (target === "enemy" && helpfulLock)) && validScope;
    }
    if (type === "target_specific_invulnerability") return target === "self" && duration(effect.duration) !== null;
    if (type === "damage_immunity") return duration(effect.duration) !== null &&
      ["self", "ally", "self_and_allies"].includes(target) &&
      (/^(?:all|affliction)$/.test(norm(effect.scope)) ||
       /todo dano|all damage|dano affliction|affliction damage/i.test(String(effect.scope || effect.evidence || "")));
    if (type === "death_immunity") return duration(effect.duration) !== null && ["self", "ally"].includes(target) && !effect.trigger;
    if (type === "stun") {
      const scopes = normalizeStunScopes(effect.scope);
      const knownScopes = new Set(["all", "physical", "chakra", "affliction", "mental", "non_mental",
        "non_chakra", "non_physical", "non_affliction", "offensive", "new_offensive"]);
      return duration(effect.duration) !== null &&
        ["enemy", "all_enemies", "all_other_enemies", "enemy_abilities"].includes(target) &&
        scopes.every((item) => knownScopes.has(item));
    }
    if (type === "permanent_damage_reduction") {
      const scopeText = norm(effect.scope || effect.evidence);
      const outgoing = /dano .*causad|causar .*dano|causad.*dano|damage dealt|damage dealt reduction/.test(scopeText);
      return number(effect.amount) !== null && effect.amount > 0 && duration(effect.duration) === 99 &&
        ["self", "enemy", "self_and_enemy"].includes(target) &&
        (!outgoing || /affliction|aflit/i.test(scopeText) || /n[aã]o-affliction|non-affliction|n[aã]o aflit/i.test(scopeText));
    }
    if (type === "damage_reduction") return number(effect.amount) !== null && duration(effect.duration) !== null && /self|ally/.test(target);
    if (type === "destructible_defense_gain") return number(effect.amount) !== null && duration(effect.duration) !== null && (/self|ally/.test(target) || target === "team");
    if (type === "chakra_gain") return number(effect.amount) !== null && /self|ally/.test(target) &&
      /random|tai|taijutsu|blood|bloodline|nin|ninjutsu|gen|genjutsu/i.test(String(effect.resource || ""));
    if (["chakra_removal", "chakra_steal"].includes(type)) return number(effect.amount) !== null &&
      effect.amount > 0 && ["enemy", "primary_enemy"].includes(target) &&
      /random|tai|taijutsu|blood|bloodline|nin|ninjutsu|gen|genjutsu/i.test(String(effect.resource || ""));
    if (type === "cooldown_reduction") return Number.isInteger(number(effect.amount)) && number(effect.amount) > 0 &&
      ["ally", "ally_abilities"].includes(target);
    if (type === "cooldown_reset") {
      if (target !== "self_ability" || !/reset|reinici/i.test(String(effect.evidence || ""))) return false;
      if (!effect.trigger) return Boolean(effect.affected_ability) && norm(effect.evidence).includes(norm(effect.affected_ability));
      if (/alvo morrer|target dies|target death/.test(norm(effect.trigger))) return Boolean(effect.affected_ability) && !effect.duration;
      const turns = duration(effect.duration);
      const names = Array.isArray(effect.affected_abilities) ? effect.affected_abilities : [];
      return Number.isInteger(turns) && turns > 0 && turns < 99 && names.length >= 1 &&
        names.every((name) => typeof name === "string" && name.trim()) &&
        /alvejado por nova habilidade ofensiva/.test(norm(effect.trigger));
    }
    if (type === "cooldown_increase") return target === "countered_ability" &&
      Number.isInteger(number(effect.amount)) && number(effect.amount) > 0 &&
      /counter bem-sucedido/.test(norm(effect.trigger || ""));
    if (type === "use_limit") return target === "self_ability" &&
      Number.isInteger(number(effect.max_uses)) && number(effect.max_uses) > 0;
    if (type === "cooldown_suppression") {
      const turns = duration(effect.duration);
      return ["enemy", "all_enemies"].includes(target) && Number.isInteger(turns) &&
        turns > 0 && turns < 99 && !effect.trigger;
    }
    if (["counter", "counter_grant", "conditional_counter", "reactive_counter"].includes(type)) {
      const scopes = (Array.isArray(effect.scope) ? effect.scope : []).map((item) => norm(item).replace(/[ -]+/g, "_"));
      const validScopes = new Set(["offensive", "new_offensive", "physical", "chakra", "mental", "non_mental", "non_chakra", "non_physical", "non_affliction"]);
      const trigger = norm(effect.trigger);
      const scopeIsExplicit = scopes.length > 0 || /offensiv|ofensiv[oa]|physical|fisic|chakra|mental/.test(trigger) || /primeira habilidade usada|primeira nova habilidade|proxima nova habilidade|alvo usar nova habilidade|qualquer habilidade/.test(trigger);
      return duration(effect.duration) !== null && Boolean(effect.trigger) && scopeIsExplicit &&
        (target === "enemy" || target === "attacking_enemy" || /ally|self/.test(target)) && scopes.every((item) => validScopes.has(item));
    }
    if (type === "invisibility") return target === "self_ability" && /invis[ií]vel/i.test(String(effect.evidence || ""));
    if (type === "life_steal") return target === "enemy" && number(effect.amount) !== null && effect.amount > 0 && duration(effect.duration) === null;
    if (type === "chakra_disruption") return target === "enemy" && number(effect.amount) !== null &&
      effect.amount > 0 && ["taijutsu_or_genjutsu_chakra", "bloodline_or_ninjutsu_chakra"].includes(norm(effect.resource || "")) &&
      effect.transfer_to_ally !== true && duration(effect.duration) === null;
    if (type === "counter_damage") return target === "enemy" && number(effect.amount) !== null &&
      effect.amount > 0 && /counterad|countered|counterada/i.test(String(effect.trigger || "")) &&
      ["damage", "piercing_damage", "affliction_damage"].includes(norm(effect.resource || "damage"));
    if (type === "reactive_damage") return number(effect.amount) !== null &&
      duration(effect.duration) !== null && Boolean(effect.trigger) &&
      (["enemy", "attacking_enemy"].includes(target) ||
       (target === "marked_enemy" && /recebe dano/.test(norm(effect.trigger)) &&
        /remove 1 needle mark/.test(norm(effect.resource_cost || ""))));
    if (type === "skill_reflection") {
      const scopes = (Array.isArray(effect.scope) ? effect.scope : []).map((item) => norm(item).replace(/[ -]+/g, "_"));
      return duration(effect.duration) !== null && Boolean(effect.trigger) && /ally|self/.test(target) &&
        scopes.length > 0 && scopes.every((item) => ["offensive", "new_offensive", "non_mental", "physical", "chakra", "mental"].includes(item));
    }
    if (type === "mark") return target === "enemy" && duration(effect.duration) !== null;
    if (type === "delayed_invulnerability") return target === "random_ally" &&
      number(effect.delay_turns) !== null && effect.delay_turns > 0 && duration(effect.duration) !== null;
    if (type === "counter_reflect_immunity") return target === "self_ability" &&
      /counter|reflet|reflect/i.test(String(effect.evidence || ""));
    if (type === "effect_suppression") return target === "enemy" &&
      effect.scope === "non_damage_effects" && duration(effect.duration) !== null &&
      ["offensive", "non_mental"].includes(effect.ability_scope) &&
      /pr[oó]xima habilidade ofensiva/.test(norm(effect.trigger));
    if (type === "stun_immunity") return duration(effect.duration || effect.amount) !== null &&
      ["self", "ally", "self_and_allies", "self_or_ally"].includes(target) &&
      /atordo|stun/i.test(String(effect.evidence || "")) && !effect.trigger; 
    if (type === "effect_immunity") return target === "self" &&
      effect.scope === "all_except_damage" && duration(effect.duration) !== null && !effect.trigger;
    if (type === "effect_removal") {
      if (effect.trigger) return false;
      if (effect.scope === "all_offensive_effects") return ["self", "ally"].includes(target);
      return ["offensive_abilities", "defensive_abilities"].includes(effect.scope) &&
        ["self", "ally", "enemy"].includes(target);
    }
    if (type === "effect_termination") {
      const trigger = norm(effect.trigger);
      const counterEnd = target === "self_ability" &&
        /counter bem-sucedido|ap[oó]s counterar o primeiro atacante|nova habilidade do alvo counterada/i.test(trigger);
      const deathEnd = ["self", "self_ability", "enemy", "all_enemies", "all_targets", "self_and_allies"].includes(target) &&
        /morte|morrer|morto|dies|death/i.test(trigger);
      return counterEnd || deathEnd;
    }
    if (type === "ability_replacement") return target === "self_ability" &&
      typeof (effect.affected_ability_name || effect.affected_ability || effect.evidence) === "string" &&
      Boolean(effect.affected_ability_name || effect.affected_ability || effect.evidence) &&
      duration(effect.duration) !== null;
    if (type === "mechanic_suppression") return ["enemy", "all_enemies"].includes(target) &&
      duration(effect.duration) !== null && ["damage_reduction", "invulnerability"].includes(effect.suppression);
    if (type === "area_damage_over_time") return number(effect.amount) !== null && target === "all_enemies" &&
      duration(effect.duration) !== null && ["damage", "piercing", "affliction"].includes(norm(effect.damage_type ||
        (/affliction|aflitivo|aflitiva/i.test(String(effect.evidence || "")) ? "affliction" :
          /piercing|perfurante/i.test(String(effect.evidence || "")) ? "piercing" : "damage")));
    if (type === "periodic_defense_grant") return target === "team" && number(effect.amount) !== null &&
      effect.amount > 0 && duration(effect.duration) !== null &&
      /defesa destrut[ií]vel|destructible[_ ]defense/i.test(String(effect.resource || "") + " " + String(effect.evidence || "")) &&
      /a cada turno|each turn/i.test(String(effect.trigger || ""));
    if (type === "damage_over_time") return number(effect.amount) !== null &&
      ["enemy", "all_enemies", "all_other_enemies", "primary_enemy"].includes(target) &&
      duration(effect.duration) !== null &&
      ["damage", "piercing", "affliction"].includes(norm(effect.damage_type ||
        (/affliction|aflitivo|aflitiva/i.test(String(effect.evidence || "")) ? "affliction" :
          /piercing|perfurante/i.test(String(effect.evidence || "")) ? "piercing" : "damage")));
    if (type === "delayed_damage") return number(effect.amount) !== null &&
      ["enemy", "all_enemies"].includes(target) && duration(effect.duration) === 1 &&
      ["damage", "piercing", "affliction"].includes(norm(effect.damage_type || "damage"));
    if (type === "execute" || type === "instant_kill") {
      return number(effect.threshold) !== null && effect.threshold >= 0 && target === "enemy" &&
        /vida|life|hp/i.test(String(effect.trigger || ""));
    }
    if (type === "ally_protection_application") return target === "random_ally" &&
      typeof effect.affected_ability === "string" && Boolean(effect.affected_ability.trim());
    if (type === "skill_application") return target === "enemy_countered" &&
      typeof effect.affected_ability_id === "string" && Boolean(effect.affected_ability_id) &&
      /counter bem-sucedido/.test(norm(effect.trigger));
    if (type === "reactive_invulnerability") return target === "ally" &&
      duration(effect.duration) !== null && /usar nova habilidade/.test(norm(effect.trigger));
    if (type === "effect_application") return (effect.affected_ability === "Venom Stack" &&
      ["enemy", "all_other_enemies"].includes(target)) ||
      (effect.affected_ability === "Needle Marks" && target === "all_enemies" &&
        number(effect.amount) !== null && duration(effect.duration) !== null) ||
      (effect.affected_ability === "Venom Stack" && target === "attacking_enemy" &&
        /counterad|countered|counterada/i.test(String(effect.trigger || "")));
    if (type === "stack_gain") return target === "self" && typeof effect.resource === "string" &&
      Boolean(effect.resource.trim()) && number(effect.amount) !== null && effect.amount > 0;
    if (type === "stack_application") return target === "all_enemies" && effect.affected_ability === "Web Stack" &&
      number(effect.amount) !== null && effect.amount > 0;
    if (type === "enemy_mark") return ["enemy", "all_enemies"].includes(target) && duration(effect.duration) !== null;
    if (type === "reactive_stack_application") return target === "enemy" &&
      effect.affected_ability === "Web Stack" && number(effect.amount) !== null &&
      /habilidade ofensiva|offensive ability/i.test(String(effect.trigger || ""));
    if (type === "mechanic_piercing") return target === "enemy" && /invulner/i.test(String(effect.evidence || ""));
    if (type === "stack_consumption") return target === "enemy" && effect.resource === "Web Stack";
    if (type === "destructible_defense_destruction") return target === "enemy";
    if (type === "damage_reduction_debuff") return ["enemy", "all_enemies"].includes(target) &&
      number(effect.amount) !== null && duration(effect.duration) !== null &&
      !/\d+\s*%/.test(String(effect.evidence || ""));
    if (type === "counter_immunity") return target === "self_ability" && /counter/i.test(String(effect.evidence || ""));
    if (type === "cost_increase") return ["self_ability", "enemy_abilities", "enemy_offensive_abilities"].includes(target) &&
      number(effect.amount) !== null && effect.amount > 0 &&
      /random|aleat/i.test(String(effect.resource || "")) && duration(effect.duration) !== null &&
      (target === "self_ability" || !effect.trigger);
    if (type === "cost_reduction") return ["self_ability", "self_abilities", "self_all_abilities", "other_self_abilities"].includes(target) &&
      number(effect.amount) !== null && effect.amount > 0 &&
      /random|aleat/i.test(String(effect.resource || "")) && duration(effect.duration) !== null &&
      (!effect.affected_abilities || (Array.isArray(effect.affected_abilities) && effect.affected_abilities.length > 0)) &&
      (!effect.affected_ability || typeof effect.affected_ability === "string");
    if (type === "conditional_healing_bonus") return target === "self" &&
      number(effect.amount) !== null && /^a cada \d+ de vida que .+ tenha perdido$/.test(norm(effect.trigger));
    if (type === "conditional_damage") return (
      (target === "all_enemies" && number(effect.amount) !== null && (
        /^por cada web stack no inimigo$/.test(norm(effect.trigger)) ||
        /^por cada .+ stack atual de .+$/.test(norm(effect.trigger))
      )) ||
      (target === "all_enemies" && number(effect.amount) !== null && /^inimigo com \d+ de vida ou menos$/.test(norm(effect.trigger))) ||
      (target === "enemy" && number(effect.amount) !== null && /^alvo marcado por .+$/.test(norm(effect.trigger))) ||
      (target === "enemy" && number(effect.amount) !== null && /^.+ usado no alvo dentro de \d+ turnos?$/.test(norm(effect.trigger)))
    );
    if (type === "ability_unlock") return target === "self_ability" && typeof effect.affected_ability_id === "string" && Boolean(effect.affected_ability_id);
    if (type === "ability_requirement") return target === "self_ability" && typeof effect.required_ability === "string" && Boolean(effect.required_ability);
    if (type === "conditional_damage_bonus") {
      const genericStun = target === "enemy" && /alvo (?:estar |est[aá] )?atordoado/.test(norm(effect.trigger)) &&
        !/por [\w' -]{3,}/.test(norm(effect.trigger));
      const namedStunBonus = target === "enemy" && /^alvo atordoado por .+$/.test(norm(effect.trigger));
      const namedMarkBonus = target === "enemy_marked" && Array.isArray(effect.scope) && effect.scope.length > 0 &&
        effect.scope.every((id) => typeof id === "string" && /^[a-z0-9-]+$/.test(id)) && duration(effect.duration) !== null;
      const namedMarkTrigger = target === "enemy" && /^alvo (?:afetado|marcado) por .+$/i.test(String(effect.trigger || ""));
      const namedCounterBonus = target === "enemy" && /^alvo counterado por .+$/.test(norm(effect.trigger));
      const namedSelfState = target === "enemy" && /^[\w\s:'-]+ ativo$/i.test(String(effect.trigger || ""));
      const ownAbilityBonus = target === "self_ability" && typeof effect.affected_ability_id === "string" &&
        Boolean(effect.affected_ability_id) && duration(effect.duration) !== null;
      const namedAbilityBonus = target === "enemy" && typeof effect.affected_ability === "string" &&
        Boolean(effect.affected_ability) && duration(effect.duration) !== null;
      const namedStackBonus = target === "enemy" && /^alvo j[aá] possuir venom stack$/.test(norm(effect.trigger));
      const boneStackBonus = ["enemy", "all_enemies"].includes(target) && /^cada 3 stacks bone spikes$/.test(norm(effect.trigger));
      const consumedWebStackBonus = target === "enemy" && /^por cada web stack consumido$/.test(norm(effect.trigger));
      const lostHealthBonus = target === "enemy" && /^a cada \d+ de vida que .+ tiver perdido$/.test(norm(effect.trigger));
      const shieldScalingBonus = target === "enemy" && /^cada \d+ pontos? de defesa destrut[ií]vel de .+$/.test(norm(effect.trigger));
      const targetDamageBonus = target === "all_enemies" && /^alvos afetados por .+$/.test(norm(effect.trigger)) &&
        duration(effect.duration) !== null;
      const invulnerableTargetBonus = target === "enemy" && /^alvo j[aá] invulner[aá]vel$/.test(norm(effect.trigger));
      const immediateUseBonus = ["enemy", "all_enemies"].includes(target) &&
        norm(effect.trigger) === norm("ao usar " + (ability?.name || ""));
      return number(effect.amount) !== null && (genericStun || namedStunBonus || namedMarkBonus || namedMarkTrigger || namedCounterBonus || namedSelfState || ownAbilityBonus || namedAbilityBonus || namedStackBonus || boneStackBonus || consumedWebStackBonus || lostHealthBonus || shieldScalingBonus || targetDamageBonus || invulnerableTargetBonus || immediateUseBonus);
    }
    return false;
  };

  function abilitySupport(ability, interpretation) {
    if (!ability || ability.status !== "confirmed") return { supported: false, reason: "Habilidade sem status confirmado." };
    const classProfile = abilityClassProfile(ability);
    if (classProfile.unmodeledRules.length) {
      return { supported: false, reason: "Contém regra especial de classe ainda não modelada: " + classProfile.unmodeledRules.join(", ") + "." };
    }
    if ((ability.effect_type || []).some((item) => /passive|delayed/i.test(item))) {
      return { supported: false, reason: "Persistência ou passiva ainda não reproduzida pelo motor." };
    }
    const cooldown = Number(ability.cooldown);
    const cost = costOf(ability);
    if (ability.cooldown == null || !Number.isFinite(cooldown) || cooldown < 0 || cost == null ||
        !cost.every((item) => item === RANDOM || CHAKRA.includes(item))) {
      return { supported: false, reason: "Custo ou cooldown ausente/não reconhecido." };
    }
    if (!interpretation || interpretation.review_status === "pending_manual_interpretation" ||
        ((!Array.isArray(interpretation.effects) || interpretation.effects.length === 0) &&
         (!Array.isArray(interpretation.conditions) || interpretation.conditions.length === 0))) {
      return { supported: false, reason: "Interpretação sem revisão semântica manual; habilidade mantida fora do simulador." };
    }
    const rawEffects = [...(interpretation?.effects || [])];
    (interpretation?.conditions || []).forEach((condition) => {
      if (condition.type === "required_ability_state" && condition.review_status === "manually_reviewed" &&
          condition.state && /ativo|active/i.test(condition.state) && condition.ability_name) {
        rawEffects.push({ type: "ability_requirement", target: "self_ability",
          required_ability: condition.ability_name, review_status: condition.review_status,
          evidence: condition.evidence });
      }
    });
    const markRecord = rawEffects.find((effect) => ["mark", "enemy_mark"].includes(effect.type));
    const markDuration = markRecord?.duration || markRecord?.amount ||
      (/permanent|permanente/.test(norm(markRecord?.evidence || "")) ? "permanente" : null);
    const reactiveCounterDuration = rawEffects.find((effect) =>
      ["counter", "counter_grant", "conditional_counter", "reactive_counter"].includes(effect.type) &&
      duration(effect.duration) !== null)?.duration;
    const needleMarkDuration = rawEffects.find((effect) =>
      effect.type === "effect_application" && effect.affected_ability === "Needle Marks" &&
      duration(effect.duration) !== null)?.duration;
    const ownStateDuration = rawEffects.find((effect) =>
      ["damage_reduction", "invulnerability", "shield", "damage_bonus_state"].includes(effect.type) &&
      duration(effect.duration) !== null)?.duration;
    const effects = rawEffects.map((effect) => {
      if (effect.type === "damage_reduction" && number(effect.amount) === null) {
        const amountMatch = String(effect.amount || effect.evidence || "").match(/^\s*(\d+)/);
        if (amountMatch) effect = { ...effect, amount: Number(amountMatch[1]) };
      }
      if (effect.type === "damage_reduction" && !duration(effect.duration)) {
        const durationText = [effect.evidence, ...(effect.limitations || []), interpretation?.review_notes]
          .filter(Boolean).join(" ");
        const durationMatch = norm(durationText).match(/(?:por|durante|for)\s+(\d+)\s+turnos?/);
        if (durationMatch) effect = { ...effect, duration: durationMatch[1] + " turnos" };
      }
      if (effect.type === "affliction_immunity") effect = { ...effect, type: "damage_immunity", scope: "affliction", duration: effect.duration || effect.amount };
      if (effect.type === "stun_immunity" && !effect.duration && duration(effect.amount) !== null) {
        effect = { ...effect, duration: effect.amount };
      }
      if (effect.type === "mark" && !duration(effect.duration)) {
        const turns = duration(effect.amount) || duration(effect.evidence);
        if (turns !== null) effect = { ...effect, duration: turns + " turnos" };
      }
      if (effect.type === "enemy_mark" && !duration(effect.duration) &&
          /permanent|permanente/.test(norm(effect.evidence || ""))) {
        effect = { ...effect, duration: "permanente" };
      }
      if (effect.type === "reactive_counter" && !duration(effect.duration) && duration(markDuration) !== null) {
        effect = { ...effect, duration: markDuration };
      }
      if (effect.type === "delayed_invulnerability") {
        const delay = duration(markRecord?.duration || markRecord?.amount);
        const turns = duration(effect.duration) || duration(effect.amount) || 1;
        if (delay !== null) effect = { ...effect, amount: 1, duration: turns + " turno(s)", delay_turns: delay };
      }
      if (effect.type === "defense_grant" && /destructible[_ ]defense/i.test(String(effect.resource || ""))) {
        effect = { ...effect, type: "destructible_defense_gain" };
      }
      if (effect.type === "counter_grant" && !Array.isArray(effect.scope) &&
          /n[aã]o mentais|non-mental/i.test(String(effect.evidence || ""))) {
        effect = { ...effect, scope: ["non_mental"] };
      }
      if (effect.type === "reactive_damage") {
        const triggerText = norm(effect.trigger || "");
        const explicitWindow = triggerText.match(/(?:durante|during|for)\s+(\d+)\s+turnos?/i);
        if (!duration(effect.duration) && explicitWindow) {
          effect = { ...effect, duration: Number(explicitWindow[1]) === 1 ? "1 turno" : explicitWindow[1] + " turnos" };
        }
        if (!effect.damage_type && /affliction|aflit/i.test(String(effect.evidence || ""))) {
          effect = { ...effect, damage_type: "affliction" };
        }
      }
      if (effect.type === "damage" && number(effect.amount) === null && effect.review_status === "manually_reviewed") {
        const evidence = String(effect.evidence || "");
        const explicitDamage = evidence.match(/(?:causando|causa|causar|causing|causes?|dealing|deals?)\s+(\d+)\s+(?:de\s+)?dano|(?:\b)(\d+)\s+damage/i);
        const amount = explicitDamage ? Number(explicitDamage[1] || explicitDamage[2]) : null;
        if (amount !== null) return { ...effect, amount };
      }
      if (effect.type === "destructible_defense_gain" && !duration(effect.duration)) {
        const evidence = [effect.evidence, interpretation?.review_notes].filter(Boolean).join(" ");
        if (/defesa destrut[ií]vel|destructible defense/i.test(evidence)) {
          return { ...effect, duration: "permanente" };
        }
      }
      if (effect.type === "effect_removal" && !effect.trigger) {
        const scopeText = norm(effect.scope || effect.evidence);
        // Class-restricted removals (e.g. Affliction-only or Physical/Mental)
        // are not equivalent to removing every offensive ability. Keep them
        // unsupported until the runtime models the exact class subset.
        const hasNarrowClass = /affliction|aflit|physical|f[ií]sic|mental|chakra|bloodline|ninjutsu|genjutsu|taijutsu/.test(scopeText);
        const hasForeignOwnership = /aliad[oa]s? do alvo|target(?:'s)? allies/.test(scopeText);
        if (!hasNarrowClass && !hasForeignOwnership && /habilidades? ofensivas/.test(scopeText))
          return { ...effect, scope: "offensive_abilities" };
        if (!hasNarrowClass && !hasForeignOwnership && /habilidades? defensivas/.test(scopeText))
          return { ...effect, scope: "defensive_abilities" };
        if (/efeitos ofensivos/.test(scopeText) && !/habilidades/.test(scopeText))
          return { ...effect, scope: "all_offensive_effects" };
      }
      if (effect.type === "invulnerability" && !duration(effect.duration) &&
          ["self", "ally"].includes(targetKind(effect)) && !effect.scope) {
        const durationText = [effect.evidence, interpretation?.review_notes].filter(Boolean).join(" ");
        const explicitTurns = durationText.match(/(?:por|durante|nos próximos|pelos próximos)\s+(\d+)\s+turnos?/i);
        if (explicitTurns) return { ...effect, duration: Number(explicitTurns[1]) === 1 ? "1 turno" : explicitTurns[1] + " turnos" };
      }
      if (effect.type === "mechanic_suppression" && ["enemy", "enemies", "all_enemies"].includes(norm(effect.target))) {
        const evidence = norm(effect.evidence);
        const notes = norm(interpretation?.review_notes);
        const blocksReduction = /reduzir dano/.test(evidence) &&
          /n[aã]o podem? reduzir dano|n[aã]o poder[aã]o reduzir dano|impede.{0,35}reduzir dano|incapazes? de reduzir dano/.test(notes);
        const blocksInvulnerability = /invulner/.test(evidence) &&
          /n[aã]o podem? (?:ficar|se tornar) invulner[aá]ve(?:l|is)|n[aã]o poder[aã]o se tornar invulner[aá]ve(?:l|is)|nem (?:ficar|se tornar) invulner[aá]ve(?:l|is)|impede.{0,45}(?:ficar|se tornar) invulner[aá]ve(?:l|is)|incapazes? de.{0,25}invulner[aá]ve(?:l|is)/.test(notes);
        const blocksHelpfulAbilities = /habilidades defensivas|defensive abilities/.test(norm(effect.scope || evidence)) &&
          /invulner/.test(evidence + " " + notes);
        if (blocksHelpfulAbilities && duration(effect.duration) !== null) {
          return { ...effect, type: "invulnerability", scope: ["helpful"] };
        }
        if (blocksReduction) return { ...effect, suppression: "damage_reduction" };
        if (blocksInvulnerability) return { ...effect, suppression: "invulnerability" };
      }
      if ((effect.type === "conditional_damage_bonus" &&
          (/^alvo j[aá] possuir venom stack$/.test(norm(effect.trigger)) ||
           /^cada 3 stacks bone spikes$/.test(norm(effect.trigger)) ||
           /^por cada web stack consumido$/.test(norm(effect.trigger)))) ||
          (effect.type === "conditional_damage" && /^por cada web stack no inimigo$/.test(norm(effect.trigger)))) {
        if (!effect.damage_type) {
          const baseDamage = rawEffects.find((candidate) => ["damage", "piercing_damage", "affliction_damage"].includes(candidate.type));
          if (baseDamage?.damage_type) return { ...effect, damage_type: baseDamage.damage_type };
          if (baseDamage?.type === "piercing_damage") return { ...effect, damage_type: "piercing" };
          if (baseDamage?.type === "affliction_damage" || /affliction/.test(norm(baseDamage?.evidence))) return { ...effect, damage_type: "affliction" };
        }
      }
      if (effect.type === "conditional_damage_bonus" &&
          (/^alvo j[aá] possuir venom stack$/.test(norm(effect.trigger)) ||
           /^cada 3 stacks bone spikes$/.test(norm(effect.trigger))) && !effect.damage_type) {
        const baseDamage = rawEffects.find((candidate) => ["damage", "piercing_damage", "affliction_damage"].includes(candidate.type));
        if (baseDamage?.damage_type) return { ...effect, damage_type: baseDamage.damage_type };
        if (baseDamage?.type === "piercing_damage") return { ...effect, damage_type: "piercing" };
        if (baseDamage?.type === "affliction_damage" || /affliction/.test(norm(baseDamage?.evidence))) return { ...effect, damage_type: "affliction" };
      }
      if (effect.type === "invulnerability" && typeof effect.scope === "string") {
        const scopeText = norm(effect.scope);
        if (/habilidades ofensivas|offensive abilities/.test(scopeText)) return { ...effect, scope: ["offensive"] };
        if (/todas as habilidades|todas habilidades|all abilities/.test(scopeText)) return { ...effect, scope: ["all"] };
      }
      if (effect.type === "effect_suppression" && !effect.scope &&
          /efeitos n[aã]o-danosos anulados|anulando os efeitos n[aã]o-danosos|efeitos que n[aã]o causam dano/i.test(String(effect.evidence || "")) &&
          /pr[oó]xima habilidade ofensiva/.test(norm(effect.trigger || ""))) {
        const noteDuration = norm(interpretation?.review_notes).match(/(?:por|durante) (\d+) turno/);
        const inferredDuration = effect.duration || (noteDuration ? noteDuration[1] + " turno" : null);
        const abilityScope = /n[aã]o[- ]mental/.test(norm(effect.trigger)) ? "non_mental" : "offensive";
        if (inferredDuration) return { ...effect, scope: "non_damage_effects", duration: inferredDuration, ability_scope: abilityScope };
      }
      if (effect.type === "effect_immunity" && !effect.scope && !effect.trigger &&
          /todos os efeitos exceto dano/i.test(String(effect.evidence || ""))) {
        return { ...effect, scope: "all_except_damage" };
      }
      if (effect.type === "effect_removal" && !effect.scope && !effect.trigger) {
        const evidence = norm(effect.evidence);
        if (/efeitos ofensivos/.test(evidence) && !/habilidades/.test(evidence))
          return { ...effect, scope: "all_offensive_effects" };
        if (/habilidades? ofensivas/.test(evidence)) return { ...effect, scope: "offensive_abilities" };
        if (/habilidades? defensivas/.test(evidence)) return { ...effect, scope: "defensive_abilities" };
      }
      if (effect.type === "stun" && typeof effect.scope === "string") {
        const scopeText = norm(effect.scope);
        if (/habilidades do alvo|todas as habilidades|all abilities/.test(scopeText)) return { ...effect, scope: ["all"] };
        if (/n[aã]o mentais|non.?mental/.test(scopeText)) return { ...effect, scope: ["non_mental"] };
        if (/n[aã]o f[ií]sicas|non.?physical/.test(scopeText)) return { ...effect, scope: ["non_physical"] };
        if (/n[aã]o chakra|non.?chakra/.test(scopeText)) return { ...effect, scope: ["non_chakra"] };
      }
      if (effect.type === "ability_replacement" && !duration(effect.duration) &&
          (/ap[oó]s uso|after use/i.test(String(effect.trigger || "")) ||
           (effect.evidence && norm(interpretation?.review_notes).includes("vira " + norm(effect.evidence))))) {
        const noteBased = !/ap[oó]s uso|after use/i.test(String(effect.trigger || ""));
        return { ...effect, duration: "permanente", inferred_duration: true, initial_target: noteBased };
      }
      if (effect.type === "reactive_stack_application" && !duration(effect.duration)) {
        const markDuration = rawEffects.find((candidate) => candidate.type === "enemy_mark")?.duration;
        if (markDuration) return { ...effect, duration: markDuration };
      }
      if (effect.type === "reactive_damage" && !duration(effect.duration) && reactiveCounterDuration &&
          /counterad|countered/i.test(String(effect.trigger || ""))) {
        return { ...effect, duration: reactiveCounterDuration };
      }
      if (effect.type === "reactive_damage" && effect.target === "marked_enemy" &&
          !duration(effect.duration) && needleMarkDuration) return { ...effect, duration: needleMarkDuration };
      if (["ability_unlock", "conditional_damage_bonus"].includes(effect.type) &&
          effect.target === "self_ability" && !duration(effect.duration) && ownStateDuration &&
          /enquanto|while/i.test(String(effect.duration || ""))) return { ...effect, duration: ownStateDuration };
      if (effect.type === "invisible_ally_offensive_skill_reflection" &&
          /aliado por 1 turno/.test(norm(interpretation?.review_notes)) &&
          /primeira habilidade ofensiva usada nele/.test(norm(interpretation?.review_notes))) {
        return { ...effect, type: "skill_reflection", target: "ally", scope: ["offensive"],
          duration: "1 turno", trigger: "primeira habilidade ofensiva usada no aliado" };
      }
      return effect;
    });
    if (!effects.length) return { supported: false, reason: "Sem efeitos estruturados revisados." };
    const hasDeathTermination = effects.some((effect) => effect.type === "effect_termination" &&
      /morte|morrer|morto|dies|death/i.test(norm(effect.trigger)));
    const hasLinkedPersistentState = effects.some((effect) => {
      if (["mark", "enemy_mark", "stun", "delayed_damage", "reactive_damage",
        "reactive_counter", "counter", "counter_grant", "conditional_counter", "damage_over_time",
        "area_damage_over_time", "periodic_defense_grant", "mechanic_suppression", "stack_application", "stack_gain", "effect_application",
        "death_immunity", "ability_replacement", "cost_increase", "damage_reduction",
        "invulnerability", "destructible_defense_gain", "damage_reduction_debuff",
        "ability_unlock", "reactive_stack_application", "skill_reflection"].includes(effect.type)) return true;
      return effect.type === "conditional_damage_bonus" &&
        (effect.target === "self_ability" || effect.target === "enemy_marked" || Boolean(effect.affected_ability));
    });
    if (hasDeathTermination && !hasLinkedPersistentState) {
      return { supported: false, reason: "Regra de encerramento por morte sem estado persistente vinculado na mesma habilidade." };
    }
    const hasExplicitDualModeAllyProtection = effects.some((effect) =>
      effect.type === "invulnerability" && targetKind(effect) === "ally") &&
      effects.some((effect) => ["damage", "piercing_damage", "affliction_damage"].includes(effect.type) &&
        targetKind(effect) === "enemy") &&
      /se usada em (?:um )?aliado|usada nele mesmo ou em um aliado/i.test(String(interpretation.review_notes || ""));
    const hasExplicitDualModeCounter = effects.some((effect) => ["counter_grant", "conditional_counter"].includes(effect.type) &&
      ["ally", "ally_or_self"].includes(targetKind(effect))) &&
      effects.some((effect) => (["damage", "piercing_damage", "affliction_damage"].includes(effect.type) || effect.type === "counter_damage") &&
        targetKind(effect) === "enemy") &&
      /dois modos|possui dois modos|usada em inimigo.*usada em si ou aliado/i.test(String(interpretation.review_notes || ""));
    const hasExplicitAreaAndTeamPeriodicDefense = effects.some((effect) => effect.type === "area_damage_over_time" && targetKind(effect) === "all_enemies") &&
      effects.some((effect) => effect.type === "periodic_defense_grant" && targetKind(effect) === "team");
    const targetFamilies = new Set(effects.filter((effect) =>
      effect.type !== "self_damage" && effect.type !== "counter_damage" && !["random_ally", "enemy_countered"].includes(targetKind(effect)) &&
      !(hasExplicitDualModeAllyProtection && effect.type === "invulnerability" && targetKind(effect) === "ally") &&
      !(hasExplicitAreaAndTeamPeriodicDefense && effect.type === "periodic_defense_grant" && targetKind(effect) === "team") &&
      !(hasExplicitDualModeCounter && ["counter_grant", "conditional_counter"].includes(effect.type) &&
        ["ally", "ally_or_self"].includes(targetKind(effect)))).map((effect) => {
      const target = targetKind(effect);
      if (target === "self" || target === "self_ability") return "self";
      if (/enemy|enemies/.test(target)) return "enemy";
      if (target.includes("ally") || target === "team") return "ally";
      return "unknown";
    }).filter((family) => family !== "self" && family !== "unknown"));
    if (targetFamilies.size > 1) {
      return { supported: false, reason: "Efeitos exigem alvos diferentes na mesma habilidade." };
    }
    const unpairedCooldownIncrease = effects.find((effect) => effect.type === "cooldown_increase" &&
      targetKind(effect) === "countered_ability" &&
      !effects.some((candidate) => ["counter", "counter_grant", "conditional_counter", "reactive_counter"].includes(candidate.type)));
    if (unpairedCooldownIncrease) {
      return { supported: false, reason: "Aumento do cooldown counterado exige um counter reativo na mesma habilidade." };
    }
    const unsupportedTimedCooldownReduction = effects.find((effect) =>
      effect.type === "cooldown_reduction" && duration(effect.duration) !== null);
    if (unsupportedTimedCooldownReduction) {
      return { supported: false,
        reason: "Redução temporizada de cooldown só é reproduzida para habilidades de um aliado sem gatilho condicional." };
    }
    const unsupported = effects.filter((effect) =>
      effect.review_status !== "manually_reviewed" || !supportedEffect(effect, ability)
    );
    if (unsupported.length) {
      return { supported: false, reason: "Inclui mecânica ainda não reproduzida: " + unsupported.map((item) => item.type).join(", ") + "." };
    }
    return { supported: true, reason: "Todos os efeitos estão dentro do escopo do motor atual.", effects };
  }

  function seededRandom(seed) {
    let state = (Number(seed) >>> 0) || 1;
    return () => {
      state += 0x6D2B79F5;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeUnit(characterId, data, maxHealth) {
    const character = data.characters.find((item) => item.id === characterId);
    if (!character) throw new Error("Personagem não encontrado: " + characterId);
    const skills = data.abilities.filter((item) => item.character_variant_id === characterId);
    const unit = {
      id: characterId, name: character.variant_name || character.base_name,
      hp: maxHealth, maxHp: maxHealth, alive: true, damageTaken: 0, shield: 0, damageReduction: 0,
      abilityUseCounts: {},
      invulnerableUntil: 0, damageReductionUntil: 0, shieldUntil: 0, damageDealtReduction: 0, damageDealtReductionUntil: 0, effectImmunities: [], stunImmunities: [], effectSuppressions: [], invulnerabilityScopes: [], targetSpecificInvulnerabilities: [], removedAbilityIds: [], stunned: [], marks: [], markBonuses: [], damageBonuses: [], stacks: [], stackHistory: {}, abilityStates: [], costModifiers: [], suppressedMechanics: [], delayedDamage: [], damageOverTime: [], reactiveEffects: [], damageTakenBonuses: [], counterHistory: [], pendingConditionalDamage: [], cooldownFreezes: [], cooldownAccelerations: [], deathImmunities: [], damageImmunities: [], skillReplacements: [], usedThisTurn: false, cooldownReady: {},
      skills: skills.map((ability) => {
        const interpretation = data.interpretations.get(ability.id);
        return { ability, interpretation, support: abilitySupport(ability, interpretation) };
      })
    };
    unit.skills.forEach((item) => {
      const replacements = (item.support.effects || []).filter((effect) => effect.type === "ability_replacement");
      const allyApplications = (item.support.effects || []).filter((effect) => effect.type === "ally_protection_application");
      const skillApplications = (item.support.effects || []).filter((effect) => effect.type === "skill_application");
      const costReductions = (item.support.effects || []).filter((effect) => effect.type === "cost_reduction" &&
        (effect.affected_ability || effect.affected_abilities));
      const namedBonuses = (item.support.effects || []).filter((effect) =>
        effect.type === "conditional_damage_bonus" && effect.target === "enemy" && effect.affected_ability);
      const namedStunBonuses = (item.support.effects || []).filter((effect) =>
        effect.type === "conditional_damage_bonus" && /^alvo atordoado por .+$/.test(norm(effect.trigger)));
      const namedMarkPayoffs = (item.support.effects || []).filter((effect) =>
        effect.type === "conditional_damage" && /^alvo marcado por .+$/.test(norm(effect.trigger)));
      for (const effect of namedMarkPayoffs) {
        const requiredName = norm(effect.trigger).replace(/^alvo marcado por /, "");
        const markSkill = unit.skills.find((candidate) => norm(candidate.ability.name) === requiredName);
        if (!markSkill || !markSkill.support.supported ||
            !(markSkill.support.effects || []).some((entry) => entry.type === "mark")) {
          item.support = { supported: false, reason: "A habilidade de marca exigida pelo dano condicional não está disponível ou validada." };
          break;
        }
      }
      for (const effect of namedBonuses) {
        const alternate = unit.skills.find((candidate) => norm(candidate.ability.name) === norm(effect.affected_ability));
        if (!alternate || !alternate.support.supported) {
          item.support = { supported: false, reason: "A habilidade beneficiada pelo bônus não está disponível e validada no catálogo." };
          break;
        }
      }
      const namedCooldownResets = (item.support.effects || []).filter((effect) => effect.type === "cooldown_reset");
      for (const effect of namedCooldownResets) {
        const names = effect.trigger && Array.isArray(effect.affected_abilities)
          ? effect.affected_abilities : [effect.affected_ability];
        const validNames = Array.isArray(names) && names.length > 0 && names.every((name) => {
          const matches = unit.skills.filter((candidate) => norm(candidate.ability.name) === norm(name));
          return matches.length === 1 && matches[0].support.supported;
        });
        if (!validNames) {
          item.support = { supported: false,
            reason: "O reset de cooldown exige habilidades nomeadas, únicas, presentes e validadas no kit do usuário." };
          break;
        }
      }
      for (const effect of namedStunBonuses) {
        const requiredName = norm(effect.trigger).replace(/^alvo atordoado por /, "");
        const stunSkill = unit.skills.find((candidate) => norm(candidate.ability.name) === requiredName);
        if (!stunSkill || !stunSkill.support.supported ||
            !(stunSkill.support.effects || []).some((entry) => entry.type === "stun")) {
          item.support = { supported: false, reason: "A habilidade de atordoamento exigida pelo bônus não está disponível ou validada." };
          break;
        }
      }
      for (const effect of replacements) {
        const replacementName = norm(effect.affected_ability_name || effect.affected_ability || effect.evidence);
        const alternate = unit.skills.find((candidate) => norm(candidate.ability.name) === replacementName);
        if (!alternate || !alternate.support.supported) {
          item.support = { supported: false, reason: "A habilidade substituta não está disponível e validada no catálogo." };
          break;
        }
      }
      for (const effect of allyApplications) {
        const appliedName = norm(effect.affected_ability);
        const alternate = unit.skills.find((candidate) => norm(candidate.ability.name) === appliedName);
        if (!alternate || !alternate.support.supported ||
            !(alternate.support.effects || []).every((entry) => targetKind(entry) === "ally")) {
          item.support = { supported: false, reason: "A habilidade de proteção aleatória não está disponível, validada ou direcionada a aliado no catálogo." };
          break;
        }
      }
      for (const effect of skillApplications) {
        const alternate = unit.skills.find((candidate) => candidate.ability.id === effect.affected_ability_id);
        if (!alternate || !alternate.support.supported) {
          item.support = { supported: false, reason: "A habilidade aplicada após o counter não está disponível e validada no catálogo." };
          break;
        }
      }
      for (const effect of costReductions) {
        const names = Array.isArray(effect.affected_abilities) ? effect.affected_abilities :
          effect.affected_ability ? [effect.affected_ability] : [];
        const missing = names.filter((name) => !unit.skills.some((candidate) =>
          norm(candidate.ability.name) === norm(name) && candidate.support.supported));
        if (missing.length) {
          item.support = { supported: false, reason: "A redução de custo referencia habilidade ausente ou não simulável: " + missing.join(", ") + "." };
          break;
        }
      }
    });
    return unit;
  }

  function createMatch(options) {
    const data = options.data;
    const maxHealth = Math.max(1, Number(options.maxHealth) || 100);
    const random = seededRandom(options.seed || 1);
    const teams = [options.teamA, options.teamB].map((ids, index) => ({
      id: index, name: index === 0 ? (options.nameA || "Sua equipe") : (options.nameB || "Adversários"),
      members: ids.map((id) => makeUnit(id, data, maxHealth)),
      chakra: { Tai: 0, Blood: 0, Nin: 0, Gen: 0 },
      ownTurn: 0, chakraToDraw: ids.length, damageDealt: 0, damageTaken: 0, skillsUsed: 0, periodicDefenseGains: [], delayedInvulnerabilities: [],
      chakraSpent: 0, knockouts: 0, lastElimination: null
    }));
    const state = { teams, round: 1, activeSide: 0, finished: false, winner: null, log: [], random, maxRounds: options.maxRounds || 20, deathTerminations: [] };
    beginTurn(state, 0, true);
    return state;
  }

  function alive(team) { return team.members.filter((unit) => unit.alive); }
  function totalChakra(team) { return CHAKRA.reduce((sum, key) => sum + team.chakra[key], 0); }
  function drawChakra(state, team, amount) {
    for (let index = 0; index < amount; index += 1) {
      const type = CHAKRA[Math.floor(state.random() * CHAKRA.length)];
      team.chakra[type] += 1;
    }
  }
  function beginTurn(state, side, firstMove = false) {
    const team = state.teams[side];
    state.activeSide = side;
    team.ownTurn += 1;
    team.members.forEach((unit) => {
      unit.usedThisTurn = false;
      unit.cooldownFreezes = (unit.cooldownFreezes || []).filter((effect) => effect.untilOwnTurn >= team.ownTurn);
      if (unit.cooldownFreezes.length) {
        Object.keys(unit.cooldownReady || {}).forEach((abilityId) => {
          if (unit.cooldownReady[abilityId] > team.ownTurn) unit.cooldownReady[abilityId] += 1;
        });
      }
      unit.cooldownAccelerations = (unit.cooldownAccelerations || []).filter((effect) => effect.untilOwnTurn >= team.ownTurn);
      if (!unit.cooldownFreezes.length && unit.cooldownAccelerations.length) {
        const reduction = unit.cooldownAccelerations.reduce((sum, effect) => sum + effect.amount, 0);
        Object.keys(unit.cooldownReady || {}).forEach((abilityId) => {
          if (unit.cooldownReady[abilityId] > team.ownTurn) {
            unit.cooldownReady[abilityId] = Math.max(team.ownTurn + 1, unit.cooldownReady[abilityId] - reduction);
          }
        });
      }
      if (unit.damageReductionUntil < state.round) unit.damageReduction = 0;
      if (unit.shieldUntil < state.round) unit.shield = 0;
      unit.stunned = unit.stunned.filter((effect) => effect.until >= state.round);
      unit.stunImmunities = (unit.stunImmunities || []).filter((effect) => effect.until >= state.round);
      unit.effectImmunities = (unit.effectImmunities || []).filter((effect) => effect.until >= state.round);
      unit.effectSuppressions = (unit.effectSuppressions || []).filter((effect) => effect.until >= state.round);
      unit.invulnerabilityScopes = (unit.invulnerabilityScopes || []).filter((effect) => effect.until >= state.round);
      unit.targetSpecificInvulnerabilities = (unit.targetSpecificInvulnerabilities || []).filter((effect) => effect.until >= state.round);
      unit.marks = unit.marks.filter((effect) => effect.until >= state.round);
      unit.markBonuses = unit.markBonuses.filter((effect) => effect.until >= state.round);
      unit.abilityStates = unit.abilityStates.filter((effect) => effect.until >= state.round);
      unit.suppressedMechanics = unit.suppressedMechanics.filter((effect) => effect.until >= state.round);
      unit.stacks = unit.stacks.filter((effect) => effect.until === undefined || effect.until >= state.round);
      unit.reactiveEffects = unit.reactiveEffects.filter((effect) => effect.until === undefined || effect.until >= state.round);
      unit.damageTakenBonuses = (unit.damageTakenBonuses || []).filter((effect) => effect.until >= state.round);
      unit.pendingConditionalDamage = (unit.pendingConditionalDamage || []).filter((effect) => effect.until >= state.round);
      unit.deathImmunities = (unit.deathImmunities || []).filter((effect) => effect.until >= state.round);
      unit.costModifiers = unit.costModifiers.filter((effect) => effect.untilOwnTurn >= team.ownTurn);
      unit.skillReplacements = unit.skillReplacements.filter((effect) => effect.untilOwnTurn >= team.ownTurn);
      pruneSourceBoundScalars(unit, state.round);
    });
    const dueDelayedInvulnerability = (team.delayedInvulnerabilities || []).filter((effect) => effect.dueOwnTurn <= team.ownTurn);
    dueDelayedInvulnerability.forEach((effect) => {
      const candidates = alive(team);
      if (candidates.length) {
        const target = candidates[Math.floor(state.random() * candidates.length)];
        const until = effectUntil(state, side, target, effect.duration);
        addSourceBoundScalar(target, "invulnerability", effect.sourceId, effect.sourceAbilityId, until, until, state.round);
        state.log.push({ type: "delayed", round: state.round, side,
          text: target.name + " recebeu invulnerabilidade atrasada de " + effect.abilityName + "." });
      }
      team.delayedInvulnerabilities = team.delayedInvulnerabilities.filter((item) => item !== effect);
    });
    const duePeriodicDefense = (team.periodicDefenseGains || []).filter((effect) => effect.nextOwnTurn <= team.ownTurn);
    duePeriodicDefense.forEach((effect) => {
      const sourceAlive = team.members.some((unit) => unit.id === effect.sourceId && unit.alive);
      if (sourceAlive) alive(team).forEach((unit) => addSourceBoundScalar(unit, "shield", effect.sourceId,
        effect.sourceAbilityId, effect.amount, effectUntil(state, side, unit, effect.remainingTicks), state.round));
      effect.remainingTicks -= 1;
      if (effect.remainingTicks > 0) effect.nextOwnTurn = team.ownTurn + 1;
      else team.periodicDefenseGains = team.periodicDefenseGains.filter((item) => item !== effect);
    });
    team.members.forEach((unit) => {
      const dueOverTime = (unit.damageOverTime || []).filter((effect) => effect.nextOwnTurn <= team.ownTurn);
      dueOverTime.forEach((effect) => {
        if (!unit.alive || !unit.damageOverTime.includes(effect)) return;
        const sourceTeam = state.teams[effect.sourceSide];
        const sourceUnit = sourceTeam.members.find((source) => source.id === effect.sourceId);
        const dealt = applyDamage(state, sourceTeam, unit, effect.amount, effect.damageType, effect.abilityName, sourceUnit);
        state.log.push({ type: "damage_over_time", round: state.round, side: effect.sourceSide,
          text: unit.name + " recebeu " + dealt + " de dano contínuo de " + effect.abilityName + "." });
        if (!unit.damageOverTime.includes(effect)) return;
        if (effect.remainingTicks !== null) effect.remainingTicks -= 1;
        if (effect.remainingTicks !== null && effect.remainingTicks <= 0) {
          unit.damageOverTime = unit.damageOverTime.filter((item) => item !== effect);
        } else effect.nextOwnTurn = team.ownTurn + 1;
      });
      const due = unit.delayedDamage.filter((effect) => effect.dueOwnTurn <= team.ownTurn);
      unit.delayedDamage = unit.delayedDamage.filter((effect) => effect.dueOwnTurn > team.ownTurn);
      due.forEach((effect) => {
        const dealt = applyDamage(state, state.teams[effect.sourceSide], unit, effect.amount, effect.damageType, effect.abilityName,
          state.teams[effect.sourceSide].members.find((source) => source.id === effect.sourceId));
        state.log.push({ type: "delayed", round: state.round, side: effect.sourceSide,
          text: unit.name + " recebeu " + dealt + " de dano atrasado de " + effect.abilityName + "." });
      });
    });
    checkWinner(state);
    if (state.finished) return;
    const gain = firstMove ? 1 : team.chakraToDraw;
    drawChakra(state, team, gain);
    state.log.push({ type: "turn", round: state.round, side, text: team.name + " recebe " + gain + " chakra aleatório." });
  }

  function normalizedCost(ability) {
    const energy = costOf(ability);
    return energy?.map((item) => item === RANDOM ? RANDOM : item) || null;
  }
  function payCost(team, ability, extraRandom = 0) {
    const cost = normalizedCost(ability);
    if (!cost) return false;
    for (let index = 0; index < extraRandom; index += 1) cost.push(RANDOM);
    for (let index = 0; index < Math.min(-extraRandom, cost.filter((item) => item === RANDOM).length); index += 1) {
      const randomIndex = cost.lastIndexOf(RANDOM);
      if (randomIndex >= 0) cost.splice(randomIndex, 1);
    }
    const fixed = cost.filter((item) => item !== RANDOM);
    const randomCount = cost.length - fixed.length;
    const required = { Tai: 0, Blood: 0, Nin: 0, Gen: 0 };
    fixed.forEach((item) => { if (CHAKRA.includes(item)) required[item] += 1; });
    if (CHAKRA.some((key) => team.chakra[key] < required[key])) return false;
    const remaining = Object.fromEntries(CHAKRA.map((key) => [key, team.chakra[key] - required[key]]));
    if (CHAKRA.reduce((sum, key) => sum + remaining[key], 0) < randomCount) return false;
    CHAKRA.forEach((key) => { team.chakra[key] = remaining[key]; });
    if (Number.isFinite(team.chakraSpent)) team.chakraSpent += cost.length;
    let left = randomCount;
    for (const key of CHAKRA) {
      const spend = Math.min(team.chakra[key], left);
      team.chakra[key] -= spend;
      left -= spend;
    }
    return true;
  }
  function extraCostFor(unit, ability, ownTurn) {
    return (unit.costModifiers || []).filter((item) =>
      item.abilityId === ability.id && item.untilOwnTurn >= ownTurn)
      .reduce((sum, item) => sum + item.amount, 0);
  }
  function canPay(team, ability, unit) {
    const copy = { chakra: { ...team.chakra } };
    return payCost(copy, ability, unit ? extraCostFor(unit, ability, team.ownTurn) : 0);
  }

  function targetOptions(state, side, effect) {
    const kind = targetKind(effect);
    const own = state.teams[side], enemy = state.teams[1 - side];
    if (/all_enemies|all_other_enemies|^enemies$/.test(kind)) return alive(enemy);
    if (/enemy|attacking_enemy|countered_enemy|primary_enemy/.test(kind)) return alive(enemy);
    if (/self/.test(kind) && !/ally/.test(kind)) return own.members.filter((unit) => unit.alive);
    if (/ally|team/.test(kind)) return alive(own);
    return [];
  }

  function parseTarget(unitId, state, side, effect) {
    const options = targetOptions(state, side, effect);
    if (targetKind(effect) === "all_other_enemies") return options.filter((item) => item.id !== unitId);
    if (["all_enemies", "enemies"].includes(targetKind(effect))) return options;
    if (["self_and_allies", "team", "all_allies"].includes(targetKind(effect))) return options;
    if (unitId && options.some((item) => item.id === unitId)) return options.filter((item) => item.id === unitId);
    if (/self/.test(targetKind(effect)) && !/ally/.test(targetKind(effect))) {
      const self = state.teams[side].members.find((item) => item.alive);
      return self ? [self] : [];
    }
    return [];
  }

  function durationRemaining(effect, round) {
    const turns = duration(effect.duration);
    return turns === 99 ? 99 : Math.max(1, turns || 1);
  }
  // Team 0 acts before team 1 in each round. When team 1 applies a timed
  // effect, team 0 has already acted, so the effect must survive into the
  // next round whether it protects an ally or targets an enemy.
  function effectUntil(state, sourceSide, targetUnit, turns) {
    const nextRoundOffset = sourceSide === 1 ? 1 : 0;
    return state.round + turns - 1 + nextRoundOffset;
  }

  function refreshSourceBoundScalars(unit, kinds) {
    const states = unit.sourceBoundStates || [];
    const selected = new Set(kinds || []);
    const base = unit.sourceBoundBase || {};
    const refresh = (kind, valueKey, untilKey, combine) => {
      if (!selected.has(kind)) return;
      const entries = states.filter((item) => item.kind === kind && item.value > 0);
      const baseline = base[kind]?.value || 0;
      const values = [...(baseline > 0 ? [baseline] : []), ...entries.map((item) => item.value)];
      unit[valueKey] = values.length ? combine(values) : 0;
      if (untilKey) {
        const expiries = [...(base[kind]?.until > 0 ? [base[kind].until] : []), ...entries.map((item) => item.until)];
        unit[untilKey] = expiries.length ? Math.max(...expiries) : 0;
      }
    };
    refresh("invulnerability", "invulnerableUntil", null, (values) => Math.max(...values));
    refresh("damage_reduction", "damageReduction", "damageReductionUntil", (values) => Math.max(...values));
    refresh("shield", "shield", "shieldUntil", (values) => values.reduce((sum, value) => sum + value, 0));
    refresh("damage_dealt_reduction", "damageDealtReduction", "damageDealtReductionUntil", (values) => Math.max(...values));
  }

  function pruneSourceBoundScalars(unit, round) {
    const states = unit.sourceBoundStates || [];
    const expiredKinds = new Set(states.filter((item) => item.until < round).map((item) => item.kind));
    const base = unit.sourceBoundBase || {};
    Object.keys(base).forEach((kind) => {
      if (base[kind].until > 0 && base[kind].until < round) {
        base[kind] = { value: 0, until: 0 };
        expiredKinds.add(kind);
      }
    });
    if (!expiredKinds.size) return;
    unit.sourceBoundStates = states.filter((item) => item.until >= round);
    refreshSourceBoundScalars(unit, [...expiredKinds]);
  }

  function addSourceBoundScalar(unit, kind, sourceId, abilityId, value, until, round) {
    pruneSourceBoundScalars(unit, round);
    if (!Array.isArray(unit.sourceBoundStates)) unit.sourceBoundStates = [];
    if (!unit.sourceBoundBase) unit.sourceBoundBase = {};
    if (!Object.prototype.hasOwnProperty.call(unit.sourceBoundBase, kind)) {
      const values = {
        invulnerability: ["invulnerableUntil", null],
        damage_reduction: ["damageReduction", "damageReductionUntil"],
        shield: ["shield", "shieldUntil"],
        damage_dealt_reduction: ["damageDealtReduction", "damageDealtReductionUntil"]
      };
      const [valueKey, untilKey] = values[kind];
      unit.sourceBoundBase[kind] = { value: unit[valueKey] || 0, until: untilKey ? (unit[untilKey] || 0) : (unit[valueKey] || 0) };
    }
    unit.sourceBoundStates.push({ kind, sourceId, sourceAbilityId: abilityId, value, until });
    refreshSourceBoundScalars(unit, [kind]);
  }

  function consumeSourceBoundShield(unit, amount) {
    let remaining = amount;
    const base = unit.sourceBoundBase?.shield;
    if (base && remaining > 0) {
      const consumed = Math.min(base.value, remaining);
      base.value -= consumed;
      remaining -= consumed;
    }
    const states = unit.sourceBoundStates || [];
    for (const state of states) {
      if (state.kind !== "shield" || remaining <= 0) continue;
      const consumed = Math.min(state.value, remaining);
      state.value -= consumed;
      remaining -= consumed;
    }
    unit.sourceBoundStates = states.filter((item) => item.kind !== "shield" || item.value > 0);
    refreshSourceBoundScalars(unit, ["shield"]);
  }

  function resolveTargetDeathCooldownResets(state, target) {
    const triggers = (target.reactiveEffects || []).filter((item) =>
      item.type === "target_death_cooldown_reset" && !item.consumed);
    for (const trigger of triggers) {
      const source = state.teams[trigger.sourceSide]?.members.find((unit) =>
        unit.id === trigger.sourceId && unit.alive);
      if (source) {
        const matches = source.skills.filter((item) =>
          norm(item.ability.name) === norm(trigger.affectedAbility));
        if (matches.length === 1) {
          const abilityId = matches[0].ability.id;
          const own = state.teams[trigger.sourceSide];
          if (Number.isFinite(source.cooldownReady[abilityId]) &&
              source.cooldownReady[abilityId] > own.ownTurn) {
            source.cooldownReady[abilityId] = own.ownTurn;
            state.log.push({ type: "reactive", round: state.round, side: trigger.sourceSide,
              text: source.name + " reiniciou o cooldown de " + matches[0].ability.name +
                " porque " + target.name + " foi derrotado." });
          }
        }
      }
      trigger.consumed = true;
    }
    target.reactiveEffects = (target.reactiveEffects || []).filter((item) =>
      item.type !== "target_death_cooldown_reset");
  }

  function terminateAbilityEffectsOnSourceDeath(state, sourceId) {
    const rules = (state.deathTerminations || []).filter((item) => item.sourceId === sourceId);
    if (!rules.length) return;
    const collections = ["stunned", "marks", "markBonuses", "damageBonuses", "stacks",
      "abilityStates", "costModifiers", "suppressedMechanics", "delayedDamage",
      "reactiveEffects", "deathImmunities", "damageImmunities", "skillReplacements", "damageOverTime"];
    state.teams.flatMap((team) => team.members).forEach((unit) => {
      pruneSourceBoundScalars(unit, state.round);
      collections.forEach((key) => {
        if (Array.isArray(unit[key])) unit[key] = unit[key].filter((effect) =>
          !rules.some((rule) => effect.sourceId === sourceId &&
            (effect.sourceAbilityId || effect.abilityId || effect.fromAbilityId) === rule.abilityId));
      });
      const removedScalars = (unit.sourceBoundStates || []).filter((effect) =>
        effect.sourceId === sourceId && rules.some((rule) => rule.abilityId === effect.sourceAbilityId));
      if (removedScalars.length) {
        const kinds = [...new Set(removedScalars.map((effect) => effect.kind))];
        unit.sourceBoundStates = unit.sourceBoundStates.filter((effect) => !removedScalars.includes(effect));
        refreshSourceBoundScalars(unit, kinds);
      }
    });
    state.deathTerminations = state.deathTerminations.filter((item) => item.sourceId !== sourceId);
  }

  function applyDamage(state, sourceTeam, target, amount, kind, abilityName, sourceUnit = null, skipReactions = false, nonlethal = false, bypassInvulnerability = false) {
    if (!target?.alive) return 0;
    pruneSourceBoundScalars(target, state.round);
    if (target.invulnerableUntil >= state.round && !bypassInvulnerability) return 0;
    if (!bypassInvulnerability && (target.targetSpecificInvulnerabilities || []).some((effect) =>
        effect.until >= state.round && effect.enemyId === sourceUnit?.id)) return 0;
    if ((target.damageImmunities || []).some((effect) => effect.until >= state.round &&
        (effect.scope === "all" || (effect.scope === "affliction" && kind === "affliction_damage")))) return 0;
    if (target.shieldUntil < state.round) target.shield = 0;
    if (target.damageReductionUntil < state.round) target.damageReduction = 0;
    const damageSourceSide = sourceUnit
      ? state.teams.findIndex((team) => team.members.some((unit) => unit.id === sourceUnit.id))
      : -1;
    const targetBonus = (target.damageTakenBonuses || []).filter((item) =>
      item.until >= state.round && item.sourceId === sourceUnit?.id && item.sourceSide === damageSourceSide)
      .reduce((sum, item) => sum + item.amount, 0);
    let remaining = amount + targetBonus;
    if (kind !== "affliction_damage" && sourceUnit?.damageDealtReductionUntil >= state.round) {
      remaining = Math.max(0, remaining - (sourceUnit.damageDealtReduction || 0));
    }
    if (kind !== "affliction_damage") {
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, remaining);
        if ((target.sourceBoundStates || []).some((item) => item.kind === "shield")) {
          consumeSourceBoundShield(target, absorbed);
        } else target.shield -= absorbed;
        remaining -= absorbed;
      }
      const reductionSuppressed = (target.suppressedMechanics || []).some((item) =>
        item.mechanic === "damage_reduction" && item.until >= state.round);
      if (kind === "damage" && remaining > 0 && target.damageReduction > 0 && !reductionSuppressed) {
        remaining = Math.max(0, remaining - target.damageReduction);
      }
    }
    const deathProtected = (target.deathImmunities || []).some((effect) => effect.until >= state.round);
    const dealt = Math.min(Math.max(0, target.hp - (deathProtected || nonlethal ? 1 : 0)), remaining);
    const wasAlive = target.hp > 0;
    target.hp -= dealt;
    target.alive = target.hp > 0;
    if (wasAlive && !target.alive) { target.deathRound = state.round; resolveTargetDeathCooldownResets(state, target); terminateAbilityEffectsOnSourceDeath(state, target.id); }
    sourceTeam.damageDealt += dealt;
    target.damageTaken += dealt;
    if (wasAlive && !target.alive) {
      sourceTeam.knockouts += 1;
      sourceTeam.lastElimination = { target: target.name, ability: abilityName || "Habilidade desconhecida" };
    }
    if (dealt > 0 && !skipReactions) {
      const sourceSide = sourceUnit ? state.teams.findIndex((team) => team.members.some((unit) => unit.id === sourceUnit.id)) : -1;
      const reactions = (target.reactiveEffects || []).filter((item) =>
        item.mode === "marked_target" && item.sourceSide === sourceSide && item.until >= state.round);
      reactions.forEach((item) => {
        const stack = (target.stacks || []).find((entry) => norm(entry.name) === norm(item.stackName) &&
          entry.sourceSide === item.sourceSide && entry.until >= state.round);
        if (!stack || stack.count <= 0) return;
        stack.count -= 1;
        if (stack.count <= 0) target.stacks = target.stacks.filter((entry) => entry !== stack);
        const reactiveDealt = applyDamage(state, sourceTeam, target, item.amount, item.damageType,
          item.abilityName, sourceUnit, true);
        state.log.push({ type: "reactive", round: state.round, side: item.sourceSide,
          text: target.name + " consumiu 1 " + item.stackName + " e recebeu " + reactiveDealt +
            " de dano reativo de " + item.abilityName + "." });
        if (!(target.stacks || []).some((entry) => norm(entry.name) === norm(item.stackName) &&
            entry.sourceSide === item.sourceSide && entry.count > 0)) {
          target.reactiveEffects = target.reactiveEffects.filter((entry) => entry !== item);
        }
      });
    }
    return dealt;
  }

  function applyEffect(state, side, actor, ability, effect, targetId) {
    const own = state.teams[side], enemy = state.teams[1 - side];
    const target = targetKind(effect);
    let targets = /^self$/.test(target) ? [actor] : parseTarget(targetId, state, side, effect);
    const requestedTargetCount = targets.length;
    const type = norm(effect.type);
    const amount = number(effect.amount);
    if (type === "cooldown_reset" && target === "self_ability" &&
        /alvo morrer|target dies|target death/.test(norm(effect.trigger || ""))) {
      const named = actor.skills.filter((item) => norm(item.ability.name) === norm(effect.affected_ability));
      if (named.length !== 1) return [];
      const selected = targets.filter((targetUnit) => targetUnit.id !== actor.id && targetUnit.alive);
      selected.forEach((targetUnit) => targetUnit.reactiveEffects.push({
        type: "target_death_cooldown_reset", mode: "marked_target",
        sourceId: actor.id, sourceSide: side, sourceAbilityId: ability.id,
        affectedAbility: named[0].ability.name, consumed: false
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: "reset de " + named[0].ability.name + " armado até a morte deste alvo" }));
    }
    if (type === "cooldown_reset" && target === "self_ability" && !effect.trigger) {
      const named = actor.skills.filter((item) => norm(item.ability.name) === norm(effect.affected_ability));
      if (named.length !== 1) return [];
      const abilityId = named[0].ability.id;
      if (Number.isFinite(actor.cooldownReady[abilityId]) && actor.cooldownReady[abilityId] > own.ownTurn) {
        actor.cooldownReady[abilityId] = own.ownTurn;
        state.log.push({ type: "effect", round: state.round, side,
          text: actor.name + " reiniciou o cooldown de " + named[0].ability.name + "." });
        return [{ target: actor.name, effect: type, value: named[0].ability.name + " pronto para uso" }];
      }
      return [];
    }
    const bypassInvulnerability = (actor.skills.find((item) => item.ability.id === ability.id)?.support.effects || [])
      .some((entry) => entry.type === "mechanic_piercing");
    // effect_immunity is not invulnerability: only non-damage effects from the opposing side are filtered.
    if (type === "stun") targets = targets.filter((targetUnit) =>
      !(targetUnit.stunImmunities || []).some((immunity) => immunity.until >= state.round && immunity.sourceSide === 1 - side));
    targets = targets.filter((targetUnit) => !(targetUnit.invulnerabilityScopes || []).some((immunity) =>
      immunity.until >= state.round && immunity.sourceSide === 1 - side &&
      abilityMatchesClassScope(ability, immunity.scope)));
    if (!DAMAGE_EFFECT_TYPES.has(type)) {
      targets = targets.filter((targetUnit) => !(targetUnit.effectImmunities || []).some((immunity) =>
        immunity.until >= state.round && immunity.sourceSide === 1 - side &&
        immunity.scope === "all_except_damage"));
    }
    // Do not let a fallback target selector re-add units that immunity just excluded.
    if (requestedTargetCount > 0 && targets.length === 0) return [];
    if (["damage", "piercing_damage", "affliction_damage"].includes(type)) {
      const selected = targets.length ? targets : (/all_enemies|all_other_enemies/.test(targetKind(effect)) ? alive(enemy) : []);
      const damageKind = effect.damage_type === "piercing" ? "piercing_damage" :
        effect.damage_type === "affliction" ? "affliction_damage" : type;
      return selected.map((target) => {
        const base = applyDamage(state, own, target, amount, damageKind, ability.name, actor, false, false, bypassInvulnerability);
        const markBonuses = (target.markBonuses || []).filter((bonus) => bonus.until >= state.round &&
          bonus.abilityIds.includes(ability.id) && target.marks.some((mark) => mark.sourceAbilityId === bonus.sourceAbilityId && mark.until >= state.round));
        const ownBonuses = actor.abilityStates.filter((bonus) => bonus.mode === "damage_bonus" &&
          bonus.abilityId === ability.id && bonus.until >= state.round);
        const preparedBonuses = (target.damageBonuses || []).filter((bonus) =>
          bonus.abilityId === ability.id && bonus.sourceSide === side &&
          bonus.untilSourceOwnTurn >= own.ownTurn && !bonus.consumed);
        const extra = markBonuses.reduce((sum, bonus) => sum + bonus.amount, 0) +
          ownBonuses.reduce((sum, bonus) => sum + bonus.amount, 0) +
          preparedBonuses.reduce((sum, bonus) => sum + bonus.amount, 0);
        preparedBonuses.forEach((bonus) => { bonus.consumed = true; });
        const bonusDamage = extra ? applyDamage(state, own, target, extra, damageKind, ability.name, actor) : 0;
        return { target: target.name, effect: type, value: base + bonusDamage, baseDamage: base, conditionalBonus: bonusDamage };
      });
    }
    if (type === "execute" || type === "instant_kill") {
      const selected = targets.length ? targets : [];
      const threshold = number(effect.threshold);
      const bypassInvulnerability = (actor.skills.find((item) => item.ability.id === ability.id)?.support.effects || [])
        .some((item) => item.type === "mechanic_piercing" && /invulner/i.test(String(item.evidence || "")));
      return selected.map((targetUnit) => {
        const deathProtected = (targetUnit.deathImmunities || []).some((item) => item.until >= state.round);
        if (targetUnit.hp > threshold || deathProtected ||
            (targetUnit.invulnerableUntil >= state.round && !bypassInvulnerability)) {
          return { target: targetUnit.name, effect: type, value: "não executado" };
        }
        targetUnit.hp = 0;
        targetUnit.alive = false;
        targetUnit.deathRound = state.round;
        resolveTargetDeathCooldownResets(state, targetUnit);
        terminateAbilityEffectsOnSourceDeath(state, targetUnit.id);
        own.knockouts += 1;
        own.lastElimination = { target: targetUnit.name, ability: ability.name };
        return { target: targetUnit.name, effect: type, value: "KO instantâneo" };
      });
    }
    if (type === "ability_unlock") {
      actor.abilityStates.push({ sourceId: actor.id, sourceAbilityId: ability.id, abilityId: effect.affected_ability_id, sourceAbilityName: ability.name,
        until: effectUntil(state, side, actor, durationRemaining(effect, state.round)) });
      return [{ target: actor.name, effect: type, value: effect.affected_ability_id }];
    }
    if (type === "ability_requirement") return [];
    if (type === "effect_suppression") {
      if (effect.scope !== "non_damage_effects") return [];
      targets.forEach((targetUnit) => {
        const until = effectUntil(state, side, targetUnit, durationRemaining(effect, state.round));
        targetUnit.effectSuppressions = (targetUnit.effectSuppressions || []).filter((item) =>
          !(item.sourceId === actor.id && item.sourceAbilityId === ability.id));
        targetUnit.effectSuppressions.push({ sourceId: actor.id, sourceSide: side,
          sourceAbilityId: ability.id, scope: effect.scope, abilityScope: effect.ability_scope, until });
      });
      return targets.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: "efeitos não-danosos da próxima habilidade " + (effect.ability_scope === "non_mental" ? "não-mental " : "") + "suprimidos" }));
    }
    if (type === "effect_immunity") {
      if (effect.scope !== "all_except_damage") return [];
      const until = effectUntil(state, side, actor, durationRemaining(effect, state.round));
      actor.effectImmunities = (actor.effectImmunities || []).filter((item) =>
        !(item.sourceAbilityId === ability.id && item.sourceId === actor.id));
      actor.effectImmunities.push({ sourceId: actor.id, sourceSide: side, sourceAbilityId: ability.id,
        scope: effect.scope, until });
      return [{ target: actor.name, effect: type, value: "ignora efeitos exceto dano por " + durationRemaining(effect, state.round) + " turno(s)" }];
    }
    if (type === "effect_removal") {
      const sideOf = (unit) => state.teams.findIndex((team) => team.members.some((member) => member.id === unit.id));
      const sourceSideOf = (entry) => {
        if (Number.isInteger(entry?.sourceSide)) return entry.sourceSide;
        if (!entry?.sourceId) return -1;
        return state.teams.findIndex((team) => team.members.some((member) => member.id === entry.sourceId));
      };
      const removed = [];
      targets.forEach((targetUnit) => {
        if (effect.scope === "offensive_abilities" || effect.scope === "defensive_abilities") {
          const matching = targetUnit.skills.filter((item) => effect.scope === "offensive_abilities"
            ? abilityClassProfile(item.ability).offensive
            : abilityClassProfile(item.ability).traits.includes("helpful"));
          const before = new Set(targetUnit.removedAbilityIds || []);
          matching.forEach((item) => {
            if (!before.has(item.ability.id)) targetUnit.removedAbilityIds.push(item.ability.id);
          });
          const count = targetUnit.removedAbilityIds.length - before.size;
          removed.push({ target: targetUnit.name, effect: type,
            value: count + " habilidade(s) " + (effect.scope === "offensive_abilities" ? "ofensiva(s)" : "defensiva(s)") + " removida(s)" });
          return;
        }
        if (effect.scope !== "all_offensive_effects") return;
        const targetSide = sideOf(targetUnit);
        if (targetSide < 0) return;
        const collections = ["stunned", "marks", "markBonuses", "damageBonuses", "stacks",
          "costModifiers", "suppressedMechanics", "effectSuppressions", "delayedDamage", "damageOverTime", "reactiveEffects", "damageTakenBonuses", "pendingConditionalDamage", "cooldownFreezes"];
        let count = 0;
        collections.forEach((key) => {
          const entries = Array.isArray(targetUnit[key]) ? targetUnit[key] : [];
          const kept = entries.filter((entry) => sourceSideOf(entry) !== 1 - targetSide);
          count += entries.length - kept.length;
          targetUnit[key] = kept;
        });
        pruneSourceBoundScalars(targetUnit, state.round);
        const sourceBound = targetUnit.sourceBoundStates || [];
        const removedBound = sourceBound.filter((entry) =>
          entry.kind === "damage_dealt_reduction" && sourceSideOf(entry) === 1 - targetSide);
        if (removedBound.length) {
          targetUnit.sourceBoundStates = sourceBound.filter((entry) => !removedBound.includes(entry));
          refreshSourceBoundScalars(targetUnit, ["damage_dealt_reduction"]);
          count += removedBound.length;
        }
        removed.push({ target: targetUnit.name, effect: type, value: count + " efeito(s) ofensivo(s) removido(s)" });
      });
      return removed;
    }
    if (type === "area_damage_over_time" || type === "damage_over_time") {
      const selected = targets.length ? targets : (/all_enemies|all_other_enemies/.test(target) ? alive(enemy) : []);
      const turns = duration(effect.duration);
      const damageType = norm(effect.damage_type ||
        (/affliction|aflitivo|aflitiva/i.test(String(effect.evidence || "")) ? "affliction" :
          /piercing|perfurante/i.test(String(effect.evidence || "")) ? "piercing" : "damage"));
      const targetTeam = state.teams[1 - side];
      selected.forEach((targetUnit) => targetUnit.damageOverTime.push({
        sourceId: actor.id, sourceAbilityId: ability.id, sourceSide: side,
        abilityName: ability.name, amount, damageType: damageType === "piercing" ? "piercing_damage" :
          damageType === "affliction" ? "affliction_damage" : "damage",
        remainingTicks: turns === 99 ? null : turns,
        nextOwnTurn: targetTeam.ownTurn + 1
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: turns === 99 ? "permanente" : turns + " turno(s)" }));
    }
    if (type === "delayed_damage") {
      const selected = targets.length ? targets : (/all_enemies/.test(target) ? alive(enemy) : []);
      const targetTeam = state.teams[1 - side];
      selected.forEach((targetUnit) => targetUnit.delayedDamage.push({
        sourceId: actor.id, sourceAbilityId: ability.id, amount,
        damageType: effect.damage_type === "piercing" ? "piercing_damage" :
          effect.damage_type === "affliction" ? "affliction_damage" : "damage",
        sourceSide: side, abilityName: ability.name, dueOwnTurn: targetTeam.ownTurn + 1
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "próximo turno" }));
    }
    if (type === "mechanic_suppression") {
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => {
        const until = effectUntil(state, side, targetUnit, durationRemaining(effect, state.round));
        targetUnit.suppressedMechanics.push({ sourceId: actor.id, sourceSide: side, sourceAbilityId: ability.id,
        mechanic: effect.suppression, until
        });
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: effect.suppression + " por " + durationRemaining(effect, state.round) + " turno(s)" }));
    }
    if (type === "ability_replacement") {
      const replacementName = norm(effect.affected_ability_name || effect.affected_ability || effect.evidence);
      const alternate = actor.skills.find((item) => norm(item.ability.name) === replacementName);
      if (!alternate) return [];
      const team = state.teams[side];
      const turns = duration(effect.duration);
      actor.skillReplacements = actor.skillReplacements.filter((item) =>
        item.fromAbilityId !== ability.id && item.toAbilityId !== ability.id &&
        item.fromAbilityId !== alternate.ability.id && item.toAbilityId !== alternate.ability.id);
      actor.skillReplacements.push({ sourceId: actor.id, sourceAbilityId: ability.id, fromAbilityId: ability.id, toAbilityId: alternate.ability.id,
        untilOwnTurn: team.ownTurn + turns });
      return [{ target: actor.name, effect: type, value: ability.name + " substituída por " + alternate.ability.name }];
    }
    if (type === "effect_termination") {
      const trigger = norm(effect.trigger);
      if (/morte|morrer|morto|dies|death/.test(trigger)) {
        if (!state.deathTerminations.some((item) => item.sourceId === actor.id && item.abilityId === ability.id)) {
          state.deathTerminations.push({ sourceId: actor.id, sourceSide: side, abilityId: ability.id });
        }
      }
      if (/counter bem-sucedido|ap[oó]s counterar o primeiro atacante|nova habilidade do alvo counterada/.test(trigger)) {
        state.teams.flatMap((team) => team.members).forEach((unit) => {
          unit.reactiveEffects.forEach((reactive) => {
            if (reactive.abilityId === ability.id && reactive.sourceId === actor.id &&
                reactive.sourceSide === side) reactive.terminateOnCounter = true;
          });
        });
      }
      return [];
    }
    if (type === "mark") {
      const selected = targets.length ? targets : parseTarget(targetId, state, side, effect);
      selected.forEach((targetUnit) => targetUnit.marks.push({ sourceId: actor.id, sourceAbilityId: ability.id, sourceAbilityName: ability.name, sourceSide: side,
        until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round)) }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: durationRemaining(effect, state.round) + " turno(s)" }));
    }
    if (type === "enemy_mark") {
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => targetUnit.marks.push({
        sourceId: actor.id, sourceAbilityId: ability.id, sourceAbilityName: ability.name, sourceSide: side,
        until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round))
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "marcado" }));
    }
    if (type === "reactive_stack_application") {
      const selected = targets.length ? targets : alive(enemy).filter((targetUnit) =>
        targetUnit.marks.some((mark) => mark.sourceAbilityId === ability.id && mark.sourceSide === side));
      selected.forEach((targetUnit) => targetUnit.reactiveEffects.push({
        type: "reactive_stack_application", mode: "marked_actor", sourceId: actor.id,
        sourceSide: side, abilityId: ability.id, abilityName: ability.name,
        affectedAbility: effect.affected_ability, amount, trigger: effect.trigger,
        scope: ["offensive"], until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round))
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "gatilho reativo armado" }));
    }
    if (type === "mechanic_piercing") return [{ target: actor.name, effect: type, value: "ignora invulnerabilidade ao causar dano" }];
    if (type === "stack_application") {
      const stackName = String(effect.affected_ability || "");
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => {
        const existing = targetUnit.stacks.find((item) => norm(item.name) === norm(stackName) && item.sourceSide === side);
        if (existing) existing.count += amount;
        else targetUnit.stacks.push({ name: stackName, count: amount, sourceSide: side, sourceId: actor.id, sourceAbilityId: ability.id });
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "+" + amount + " " + stackName }));
    }
    if (type === "stack_consumption") {
      const stackName = String(effect.resource || "");
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => {
        const count = (targetUnit.stacks || []).filter((item) => norm(item.name) === norm(stackName))
          .reduce((sum, item) => sum + item.count, 0);
        targetUnit.stackHistory[ability.id] = count;
        targetUnit.stacks = targetUnit.stacks.filter((item) => norm(item.name) !== norm(stackName));
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: targetUnit.stackHistory[ability.id] + " " + stackName }));
    }
    if (type === "destructible_defense_destruction") {
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => {
        targetUnit.shield = 0;
        targetUnit.shieldUntil = 0;
        targetUnit.sourceBoundStates = (targetUnit.sourceBoundStates || []).filter((item) => item.kind !== "shield");
        if (targetUnit.sourceBoundBase?.shield) targetUnit.sourceBoundBase.shield = { value: 0, until: 0 };
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "defesa destrutível removida" }));
    }
    if (type === "damage_reduction_debuff") {
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => {
        const until = effectUntil(state, side, targetUnit, durationRemaining(effect, state.round));
        addSourceBoundScalar(targetUnit, "damage_dealt_reduction", actor.id, ability.id, amount, until, state.round);
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: amount + " a menos de dano não-affliction" }));
    }
    if (type === "counter_immunity") return [{ target: actor.name, effect: type, value: "imune a counter" }];
    if (type === "stack_gain") {
      const stackName = String(effect.resource || "");
      const existing = actor.stacks.find((item) => norm(item.name) === norm(stackName) && item.sourceSide === side);
      if (existing) existing.count += amount;
      else actor.stacks.push({ name: stackName, count: amount, sourceSide: side, sourceId: actor.id, sourceAbilityId: ability.id });
      return [{ target: actor.name, effect: type, value: "+" + amount + " " + stackName }];
    }
    if (type === "effect_application" && effect.affected_ability === "Venom Stack" && target === "attacking_enemy") {
      const selected = targets.length ? targets : alive(enemy);
      selected.forEach((targetUnit) => targetUnit.reactiveEffects.push({
        type: "reactive_stack_application", mode: "marked_actor", sourceId: actor.id,
        sourceSide: side, abilityId: ability.id, abilityName: ability.name,
        affectedAbility: "Venom Stack", amount: 1, trigger: effect.trigger,
        scope: [], until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round)), consumed: false
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "Venom Stack reativo armado" }));
    }
    if (type === "effect_application" && effect.affected_ability === "Needle Marks") {
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => {
        const until = effectUntil(state, side, targetUnit, durationRemaining(effect, state.round));
        const existing = targetUnit.stacks.find((item) => norm(item.name) === "needle marks" && item.sourceSide === side);
        if (existing) { existing.count += amount; existing.until = Math.max(existing.until || 0, until); }
        else targetUnit.stacks.push({ name: "Needle Marks", count: amount, sourceSide: side, sourceId: actor.id, sourceAbilityId: ability.id, until });
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "+" + amount + " Needle Marks" }));
    }
    if (type === "ally_protection_application") {
      const alternate = actor.skills.find((item) => norm(item.ability.name) === norm(effect.affected_ability));
      if (!alternate || !alternate.support.supported) return [];
      const candidates = alive(own).filter((unit) => unit.id !== actor.id);
      if (!candidates.length) return [];
      const targetUnit = candidates[Math.floor(state.random() * candidates.length)];
      const outcomes = alternate.support.effects.flatMap((entry) =>
        applyEffect(state, side, actor, alternate.ability, entry, targetUnit.id));
      return [{ target: targetUnit.name, effect: type, value: "aplicou " + alternate.ability.name, outcomes }];
    }
    if (type === "effect_application") {
      const stackName = String(effect.affected_ability || "");
      if (stackName !== "Venom Stack") return [];
      const stackCount = (unit) => (unit.stacks || []).filter((item) => norm(item.name) === norm(stackName))
        .reduce((sum, item) => sum + item.count, 0);
      if (target === "all_other_enemies") {
        const primary = enemy.members.find((unit) => unit.id === targetId);
        const previous = primary?.stackHistory?.[ability.id] ?? 0;
        if (norm(effect.trigger) === "alvo já possuir venom stack" && previous <= 0) return [];
      }
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => {
        if (target === "enemy") targetUnit.stackHistory[ability.id] = stackCount(targetUnit);
        const existing = targetUnit.stacks.find((item) => norm(item.name) === norm(stackName) &&
          item.sourceSide === side);
        if (existing) existing.count += 1;
        else targetUnit.stacks.push({ name: stackName, count: 1, sourceSide: side, sourceId: actor.id, sourceAbilityId: ability.id });
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: stackName + " aplicado" }));
    }
    if (type === "cost_increase") {
      const turns = duration(effect.duration);
      if (target === "self_ability") {
        actor.costModifiers.push({ sourceId: actor.id, sourceAbilityId: ability.id, abilityId: ability.id, amount, resource: effect.resource,
          untilOwnTurn: own.ownTurn + turns });
        return [{ target: actor.name, effect: type, value: "+" + amount + " chakra aleatório por " + turns + " turno(s)" }];
      }
      const affected = targets.flatMap((targetUnit) => (targetUnit.skills || [])
        .filter((skill) => target === "enemy_abilities" || abilityMatchesClassScope(skill.ability, "offensive"))
        .map((skill) => ({ targetUnit, ability: skill.ability })));
      affected.forEach(({ targetUnit, ability: affectedAbility }) => {
        const targetTeam = state.teams.find((team) => team.members.some((member) => member.id === targetUnit.id));
        targetUnit.costModifiers.push({ sourceId: actor.id, sourceAbilityId: ability.id, abilityId: affectedAbility.id,
          amount, resource: effect.resource, untilOwnTurn: targetTeam.ownTurn + turns });
      });
      return [...new Set(affected.map((item) => item.targetUnit))].map((targetUnit) => ({
        target: targetUnit.name, effect: type,
        value: "+" + amount + " chakra aleatório nas habilidades elegíveis por " + turns + " turno(s)"
      }));
    }
    if (type === "cost_reduction") {
      const turns = duration(effect.duration);
      const named = Array.isArray(effect.affected_abilities) ? effect.affected_abilities :
        effect.affected_ability ? [effect.affected_ability] : [];
      let affected = named.length
        ? actor.skills.filter((item) => named.some((name) => norm(name) === norm(item.ability.name)) && item.support.supported)
        : actor.skills.filter((item) => item.support.supported);
      if (target === "self_ability" && !named.length) affected = affected.filter((item) => item.ability.id === ability.id);
      if (target === "other_self_abilities") affected = affected.filter((item) => item.ability.id !== ability.id);
      affected.forEach((item) => actor.costModifiers.push({ sourceId: actor.id, sourceAbilityId: ability.id,
        abilityId: item.ability.id, amount: -amount, resource: effect.resource, untilOwnTurn: own.ownTurn + turns }));
      return [{ target: actor.name, effect: type,
        value: "-" + amount + " chakra aleatório em " + affected.map((item) => item.ability.name).join(", ") +
          " por " + turns + " turno(s)" }];
    }
    if (type === "conditional_damage") {
      const namedAbilityWindow = norm(effect.trigger).match(/^(.+) usado no alvo dentro de (\d+) turnos?$/);
      if (namedAbilityWindow) {
        const requiredAbilityName = namedAbilityWindow[1].trim();
        const turns = Number(namedAbilityWindow[2]);
        const selected = targets.length ? targets : [];
        selected.forEach((targetUnit) => targetUnit.pendingConditionalDamage.push({
          sourceId: actor.id, sourceSide: side, sourceAbilityId: ability.id,
          sourceAbilityName: ability.name, requiredAbilityName, amount,
          damageType: effect.damage_type === "piercing" ? "piercing_damage" :
            effect.damage_type === "affliction" ? "affliction_damage" : "damage",
          until: effectUntil(state, side, targetUnit, turns)
        }));
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: amount + " de dano preparado para " + requiredAbilityName + " por " + turns + " turno(s)" }));
      }
      const namedMark = norm(effect.trigger).match(/^alvo marcado por (.+)$/);
      if (namedMark) {
        const requiredName = namedMark[1].trim();
        const selected = targets.length ? targets : [];
        return selected.filter((targetUnit) => targetUnit.marks.some((mark) =>
          norm(mark.sourceAbilityName) === requiredName && mark.until >= state.round))
          .map((targetUnit) => ({ target: targetUnit.name, effect: type,
            value: applyDamage(state, own, targetUnit, amount, effect.damage_type === "piercing" ? "piercing_damage" :
              effect.damage_type === "affliction" ? "affliction_damage" : "damage", ability.name, actor),
            conditional: true }));
      }
      const healthThreshold = norm(effect.trigger).match(/^inimigo com (\d+) de vida ou menos$/);
      if (healthThreshold) {
        const threshold = Number(healthThreshold[1]);
        const selected = targets.length ? targets : alive(enemy);
        return selected.filter((targetUnit) => targetUnit.hp <= threshold).map((targetUnit) => ({
          target: targetUnit.name, effect: type,
          value: applyDamage(state, own, targetUnit, amount, effect.damage_type === "affliction" ? "affliction_damage" :
            effect.damage_type === "piercing" ? "piercing_damage" : "damage", ability.name, actor),
          threshold
        }));
      }
      const enemyStackMatch = norm(effect.trigger).match(/^por cada (.+) no inimigo$/);
      const ownStackMatch = norm(effect.trigger).match(/^por cada (.+) atual de .+$/);
      if (enemyStackMatch || ownStackMatch) {
        const stackName = (enemyStackMatch || ownStackMatch)[1].trim();
        const selected = targets.length ? targets : [];
        const ownStacks = (actor.stacks || []).filter((item) => norm(item.name) === stackName)
          .reduce((sum, item) => sum + item.count, 0);
        return selected.map((targetUnit) => {
          const count = enemyStackMatch
            ? (targetUnit.stacks || []).filter((item) => norm(item.name) === stackName)
                .reduce((sum, item) => sum + item.count, 0)
            : ownStacks;
          const bonus = amount * count;
          const kind = effect.damage_type === "piercing" ? "piercing_damage" :
            effect.damage_type === "affliction" ? "affliction_damage" : "damage";
          const dealt = bonus ? applyDamage(state, own, targetUnit, bonus, kind, ability.name, actor) : 0;
          return { target: targetUnit.name, effect: type, value: dealt, stacks: count };
        });
      }
      return [];
    }
    if (type === "conditional_damage_bonus") {
      if (target === "enemy" && /^alvo j[aá] invulner[aá]vel$/.test(norm(effect.trigger))) {
        const selected = targets.length ? targets : [];
        return selected.filter((targetUnit) => targetUnit.invulnerableUntil >= state.round)
          .map((targetUnit) => ({ target: targetUnit.name, effect: type,
            value: applyDamage(state, own, targetUnit, amount, effect.damage_type === "piercing" ? "piercing_damage" : "damage", ability.name, actor, false, false, bypassInvulnerability),
            conditionalBonus: true, trigger: "target_invulnerable" }));
      }
      if (["enemy", "all_enemies"].includes(target) &&
          norm(effect.trigger) === norm("ao usar " + ability.name)) {
        const selected = targets.length ? targets : (target === "all_enemies" ? alive(enemy) : []);
        const kind = effect.damage_type === "piercing" ? "piercing_damage" :
          effect.damage_type === "affliction" ? "affliction_damage" : "damage";
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: applyDamage(state, own, targetUnit, amount, kind, ability.name, actor), immediateBonus: true }));
      }
      const lostHealthMatch = norm(effect.trigger).match(/^a cada (\d+) de vida que .+ tiver perdido$/);
      if (lostHealthMatch) {
        const interval = Number(lostHealthMatch[1]);
        const bonus = interval > 0 ? Math.floor(Math.max(0, actor.maxHp - actor.hp) / interval) * amount : 0;
        const selected = targets.length ? targets : [];
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: bonus ? applyDamage(state, own, targetUnit, bonus, "damage", ability.name, actor) : 0,
          missingHealth: Math.max(0, actor.maxHp - actor.hp), bonusDamage: bonus }));
      }
      const shieldScalingMatch = norm(effect.trigger).match(/^cada (\d+) pontos? de defesa destrut[ií]vel de .+$/);
      if (shieldScalingMatch) {
        const interval = Number(shieldScalingMatch[1]);
        const bonus = interval > 0 ? Math.floor(Math.max(0, actor.shield || 0) / interval) * amount : 0;
        const selected = targets.length ? targets : [];
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: bonus ? applyDamage(state, own, targetUnit, bonus, "damage", ability.name, actor) : 0,
          destructibleDefense: actor.shield || 0, bonusDamage: bonus }));
      }
      if (/^por cada web stack consumido$/.test(norm(effect.trigger))) {
        const selected = targets.length ? targets : [];
        return selected.map((targetUnit) => {
          const count = targetUnit.stackHistory?.[ability.id] || 0;
          const bonus = amount * count;
          const kind = effect.damage_type === "piercing" ? "piercing_damage" :
            effect.damage_type === "affliction" ? "affliction_damage" : "damage";
          const dealt = bonus ? applyDamage(state, own, targetUnit, bonus, kind, ability.name, actor) : 0;
          return { target: targetUnit.name, effect: type, value: dealt, stacksConsumed: count };
        });
      }
      if (/^cada 3 stacks bone spikes$/.test(norm(effect.trigger))) {
        const stacks = (actor.stacks || []).filter((item) => norm(item.name) === "bone spikes")
          .reduce((sum, item) => sum + item.count, 0);
        const bonus = Math.floor(stacks / 3) * amount;
        const selected = targets.length ? targets : [];
        return selected.map((targetUnit) => {
          const kind = effect.damage_type === "piercing" ? "piercing_damage" :
            effect.damage_type === "affliction" ? "affliction_damage" : "damage";
          const dealt = bonus ? applyDamage(state, own, targetUnit, bonus, kind, ability.name, actor) : 0;
          return { target: targetUnit.name, effect: type, value: dealt, stacks };
        });
      }
      const stackMatch = norm(effect.trigger).match(/^alvo j[aá] possuir (.+)$/);
      if (stackMatch) {
        const stackName = stackMatch[1].trim();
        const stackCount = (unit) => (unit.stacks || []).filter((item) => norm(item.name) === norm(stackName))
          .reduce((sum, item) => sum + item.count, 0);
        const selected = targets.length ? targets : [];
        return selected.map((targetUnit) => {
          const count = targetUnit.stackHistory?.[ability.id] ?? stackCount(targetUnit);
          const bonus = amount * count;
          const kind = effect.damage_type === "affliction" ? "affliction_damage" :
            effect.damage_type === "piercing" ? "piercing_damage" : "damage";
          const dealt = bonus ? applyDamage(state, own, targetUnit, bonus, kind, ability.name, actor) : 0;
          return { target: targetUnit.name, effect: type, value: dealt, stacks: count };
        });
      }
      if (target === "enemy" && typeof effect.affected_ability === "string" && effect.affected_ability) {
        const alternate = actor.skills.find((item) => norm(item.ability.name) === norm(effect.affected_ability));
        if (!alternate) return [];
        const selected = targets.length ? targets : [];
        const untilSourceOwnTurn = own.ownTurn + duration(effect.duration);
        selected.forEach((targetUnit) => targetUnit.damageBonuses.push({
          sourceId: actor.id, abilityId: alternate.ability.id, sourceAbilityId: ability.id, amount,
          sourceSide: side, untilSourceOwnTurn, consumed: false
        }));
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: amount + " dano preparado para " + alternate.ability.name }));
      }
      if (target === "self_ability") {
        actor.abilityStates.push({ sourceId: actor.id, sourceAbilityId: ability.id, abilityId: effect.affected_ability_id, sourceAbilityName: ability.name,
          mode: "damage_bonus", amount, until: effectUntil(state, side, actor, durationRemaining(effect, state.round)) });
        return [{ target: actor.name, effect: type, value: amount + " dano preparado para " + effect.affected_ability_id }];
      }
      if (target === "enemy_marked") {
        const abilityIds = effect.scope.slice();
        const selected = state.teams[1 - side].members.filter((unit) => unit.alive && unit.marks.some((mark) => mark.sourceAbilityId === ability.id && mark.until >= state.round));
        selected.forEach((targetUnit) => targetUnit.markBonuses.push({ sourceId: actor.id, sourceAbilityId: ability.id, abilityIds, amount,
          until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round)) }));
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: amount + " dano preparado" }));
      }
      const affectedByThisAbility = norm(effect.trigger).match(/^alvos afetados por (.+)$/);
      if (target === "all_enemies" && affectedByThisAbility &&
          norm(affectedByThisAbility[1]) === norm(ability.name) && duration(effect.duration) !== null) {
        const selected = targets.length ? targets : alive(enemy);
        selected.forEach((targetUnit) => targetUnit.damageTakenBonuses.push({
          sourceId: actor.id, sourceAbilityId: ability.id, sourceSide: side, amount,
          until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round))
        }));
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: "+" + amount + " dano das habilidades de " + actor.name + " por " + durationRemaining(effect, state.round) + " turno(s)" }));
      }
      const selected = targets.length ? targets : parseTarget(targetId, state, side, effect);
      const namedMark = norm(effect.trigger).match(/^alvo (?:afetado|marcado) por (.+)$/);
      if (namedMark) {
        const requiredName = namedMark[1].trim();
        return selected.filter((targetUnit) => targetUnit.marks.some((mark) =>
          norm(mark.sourceAbilityName) === requiredName && mark.until >= state.round))
          .map((targetUnit) => {
            const configured = targetUnit.markBonuses.some((bonus) => bonus.abilityIds.includes(ability.id) &&
              targetUnit.marks.some((mark) => mark.sourceAbilityId === bonus.sourceAbilityId && mark.until >= state.round));
            return { target: targetUnit.name, effect: type,
              value: configured ? 0 : applyDamage(state, own, targetUnit, amount, "damage", ability.name, actor),
              conditionalBonus: !configured };
          });
      }
      const namedCounter = norm(effect.trigger).match(/^alvo counterado por (.+)$/);
      if (namedCounter) {
        const requiredName = namedCounter[1].trim();
        return selected.filter((targetUnit) => (targetUnit.counterHistory || []).some((entry) =>
          norm(entry.sourceAbilityName) === requiredName))
          .map((targetUnit) => ({ target: targetUnit.name, effect: type,
            value: applyDamage(state, own, targetUnit, amount, effect.damage_type === "piercing" ? "piercing_damage" : "damage", ability.name, actor),
            conditionalBonus: true }));
      }
      const activeStateMatch = norm(effect.trigger).match(/^(.+)\s+ativo$/i);
      if (activeStateMatch) {
        const activeStateName = activeStateMatch[1].trim();
        const active = actor.abilityStates.some((status) =>
          norm(status.sourceAbilityName) === activeStateName && status.until >= state.round);
        if (!active) return [];
        const configured = actor.abilityStates.some((status) => status.mode === "damage_bonus" &&
          status.abilityId === ability.id && status.until >= state.round);
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: configured ? 0 : applyDamage(state, own, targetUnit, amount, "damage", ability.name, actor),
          conditionalBonus: true, bonusConfiguredOnSource: configured }));
      }
      const namedStun = norm(effect.trigger).match(/^alvo atordoado por (.+)$/);
      return selected.filter((targetUnit) => targetUnit.stunned.some((status) =>
        status.until >= state.round && (!namedStun ||
          actor.skills.some((skill) => skill.ability.id === status.sourceAbilityId &&
            norm(skill.ability.name) === namedStun[1].trim()))))
        .map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: applyDamage(state, own, targetUnit, amount, "damage", ability.name, actor) }));
    }
    if (type === "healing") {
      const selected = targets.length ? targets : (/self/.test(targetKind(effect)) ? [actor] : []);
      return selected.map((target) => {
        const before = target.hp;
        target.hp = Math.min(target.maxHp, target.hp + amount);
        return { target: target.name, effect: type, value: target.hp - before };
      });
    }
    if (type === "conditional_healing_bonus") {
      const lostHealthMatch = norm(effect.trigger).match(/^a cada (\d+) de vida que .+ tenha perdido$/);
      if (!lostHealthMatch) return [];
      const interval = Number(lostHealthMatch[1]);
      const baseHealing = (actor.skills.find((skill) => skill.ability.id === ability.id)?.support.effects || [])
        .filter((entry) => entry.type === "healing" && entry.target === "self")
        .reduce((sum, entry) => sum + (number(entry.amount) || 0), 0);
      const missingHealth = Math.max(0, actor.maxHp - actor.hp + baseHealing);
      const bonus = interval > 0 ? Math.floor(missingHealth / interval) * amount : 0;
      const selected = targets.length ? targets : [actor];
      return selected.map((targetUnit) => {
        const before = targetUnit.hp;
        targetUnit.hp = Math.min(targetUnit.maxHp, targetUnit.hp + bonus);
        return { target: targetUnit.name, effect: type, value: targetUnit.hp - before, bonusHealing: bonus, missingHealth };
      });
    }
    if (type === "self_damage") {
      const nonlethal = effect.nonlethal === true ||
        /n[aã]o pode matar|n[aã]o pode mat[aá]r?(?:-[a-z]+)?|cannot kill|nonlethal/i.test(String(effect.evidence || "") + " " + String((effect.limitations || []).join(" ")));
      const damageKind = effect.damage_type === "affliction" ? "affliction_damage" :
        effect.damage_type === "piercing" ? "piercing_damage" : "damage";
      const dealt = applyDamage(state, own, actor, amount, damageKind, ability.name, actor, true, nonlethal);
      return [{ target: actor.name, effect: type, value: dealt, nonlethal }];
    }
    if (type === "damage_immunity") {
      const turns = duration(effect.duration || effect.amount);
      const scopeText = norm(effect.scope || effect.evidence);
      const scope = /todo dano|all damage/.test(scopeText) ? "all" :
        /affliction|aflit/.test(scopeText) ? "affliction" : null;
      if (!scope) return [];
      const selected = targets.length ? targets : (/self/.test(targetKind(effect)) ? [actor] : []);
      selected.forEach((targetUnit) => targetUnit.damageImmunities.push({
        sourceId: actor.id, sourceAbilityId: ability.id, scope,
        until: effectUntil(state, side, targetUnit, turns)
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: (scope === "all" ? "imune a todo dano" : "imune a dano affliction") + " por " + turns + " turno(s)" }));
    }
    if (type === "death_immunity") {
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => targetUnit.deathImmunities.push({
        sourceId: actor.id, sourceAbilityId: ability.id, sourceSide: side,
        until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round))
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: "não pode ser eliminado por " + durationRemaining(effect, state.round) + " turno(s)" }));
    }
    if (type === "target_specific_invulnerability") {
      const protectedEnemy = enemy.members.find((unit) => unit.id === targetId && unit.alive);
      if (!protectedEnemy) return [];
      const until = effectUntil(state, side, actor, durationRemaining(effect, state.round));
      actor.targetSpecificInvulnerabilities.push({ enemyId: protectedEnemy.id, sourceId: actor.id, sourceAbilityId: ability.id, until });
      return [{ target: actor.name, effect: type, value: "invulnerável a " + protectedEnemy.name + " por " + durationRemaining(effect, state.round) + " turno(s)" }];
    }
    if (type === "invulnerability") {
      if (/habilidade usada em inimigo/i.test(String(effect.trigger || "")) &&
          !enemy.members.some((unit) => unit.id === targetId && unit.alive)) return [];
      const selected = targets.length ? targets : target === "self" ? [actor] : [];
      const scopes = Array.isArray(effect.scope) ? effect.scope.map(norm) : effect.scope ? [norm(effect.scope)] : [];
      const scopedImmunities = scopes.filter((item) => ["offensive", "helpful", "defensive"].includes(item));
      if (scopedImmunities.length) {
        selected.forEach((target) => {
          target.invulnerabilityScopes = (target.invulnerabilityScopes || []).filter((item) =>
            !(item.sourceId === actor.id && item.sourceAbilityId === ability.id));
          scopedImmunities.forEach((scope) => target.invulnerabilityScopes.push({ sourceId: actor.id,
            sourceSide: side, sourceAbilityId: ability.id, scope: scope === "defensive" ? "helpful" : scope,
            until: effectUntil(state, side, target, durationRemaining(effect, state.round)) }));
        });
        const scopeLabel = scopedImmunities.includes("offensive") ? "habilidades ofensivas" : "habilidades defensivas";
        return selected.map((target) => ({ target: target.name, effect: type,
          value: "imune a " + scopeLabel + " por " + durationRemaining(effect, state.round) + " turno(s)" }));
      }
      selected.forEach((target) => {
        const suppressed = (target.suppressedMechanics || []).some((item) =>
          item.mechanic === "invulnerability" && item.until >= state.round);
        if (!suppressed) {
          const until = effectUntil(state, side, target, durationRemaining(effect, state.round));
          addSourceBoundScalar(target, "invulnerability", actor.id, ability.id, until, until, state.round);
        }
      });
      return selected.map((target) => ({ target: target.name, effect: type,
        value: (target.suppressedMechanics || []).some((item) => item.mechanic === "invulnerability" && item.until >= state.round) ? "suprimida" : durationRemaining(effect, state.round) }));
    }
    if (type === "stun_immunity") {
      const selected = target === "self_and_allies" ? alive(own) :
        target === "self_or_ally" ? (targets.length ? targets : [actor]) : targets.length ? targets : [actor];
      selected.forEach((targetUnit) => {
        targetUnit.stunImmunities = (targetUnit.stunImmunities || []).filter((item) =>
          !(item.sourceId === actor.id && item.sourceAbilityId === ability.id));
        targetUnit.stunImmunities.push({ sourceId: actor.id, sourceSide: side, sourceAbilityId: ability.id,
          until: effectUntil(state, side, targetUnit, durationRemaining(effect.duration ? effect : { ...effect, duration: effect.amount }, state.round)) });
      });
      const immunityDuration = durationRemaining(effect.duration ? effect : { ...effect, duration: effect.amount }, state.round);
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: "imune a atordoamento por " + immunityDuration + " turno(s)" }));
    }
    if (type === "stun") {
      const selected = targets.length ? targets : alive(enemy);
      const scope = normalizeStunScopes(effect.scope);
      selected.forEach((target) => { target.stunned.push({ sourceId: actor.id, sourceSide: side, classes: scope,
        sourceAbilityId: ability.id, until: effectUntil(state, side, target, durationRemaining(effect, state.round)) }); });
      return selected.map((target) => ({ target: target.name, effect: type, value: durationRemaining(effect, state.round) }));
    }
    if (type === "permanent_damage_reduction") {
      const scopeText = norm(effect.scope || effect.evidence);
      const outgoing = /dano .*causad|causar .*dano|causad.*dano|damage dealt|damage dealt reduction/.test(scopeText);
      const selected = target === "self_and_enemy"
        ? [actor, ...targets.filter((unit) => unit.id !== actor.id)]
        : targets.length ? targets : target === "self" ? [actor] : [];
      const scalarKind = outgoing ? "damage_dealt_reduction" : "damage_reduction";
      selected.forEach((targetUnit) => {
        addSourceBoundScalar(targetUnit, scalarKind, actor.id, ability.id, amount,
          Number.MAX_SAFE_INTEGER, state.round);
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: amount + (outgoing ? " a menos de dano não-affliction causado permanentemente" :
          " de redução de dano permanente") }));
    }
    if (type === "damage_reduction") {
      const selected = targets.length ? targets : [actor];
      selected.forEach((target) => {
        const suppressed = (target.suppressedMechanics || []).some((item) =>
          item.mechanic === "damage_reduction" && item.until >= state.round);
        if (!suppressed) {
          addSourceBoundScalar(target, "damage_reduction", actor.id, ability.id, amount,
            effectUntil(state, side, target, durationRemaining(effect, state.round)), state.round);
        }
      });
      return selected.map((target) => ({ target: target.name, effect: type,
        value: (target.suppressedMechanics || []).some((item) => item.mechanic === "damage_reduction" && item.until >= state.round) ? "suprimida" : amount }));
    }
    if (type === "delayed_invulnerability") {
      if (!Number.isFinite(effect.delay_turns) || effect.delay_turns <= 0) return [];
      own.delayedInvulnerabilities.push({ sourceId: actor.id, sourceAbilityId: ability.id,
        abilityName: ability.name, duration: durationRemaining(effect, state.round),
        dueOwnTurn: own.ownTurn + effect.delay_turns });
      return [{ target: own.name, effect: type, value: "invulnerabilidade preparada para daqui a " + effect.delay_turns + " turnos" }];
    }
    if (type === "periodic_defense_grant") {
      const turns = duration(effect.duration);
      if (turns === null || turns <= 0) return [];
      own.periodicDefenseGains.push({ sourceId: actor.id, sourceAbilityId: ability.id,
        amount, remainingTicks: turns, nextOwnTurn: own.ownTurn + 1 });
      return [{ target: own.name, effect: type, value: amount + " de defesa destrutível por turno durante " + turns + " turnos" }];
    }
    if (type === "destructible_defense_gain") {
      const selected = targets.length ? targets : [actor];
      selected.forEach((target) => {
        const shieldUntil = duration(effect.duration) === 99 ? Number.MAX_SAFE_INTEGER :
          effectUntil(state, side, target, durationRemaining(effect, state.round));
        addSourceBoundScalar(target, "shield", actor.id, ability.id, amount, shieldUntil, state.round);
      });
      return selected.map((target) => ({ target: target.name, effect: type, value: amount }));
    }
    if (type === "life_steal") {
      const selected = targets.length ? targets : [];
      const outcomes = selected.map((targetUnit) => {
        const dealt = applyDamage(state, own, targetUnit, amount, "damage", ability.name, actor, false, false, bypassInvulnerability);
        const healed = Math.min(dealt, Math.max(0, actor.maxHp - actor.hp));
        actor.hp += healed;
        return { target: targetUnit.name, effect: type, value: dealt, healed };
      });
      return outcomes;
    }
    if (type === "chakra_disruption") {
      const selected = targets.length ? targets : [];
      if (!selected.length) return [];
      const resource = norm(effect.resource || "");
      const eligible = resource === "taijutsu_or_genjutsu_chakra" ? ["Tai", "Gen"] :
        resource === "bloodline_or_ninjutsu_chakra" ? ["Blood", "Nin"] : [];
      const pool = state.teams[1 - side].chakra;
      const available = eligible.filter((key) => pool[key] > 0);
      const chosen = available.length ? available[Math.floor(state.random() * available.length)] : null;
      if (chosen) pool[chosen] -= Math.min(amount, pool[chosen]);
      return [{ target: selected[0].name, effect: type,
        value: chosen ? chosen + " removido" : "nenhum chakra elegível disponível" }];
    }
    if (type === "chakra_removal" || type === "chakra_steal") {
      const selected = targets.length ? targets : [];
      if (!selected.length) return [];
      const enemyTeam = state.teams[1 - side];
      const ownTeam = state.teams[side];
      const resource = norm(effect.resource || "random_chakra");
      const fixed = CHAKRA.find((key) => {
        const token = norm(key);
        return resource.includes(token) ||
          (key === "Tai" && /taijutsu/.test(resource)) ||
          (key === "Nin" && /ninjutsu/.test(resource)) ||
          (key === "Gen" && /genjutsu/.test(resource)) ||
          (key === "Blood" && /bloodline/.test(resource));
      });
      const changed = [];
      for (let index = 0; index < amount; index += 1) {
        const available = CHAKRA.filter((key) => enemyTeam.chakra[key] > 0 && (!fixed || key === fixed));
        if (!available.length) break;
        const key = fixed || available[Math.floor(state.random() * available.length)];
        enemyTeam.chakra[key] -= 1;
        if (type === "chakra_steal") ownTeam.chakra[key] += 1;
        changed.push(key);
      }
      return [{ target: selected[0].name, effect: type,
        value: changed.length ? changed.join(", ") : "nenhum chakra disponível" }];
    }
    if (type === "chakra_gain") {
      const selected = targets.length ? targets : [actor];
      const resource = String(effect.resource || "random_chakra").toLowerCase();
      const fixed = CHAKRA.find((key) => resource.includes(key.toLowerCase()));
      for (let i = 0; i < amount; i += 1) {
        const key = fixed || CHAKRA[Math.floor(state.random() * CHAKRA.length)];
        own.chakra[key] += 1;
      }
      return selected.map((target) => ({ target: target.name, effect: type, value: amount + " chakra" }));
    }
    if (type === "cooldown_suppression") {
      const selected = targets.length ? targets : alive(enemy);
      selected.forEach((targetUnit) => {
        const targetSide = state.teams.findIndex((team) => team.members.some((member) => member.id === targetUnit.id));
        if (targetSide < 0) return;
        targetUnit.cooldownFreezes.push({ sourceId: actor.id, sourceSide: side, sourceAbilityId: ability.id,
          untilOwnTurn: state.teams[targetSide].ownTurn + durationRemaining(effect, state.round) });
      });
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
        value: "cooldowns ativos paralisados por " + durationRemaining(effect, state.round) + " turno(s)" }));
    }
    if (type === "cooldown_reduction") {
      const selected = targets.length ? targets : alive(own).filter((unit) => unit.id !== actor.id);
      const turns = duration(effect.duration);
      if (turns !== null) {
        selected.forEach((targetUnit) => {
          const targetSide = state.teams.findIndex((team) => team.members.some((member) => member.id === targetUnit.id));
          if (targetSide < 0) return;
          targetUnit.cooldownAccelerations.push({ sourceId: actor.id, sourceSide: side,
            sourceAbilityId: ability.id, amount, untilOwnTurn: state.teams[targetSide].ownTurn + turns });
        });
        return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type,
          value: "reduz cooldowns em " + amount + " por " + turns + " turno(s)" }));
      }
      selected.forEach((target) => Object.keys(target.cooldownReady).forEach((id) => {
        const readyAt = target.cooldownReady[id];
        if (Number.isFinite(readyAt) && readyAt > own.ownTurn) {
          target.cooldownReady[id] = Math.max(own.ownTurn + 1, readyAt - amount);
        }
      }));
      return selected.map((target) => ({ target: target.name, effect: type, value: amount }));
    }
    if (type === "reactive_damage" && target === "marked_enemy") {
      const selected = targets.length ? targets : alive(enemy).filter((targetUnit) =>
        (targetUnit.stacks || []).some((item) => norm(item.name) === "needle marks" && item.until >= state.round));
      selected.forEach((targetUnit) => targetUnit.reactiveEffects.push({
        type: "reactive_damage", mode: "marked_target", sourceId: actor.id, sourceSide: side,
        abilityId: ability.id, abilityName: ability.name, amount,
        damageType: effect.damage_type === "affliction" ? "affliction_damage" : "damage",
        stackName: "Needle Marks", until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round))
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "dano reativo por Needle Mark armado" }));
    }
    if (type === "reactive_invulnerability") {
      const selected = targets.length ? targets : [];
      selected.forEach((targetUnit) => targetUnit.reactiveEffects.push({
        type: "reactive_invulnerability", mode: "source_uses_new_skill", sourceId: actor.id,
        sourceSide: side, sourceAbilityId: ability.id, duration: effect.duration, trigger: effect.trigger
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: "proteção reativa armada" }));
    }
    if (type === "invisibility") return [{ target: actor.name, effect: type, value: "habilidade invisível; sem efeito adicional de combate modelado" }];
    if (type === "counter_damage") {
      const paired = state.teams.flatMap((team) => team.members).flatMap((unit) => unit.reactiveEffects || [])
        .filter((item) => item.sourceId === actor.id && item.abilityId === ability.id &&
          ["counter", "counter_grant", "conditional_counter", "reactive_counter"].includes(item.type) &&
          !item.consumed && item.until >= state.round);
      const damageType = norm(effect.resource || "damage") === "piercing_damage" ? "piercing_damage" :
        norm(effect.resource || "damage") === "affliction_damage" ? "affliction_damage" : "damage";
      paired.forEach((item) => { item.counterDamage = { amount, damageType }; });
      return paired.map((item) => ({ target: item.mode === "marked_actor" ? item.targetName || "inimigo counterado" : "inimigo counterado",
        effect: type, value: amount + " de dano preparado após counter" }));
    }
    if (type === "cooldown_reset" && target === "self_ability" && effect.trigger) {
      actor.reactiveEffects.push({
        type: "reactive_cooldown_reset", mode: "protected_target", sourceId: actor.id,
        sourceSide: side, abilityId: ability.id, abilityName: ability.name,
        affectedAbilities: effect.affected_abilities.slice(),
        scope: ["offensive"], trigger: String(effect.trigger).toLowerCase(),
        until: effectUntil(state, side, actor, durationRemaining(effect, state.round))
      });
      return [{ target: actor.name, effect: type,
        value: "reset reativo de cooldown armado por " + durationRemaining(effect, state.round) + " turno(s)" }];
    }
    if (["counter", "counter_grant", "conditional_counter", "reactive_counter", "reactive_damage", "skill_reflection"].includes(type)) {
      const selected = targets.length ? targets : (target === "attacking_enemy" ? alive(enemy) : []);
      const mode = target.includes("enemy") ? "marked_actor" : "protected_target";
      selected.forEach((targetUnit) => targetUnit.reactiveEffects.push({
        type, mode, sourceId: actor.id, sourceSide: side, abilityId: ability.id, abilityName: ability.name,
        scope: (Array.isArray(effect.scope) ? effect.scope : []).map((item) => norm(item).replace(/[ -]+/g, "_")),
        trigger: String(effect.trigger || "").toLowerCase(), amount: number(effect.amount) || 0,
        damageType: effect.damage_type === "piercing" ? "piercing_damage" : effect.damage_type === "affliction" ? "affliction_damage" : "damage",
        // The opponent has already acted when side 1 arms a reaction, regardless of whether the protected unit is an ally or an enemy.
        until: effectUntil(state, side, targetUnit, durationRemaining(effect, state.round)), consumed: false,
        counterDamage: null,
        cooldownIncrease: Number(actor.skills.find((item) => item.ability.id === ability.id)?.support.effects
          .find((entry) => entry.type === "cooldown_increase" && targetKind(entry) === "countered_ability")?.amount) || 0,
        terminateOnCounter: type === "reactive_counter" && /primeira|first/i.test(String(effect.trigger || ""))
      }));
      return selected.map((targetUnit) => ({ target: targetUnit.name, effect: type, value: durationRemaining(effect, state.round) + " turno(s)" }));
    }
    return [];
  }

  function isStunned(unit, ability, round) {
    return unit.stunned.some((effect) => effect.until >= round &&
      (!effect.classes.length || effect.classes.some((scope) => abilityMatchesClassScope(ability, scope))));
  }
  function requirementsMet(unit, item, round) {
    return item.support.effects.filter((effect) => effect.type === "ability_requirement").every((requirement) =>
      unit.abilityStates.some((state) => state.sourceAbilityName === requirement.required_ability && state.until >= round));
  }
  function availableSkills(state, side, unit) {
    const team = state.teams[side];
    const activeReplacements = unit.skillReplacements.filter((item) => item.untilOwnTurn >= team.ownTurn);
    const replacementTargets = new Set(unit.skills.flatMap((item) => (item.support.effects || [])
      .filter((effect) => effect.type === "ability_replacement" && (!effect.inferred_duration || effect.initial_target))
      .map((effect) => norm(effect.affected_ability_name || effect.affected_ability || effect.evidence))
      .map((name) => unit.skills.find((candidate) => norm(candidate.ability.name) === name)?.ability.id)
      .filter(Boolean)));
    const unlockSources = new Map();
    unit.skills.forEach((item) => (item.support.effects || [])
      .filter((effect) => effect.type === "ability_unlock")
      .forEach((effect) => {
        if (!unlockSources.has(effect.affected_ability_id)) unlockSources.set(effect.affected_ability_id, new Set());
        unlockSources.get(effect.affected_ability_id).add(item.ability.id);
      }));
    const activeUnlocks = new Set((unit.abilityStates || [])
      .filter((entry) => entry.until >= state.round)
      .map((entry) => entry.abilityId));
    return unit.skills.filter((item) => {
      const useLimit = item.support.effects.find((effect) => effect.type === "use_limit");
      if (useLimit && (unit.abilityUseCounts[item.ability.id] || 0) >= number(useLimit.max_uses)) return false;
      const active = activeReplacements.find((replacement) => replacement.fromAbilityId === item.ability.id);
      const activeTarget = activeReplacements.some((replacement) => replacement.toAbilityId === item.ability.id);
      if (active || (replacementTargets.has(item.ability.id) && !activeTarget)) return false;
      if ((unit.removedAbilityIds || []).includes(item.ability.id)) return false;
      if (replacementTargets.has(item.ability.id) && !activeTarget) return false;
      const unlockSourceIds = unlockSources.get(item.ability.id);
      if (unlockSourceIds && !activeUnlocks.has(item.ability.id) &&
          ![...unlockSourceIds].some((sourceId) => activeUnlocks.has(sourceId))) return false;
      return item.support.supported && requirementsMet(unit, item, state.round) &&
        !unit.usedThisTurn &&
        (unit.cooldownReady[item.ability.id] || 0) <= team.ownTurn &&
        !isStunned(unit, item.ability, state.round) &&
        canPay(team, item.ability, unit);
    });
  }
  function reactiveScopeMatches(effect, ability) {
    const trigger = norm(effect.trigger || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const scopes = Array.isArray(effect.scope) ? effect.scope : [];
    const positiveScopes = scopes.filter((scope) => !norm(scope).startsWith("non_"));
    const negativeScopes = scopes.filter((scope) => norm(scope).startsWith("non_"));
    // Accepted classes form an OR; explicit exclusions remain constraints.
    if (positiveScopes.length && !positiveScopes.some((scope) => abilityMatchesClassScope(ability, scope))) return false;
    if (negativeScopes.some((scope) => !abilityMatchesClassScope(ability, scope))) return false;
    const profile = abilityClassProfile(ability);
    if (/nao.?mental|non.?mental/.test(trigger) && profile.classes.includes("mental")) return false;
    if (/nao.?affliction|non.?affliction/.test(trigger) && profile.classes.includes("affliction")) return false;
    if (/nao.?chakra|non.?chakra/.test(trigger) && profile.classes.includes("chakra")) return false;
    if (/nao.?physical|non.?physical/.test(trigger) && profile.classes.includes("physical")) return false;
    const wantsPhysical = /physical|fisic/.test(trigger) && !/nao.?physical|non.?physical/.test(trigger);
    const wantsChakra = /chakra/.test(trigger) && !/nao.?chakra|non.?chakra/.test(trigger);
    if (wantsPhysical && wantsChakra) {
      if (!profile.classes.includes("physical") && !profile.classes.includes("chakra")) return false;
    } else if (wantsPhysical && !profile.classes.includes("physical")) return false;
    else if (wantsChakra && !profile.classes.includes("chakra")) return false;
    if (/mental/.test(trigger) && !/nao.?mental|non.?mental/.test(trigger) && !profile.classes.includes("mental")) return false;
    if (/offensiv|ofensiv[oa]/.test(trigger) && !profile.offensive) return false;
    return true;
  }

  function interceptReactiveEffects(state, side, actor, ability, targetIds, interpretation) {
    const protectedTargets = (targetIds || []).map((id) =>
      state.teams[1 - side].members.find((unit) => unit.id === id && unit.alive)).filter(Boolean);
    const effects = [
      ...actor.reactiveEffects.filter((item) => item.mode === "marked_actor").map((effect) => ({ effect, protectedTarget: null })),
      ...protectedTargets.flatMap((targetUnit) => targetUnit.reactiveEffects
        .filter((item) => item.mode === "protected_target")
        .map((effect) => ({ effect, protectedTarget: targetUnit })))
    ].filter(({ effect }) => !effect.consumed && effect.until >= state.round);
    const immunityEvidence = (interpretation?.effects || [])
      .filter((item) => ["counter_reflect_immunity", "counter_immunity"].includes(item.type))
      .map((item) => norm(item.evidence || ""));
    const cannotBeCountered = immunityEvidence.some((value) => /counter/.test(value));
    const cannotBeReflected = immunityEvidence.some((value) => /reflet|reflect/.test(value));
    for (const entry of effects) {
      const { effect, protectedTarget } = entry;
      if (!reactiveScopeMatches(effect, ability)) continue;
      if (effect.type === "reactive_cooldown_reset") {
        const source = state.teams[effect.sourceSide]?.members.find((unit) => unit.id === effect.sourceId && unit.alive);
        if (source) {
          const resetNames = [];
          (effect.affectedAbilities || []).forEach((name) => {
            const matches = source.skills.filter((item) => norm(item.ability.name) === norm(name));
            if (matches.length !== 1) return;
            const abilityId = matches[0].ability.id;
            if (Number.isFinite(source.cooldownReady[abilityId]) &&
                source.cooldownReady[abilityId] > state.teams[effect.sourceSide].ownTurn) {
              source.cooldownReady[abilityId] = state.teams[effect.sourceSide].ownTurn;
              resetNames.push(matches[0].ability.name);
            }
          });
          if (resetNames.length) state.log.push({ type: "reactive", round: state.round, side: effect.sourceSide,
            text: source.name + " reiniciou o cooldown de " + resetNames.join(" e ") +
              " após ser alvo de " + ability.name + "." });
        }
        continue;
      }
      if (/counter/.test(norm(effect.type)) && cannotBeCountered) continue;
      if (effect.type === "skill_reflection" && cannotBeReflected) continue;
      if (effect.type === "reactive_stack_application") {
        const stackName = String(effect.affectedAbility || effect.stackName || "Web Stack");
        const existing = actor.stacks.find((item) => norm(item.name) === norm(stackName) && item.sourceSide === effect.sourceSide);
        if (existing) existing.count += effect.amount;
        else actor.stacks.push({ name: stackName, count: effect.amount, sourceSide: effect.sourceSide, sourceId: effect.sourceId, sourceAbilityId: effect.abilityId });
        state.log.push({ type: "reactive", round: state.round, side: effect.sourceSide,
          text: actor.name + " recebeu " + effect.amount + " " + stackName + " de " + effect.abilityName + "." });
        continue;
      }
      if (effect.type === "reactive_damage") {
        const dealt = applyDamage(state, state.teams[effect.sourceSide], actor, effect.amount, effect.damageType, effect.abilityName,
          state.teams[effect.sourceSide].members.find((unit) => unit.id === effect.sourceId));
        effect.consumed = true;
        state.log.push({ type: "reactive", round: state.round, side: effect.sourceSide,
          text: actor.name + " acionou " + effect.abilityName + " e recebeu " + dealt + " de dano reativo." });
        continue;
      }
      if (effect.type === "skill_reflection") {
        const protector = state.teams[effect.sourceSide].members.find((unit) => unit.id === effect.sourceId && unit.alive);
        if (protector) {
          (interpretation?.effects || []).forEach((originalEffect) => {
            const reflectedEffect = { ...originalEffect };
            if (["all_enemies", "all_other_enemies", "primary_enemy"].includes(targetKind(reflectedEffect))) reflectedEffect.target = "enemy";
            applyEffect(state, effect.sourceSide, protector, ability, reflectedEffect, actor.id);
          });
        }
        effect.consumed = true;
        state.log.push({ type: "reactive", round: state.round, side: effect.sourceSide,
          text: actor.name + " teve " + ability.name + " refletida por " + effect.abilityName + "." });
        return { countered: true, reflected: true };
      }
      effect.consumed = true;
      const pairedStacks = actor.reactiveEffects.filter((item) => item.type === "reactive_stack_application" &&
        item.sourceId === effect.sourceId && item.sourceSide === effect.sourceSide &&
        item.abilityId === effect.abilityId && !item.consumed && item.until >= state.round);
      pairedStacks.forEach((item) => {
        const stackName = String(item.affectedAbility || "Venom Stack");
        const existing = actor.stacks.find((entry) => norm(entry.name) === norm(stackName) && entry.sourceSide === item.sourceSide);
        if (existing) existing.count += item.amount;
        else actor.stacks.push({ name: stackName, count: item.amount, sourceSide: item.sourceSide, sourceId: item.sourceId, sourceAbilityId: item.abilityId });
        item.consumed = true;
        state.log.push({ type: "reactive", round: state.round, side: item.sourceSide,
          text: actor.name + " recebeu " + item.amount + " " + stackName + " após ser counterado por " + item.abilityName + "." });
      });
      if (effect.counterDamage?.amount > 0) {
        const protector = state.teams[effect.sourceSide].members.find((unit) => unit.id === effect.sourceId);
        const dealt = applyDamage(state, state.teams[effect.sourceSide], actor, effect.counterDamage.amount,
          effect.counterDamage.damageType, effect.abilityName, protector, true);
        state.log.push({ type: "reactive", round: state.round, side: effect.sourceSide,
          text: actor.name + " recebeu " + dealt + " de dano do counter de " + effect.abilityName + "." });
      }
      const pairedDamage = actor.reactiveEffects.filter((item) => item.type === "reactive_damage" &&
        item.sourceId === effect.sourceId && item.sourceSide === effect.sourceSide &&
        item.abilityId === effect.abilityId && !item.consumed && item.until >= state.round);
      pairedDamage.forEach((item) => {
        const dealt = applyDamage(state, state.teams[item.sourceSide], actor, item.amount, item.damageType, item.abilityName,
          state.teams[item.sourceSide].members.find((unit) => unit.id === item.sourceId));
        item.consumed = true;
        state.log.push({ type: "reactive", round: state.round, side: item.sourceSide,
          text: actor.name + " recebeu " + dealt + " de dano reativo de " + item.abilityName + " após o counter." });
      });
      if (effect.followUpAbilityId) {
        const protector = state.teams[effect.sourceSide].members.find((unit) => unit.id === effect.sourceId);
        const followUp = protector?.skills.find((item) => item.ability.id === effect.followUpAbilityId);
        if (protector && followUp?.support.supported) {
          const followUpOutcomes = followUp.support.effects.flatMap((entry) =>
            applyEffect(state, effect.sourceSide, protector, followUp.ability, entry, actor.id));
          state.log.push({ type: "followup", round: state.round, side: effect.sourceSide,
            text: followUp.ability.name + " foi aplicada em " + actor.name + " após o counter.",
            outcomes: followUpOutcomes });
        }
      }
      if (effect.terminateOnCounter) {
        state.teams.flatMap((team) => team.members).forEach((unit) => {
          unit.reactiveEffects = unit.reactiveEffects.filter((item) =>
            !(item.abilityId === effect.abilityId && item.sourceId === effect.sourceId &&
              item.sourceSide === effect.sourceSide));
        });
      }
      if (!Array.isArray(actor.counterHistory)) actor.counterHistory = [];
      actor.counterHistory.push({ sourceId: effect.sourceId, sourceSide: effect.sourceSide,
        sourceAbilityId: effect.abilityId, sourceAbilityName: effect.abilityName, round: state.round });
      state.log.push({ type: "reactive", round: state.round, side: effect.sourceSide,
        text: actor.name + " teve " + ability.name + " counterada por " + effect.abilityName + "." });
      return { countered: true, cooldownIncrease: Number(effect.cooldownIncrease) || 0 };
    }
    actor.reactiveEffects = actor.reactiveEffects.filter((item) => !item.consumed && item.until >= state.round);
    protectedTargets.forEach((targetUnit) => {
      targetUnit.reactiveEffects = targetUnit.reactiveEffects.filter((item) => !item.consumed && item.until >= state.round);
    });
    return { countered: false };
  }

  function resolveAction(state, side, action) {
    const team = state.teams[side];
    const unit = team.members.find((item) => item.id === action.characterId && item.alive);
    if (!unit) return { ok: false, reason: "Personagem indisponível." };
    const record = unit.skills.find((item) => item.ability.id === action.abilityId);
    if (!record || !record.support.supported) return { ok: false, reason: "Habilidade fora do escopo do simulador." };
    const useLimit = record.support.effects.find((effect) => effect.type === "use_limit");
    if (useLimit && (unit.abilityUseCounts[action.abilityId] || 0) >= number(useLimit.max_uses)) {
      return { ok: false, reason: "Limite de usos desta habilidade atingido." };
    }
    if ((unit.removedAbilityIds || []).includes(action.abilityId))
      return { ok: false, reason: "Esta habilidade foi removida e não pode mais ser usada." };
    const activeReplacements = unit.skillReplacements.filter((item) => item.untilOwnTurn >= team.ownTurn);
    const replacementTargets = new Set(unit.skills.flatMap((item) => (item.support.effects || [])
      .filter((effect) => effect.type === "ability_replacement" && !effect.inferred_duration)
      .map((effect) => norm(effect.affected_ability_name || effect.affected_ability || effect.evidence))
      .map((name) => unit.skills.find((candidate) => norm(candidate.ability.name) === name)?.ability.id)
      .filter(Boolean)));
    if (activeReplacements.some((item) => item.fromAbilityId === action.abilityId) ||
        (replacementTargets.has(action.abilityId) && !activeReplacements.some((item) => item.toAbilityId === action.abilityId))) {
      return { ok: false, reason: "Esta habilidade está substituída ou ainda não foi liberada." };
    }
    if (!requirementsMet(unit, record, state.round)) return { ok: false, reason: "Pré-requisito de habilidade ainda não está ativo." };
    if (unit.usedThisTurn) return { ok: false, reason: "Este ninja já usou uma habilidade neste turno." };
    if ((unit.cooldownReady[action.abilityId] || 0) > team.ownTurn) return { ok: false, reason: "Cooldown ativo." };
    if (isStunned(unit, record.ability, state.round)) return { ok: false, reason: "Habilidade bloqueada por stun." };
    if (!payCost(team, record.ability, extraCostFor(unit, record.ability, team.ownTurn))) return { ok: false, reason: "Chakra insuficiente." };
    const pendingSuppression = (unit.effectSuppressions || []).find((item) =>
      item.sourceSide !== side && item.until >= state.round &&
      abilityMatchesClassScope(record.ability, item.abilityScope));
    if (pendingSuppression) {
      unit.effectSuppressions = unit.effectSuppressions.filter((item) => item !== pendingSuppression);
    }
    const suppressedNonDamageCount = pendingSuppression
      ? record.support.effects.filter((effect) => !DAMAGE_EFFECT_TYPES.has(norm(effect.type))).length : 0;
    const effectsToApply = pendingSuppression
      ? record.support.effects.filter((effect) => DAMAGE_EFFECT_TYPES.has(norm(effect.type)))
      : record.support.effects;
    const enemyTargets = alive(state.teams[1 - side]);
    const areaTarget = record.support.effects.find((effect) =>
      ["all_enemies", "enemies", "all_other_enemies"].includes(targetKind(effect)));
    const reactiveTargetIds = areaTarget
      ? enemyTargets.filter((targetUnit) => targetKind(areaTarget) !== "all_other_enemies" || targetUnit.id !== action.targetId)
        .map((targetUnit) => targetUnit.id)
      : action.targetId ? [action.targetId] : [];
    const reactive = interceptReactiveEffects(state, side, unit, record.ability, reactiveTargetIds, record.interpretation);
    unit.usedThisTurn = true;
    unit.abilityUseCounts[action.abilityId] = (unit.abilityUseCounts[action.abilityId] || 0) + 1;
    const cooldown = Number(record.ability.cooldown);
    unit.cooldownReady[action.abilityId] = team.ownTurn + Math.max(0, cooldown) + 1;
    if (reactive.countered && Number.isInteger(reactive.cooldownIncrease) && reactive.cooldownIncrease > 0) {
      unit.cooldownReady[action.abilityId] += reactive.cooldownIncrease;
      state.log.push({ type: "reactive", round: state.round, side: 1 - side,
        text: "O cooldown atual de " + record.ability.name + " aumentou em " + reactive.cooldownIncrease + " após o counter." });
    }
    team.skillsUsed += 1;
    const outcomes = reactive.countered ? [] :
      effectsToApply.flatMap((effect) => applyEffect(state, side, unit, record.ability, effect, action.targetId));
    if (!reactive.countered) {
      effectsToApply.filter((effect) => effect.type === "skill_application").forEach((effect) => {
        const reactiveEffect = state.teams.flatMap((team) => team.members)
          .flatMap((member) => member.reactiveEffects || [])
          .find((entry) => entry.sourceId === unit.id && entry.abilityId === record.ability.id &&
            !entry.consumed && ["counter", "counter_grant", "conditional_counter", "reactive_counter"].includes(entry.type));
        if (reactiveEffect) reactiveEffect.followUpAbilityId = effect.affected_ability_id;
      });
      state.teams.flatMap((team) => team.members).forEach((protectedUnit) => {
        const triggeredProtections = (protectedUnit.reactiveEffects || []).filter((entry) =>
          entry.type === "reactive_invulnerability" && entry.mode === "source_uses_new_skill" &&
          entry.sourceId === unit.id && entry.sourceAbilityId !== record.ability.id);
        triggeredProtections.forEach((entry) => protectedUnit.damageImmunities.push({
          sourceId: unit.id, sourceSide: side, sourceAbilityId: entry.sourceAbilityId,
          scope: "all", until: effectUntil(state, side, protectedUnit, durationRemaining(entry, state.round))
        }));
        if (triggeredProtections.length) {
          protectedUnit.reactiveEffects = protectedUnit.reactiveEffects.filter((entry) => !triggeredProtections.includes(entry));
        }
      });
      const resolvedTargets = reactiveTargetIds.map((id) =>
        state.teams[1 - side].members.find((targetUnit) => targetUnit.id === id && targetUnit.alive)).filter(Boolean);
      resolvedTargets.forEach((targetUnit) => {
        const triggered = (targetUnit.pendingConditionalDamage || []).filter((pending) =>
          pending.until >= state.round && norm(pending.requiredAbilityName) === norm(record.ability.name));
        triggered.forEach((pending) => {
          const sourceTeam = state.teams[pending.sourceSide];
          const sourceUnit = sourceTeam.members.find((source) => source.id === pending.sourceId);
          const dealt = applyDamage(state, sourceTeam, targetUnit, pending.amount, pending.damageType,
            pending.sourceAbilityName, sourceUnit);
          state.log.push({ type: "conditional", round: state.round, side: pending.sourceSide,
            text: targetUnit.name + " recebeu " + dealt + " de dano condicional após " + record.ability.name + "." });
        });
        if (triggered.length) {
          targetUnit.pendingConditionalDamage = targetUnit.pendingConditionalDamage.filter((pending) => !triggered.includes(pending));
        }
      });
      const activeDuration = Math.max(0, ...record.support.effects.map((effect) => duration(effect.duration) || 0));
      if (activeDuration > 0) {
        const until = effectUntil(state, side, unit, activeDuration);
        const existing = unit.abilityStates.find((item) => item.mode === "active" &&
          item.sourceAbilityName === record.ability.name && item.until === until);
        if (!existing) unit.abilityStates.push({ sourceId: unit.id, sourceAbilityId: record.ability.id,
          mode: "active", abilityId: record.ability.id, sourceAbilityName: record.ability.name, until });
      }
    }
    const summary = { ok: true, countered: reactive.countered, suppressedNonDamageCount, actor: unit.name, ability: record.ability.name, outcomes };
    state.log.push({ type: "action", round: state.round, side, ...summary });
    checkWinner(state);
    return summary;
  }
  function checkWinner(state) {
    const aliveA = alive(state.teams[0]).length, aliveB = alive(state.teams[1]).length;
    if (!aliveA || !aliveB) {
      state.finished = true;
      state.winner = aliveA === aliveB ? null : aliveA ? 0 : 1;
    }
  }

  function commitTurn(state, side, actions) {
    if (state.finished || state.activeSide !== side) throw new Error("Não é o turno desta equipe.");
    const used = new Set();
    const results = [];
    for (const action of actions || []) {
      if (state.finished) break;
      if (used.has(action.characterId)) continue;
      used.add(action.characterId);
      const result = resolveAction(state, side, action);
      results.push(result);
      if (!result.ok) state.log.push({ type: "warning", round: state.round, side, text: (action.characterId || "Ninja") + ": " + result.reason });
    }
    const team = state.teams[side];
    team.chakraToDraw = alive(team).length;
    if (!state.finished) {
      if (side === 0) beginTurn(state, 1, false);
      else {
        state.round += 1;
        if (state.round > state.maxRounds) {
          state.finished = true;
          state.winner = null;
        } else beginTurn(state, 0, false);
      }
    }
    return results;
  }

  function actionValue(item) {
    return item.support.effects.reduce((sum, effect) => {
      const type = norm(effect.type), amount = number(effect.amount) || 0;
      if (["damage", "piercing_damage", "affliction_damage"].includes(type)) return sum + amount;
      if (type === "healing") return sum + amount * 0.65;
      if (type === "invulnerability" || type === "stun") return sum + 8;
      if (type === "damage_reduction" || type === "destructible_defense_gain") return sum + amount * 0.5;
      return sum;
    }, 0);
  }
  function chooseAiActions(state, side) {
    const team = state.teams[side], enemy = state.teams[1 - side];
    const actions = [];
    const plannedChakra = { ...team.chakra };
    const planned = { ...team, chakra: plannedChakra };
    for (const unit of alive(team)) {
      const choices = unit.skills.filter((item) => item.support.supported &&
        !(unit.removedAbilityIds || []).includes(item.ability.id) &&
        (unit.cooldownReady[item.ability.id] || 0) <= team.ownTurn &&
        !isStunned(unit, item.ability, state.round) &&
        canPay(planned, item.ability)).sort((a, b) => actionValue(b) - actionValue(a));
      const choice = choices.find((item) => {
        const copy = { chakra: { ...planned.chakra } };
        if (!payCost(copy, item.ability)) return false;
        planned.chakra = copy.chakra;
        return true;
      });
      if (!choice) continue;
      const firstEnemy = alive(enemy).sort((a, b) => a.hp - b.hp)[0];
      const firstAlly = alive(team).filter((a) => a.hp < a.maxHp).sort((a, b) => a.hp - b.hp)[0] || unit;
      const effect = choice.support.effects.find((entry) => /enemy/.test(targetKind(entry))) ||
        choice.support.effects.find((entry) => /ally/.test(targetKind(entry))) ||
        choice.support.effects[0];
      const target = /enemy/.test(targetKind(effect)) ? firstEnemy : /ally/.test(targetKind(effect)) ? firstAlly : unit;
      actions.push({ characterId: unit.id, abilityId: choice.ability.id, targetId: target?.id });
    }
    return actions;
  }

  function runAutomaticMatch(options) {
    const state = createMatch(options);
    while (!state.finished) {
      const side = state.activeSide;
      const actions = chooseAiActions(state, side);
      commitTurn(state, side, actions);
    }
    const a = state.teams[0], b = state.teams[1];
    return {
      winner: state.winner,
      rounds: Math.min(state.round, state.maxRounds),
      damageA: a.damageDealt, damageB: b.damageDealt,
      damageTakenA: a.members.reduce((sum, unit) => sum + unit.damageTaken, 0),
      damageTakenB: b.members.reduce((sum, unit) => sum + unit.damageTaken, 0),
      skillsA: a.skillsUsed, skillsB: b.skillsUsed,
      chakraSpentA: a.chakraSpent, chakraSpentB: b.chakraSpent,
      knockoutsA: a.knockouts, knockoutsB: b.knockouts,
      lastEliminationA: a.lastElimination, lastEliminationB: b.lastElimination,
      survivorsA: alive(a).length, survivorsB: alive(b).length,
      log: state.log
    };
  }

  function summarizeBatch(results) {
    const count = results.length;
    const winsA = results.filter((item) => item.winner === 0).length;
    const winsB = results.filter((item) => item.winner === 1).length;
    const draws = count - winsA - winsB;
    return {
      count, winsA, winsB, draws,
      winRateA: winsA / count, winRateB: winsB / count, drawRate: draws / count,
      averageRounds: results.reduce((sum, item) => sum + item.rounds, 0) / count,
      averageDamageA: results.reduce((sum, item) => sum + item.damageA, 0) / count,
      averageDamageB: results.reduce((sum, item) => sum + item.damageB, 0) / count,
      averageDamageTakenA: results.reduce((sum, item) => sum + item.damageTakenA, 0) / count,
      averageDamageTakenB: results.reduce((sum, item) => sum + item.damageTakenB, 0) / count,
      averageKnockoutsA: results.reduce((sum, item) => sum + item.knockoutsA, 0) / count,
      averageKnockoutsB: results.reduce((sum, item) => sum + item.knockoutsB, 0) / count,
      averageSkillsA: results.reduce((sum, item) => sum + item.skillsA, 0) / count,
      averageSkillsB: results.reduce((sum, item) => sum + item.skillsB, 0) / count,
      averageChakraSpentA: results.reduce((sum, item) => sum + item.chakraSpentA, 0) / count,
      averageChakraSpentB: results.reduce((sum, item) => sum + item.chakraSpentB, 0) / count,
      averageSurvivorsA: results.reduce((sum, item) => sum + item.survivorsA, 0) / count,
      averageSurvivorsB: results.reduce((sum, item) => sum + item.survivorsB, 0) / count,
      eliminationCauses: results.flatMap((item) => [item.lastEliminationA, item.lastEliminationB].filter(Boolean))
        .reduce((counts, item) => { const key = item.ability + " → " + item.target; counts[key] = (counts[key] || 0) + 1; return counts; }, {}),
      sample: results.slice(0, 5)
    };
  }

  function pickRandomTeam(pool, seed) {
    const random = seededRandom(seed || 1);
    const shuffled = [...new Set(pool || [])];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 3);
  }
  function batchMatchOptions(options, index) {
    const seed = (Number(options.seed) || 1) + index;
    const teamB = options.randomOpponent ? pickRandomTeam(options.opponentPool, seed ^ 0x5f3759df) : options.teamB;
    if (!teamB || teamB.length !== 3) throw new Error("A pool de adversários precisa ter ao menos três personagens distintos.");
    return { ...options, teamB, nameB: options.randomOpponent ? "Adversários sorteados" : options.nameB, seed };
  }
  function runBatch(options) {
    const count = Math.max(1, Math.min(1000, Number(options.count) || 100));
    const results = [];
    for (let index = 0; index < count; index += 1) {
      results.push(runAutomaticMatch(batchMatchOptions(options, index)));
    }
    return summarizeBatch(results);
  }

  async function runBatchAsync(options, onProgress) {
    const count = Math.max(1, Math.min(1000, Number(options.count) || 100));
    const results = [];
    const chunkSize = 20;
    for (let index = 0; index < count; index += 1) {
      results.push(runAutomaticMatch(batchMatchOptions(options, index)));
      if ((index + 1) % chunkSize === 0 || index + 1 === count) {
        if (typeof onProgress === "function") onProgress(index + 1, count);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    return summarizeBatch(results);
  }

  globalThis.ArenaSimulatorEngine = {
    CHAKRA, abilitySupport, abilityClassProfile, abilityMatchesClassScope, createMatch, availableSkills, commitTurn,
    chooseAiActions, runAutomaticMatch, runBatch, runBatchAsync, pickRandomTeam, alive, totalChakra
  };
})();