import fs from "node:fs";
import assert from "node:assert/strict";

const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), "utf8"));
const graph = read("../data/relacoes-sinergias-candidatas.json");
const removalUtilities = read("../data/utilitarios-remocao-efeitos.json");
const enemyDisruptionUtilities = read("../data/utilitarios-disrupcao-inimiga.json");
assert.equal(graph.summary.candidate_relations, graph.candidates.length,
  "O total do resumo precisa corresponder ao número real de relações candidatas.");
assert.ok(graph.candidates.every((item) =>
  item.evidence_level === "candidate" && item.review_status === "requires_manual_pair_review"),
  "Nenhuma relação heurística pode ser promovida automaticamente a sinergia confirmada.");
const abilities = read("../data/habilidades.json").records || [];
const interpretations = read("../data/interpretacoes-habilidades.json").records || [];
const characters = read("../data/personagens.json").records || [];
const abilityById = new Map(abilities.map((item) => [item.id, item]));
const interpretationById = new Map(interpretations.map((item) => [item.ability_id, item]));
const characterIds = new Set(characters.map((item) => item.id));

assert.equal(enemyDisruptionUtilities.schema_version, 1, "Índice de disrupção inimiga precisa declarar schema version.");
assert.equal(enemyDisruptionUtilities.providers.length, 28, "Índice deve manter os 28 provedores/operações de disrupção revisados.");
for (const utility of enemyDisruptionUtilities.providers) {
  const ability = abilityById.get(utility.ability_id);
  const interpretation = interpretationById.get(utility.ability_id);
  assert.ok(ability && interpretation, "Utilitário de disrupção sem habilidade/interpretação de origem: " + utility.ability_id);
  assert.equal(ability.character_variant_id, utility.character_variant_id);
  assert.ok(ability.description_raw.includes(utility.evidence),
    "Evidência do utilitário de disrupção sem lastro literal: " + utility.ability_id);
  const sourceEffect = [...(interpretation.effects || []), ...(interpretation.conditions || [])]
    .find((item) => item.type === utility.effect_type && item.evidence === utility.evidence);
  assert.ok(sourceEffect, "Efeito de disrupção ausente na interpretação: " + utility.ability_id);
  assert.equal(sourceEffect.review_status, "manually_reviewed");
  assert.ok(utility.operation && utility.target_scope && Array.isArray(utility.secondary_operations));
}
assert.ok(enemyDisruptionUtilities.providers.some((item) =>
  item.ability_id === "sennin-kabuto-s--sage-art-white-rage-3" &&
  item.caveats.some((caveat) => /substituição.*própria|própria.*habilidade/i.test(caveat))),
  "White Rage deve distinguir atraso da habilidade inimiga da substituição da própria habilidade do Kabuto.");
assert.ok(enemyDisruptionUtilities.providers.some((item) =>
  item.ability_id === "edo-tensei-kinkaku-s--bashosen-coil-of-fire-2" &&
  item.caveats.some((caveat) => /não.*cancelamento/i.test(caveat))),
  "Fim do efeito de Kinkaku após nova habilidade do inimigo não é cancelamento dessa habilidade.");
assert.ok(enemyDisruptionUtilities.providers.some((item) =>
  item.ability_id === "edo-tensei-hanzo-s--passive-contaminated-battlefield-5" &&
  item.target_scope === "all_characters_including_allies"),
  "Contaminated Battlefield precisa permanecer identificado como efeito global que também atinge aliados.");
assert.ok(enemyDisruptionUtilities.providers.some((item) =>
  item.ability_id === "edo-tensei-itachi-s--izanami-7" &&
  item.operation === "countered_ability_cooldown_penalty"),
  "Izanami aumenta o cooldown apenas da habilidade que foi counterada com sucesso.");

assert.ok(enemyDisruptionUtilities.providers.some((item) =>
  item.ability_id === "yamashiro-aoba-s--chakra-imbued-kunai-3" &&
  item.operation === "conditional_enemy_beneficial_effect_suppression" &&
  item.target_scope === "enemy_after_counter_reflection_or_invulnerability"),
  "Chakra Imbued Kunai deve registrar a supressão condicional de efeitos benéficos, preservando seu gatilho defensivo.");

const allAbilityReplacements = interpretations.flatMap((item) =>
  (item.effects || []).filter((effect) => effect.type === "ability_replacement")
    .map((effect) => ({ ability_id: item.ability_id, ...effect })));
assert.equal(allAbilityReplacements.length, 77, "A varredura deve refletir a decomposição de Change of Heart e Hachibi Chakra Cloak em substituições explícitas.");
const externalAbilityReplacements = allAbilityReplacements.filter((item) => item.target === "attacking_enemy");
assert.equal(externalAbilityReplacements.length, 1,
  "Somente uma substituição revisada deve atingir diretamente todas as habilidades do inimigo counterado.");
assert.equal(externalAbilityReplacements[0].ability_id, "yamanaka-fu-s--mind-puppet-switch-3");
const allEffectTerminations = interpretations.flatMap((item) =>
  [...(item.effects || []), ...(item.conditions || [])]
    .filter((effect) => /effect_termination/.test(effect.type || ""))
    .map((effect) => ({ ability_id: item.ability_id, ...effect })));
assert.equal(allEffectTerminations.length, 20, "A varredura deve manter 20 registros de término de efeito na versão auditada.");
const namedEnemySkillTerminations = allEffectTerminations.filter((item) =>
  item.target === "marked_enemies" && /habilidades Action e Control/i.test(item.scope || ""));
assert.equal(namedEnemySkillTerminations.length, 1,
  "Somente Toad Oil Projectile deve ser tratado como terminação direta de habilidades inimigas por classe.");
assert.equal(namedEnemySkillTerminations[0].ability_id, "jiraiya-s--toad-oil-projectile-1");
assert.equal(allEffectTerminations.some((item) =>
  ["umino-iruka--sealed-bombs-square-formation-3", "shukaku-gaara--constricting-sand-prison-2"].includes(item.ability_id) &&
  item.target === "enemy"), true,
  "Iruka e Gaara encerram o próprio efeito aplicado ao inimigo; isso não os torna canceladores de habilidade inimiga.");
assert.ok(enemyDisruptionUtilities.providers.some((item) =>
  item.ability_id === "yamanaka-fu-s--mind-puppet-switch-3" &&
  item.operation === "enemy_ability_replacement" &&
  item.target_scope === "attacking_enemy_after_counter"),
  "Mind Puppet Switch é substituição real das habilidades do inimigo counterado, não troca interna do kit.");
assert.ok(enemyDisruptionUtilities.providers.some((item) =>
  item.ability_id === "jiraiya-s--toad-oil-projectile-1" &&
  item.operation === "conditional_enemy_skill_termination" &&
  item.target_scope === "marked_enemies_action_and_control"),
  "Toad Oil Projectile encerra Action/Control do inimigo marcado por Wild Lion Mane; não é término do próprio efeito.");
assert.equal(enemyDisruptionUtilities.providers.some((item) =>
  item.ability_id === "umino-iruka--sealed-bombs-square-formation-3" ||
  item.ability_id === "shukaku-gaara--constricting-sand-prison-2"),
  false,
  "Encerrar a própria armadilha/prisão após ação ou counter do inimigo não é cancelamento da habilidade inimiga.");
assert.equal(removalUtilities.schema_version, 1, "Índice de utilitários de remoção precisa declarar schema version.");
assert.equal(removalUtilities.providers.length, 13, "Índice deve manter os 13 provedores de limpeza/remoção revisados.");
assert.equal(removalUtilities.providers.filter((item) => item.utility_type.startsWith("ally_")).length, 8,
  "Oito registros devem representar utilidade de limpeza/remoção para aliado.");
assert.equal(removalUtilities.providers.filter((item) => item.utility_type.startsWith("self_")).length, 5,
  "Cinco registros devem permanecer classificados como limpeza própria.");
for (const utility of removalUtilities.providers) {
  const ability = abilityById.get(utility.ability_id);
  const interpretation = interpretationById.get(utility.ability_id);
  assert.ok(ability && interpretation, "Utilitário sem habilidade/interpretação de origem: " + utility.ability_id);
  assert.equal(ability.character_variant_id, utility.character_variant_id);
  assert.ok(ability.description_raw.includes(utility.evidence),
    "Evidência do utilitário sem lastro literal: " + utility.ability_id);
  const sourceEffect = [...(interpretation.effects || []), ...(interpretation.conditions || [])]
    .find((item) => item.type === utility.effect_type && item.evidence === utility.evidence);
  assert.ok(sourceEffect, "Efeito de origem ausente no índice: " + utility.ability_id);
  assert.equal(sourceEffect.review_status, "manually_reviewed");
  assert.ok(utility.utility_type && utility.recipient_scope && utility.removal_scope.length > 0);
}
assert.equal(removalUtilities.providers.some((item) =>
  ["omoi-s--crescent-moon-beheading-1", "shinobi-alliance-kiba-s--three-headed-wolf-2", "young-nagato-s--amateur-shinra-tensei-3"].includes(item.ability_id)), false,
  "Remoção de habilidades ofensivas do próprio aliado não deve ser promovida a cleanse positivo.");
assert.equal(graph.candidates.filter((item) => item.relation === "cleanse_support").length, 0,
  "Cleanses genéricos ficam no índice de utilitários; não inventar habilidade consumidora sem risco específico.");
const ids = new Set();
assert.equal(graph.methodology.balance_version, "2.1.4",
  "O grafo semântico deve declarar e consumir o balanceamento oficial 2.1.4.");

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
  item.provider_ability_id === "tsuchi-kin--needle-and-bell-trap-2" &&
  item.relation === "setup_payoff_stun");
assert.ok(konanSetup, "Caso positivo: Konan (S) + Needle and Bell Trap deve aparecer como candidato de stun completo.");
assert.equal(graph.candidates.some((item) =>
  item.consumer_ability_id === "konan-s--sword-of-paper-1" &&
  item.provider_ability_id === "uzumaki-naruto--rasengan-2" &&
  item.relation === "setup_payoff_stun"), false,
  "Caso negativo: Rasengan atordoa habilidades, não o personagem inteiro.");

const falseDamageAmp = graph.candidates.some((item) =>
  item.consumer_ability_id === "namikaze-minato--space-time-marking-2" &&
  item.relation === "damage_amplification");
assert.equal(falseDamageAmp, false, "Caso negativo: habilidade de marcação sem dano direto não pode consumir amplificação de dano.");
assert.ok(graph.summary.relation_counts.damage_amplification < 800, "Escopo de amplificação deve evitar cruzamento indiscriminado com qualquer habilidade que causa dano.");
assert.equal(graph.candidates.some((item) =>
  item.provider_ability_id === "shizune--poison-mist-2" &&
  item.consumer_ability_id === "hiruko-sasori-s--sand-clone-trap-2" &&
  item.relation === "damage_amplification"), false,
  "Caso negativo: Sand Clone Trap só registra dano Affliction reativo, que não recebe a amplificação não-Affliction de Poison Mist.");
assert.equal(graph.candidates.some((item) =>
  item.provider_ability_id === "shizune--poison-mist-2" &&
  item.consumer_ability_id === "edo-tensei-itachi-s--edo-tensei-mangekyou-sharingan-5" &&
  item.relation === "damage_amplification"), false,
  "Caso negativo: dano explicitamente Affliction não pode consumir a amplificação não-Affliction de Poison Mist.");
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "shizune--poison-mist-2" &&
  item.consumer_ability_id === "shinobi-alliance-tenten-s--bashousen-coil-of-fire-1" &&
  item.relation === "damage_amplification"),
  "Caso positivo: dano normal e Affliction na mesma parcela devem preservar o componente não-Affliction.");
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "shizune--poison-mist-2" &&
  item.consumer_ability_id === "hachibi-bee-s--hachibi-tailed-beast-bomb-3" &&
  item.relation === "damage_amplification"),
  "Caso positivo: dano normal em condições/estágios separados deve continuar elegível mesmo quando outro estágio causa Affliction.");
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "shizune--poison-mist-2" &&
  item.consumer_ability_id === "yamanaka-ino--mind-body-disturbance-1" &&
  item.relation === "damage_amplification" &&
  item.caveats.some((caveat) => /mesmo inimigo/.test(caveat))),
  "Caso candidato: dano aleatório de Ino só combina com Poison Mist se o alvo aleatório for o inimigo afetado.");
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "yuhi-kurenai--demonic-illusion-tree-binding-death-3" &&
  item.consumer_ability_id === "yamanaka-ino--mind-body-disturbance-1" &&
  item.relation === "damage_amplification" &&
  item.caveats.some((caveat) => /counterado/.test(caveat))),
  "Caso candidato: dano aleatório de Ino só aproveita o bônus de Kurenai se o inimigo aleatório for o inimigo counterado.");
const damageAmplificationByProvider = new Map([
  ["tsuchi-kin--unnerving-bells-3", 212],
  ["shizune--poison-mist-2", 376],
  ["hatake-kakashi--summoning-ninja-dogs-2", 128],
  ["yuhi-kurenai--demonic-illusion-tree-binding-death-3", 29]
]);
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "tsuchi-kin--unnerving-bells-3" &&
  item.consumer_ability_id === "edo-tensei-madara-s--battlefield-rampage-7" &&
  item.relation === "damage_amplification"),
  "Battlefield Rampage deve entrar como consumidor Melee do bônus de dano revisado de Unnerving Bells.");
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "tsuchi-kin--unnerving-bells-3" &&
  item.consumer_ability_id === "edo-tensei-hizashi-s--blasting-palm-chakra-expulsion-2" &&
  item.relation === "damage_amplification"),
  "Blasting Palm Chakra Expulsion deve entrar como consumidor Chakra/Melee do bônus de Unnerving Bells.");
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "shizune--poison-mist-2" &&
  item.consumer_ability_id === "edo-tensei-madara-s--battlefield-rampage-7" &&
  item.relation === "damage_amplification"),
  "Battlefield Rampage deve entrar como consumidor não-Affliction do bônus de Poison Mist.");
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "shizune--poison-mist-2" &&
  item.consumer_ability_id === "edo-tensei-hizashi-s--blasting-palm-chakra-expulsion-2" &&
  item.relation === "damage_amplification"),
  "Blasting Palm Chakra Expulsion deve entrar como consumidor não-Affliction do bônus de Poison Mist.");
assert.ok(graph.candidates.some((item) =>
  item.provider_ability_id === "hatake-kakashi--summoning-ninja-dogs-2" &&
  item.consumer_ability_id === "edo-tensei-hizashi-s--blasting-palm-chakra-expulsion-2" &&
  item.relation === "damage_amplification"),
  "Blasting Palm Chakra Expulsion deve entrar como consumidor Chakra do bônus de Summoning Ninja Dogs.");
for (const [providerId, expectedCount] of damageAmplificationByProvider) {
  const pairs = graph.candidates.filter((item) =>
    item.relation === "damage_amplification" && item.provider_ability_id === providerId);
  assert.equal(pairs.length, expectedCount, "Contagem revisada de amplificação divergiu: " + providerId);
  for (const pair of pairs) {
    const classes = pair.consumer_ability_classes || [];
    if (providerId === "tsuchi-kin--unnerving-bells-3") {
      assert.ok(classes.includes("melee"), "Unnerving Bells só pode cruzar habilidades Melee.");
    } else if (providerId === "hatake-kakashi--summoning-ninja-dogs-2") {
      assert.ok(classes.includes("chakra"), "Ninja Dogs só pode cruzar habilidades Chakra.");
    } else if (providerId === "yuhi-kurenai--demonic-illusion-tree-binding-death-3") {
      assert.ok(classes.includes("mental"), "Kurenai só pode cruzar habilidades Mental.");
    } else {
      assert.ok(classes.some((value) => /physical|chakra|mental/.test(value)),
        "Poison Mist só pode cruzar componentes não-Affliction.");
    }
    const hasAffliction = classes.some((value) => value.includes("affliction"));
    const hasAmplifiedClass = classes.some((value) =>
      providerId === "tsuchi-kin--unnerving-bells-3" ? value === "melee" :
      providerId === "hatake-kakashi--summoning-ninja-dogs-2" ? value === "chakra" :
      providerId === "yuhi-kurenai--demonic-illusion-tree-binding-death-3" ? value === "mental" :
      /physical|chakra|mental/.test(value));
    if (hasAffliction && hasAmplifiedClass &&
        ["tsuchi-kin--unnerving-bells-3", "shizune--poison-mist-2", "hatake-kakashi--summoning-ninja-dogs-2"].includes(providerId)) {
      assert.ok(pair.caveats.some((caveat) => /componente Affliction|parcela não-Affliction/i.test(caveat)),
        "Habilidade híbrida precisa distinguir o componente Affliction do componente amplificado: " + pair.consumer_ability_id);
    }
  }
}
assert.ok(graph.candidates.every((item) => item.consumer_character_variant_id !== item.provider_character_variant_id), "Nenhuma relação externa pode ser intrakit.");

for (const candidate of graph.candidates.filter((item) => item.relation === "resource_support")) {
  const providerEffects = [
    ...(interpretationById.get(candidate.provider_ability_id)?.effects || []),
    ...(interpretationById.get(candidate.provider_ability_id)?.conditions || [])
  ];
  const effect = providerEffects.find((item) => item.evidence === candidate.provider_evidence);
  assert.ok(effect, "Efeito provedor de recurso não encontrado.");
  assert.ok(/ally|allies|aliad|team|equipe/i.test(String(candidate.provider_effect_target || "")) &&
    !/^self$/i.test(String(candidate.provider_effect_target || "")),
    "Geração/redução de recurso em self não pode ser tratada como suporte externo.");
}
const resourceSupportCandidates = graph.candidates.filter((item) => item.relation === "resource_support");
assert.equal(resourceSupportCandidates.length, 50,
  "A família de suporte de recurso deve manter somente 50 pares aliados após remover a atribuição errada de Soap Bubble a Bubble Prision.");
assert.equal(resourceSupportCandidates.some((item) =>
  item.consumer_ability_id === "utakata-s--bubble-prision-5"), false,
  "Bubble Prision aplica o custo à habilidade irmã Soap Bubble; não pode aparecer como habilidade consumidora.");
const expectedResourceConsumers = [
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
].sort();
assert.deepEqual([...new Set(resourceSupportCandidates.map((item) => item.consumer_ability_id))].sort(),
  expectedResourceConsumers,
  "A matriz deve conter exatamente os dez consumidores de custo revisados, sem duplicar habilidade que apenas aplica o gatilho.");

assert.ok(resourceSupportCandidates.some((item) =>
  item.consumer_ability_id === "utakata-s--soap-bubble-1"),
  "Soap Bubble deve permanecer como a habilidade que efetivamente recebe o custo adicional.");
assert.equal(resourceSupportCandidates.some((item) =>
  item.provider_ability_id === "shinobi-alliance-kankuro-s--puppet-manipulation-father-and-mother-3"), false,
  "A redução de custo de Puppet Manipulation: Father and Mother aplica-se à própria habilidade de Kankuro, não ao aliado protegido.");
for (const [providerId, caveatPattern] of [
  ["uchiha-obito--obito-sharingan-3", /após esse aliado usar nova habilidade/i],
  ["chiyo-s--one-s-own-life-reincarnation-5", /depois de Chiyo transferir sua vida restante e morrer/i],
  ["yahiko-s--final-command-3", /Yahiko precisa ter 25 de vida ou menos/i],
  ["zetsu-s--spore-technique-1", /só é concedido quando a defesa destrutível aplicada ao aliado é destruída/i],
  ["shinobi-alliance-kiba-s--man-animal-tatics-3", /nova habilidade ofensiva inimiga é usada em um deles/i]
]) {
  const pairs = resourceSupportCandidates.filter((item) => item.provider_ability_id === providerId);
  assert.equal(pairs.length, 10, "Cada provedor revisado deve manter 10 consumidores elegíveis: " + providerId);
  assert.ok(pairs.every((item) => item.caveats.some((caveat) => caveatPattern.test(caveat))),
    "O suporte de recurso precisa preservar o gatilho e destinatário do provedor: " + providerId);
}

assert.equal(graph.summary.relation_counts.defense_disruption || 0, 0,
  "A família ampla antiga defense_disruption não pode mais ser gerada.");
assert.ok((graph.summary.relation_counts.defense_window_followup || 0) < 3697,
  "A revisão deve reduzir os 3.697 candidatos amplos de disrupção defensiva.");

assert.equal(graph.candidates.some((item) =>
  item.relation === "defense_window_followup" &&
  item.consumer_ability_id === "aburame-shino-s--insect-swarm-1"), false,
  "Consumidora que já impede o uso de habilidades defensivas não precisa de outra janela de bloqueio defensivo.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "defense_window_followup" &&
  item.consumer_ability_id === "konan-of-the-rain-s--explosive-papers-barrage-3"), false,
  "Consumidora que já atordoa todas as habilidades do alvo não deve ser cruzada como se precisasse de nova supressão defensiva.");

assert.equal(graph.candidates.some((item) =>
  item.relation === "defense_window_followup" &&
  item.provider_ability_id === "shinobi-alliance-shino-s--insect-coffin-2"), false,
  "Insect Coffin cura o alvo quando um aliado faz follow-up; não pode ser promovida como janela positiva de dano.");
const insectCoffinConflicts = graph.candidates.filter((item) =>
  item.relation === "defense_window_followup_conflict" &&
  item.provider_ability_id === "shinobi-alliance-shino-s--insect-coffin-2");
assert.equal(insectCoffinConflicts.length, 4,
  "Os quatro follow-ups Action/Delayed não perfurantes identificados devem ser registrados como conflito condicional.");
assert.ok(insectCoffinConflicts.every((item) =>
  item.caveats.some((caveat) => /recupera vida|cura/i.test(caveat))),
  "O conflito de Insect Coffin precisa explicar a cura do alvo causada pelo follow-up.");

for (const providerId of ["tsuchi-kin--needle-and-bell-trap-2", "yamanaka-ino--chakra-hair-strand-trap-3"]) {
  const conditionalCandidates = graph.candidates.filter((item) =>
    item.relation === "defense_window_followup" && item.provider_ability_id === providerId);
  assert.ok(conditionalCandidates.length > 0, "Sequência condicional precisa permanecer rastreável: " + providerId);
  assert.ok(conditionalCandidates.every((item) =>
    item.caveats.some((caveat) => /janela condicional|sequência/i.test(caveat))),
    "A janela defensiva precisa expor seu gatilho/pré-requisito: " + providerId);
}
const sandaimeDefenseCandidates = graph.candidates.filter((item) =>
  item.relation === "defense_window_followup" &&
  item.provider_ability_id === "sandaime-hokage--dead-demon-consuming-seal-2");
assert.ok(sandaimeDefenseCandidates.length > 0);
assert.ok(sandaimeDefenseCandidates.every((item) =>
  item.caveats.some((caveat) => /próprio usuário|dano Affliction/i.test(caveat))),
  "O custo próprio de Dead Demon Consuming Seal deve acompanhar os candidatos de janela defensiva.");

const defenseWindowCandidates = graph.candidates.filter((item) =>
  ["defense_window_followup", "defense_window_followup_conflict", "defense_window_followup_trigger_conflict"].includes(item.relation));
assert.ok(defenseWindowCandidates.every((item) =>
  item.consumer_effect_type && item.consumer_effect_target && item.consumer_evidence),
  "Todo par de janela defensiva precisa preservar tipo, alvo e evidência do efeito consumidor revisado.");

const universalPullTriggerConflicts = graph.candidates.filter((item) =>
  item.relation === "defense_window_followup_trigger_conflict" &&
  item.consumer_ability_id === "deva-path-pein-s--universal-pull-3");
assert.equal(universalPullTriggerConflicts.length, 3,
  "Universal Pull deve registrar conflitos com os três provedores que atordoam completamente o alvo.");
for (const providerId of [
  "yamanaka-ino--change-of-heart-2",
  "tsuchi-kin--needle-and-bell-trap-2",
  "sandaime-hokage--dead-demon-consuming-seal-2"
]) {
  assert.equal(graph.candidates.some((item) =>
    item.relation === "defense_window_followup" &&
    item.consumer_ability_id === "deva-path-pein-s--universal-pull-3" &&
    item.provider_ability_id === providerId), false,
    "Provedor que atordoa o alvo não pode ser classificado como janela positiva para o gatilho reativo: " + providerId);
}
assert.equal(graph.candidates.some((item) =>
  item.relation === "defense_window_followup_trigger_conflict" &&
  item.consumer_ability_id === "deva-path-pein-s--universal-pull-3" &&
  item.provider_ability_id === "sai-s--great-beast-painting-snake-2"), false,
  "Atordoamento restrito a Physical/Chakra não deve ser tratado como bloqueio total de qualquer habilidade ofensiva.");

assert.equal(graph.candidates.some((item) =>
  item.relation === "defense_window_followup_trigger_conflict" &&
  item.consumer_ability_id === "deva-path-pein-s--universal-pull-3" &&
  item.provider_ability_id === "edo-tensei-fuu-s--scale-powder-blinding-attack-3"), false,
  "Atordoamento que só ocorre no turno seguinte não bloqueia o gatilho reativo durante a janela defensiva atual.");

for (const candidate of graph.candidates.filter((item) => item.relation === "defense_window_followup")) {
  const consumer = abilityById.get(candidate.consumer_ability_id);
  const provider = abilityById.get(candidate.provider_ability_id);
  assert.ok((consumer.effect_type || []).some((value) => /^(action|delayed)$/i.test(value)) &&
    !(consumer.effect_type || []).some((value) => /instant/i.test(value)),
    "Janela defensiva só deve apoiar habilidades Action/Delayed que não tenham classe Instant.");
  assert.ok(!/piercing|perfurante|dano perfurante/i.test([...(consumer.effect_type || []), consumer.description_raw].join(" ")),
    "Habilidade perfurante não deve ser candidata a benefício de bloqueio de redução de dano.");
  assert.ok(/reduzir dano|invulnerável|defensivos|defense_lock/i.test(candidate.provider_evidence),
    "Provedor precisa evidenciar bloqueio defensivo explícito.");
  assert.ok(provider.character_variant_id !== consumer.character_variant_id);
  const consumerInterpretation = interpretationById.get(consumer.id);
  assert.ok(!(consumerInterpretation?.effects || []).some((effect) =>
    /defense_lock|damage_reduction_suppression|invulnerability_suppression/i.test(effect.type || "") ||
    /não poderá.{0,70}(reduzir dano|ficar invulnerável|se tornar invulnerável)|cannot.{0,70}(reduce damage|become invulnerable)/i.test(effect.evidence || "")),
    "Habilidade que já abre sua própria janela de disrupção não deve ser consumidora de outra janela.");
}

assert.equal(graph.candidates.filter((item) => item.relation === "cooldown_support").length, 0,
  "Cooldown positivo por si só é utilidade ampla, não sinergia específica para recomendar equipes.");

for (const candidate of graph.candidates.filter((item) => item.relation === "immunity_support")) {
  assert.ok(/immunity/i.test(String(candidate.provider_effect_type || "")), "Imunidade precisa estar explícita no efeito provedor.");
  assert.ok(/ally|allies|aliad|team|equipe/i.test(candidate.provider_effect_target || ""), "Imunidade self não pode ser tratada como suporte externo.");
  if (/affliction|aflição/i.test(candidate.consumer_evidence || "") && /damage|dano/i.test(candidate.consumer_evidence || "")) {
    assert.ok(/affliction_immunity|damage_immunity/i.test(String(candidate.provider_effect_type || "")) &&
      /affliction|aflição/i.test(String(candidate.provider_evidence || "")),
      "Dano Affliction exige imunidade explícita a dano Affliction, não imunidade genérica a efeitos nocivos: " +
        candidate.consumer_ability_id + " -> " + candidate.provider_ability_id + " (" +
        candidate.provider_effect_type + " / " + candidate.provider_evidence + ").");
  }
}

const immunitySupportCandidates = graph.candidates.filter((item) => item.relation === "immunity_support");
assert.equal(immunitySupportCandidates.length, 20,
  "A família de imunidade deve manter somente os 20 pares de custos Affliction com destinatário aliado compatível.");
const hachibiHealingEffect = interpretationById.get("shinobi-alliance-bee-s--hachibi-chakra-cloak-3").effects
  .find((effect) => effect.type === "self_healing_over_time");
assert.equal(hachibiHealingEffect.target, "self",
  "A cura de Hachibi Chakra Cloak é exclusiva de Bee.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "protection_window" &&
  item.provider_ability_id === "shinobi-alliance-bee-s--hachibi-chakra-cloak-3"), false,
  "Cura própria de Hachibi Chakra Cloak não pode ser usada como cura de um aliado consumidor.");
assert.equal(graph.summary.relation_counts.protection_window, 253,
  "A família deve excluir a cura própria de Hachibi e incluir o novo custo próprio explícito de Cursed Seal of Heaven: Surge.");
const ankoSelfCostPairs = graph.candidates.filter((item) =>
  item.relation === "protection_window" &&
  item.consumer_ability_id === "mitarashi-anko-s--cursed-seal-of-heaven-surge-2");
assert.equal(ankoSelfCostPairs.length, 16,
  "O dano Affliction não letal de Cursed Seal of Heaven: Surge deve cruzar os 16 provedores de cura aliada elegíveis.");
assert.ok(ankoSelfCostPairs.every((item) =>
  item.consumer_effect_type === "self_damage" &&
  item.consumer_effect_target === "self"),
  "Os candidatos de Anko devem preservar que o custo de vida é recebido pela própria Anko.");
const karinChakraTransferCandidates = immunitySupportCandidates.filter((item) =>
  item.consumer_ability_id === "karin-s--chakra-transfer-3");
assert.equal(karinChakraTransferCandidates.length, 2,
  "Chakra Transfer deve cruzar os dois provedores de imunidade a dano Affliction.");
assert.ok(karinChakraTransferCandidates.every((item) =>
  item.consumer_effect_target === "mixed" &&
  item.caveats.some((caveat) => /Karin recebe os 5 de dano Affliction.*própria Karin/i.test(caveat))),
  "O custo Affliction de Chakra Transfer é recebido por Karin, não pelo aliado que recebe a cura.");
const akimichiPillsImmunityCandidates = immunitySupportCandidates.filter((item) =>
  item.consumer_ability_id === "akimichi-chouji--akimichi-pills-3");
assert.equal(akimichiPillsImmunityCandidates.length, 2);
assert.ok(akimichiPillsImmunityCandidates.every((item) =>
  item.caveats.some((caveat) => /aumenta em 5 o dano Affliction de cada uso adicional/i.test(caveat))),
  "A imunidade para Akimichi Pills deve considerar a escalada de custo nos usos seguintes.");
const sanshouoImmunityCandidates = immunitySupportCandidates.filter((item) =>
  item.provider_ability_id === "kankuro-s--sanshouo-shield-3");
assert.ok(sanshouoImmunityCandidates.every((item) =>
  item.caveats.some((caveat) => /termina se Kankuro morrer/i.test(caveat))),
  "A imunidade de Sanshouo Shield termina antecipadamente se Kankuro morrer.");
assert.ok(immunitySupportCandidates.every((item) =>
  item.caveats.some((caveat) => /não recupera vida já perdida/i.test(caveat))),
  "Imunidade a dano Affliction não pode ser descrita como cura ou recuperação de dano anterior.");
const karinTransferInterpretation = interpretationById.get("karin-s--chakra-transfer-3");
assert.equal(karinTransferInterpretation.effects[0].target, "mixed",
  "Chakra Transfer deve preservar o destinatário misto: aliado beneficiado e Karin pagando o custo.");
assert.deepEqual(karinTransferInterpretation.effects[0].recipient_options, ["self", "ally"],
  "Chakra Transfer precisa explicitar os dois destinatários do efeito composto.");
const karinHealingProtectionCandidates = graph.candidates.filter((item) =>
  item.relation === "protection_window" &&
  item.provider_ability_id === "karin-s--chakra-transfer-3");
assert.equal(karinHealingProtectionCandidates.length, 15,
  "O ramo de cura aliada de Chakra Transfer deve continuar disponível como proteção pós-custo para 14 consumidores elegíveis.");
assert.ok(karinHealingProtectionCandidates.some((item) =>
  item.consumer_ability_id === "mitarashi-anko-s--cursed-seal-of-heaven-surge-2" &&
  item.consumer_effect_type === "self_damage"),
  "Chakra Transfer deve ser candidato de proteção para o dano Affliction não letal de Anko.");
assert.ok(karinHealingProtectionCandidates.every((item) =>
  item.caveats.some((caveat) => /cura o aliado escolhido em 35, mas Karin paga 5 de dano Affliction/i.test(caveat))),
  "A proteção por cura de Chakra Transfer deve registrar o custo próprio de Karin e o destinatário exato da cura.");
const yondaimeMixedImmunityCandidates = immunitySupportCandidates.filter((item) =>
  item.consumer_ability_id === "yondaime-hokage--partial-dead-demon-consuming-seal-3");
assert.equal(yondaimeMixedImmunityCandidates.length, 2,
  "Partial Dead Demon Consuming Seal deve manter os dois pares de imunidade para o custo próprio de Yondaime.");
assert.ok(yondaimeMixedImmunityCandidates.every((item) =>
  item.consumer_effect_target === "mixed" &&
  item.caveats.some((caveat) => /usuário da habilidade consumidora, não o inimigo alvo/i.test(caveat))),
  "A imunidade deve proteger Yondaime, não o inimigo que recebe o selo.");

assert.ok(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "chojuro-s--hiramekarei-kenjutsu-3" &&
  item.provider_ability_id === "maito-gai--counter-punch-3"),
  "Payoff separado de dano contra inimigos counterados pode consumir o counter de um aliado, mesmo que Chojuro também tenha counter próprio.");
assert.ok(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "chojuro-s--hiramekarei-kenjutsu-3" &&
  item.provider_ability_id === "shizune-s--katsuyu-interception-2"),
  "O alvo attacking_enemy representa o inimigo efetivamente counterado e deve ser elegível como provedor.");
const reflectedEnemyPayoffEffects = interpretations.flatMap((item) =>
  [...(item.effects || []), ...(item.conditions || [])]
    .filter((effect) => /(?:enemy|inimigo).{0,70}(?:refletido|reflected)|(?:refletido|reflected).{0,70}(?:enemy|inimigo)/i.test(
      [effect.type, effect.target, effect.trigger, effect.evidence, ...(effect.limitations || [])].join(" "))));
assert.equal(reflectedEnemyPayoffEffects.length, 0,
  "O catálogo atual não contém consumidor cujo payoff dependa de inimigo refletido; reflexão não deve ser inventada como sinergia de counter.");
const counterReflectionImmunityEffects = interpretations.flatMap((item) =>
  [...(item.effects || []), ...(item.conditions || [])]
    .filter((effect) => effect.type === "counter_reflect_immunity"));
assert.equal(counterReflectionImmunityEffects.length, 17,
  "A auditoria deve preservar os 17 efeitos revisados de imunidade a counter/reflexão.");
assert.ok(counterReflectionImmunityEffects.every((effect) => effect.target === "self_ability"),
  "Imunidade a counter/reflexão da própria habilidade não é provedor de counter/reflexão para aliado.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" && /reflect/i.test(String(item.provider_effect_type || ""))), false,
  "Payoff de counter de Chojuro não pode ser satisfeito por imunidade à reflexão ou imunidade a counter.");
const chojuroCounterCandidates = graph.candidates.filter((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "chojuro-s--hiramekarei-kenjutsu-3");
for (const providerId of [
  "sennin-naruto-s--rasengan-barrage-6",
  "hebi-sasuke-s--cursed-seal-automatic-protection-2",
  "guren-s--crystal-clone-3",
  "hoshigaki-kisame-s--samehada-guard-3",
  "shinobi-alliance-naruto-s--summoning-mayhem-3",
  "shinobi-alliance-chouji-s--human-bullet-tank-2",
  "shinobi-alliance-bee-s--sting-pierce-1"
]) {
  assert.equal(chojuroCounterCandidates.some((item) => item.provider_ability_id === providerId), false,
    "Counter com alvo fixo em outro personagem não pode ser pareado com o payoff de Chojuro: " + providerId);
}
assert.ok(chojuroCounterCandidates.length > 0 && chojuroCounterCandidates.every((item) =>
  item.consumer_evidence.includes("Qualquer inimigo counterado") &&
  item.consumer_evidence.includes("habilidades não chakra")),
  "Candidatos de payoff de Chojuro devem preservar a descrição completa que delimita o counter e o alvo do bônus.");
assert.equal(chojuroCounterCandidates.length, 27,
  "A matriz de Chojuro deve manter somente os 27 provedores com destinatário potencialmente compatível após excluir sete alvos fixos incompatíveis.");

assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "chojuro-s--hiramekarei-kenjutsu-3" &&
  item.provider_ability_id === "tsurugi-misumi--soft-physique-modification-2"), false,
  "Uma habilidade que apenas reflete ataques não satisfaz payoff que exige inimigo counterado.");

assert.ok(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "chojuro-s--hiramekarei-kenjutsu-3" &&
  item.provider_ability_id === "akimichi-chouji-s--spiked-meat-tank-2"),
  "Um efeito counter_grant explícito é um provedor válido para payoff de inimigo counterado.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "chojuro-s--hiramekarei-kenjutsu-3" &&
  item.provider_ability_id === "sennin-jiraiya-s--bath-of-burning-oil-1"), false,
  "Reduzir a duração de counters inimigos não significa aplicar counter e não pode ser provedor.");

assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "drunken-lee--unpredictable-assault-1"), false,
  "Uma habilidade que apenas não pode ser counterada não é payoff de counter.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "aburame-shino-s--insect-barricade-2"), false,
  "Aplicação e ativação vinculadas ao counter realizado pela própria habilidade não são payoff externo.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "edo-tensei-itachi-s--izanami-7"), false,
  "Cooldown aplicado à habilidade counterada pela própria Izanami é resolução interna, não payoff cross-kit.");

for (const candidate of graph.candidates.filter((item) => item.relation === "counter_reflection_payoff")) {
  assert.ok(/counter|reflect/i.test(String(candidate.provider_effect_type || "")),
    "Provedor precisa aplicar counter/reflexão, não imunidade ou supressão dessas mecânicas.");
  assert.ok(!/counter|reflect/i.test(String(candidate.consumer_effect_type || "")),
    "O payoff consumidor deve ser um efeito separado, não o próprio efeito de counter/reflexão.");
  assert.ok(/counterad|countered|refletido|reflected/i.test([
    candidate.consumer_evidence, candidate.consumer_effect_type, candidate.consumer_effect_target,
    candidate.consumer_effect_trigger
  ].join(" ")), "Consumidora precisa explicitar condição de counter/reflexão.");
  assert.ok(candidate.caveats.some((item) => /Chojuro/.test(item)),
    "Cada par de counter deve explicitar como alinhar o alvo do provedor com Chojuro.");
  assert.ok(candidate.caveats.some((item) => /não-Chakra|não-Chakra|Physical/.test(item)),
    "Cada par de counter deve preservar a compatibilidade de classe com a janela não-Chakra de Chojuro.");
  assert.ok(candidate.caveats.some((item) => /disputar a mesma ação|ordem de resolução/i.test(item)),
    "Payoff de counter deve preservar o risco de concorrência e ordem entre counters.");
}

for (const candidate of graph.candidates.filter((item) => item.relation === "enemy_skill_interference")) {
  const provider = abilityById.get(candidate.provider_ability_id);
  const providerText = [candidate.provider_evidence, provider.description_raw].join(" ");
  assert.ok(candidate.caveats.some((item) => /conflito|impedir o gatilho/i.test(item)),
    "Interferência em habilidade inimiga deve ser sinalizada como possível conflito, não sinergia positiva.");
  assert.ok(/habilidade|habilidades|skill|skills/i.test(providerText) &&
    /anulad|remov|cancel|termin|encerrad|substitu|atordo|incapaz|suppress|stun|replace/i.test(providerText),
    "Interferência exige evidência literal de alteração de habilidades, não apenas bloqueio defensivo: " +
      candidate.provider_ability_id + " — " + providerText);
}
const beneficialTriggerConflicts = graph.candidates.filter((item) =>
  item.relation === "beneficial_effect_punishment_trigger_conflict");
assert.equal(beneficialTriggerConflicts.length, 2,
  "A punição de Konohamaru deve ter exatamente os dois conflitos condicionais revisados.");
assert.deepEqual(beneficialTriggerConflicts.map((item) => item.provider_ability_id).sort(), [
  "young-konan-s--winding-paper-shuriken-1",
  "yamashiro-aoba-s--chakra-imbued-kunai-3"
].sort());
assert.ok(beneficialTriggerConflicts.every((item) =>
  item.consumer_ability_id === "sarutobi-konohamaru-s--shuriken-shadow-clone-barrage-3" &&
  item.caveats.some((caveat) => /mesmo inimigo/i.test(caveat)) &&
  item.caveats.some((caveat) => /janela|sobreposição/i.test(caveat))),
  "Os conflitos devem preservar o mesmo alvo e a sobreposição temporal.");
assert.ok(beneficialTriggerConflicts.some((item) =>
  item.provider_ability_id === "yamashiro-aoba-s--chakra-imbued-kunai-3" &&
  item.caveats.some((caveat) => /não bloqueia necessariamente esse primeiro evento/i.test(caveat))),
  "Aoba precisa preservar o gatilho defensivo anterior à supressão de buffs.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "beneficial_effect_punishment_trigger_conflict" &&
  item.provider_ability_id === "kitsuchi-s--granite-fist-1"), false,
  "Granite Fist suprime efeitos não-danosos das habilidades usadas pelo inimigo; não impede buffs aplicados nele por aliados.");

const delayedInterferenceProviders = [...new Set(graph.candidates
  .filter((item) => item.relation === "enemy_skill_interference")
  .map((item) => item.provider_ability_id))].sort();
assert.deepEqual(delayedInterferenceProviders, [
  "sennin-kabuto-s--inorganic-reanimation-2",
  "sennin-kabuto-s--sage-art-mystical-palm-5",
  "yamanaka-ino-s--mind-body-switch-1"
].sort(), "Interferência Delayed deve incluir término de Ino e cancelamentos Delayed de Kabuto, sem misturar outras supressões.");
for (const id of [
  "tobi-s--kamui-snare-2",
  "edo-tensei-hanzo-s--salamander-swallow-2",
  "young-konan-s--winding-paper-shuriken-1",
  "edo-tensei-pakura-s--scorch-release-1"
]) {
  assert.equal(delayedInterferenceProviders.includes(id), false,
    "Supressão de efeito não-danoso, benefício ou cura não é cancelamento de habilidade: " + id);
}
const namedTerminationInterference = graph.candidates.filter((item) =>
  item.relation === "enemy_named_skill_termination_interference");
assert.equal(namedTerminationInterference.length, 12,
  "Toad Oil Projectile deve ser cruzada separadamente com os 12 gatilhos reativos a novas habilidades ofensivas.");
assert.ok(namedTerminationInterference.every((item) =>
  item.provider_ability_id === "jiraiya-s--toad-oil-projectile-1" &&
  item.provider_effect_type === "effect_termination" &&
  item.caveats.some((caveat) => /Wild Lion Mane/i.test(caveat)) &&
  item.caveats.some((caveat) => /Action e Control/i.test(caveat))),
  "A terminação nomeada deve preservar marca, classes Action/Control e ressalva de ordem de resolução.");
const whiteRageTiming = graph.candidates.filter((item) =>
  item.relation === "enemy_skill_delay_timing_interaction");
const expectedDelayedConsumers = [
  "inuzuka-tsume-s--summon-kuromaru-1",
  "maki-s--weighted-net-scroll-3",
  "orochimaru-s--snake-horde-2",
  "utakata-s--soap-bubble-1",
  "true-art-deidara-s--c2-dragon-2",
  "sasori-of-the-red-sand-s--poison-gas-2",
  "sasori-of-the-red-sand-s--iron-sand-3",
  "deva-path-pein-s--universal-pull-3",
  "shinobi-alliance-kakashi-s--lightning-transmission-cable-3",
  "shinobi-alliance-kiba-s--three-headed-wolf-2",
  "edo-tensei-fuguki-s--ranged-supression-3",
  "edo-tensei-hanzo-s--poison-sickle-1"
];
assert.equal(whiteRageTiming.length, 12,
  "White Rage deve ser cruzada com os 12 consumidores que reagem ao uso de nova habilidade ofensiva.");
assert.deepEqual(whiteRageTiming.map((item) => item.consumer_ability_id).sort(), expectedDelayedConsumers.sort());
assert.ok(whiteRageTiming.every((item) =>
  item.provider_ability_id === "sennin-kabuto-s--sage-art-white-rage-3" &&
  item.caveats.some((caveat) => /Atraso não é cancelamento/i.test(caveat)) &&
  item.caveats.some((caveat) => /uso da habilidade ou apenas na resolução/i.test(caveat))),
  "White Rage deve permanecer como atraso com ordem de gatilho pendente, nunca como cancelamento.");
const fuReplacementTiming = graph.candidates.filter((item) =>
  item.relation === "enemy_ability_replacement_timing_interaction");
assert.equal(fuReplacementTiming.length, 12,
  "Mind Puppet Switch deve ser cruzada com os 12 gatilhos reativos a novas habilidades ofensivas.");
assert.deepEqual(fuReplacementTiming.map((item) => item.consumer_ability_id).sort(), expectedDelayedConsumers.sort());
assert.ok(fuReplacementTiming.every((item) =>
  item.provider_ability_id === "yamanaka-fu-s--mind-puppet-switch-3" &&
  item.provider_effect_type === "ability_replacement" &&
  item.caveats.some((caveat) => /Física ou de Chakra/i.test(caveat)) &&
  item.caveats.some((caveat) => /2 turnos/i.test(caveat)) &&
  item.caveats.some((caveat) => /não tratar como cancelamento genérico/i.test(caveat))),
  "A substituição externa de Fu deve preservar gatilho, classe, duração e distinção de cancelamento.");


const kushinaFollowupLockouts = graph.candidates.filter((item) =>
  item.relation === "enemy_followup_lockout_conflict" &&
  item.provider_ability_id === "uzumaki-kushina--adamantine-sealing-chains-3");
assert.equal(kushinaFollowupLockouts.length, 4,
  "A invulnerabilidade de 2 turnos de Kushina deve bloquear condicionalmente os quatro follow-ups revisados.");
assert.ok(kushinaFollowupLockouts.every((item) =>
  item.provider_effect_type === "invulnerability" &&
  item.caveats.some((caveat) => /invulnerabilidade subsequente/i.test(caveat))),
  "O conflito de Kushina deve considerar a invulnerabilidade posterior à remoção de defesas.");
const dustFollowups = graph.candidates.filter((item) =>
  item.relation === "enemy_ability_removal_followup" &&
  item.provider_ability_id === "tsuchikage-s--dust-implode-5");
assert.equal(dustFollowups.length, 2,
  "Dust Implode deve ser cruzada como follow-up de dano persistente com High Speed Taijutsu e Toad Oil Flame Bullet.");
assert.ok(dustFollowups.every((item) => item.caveats.some((caveat) => /Detachment of Primitive World/i.test(caveat))));
assert.equal(graph.candidates.some((item) =>
  item.relation === "enemy_ability_removal_trigger_conflict" &&
  item.provider_ability_id === "tsuchikage-s--dust-implode-5"), false,
  "Dust Implode remove habilidades aliadas aplicadas ao alvo, não as habilidades próprias do inimigo; não bloqueia seu gatilho de nova habilidade.");
const globalHealingConflicts = graph.candidates.filter((item) =>
  item.relation === "global_healing_suppression_conflict" &&
  item.provider_ability_id === "edo-tensei-hanzo-s--passive-contaminated-battlefield-5");
assert.equal(globalHealingConflicts.length, 56,
  "A supressão global de cura deve ser cruzada com os 56 provedores de cura aliados identificados.");
for (const id of [
  "haruno-sakura--cure-2",
  "shizune--healing-resuscitation-regeneration-3",
  "shinobi-alliance-shino-s--bug-barrier-3",
  "kakuzu-s--heart-steal-3",
  "nii-yugito-s--nibi-transformation-1",
  "hachibi-bee-s--lariat-2"
]) {
  assert.ok(globalHealingConflicts.some((item) => item.consumer_ability_id === id),
    "Cura aliada deve ser marcada como conflito com Contaminated Battlefield: " + id);
}
for (const id of [
  "shinobi-alliance-shino-s--insect-coffin-2",
  "edo-tensei-pakura-s--scorch-release-1",
  "yakushi-kabuto-s--dead-soul-jutsu-2",
  "karatachi-yagura--bloodshed-2"
]) {
  assert.equal(globalHealingConflicts.some((item) => item.consumer_ability_id === id), false,
    "Não classificar cura do inimigo, supressão de cura ou bônus indireto como cura aliada: " + id);
}
const globalDefenseConflicts = graph.candidates.filter((item) =>
  item.relation === "global_destructible_defense_suppression_conflict" &&
  item.provider_ability_id === "edo-tensei-hanzo-s--passive-contaminated-battlefield-5");
assert.equal(globalDefenseConflicts.length, 53,
  "A supressão global de defesa destrutível deve ser cruzada com os 52 provedores de ganho de defesa identificados.");
assert.ok(globalDefenseConflicts.some((item) => item.consumer_ability_id === "edo-tensei-madara-s--gunbai-deflection-6"),
  "Gunbai Deflection deve ser reconhecida como nova defesa destrutível em conflito com Contaminated Battlefield.");
for (const id of [
  "shinobi-alliance-shino-s--bug-barrier-3",
  "haku--demonic-ice-mirrors-3",
  "tsurugi-misumi--tighten-joints-3",
  "aburame-torune-s--armor-of-venom-1"
]) {
  assert.ok(globalDefenseConflicts.some((item) => item.consumer_ability_id === id),
    "Ganho aliado de defesa destrutível deve ser marcado como conflito: " + id);
}
for (const id of [
  "uzumaki-kushina--four-symbols-seal-1",
  "haruno-sakura-s--chakra-enhanced-punch-1"
]) {
  assert.equal(globalDefenseConflicts.some((item) => item.consumer_ability_id === id), false,
    "Destruição de defesa inimiga não é ganho aliado suprimido: " + id);
}

assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "kimimaro--dance-of-the-camellia-1"), false,
  "Habilidade que apenas não pode ser counterada/refletida não é payoff de counter/reflexão.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "akimichi-chouji-s--spiked-meat-tank-2"), false,
  "Habilidade que concede o próprio counter e dano ao inimigo counterado não deve ser confundida com payoff de counter externo.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "counter_reflection_payoff" &&
  item.consumer_ability_id === "yamanaka-fu-s--tanto-slash-1" &&
  item.provider_ability_id === "abumi-zaku--wall-of-air-2"), false,
  "Payoff condicionado a um counter nomeado exige o provedor exato, não qualquer counter.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "enemy_skill_interference" &&
  item.provider_ability_id === "uchiha-sasuke--passive-cursed-seal-awakening-5"), false,
  "Bloqueio de redução de dano/invulnerabilidade não é supressão de habilidades inimigas.");

assert.ok(graph.candidates.some((item) =>
  item.relation === "enemy_skill_interference" &&
  item.provider_ability_id === "yamanaka-ino-s--mind-body-switch-1"),
  "Encerramento explícito de habilidades atrasadas do inimigo deve permanecer como interferência potencial.");
assert.ok(graph.candidates.some((item) =>
  item.relation === "enemy_skill_interference" &&
  item.provider_ability_id === "sennin-kabuto-s--inorganic-reanimation-2"),
  "Cancelamento explícito de habilidades atrasadas inimigas deve permanecer como interferência potencial.");
assert.ok(graph.candidates.some((item) =>
  item.relation === "enemy_skill_interference" &&
  item.provider_ability_id === "sennin-kabuto-s--sage-art-mystical-palm-5"),
  "Cancelamento de habilidade atrasada de um inimigo deve permanecer como interferência potencial.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "enemy_skill_interference" &&
  item.provider_ability_id === "umino-iruka--sealed-bombs-square-formation-3"), false,
  "Encerrar a própria armadilha após o inimigo agir não significa cancelar a habilidade do inimigo.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "enemy_skill_interference" &&
  item.provider_ability_id === "shukaku-gaara--constricting-sand-prison-2"), false,
  "Encerrar o próprio efeito após counter bem-sucedido não é cancelamento da habilidade inimiga.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "enemy_skill_interference" &&
  item.provider_ability_id === "omoi-s--crescent-moon-beheading-1"), false,
  "Remover habilidades ofensivas dos aliados do provedor não é interferência em habilidades inimigas.");

for (const candidate of graph.candidates.filter((item) => item.relation === "cleanse_support")) {
  assert.ok(/remov|cleanse/i.test(String(candidate.provider_effect_type || "") + " " + candidate.provider_evidence));
  assert.ok(/ally|allies|aliad|team|equipe/i.test(candidate.provider_effect_target || ""));
  assert.ok(!/damage|dano|cost|custo/i.test(String(candidate.consumer_effect_type || "")),
    "Limpeza de efeitos não remove dano já recebido nem custos próprios.");
  assert.ok(/affliction|aflição|stun|atordo|harmful|negative/i.test(candidate.consumer_evidence || ""),
    "Limpeza exige evidência do efeito negativo específico.");
}
assert.equal(graph.candidates.some((item) =>
  item.relation === "cleanse_support" &&
  item.consumer_ability_id === "akimichi-chouji--akimichi-pills-3" &&
  item.provider_ability_id === "shizune--healing-resuscitation-regeneration-3"), false,
  "Remover habilidades Affliction não remove dano Affliction próprio já recebido.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "immunity_support" &&
  item.consumer_ability_id === "akimichi-chouji--akimichi-pills-3" &&
  item.provider_ability_id === "baki--flak-jacket-3"), false,
  "Imunidade a efeitos nocivos que exclui dano não protege contra dano Affliction.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "immunity_support" &&
  item.consumer_ability_id === "akimichi-chouji--akimichi-pills-3" &&
  item.provider_ability_id === "yahiko-s--squad-leader-4"), false,
  "Imunidade pessoal de Yahiko não deve ser atribuída ao aliado protegido pela reflexão.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "immunity_support" &&
  item.consumer_ability_id === "tsunade--creation-rebirth-5"), false,
  "Uma habilidade que já concede imunidade própria não deve ser tratada como risco que precisa de imunidade externa.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "immunity_support" &&
  item.consumer_ability_id === "inuzuka-kiba-s--piercing-fang-2"), false,
  "Uma habilidade que já concede imunidade a stun não é uma vulnerabilidade que precise de proteção adicional.");

assert.equal(graph.candidates.some((item) =>
  item.relation === "immunity_support" &&
  item.consumer_ability_id === "edo-tensei-yota-s--weather-manipulation-rain-water-spheres-2"), false,
  "Um gatilho benéfico ativado quando o próprio personagem é atordoado não deve ser tratado como vulnerabilidade que precisa de imunidade a stun.");

const gateReleaseImmunityCandidates = graph.candidates.filter((item) =>
  item.relation === "immunity_support" &&
  item.consumer_ability_id === "maito-gai-s--gate-release-3");
assert.ok(gateReleaseImmunityCandidates.length > 0,
  "Gate Release deve reconhecer imunidade a dano Affliction como proteção parcial do custo próprio.");
assert.ok(gateReleaseImmunityCandidates.every((item) =>
  item.caveats.some((caveat) => /proteção parcial/i.test(caveat))),
  "Quando a imunidade dura menos que o custo Affliction de Gate Release, o grafo deve explicitar a cobertura parcial.");

const ameyuriFreezePayoffs = graph.candidates.filter((item) =>
  item.relation === "enemy_cooldown_setup" &&
  item.consumer_ability_id === "edo-tensei-ameyuri-s--lightning-rain-2");
assert.equal(ameyuriFreezePayoffs.length, 2,
  "Lightning Rain exige cooldown paralisado e deve encontrar apenas os dois provedores Sasuke que congelam cooldowns inimigos.");
assert.ok(ameyuriFreezePayoffs.every((item) =>
  ["uchiha-sasuke-s--lightning-blade-3", "uchiha-sasuke-s--flying-corrupt-chidori-7"].includes(item.provider_ability_id)),
  "A condição de cooldown paralisado não pode ser satisfeita por aumento simples de cooldown.");
assert.equal(ameyuriFreezePayoffs.some((item) => item.provider_ability_id === "sennin-kabuto-s--sage-art-white-rage-3"), false,
  "Paralisia do personagem não equivale a cooldown paralisado.");
const ameyuriConditionalPayoffs = graph.candidates.filter((item) =>
  item.relation === "enemy_cooldown_setup" &&
  item.consumer_ability_id === "edo-tensei-ameyuri-s--silent-dual-sword-rampage-1");
assert.ok(ameyuriConditionalPayoffs.some((item) => item.provider_ability_id === "kidoumaru--summoning-kyodaigumo-2"),
  "Aumento do cooldown da habilidade nova usada pelo inimigo deve ser reconhecido mesmo em evidência com alvo mixed.");
assert.equal(ameyuriConditionalPayoffs.some((item) => item.provider_ability_id === "kidoumaru--spider-web-3"), false,
  "Penalidade de cooldown da própria Spider Web não é aumento de cooldown inimigo.");
assert.ok(ameyuriConditionalPayoffs.some((item) => item.provider_ability_id === "karatachi-yagura--bloodshed-2"),
  "Cooldown adicional condicional sobre inimigos também é um aumento de cooldown elegível.");
assert.ok(ameyuriConditionalPayoffs.length >= 8,
  "Silent Dual Sword Rampage aceita aumento ou paralisação de cooldown do mesmo inimigo.");
assert.ok(ameyuriConditionalPayoffs.every((item) =>
  item.consumer_evidence.includes("tempos de recarga aumentados ou paralisados")),
  "Candidatos de cooldown devem preservar a condição literal completa da consumidora.");
for (const [providerId, expectedCaveat] of [
  ["edo-tensei-itachi-s--izanami-7", /somente o cooldown atual da habilidade que foi counterada/i],
  ["karatachi-yagura--bloodshed-2", /só aumenta cooldown se o inimigo não usar uma nova habilidade/i],
  ["edo-tensei-kinkaku-s--bashosen-coil-of-fire-2", /termina no inimigo quando ele usa uma nova habilidade/i],
  ["sennin-kabuto-s--sage-art-white-rage-3", /paralisia do personagem é um efeito separado/i],
  ["kidoumaru--summoning-kyodaigumo-2", /nova habilidade depois da ativação do provedor/i],
  ["kisame-body-double-s--explosive-water-shock-wave-3", /nova habilidade depois da ativação do provedor/i]
]) {
  const pair = ameyuriConditionalPayoffs.find((item) => item.provider_ability_id === providerId);
  assert.ok(pair && pair.caveats.some((caveat) => expectedCaveat.test(caveat)),
    "Setup por cooldown precisa preservar a condição específica do provedor: " + providerId);
}
assert.equal(ameyuriConditionalPayoffs.some((item) =>
  item.provider_ability_id === "edo-tensei-ameyuri-s--lightning-rain-2" ||
  item.provider_ability_id === "edo-tensei-ameyuri-s--lightning-flow-trap-3"), false,
  "Não criar pares entre habilidades da mesma variante de Ameyuri.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "enemy_cooldown_setup" &&
  item.consumer_ability_id === "edo-tensei-ameyuri-s--lightning-rain-2" &&
  item.provider_ability_id === "edo-tensei-zabuza-s--executioner-strike-2"), false,
  "Aumento de cooldown não satisfaz condição que exige cooldown paralisado.");
const markSetupCandidates = graph.candidates.filter((item) => item.relation === "setup_payoff_mark");
assert.equal(markSetupCandidates.length, 0,
  "Nenhuma consumidora atual depende de uma marca genérica externa: os payoffs documentados exigem marcas nominais, autoaplicadas ou são restrições.");
for (const consumerId of [
  "jiraiya-s--jiraya-s-rasengan-2",
  "shinobi-alliance-bee-s--fatal-sting-5",
  "edo-tensei-jinin-s--silent-killing-axe-1",
  "edo-tensei-jinin-s--silent-killing-hammer-2",
  "edo-tensei-jinin-s--axe-hammer-smash-3"
]) {
  assert.equal(graph.candidates.some((item) =>
    item.relation === "setup_payoff_mark" && item.consumer_ability_id === consumerId), false,
    "Marca nominal interna não pode ser substituída por qualquer marca de outro personagem: " + consumerId);
}
assert.equal(graph.candidates.some((item) =>
  item.relation === "setup_payoff_mark" &&
  item.consumer_ability_id === "shinobi-alliance-kakashi-s--lightning-transmission-cable-3"), false,
  "Lightning Transmission Cable já aplica sua própria marca a todos os inimigos; não precisa de provedor externo.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "setup_payoff_mark" &&
  item.consumer_ability_id === "shinobi-alliance-bee-s--sting-pierce-1"), false,
  "A restrição de não usar Sting Pierce em alvo já marcado não é payoff positivo de marca.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "setup_payoff_mark" &&
  ["aburame-torune-s--armor-of-venom-1", "aburame-torune-s--jar-of-poison-2", "aburame-torune-s--venom-explosion-3"].includes(item.provider_ability_id)), false,
  "Venom Beetle é um efeito/stack próprio, não uma marca genérica intercambiável.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "setup_payoff_mark" &&
  ["edo-tensei-itachi-s--izanami-7", "edo-tensei-kidoumaru-s--the-spider-s-web-1"].includes(item.provider_ability_id)), false,
  "Alvejar/selecionar um inimigo permanentemente não equivale a aplicar estado de marcado.");
assert.equal(graph.candidates.some((item) =>
  item.relation === "setup_payoff_mark" &&
  item.provider_ability_id === "yahiko-s--water-pillar-2"), false,
  "Marca aplicada a aliado não pode satisfazer consumidor que exige inimigo marcado.");

const stunSetupCandidates = graph.candidates.filter((item) => item.relation === "setup_payoff_stun");
assert.equal(stunSetupCandidates.length, 28,
  "Somente dois payoffs genéricos de alvo atordoado devem cruzar com os 14 provedores de stun completo revisados.");
assert.equal(new Set(stunSetupCandidates.map((item) => item.consumer_ability_id)).size, 2,
  "Finishing Raikiri e Sword of Paper são os únicos consumidores genéricos de stun neste lote.");
assert.ok(stunSetupCandidates.every((item) =>
  ["hatake-kakashi-s--finishing-raikiri-5", "konan-s--sword-of-paper-1"].includes(item.consumer_ability_id)),
  "Condições de stun aplicadas pela própria habilidade ou sequências internas não devem virar consumidores externos.");
assert.ok(stunSetupCandidates.some((item) => item.provider_ability_id === "yamanaka-ino--change-of-heart-2") &&
  stunSetupCandidates.some((item) => item.provider_ability_id === "sennin-kabuto-s--sage-art-mystical-palm-5"),
  "Stuns completos e condicionais precisam ser reconhecidos como provedores.");
assert.equal(stunSetupCandidates.some((item) =>
  item.provider_ability_id === "uzumaki-naruto--rasengan-2" ||
  item.provider_ability_id === "nara-shikamaru-s--shadow-sewing-1"), false,
  "Atordoar apenas habilidades não satisfaz condição de inimigo atordoado.");
assert.equal(stunSetupCandidates.some((item) =>
  item.consumer_ability_id === "tayuya--doki-ghosts-2" ||
  item.consumer_ability_id === "izumo-and-kotetsu-s--mace-crush-1"), false,
  "Payoffs com sequência nomeada do próprio kit não devem ser pareados como sinergia externa.");
const amplificationCandidates = graph.candidates.filter((item) => item.relation === "damage_amplification");
assert.ok(amplificationCandidates.every((item) => [
  "yuhi-kurenai--demonic-illusion-tree-binding-death-3",
  "tsuchi-kin--unnerving-bells-3",
  "shizune--poison-mist-2",
  "hatake-kakashi--summoning-ninja-dogs-2"
].includes(item.provider_ability_id)),
  "Somente provedores de amplificação revisados manualmente podem gerar pares.");
const hasAmplification = (consumerId, providerId) => amplificationCandidates.some((item) =>
  item.consumer_ability_id === consumerId && item.provider_ability_id === providerId);
assert.ok(hasAmplification("uchiha-itachi--tsukuyomi-3", "yuhi-kurenai--demonic-illusion-tree-binding-death-3"),
  "Kurenai deve amplificar dano Mental, classe indicada no último marcador de classe do efeito composto.");
assert.equal(hasAmplification("uzumaki-naruto--rasengan-2", "yuhi-kurenai--demonic-illusion-tree-binding-death-3"), false,
  "Kurenai não deve amplificar Rasengan: o efeito amplifica habilidades Mental, não Physical/Chakra counteradas.");
assert.ok(hasAmplification("uzumaki-naruto--rasengan-2", "hatake-kakashi--summoning-ninja-dogs-2"),
  "Ninja Dogs deve amplificar dano Chakra.");
assert.equal(hasAmplification("uchiha-itachi--tsukuyomi-3", "hatake-kakashi--summoning-ninja-dogs-2"), false,
  "Ninja Dogs não deve amplificar dano Mental: seu escopo é Chakra.");
assert.equal(hasAmplification("jiraiya--great-fireball-technique-1", "shizune--poison-mist-2"), false,
  "Poison Mist não deve amplificar habilidade puramente Affliction quando o texto limita o bônus a não-Affliction.");
assert.ok(hasAmplification("maito-gai-s--asakuujaku-5", "shizune--poison-mist-2"),
  "Habilidade com classe Physical e componente Affliction pode corresponder ao ramo não-Affliction; confirmar componente efetivamente amplificado.");
assert.ok(hasAmplification("uzumaki-naruto--uzumaki-naruto-combo-1", "tsuchi-kin--unnerving-bells-3"),
  "Unnerving Bells deve amplificar habilidades Melee.");
assert.equal(hasAmplification("abumi-zaku--extreme-air-cutter-3", "tsuchi-kin--unnerving-bells-3"), false,
  "Unnerving Bells não deve amplificar habilidade Ranged sem classe Melee.");
const kurenaiMentalPair = amplificationCandidates.find((item) =>
  item.consumer_ability_id === "uchiha-itachi--tsukuyomi-3" &&
  item.provider_ability_id === "yuhi-kurenai--demonic-illusion-tree-binding-death-3");
assert.ok(kurenaiMentalPair?.caveats.some((item) => /counterar com sucesso/i.test(item)),
  "A condição de counter bem-sucedido de Kurenai deve permanecer explícita.");
const unnervingBellsPair = amplificationCandidates.find((item) =>
  item.consumer_ability_id === "uzumaki-naruto--uzumaki-naruto-combo-1" &&
  item.provider_ability_id === "tsuchi-kin--unnerving-bells-3");
assert.ok(unnervingBellsPair?.caveats.some((item) => /Illusion Bell Needles/i.test(item)),
  "A sequência interna de setup de Unnerving Bells deve permanecer explícita.");
const poisonMistPair = amplificationCandidates.find((item) =>
  item.consumer_ability_id === "maito-gai-s--asakuujaku-5" &&
  item.provider_ability_id === "shizune--poison-mist-2");
assert.ok(poisonMistPair?.caveats.some((item) => /3 turnos/i.test(item) && /1 turno/i.test(item)),
  "A janela de 3 turnos e vulnerabilidade de 1 turno de Poison Mist devem permanecer explícitas.");

const protectionWindowCandidates = graph.candidates.filter((item) => item.relation === "protection_window");
assert.ok(protectionWindowCandidates.length < 300,
  "A família de custo próprio deve ser restringida a suporte de cura compatível, não a qualquer defesa/efeito protetor.");
assert.equal(protectionWindowCandidates.length, 253,
  "A matriz de proteção pós-custo deve preservar os 253 cruzamentos revisados, incluindo o novo custo não letal de Anko.");
assert.equal(new Set(protectionWindowCandidates.map((item) => item.consumer_ability_id)).size, 16,
  "A janela de proteção deve cobrir exatamente 16 habilidades com custo de vida próprio.");
assert.equal(new Set(protectionWindowCandidates.map((item) => item.provider_ability_id)).size, 16,
  "A janela de proteção deve cobrir os 16 provedores de cura/recuperação elegíveis.");
assert.ok(protectionWindowCandidates.every((item) =>
  /ally|aliad|self|mixed/i.test(String(item.provider_effect_target || "")) &&
  item.caveats.some((caveat) => /mesmo personagem|mesmo aliado|destinatário/i.test(caveat))),
  "Cura deve preservar escopo de destinatário e a exigência de atingir quem pagou o custo.");
const resourceCandidates = graph.candidates.filter((item) => item.relation === "resource_support");
const conditionalResource = resourceCandidates.find((item) =>
  item.provider_ability_id === "chiyo-s--one-s-own-life-reincarnation-5");
assert.ok(conditionalResource?.caveats.some((item) =>
  /suporte só fica disponível/i.test(item) && /transferir sua vida restante e morrer/i.test(item)),
  "Geração de chakra após sacrifício de Chiyo precisa expor o gatilho real.");
assert.ok(conditionalResource?.caveats.some((item) => /Chiyo morre instantaneamente/i.test(item)),
  "O custo/limitação de Chiyo precisa permanecer visível no candidato.");

assert.equal(protectionWindowCandidates.some((item) =>
  item.consumer_ability_id === "momochi-zabuza--hidden-mist-technique-3" ||
  item.consumer_ability_id === "tayuya--summoning-doki-1"), false,
  "Redução de dano próprio não é custo de vida; não deve gerar janela de proteção para aliados.");
assert.ok(protectionWindowCandidates.some((item) =>
  item.consumer_ability_id === "akimichi-chouji--akimichi-pills-3" &&
  item.provider_ability_id === "haruno-sakura--cure-2"),
  "Cura explícita de aliado pode compensar parcialmente o dano Affliction de Akimichi Pills.");
const conditionalItachiHeal = protectionWindowCandidates.find((item) =>
  item.consumer_ability_id === "akimichi-chouji--akimichi-pills-3" &&
  item.provider_ability_id === "edo-tensei-itachi-s--edo-tensei-kotoamatsukami-6");
assert.ok(conditionalItachiHeal?.caveats.some((item) =>
  /cura é condicional/i.test(item) && /marcado/i.test(item) && /5 ou menos/i.test(item)),
  "A cura condicional de Kotoamatsukami precisa expor o gatilho de vida do aliado marcado.");
assert.equal(conditionalItachiHeal?.provider_effect_target, "marked_ally",
  "Kotoamatsukami só pode curar o aliado previamente marcado.");
assert.match(conditionalItachiHeal?.provider_effect_trigger || "", /vida do alvo marcado cair para 5 ou menos/i,
  "O gatilho literal de vida da cura condicional precisa acompanhar o candidato.");
const immunityCandidates = graph.candidates.filter((item) => item.relation === "immunity_support");
assert.equal(immunityCandidates.length, 20,
  "A imunidade específica a dano Affliction deve manter 20 cruzamentos candidatos.");
assert.equal(new Set(immunityCandidates.map((item) => item.consumer_ability_id)).size, 10,
  "A imunidade deve cobrir dez habilidades com risco Affliction próprio.");
assert.deepEqual([...new Set(immunityCandidates.map((item) => item.provider_ability_id))].sort(), [
  "dodai-s--rubber-wall-1",
  "kankuro-s--sanshouo-shield-3"
].sort(), "Somente provedores com imunidade explícita a dano Affliction entram nessa família.");
assert.ok(immunityCandidates.every((item) =>
  /affliction/i.test(item.provider_evidence) &&
  item.caveats.some((caveat) => /dano Affliction exige imunidade explícita/i.test(caveat))),
  "Imunidade genérica a efeitos nocivos não pode substituir imunidade explícita a dano Affliction.");

assert.equal(protectionWindowCandidates.some((item) =>
  item.consumer_ability_id === "akimichi-chouji--akimichi-pills-3" &&
  item.provider_ability_id === "aburame-shino--bug-wall-3"), false,
  "Defesa destrutível não deve ser presumida como mitigação de custo próprio Affliction.");

const damageAmplificationCandidates = graph.candidates.filter((item) => item.relation === "damage_amplification");
assert.ok(damageAmplificationCandidates.length > 0, "A matriz de amplificação precisa conter candidatos.");
assert.ok(damageAmplificationCandidates.every((item) =>
  item.consumer_effect_type && typeof item.consumer_effect_target === "string" && item.consumer_effect_target.length > 0 &&
  item.consumer_effect_evidence && Array.isArray(item.consumer_effect_limitations)),
  "Cada candidato de amplificação precisa apontar para um efeito consumidor revisado, com tipo, alvo, evidência e limitações reais.");
assert.ok(damageAmplificationCandidates.every((item) =>
  abilityById.get(item.consumer_ability_id)?.description_raw?.includes(item.consumer_effect_evidence)),
  "A evidência do consumidor precisa existir literalmente na habilidade de origem.");
const amplificationScopes = {
  "shizune--poison-mist-2": { scope: "non_affliction", component: "non_affliction_damage_vulnerability", duration: "1 turn", amount: 10, classes: ["physical","chakra","mental","melee"] },
  "tsuchi-kin--unnerving-bells-3": { scope: "melee", component: "melee_non_affliction_damage_vulnerability", duration: "permanent", amount: 5, classes: ["melee"] },
  "hatake-kakashi--summoning-ninja-dogs-2": { scope: "chakra", component: "chakra_damage_amplification", duration: "1 turn", amount: 5, classes: ["chakra"] },
  "yuhi-kurenai--demonic-illusion-tree-binding-death-3": { scope: "mental", component: "mental_damage_amplification", duration: "2 turns", multiplier: 2, classes: ["mental"] }
};
for (const candidate of damageAmplificationCandidates) {
  const expected = amplificationScopes[candidate.provider_ability_id];
  assert.ok(expected, "O candidato precisa apontar para uma fonte de amplificação conhecida.");
  assert.deepEqual(candidate.provider_effect_scope, [expected.scope],
    "O escopo de classe do bônus precisa ser preservado no grafo.");
  assert.equal(candidate.provider_effect_component, expected.component,
    "O componente de amplificação precisa ser discriminado do restante do efeito composto.");
  assert.equal(candidate.provider_effect_duration, expected.duration,
    "A duração específica do bônus precisa ser registrada.");
  if (expected.amount != null) assert.equal(candidate.provider_effect_amount, expected.amount,
    "O valor fixo do bônus precisa ser registrado.");
  if (expected.multiplier != null) assert.equal(candidate.provider_effect_multiplier, expected.multiplier,
    "O multiplicador do bônus precisa ser registrado.");
  assert.ok(candidate.provider_effect_trigger && candidate.provider_effect_recipient_options?.includes("enemy"),
    "O gatilho e os destinatários possíveis precisam ser preservados.");
  assert.ok(candidate.consumer_ability_classes?.some((value) => expected.classes.includes(String(value).toLowerCase())),
    "A habilidade consumidora precisa compartilhar a classe de dano amplificada.");
}

const discoverySource = fs.readFileSync(new URL("../assets/js/synergy-discovery.js", import.meta.url), "utf8");
assert.ok(discoverySource.includes("GRAPH_CONFLICT_RELATIONS.has(item.relation)"),
  "O testador deve pontuar conflitos pela lista explícita de relações.");
assert.ok(discoverySource.includes("Isso pode impedir ou alterar a resolução esperada"),
  "Interferência temporal deve ser explicada como conflito potencial, não como sinergia positiva.");
const controlStrategy = discoverySource.match(/\{ id: "control"[\s\S]*?relations: (\/[^/]+\/) \}/);
assert.ok(controlStrategy, "Estratégia de controle precisa continuar declarada.");
assert.ok(!/enemy_skill_interference|enemy_named_skill_termination_interference|enemy_skill_delay_timing_interaction|enemy_ability_replacement_timing_interaction/.test(controlStrategy[1]),
  "Interferências que podem cancelar o gatilho não podem somar pontos positivos de controle.");
assert.ok(!discoverySource.includes("if (!fullPool && rule.consumer_character_variant_id !== anchorId &&"),
  "Busca focada também deve avaliar regras em que o ninja âncora é o provedor.");
const appSource = fs.readFileSync(new URL("../assets/js/app.js", import.meta.url), "utf8");
assert.ok(appSource.includes('"utilitarios-remocao-efeitos"') &&
  appSource.includes('"utilitarios-disrupcao-inimiga"'),
  "A aplicação deve carregar os índices revisados de limpeza e disrupção.");
assert.ok(appSource.includes("removalUtilityProviders = Array.isArray(datasets[9]?.providers)") &&
  appSource.includes("enemyDisruptionProviders = Array.isArray(datasets[10]?.providers)"),
  "Os utilitários precisam ser associados às respectivas listas de provedores.");
assert.ok(discoverySource.includes("function teamUtilityMarkup(ids)") &&
  discoverySource.includes("Utilidades táticas revisadas") &&
  discoverySource.includes("efeito global misto: também pode atingir aliados"),
  "O detalhe da equipe deve separar limpeza/disrupção de sinergias e alertar sobre efeitos globais mistos.");
assert.ok(discoverySource.includes("safeDisruptionTypes") &&
  discoverySource.includes("all_characters_including_allies|all_characters"),
  "Supressão global que também atinge aliados não pode aumentar a pontuação positiva de utilidade.");



console.log("Grafo semântico validado:", graph.summary.candidate_relations, "candidatos; casos positivos/negativos e evidências aprovados.");
