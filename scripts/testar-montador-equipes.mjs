import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const appSource = fs.readFileSync(new URL("../assets/js/app.js", import.meta.url), "utf8");

function extractFunction(name) {
  const start = appSource.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Função ausente: ${name}`);
  const open = appSource.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < appSource.length; index += 1) {
    if (appSource[index] === "{") depth += 1;
    if (appSource[index] === "}") {
      depth -= 1;
      if (depth === 0) return appSource.slice(start, index + 1);
    }
  }
  throw new Error(`Função não fechada: ${name}`);
}

const builderSearchSource = fs.readFileSync(new URL("../assets/js/builder-search.js", import.meta.url), "utf8");
assert.ok(builderSearchSource.includes("if (name.startsWith(term))"),
  "A busca deve priorizar nomes que começam pelo termo digitado.");
assert.ok(builderSearchSource.includes("tokens.some((token) => token.startsWith(term))"),
  "A busca deve aceitar prefixos no início de cada palavra do nome.");
assert.ok(!builderSearchSource.includes("normalize(option.textContent).includes(term)"),
  "A busca não pode retornar qualquer ocorrência interna das letras digitadas.");

const internalComboFunction = extractFunction("explicitInternalCombos");
const abilities = JSON.parse(fs.readFileSync(new URL("../data/habilidades.json", import.meta.url), "utf8")).records || [];
const abilitiesByCharacterId = new Map();
for (const ability of abilities.filter((item) => item.status === "confirmed")) {
  const group = abilitiesByCharacterId.get(ability.character_variant_id) || [];
  group.push(ability);
  abilitiesByCharacterId.set(ability.character_variant_id, group);
}
const comboSandbox = { abilitiesByCharacterId };
const tayuyaCombos = vm.runInNewContext(`${internalComboFunction}\nexplicitInternalCombos("tayuya").map((item) => [item.from.id, item.to.id]);`, comboSandbox);
const izumoCombos = vm.runInNewContext(`${internalComboFunction}\nexplicitInternalCombos("izumo-and-kotetsu-s").map((item) => [item.from.id, item.to.id]);`, comboSandbox);
assert.ok(tayuyaCombos.some(([from, to]) =>
  from === "tayuya--demonic-flute-illusion-3" && to === "tayuya--doki-ghosts-2"),
  "Doki Ghosts deve ser reconhecida como sequência interna após Demonic Flute Illusion.");
assert.ok(izumoCombos.some(([from, to]) =>
  from === "izumo-and-kotetsu-s--starch-syrup-capturing-field-2" && to === "izumo-and-kotetsu-s--mace-crush-1"),
  "Mace Crush deve ser reconhecida como sequência interna após Starch Syrup Capturing Field.");

const compareFunction = extractFunction("compareTeamScores");
const compareSandbox = {};
vm.runInNewContext(`${compareFunction}
globalThis.compare = compareTeamScores;`, compareSandbox);
assert.ok(compareSandbox.compare(
  { reviewedSynergies: 1, graphConflicts: 0, candidateSynergies: 0, kitSequences: 0, coveredRoles: 0, multiRoleDepth: 0 },
  { reviewedSynergies: 0, graphConflicts: 0, candidateSynergies: 5, kitSequences: 0, coveredRoles: 0, multiRoleDepth: 0 }
) > 0, "Uma sinergia revisada deve valer mais que qualquer volume de relações ainda candidatas.");
assert.ok(compareSandbox.compare(
  { reviewedSynergies: 1, graphConflicts: 0, candidateSynergies: 0, kitSequences: 0, coveredRoles: 0, multiRoleDepth: 0 },
  { reviewedSynergies: 1, graphConflicts: 1, candidateSynergies: 0, kitSequences: 0, coveredRoles: 0, multiRoleDepth: 0 }
) > 0, "Quando a evidência revisada empata, o trio sem conflito deve ser priorizado.");
assert.ok(compareSandbox.compare(
  { reviewedSynergies: 1, graphConflicts: 0, candidateSynergies: 0, kitSequences: 0, coveredRoles: 0, multiRoleDepth: 0 },
  { reviewedSynergies: 1, graphConflicts: 0, candidateSynergies: 1, kitSequences: 0, coveredRoles: 0, multiRoleDepth: 0 }
) < 0, "Uma relação candidata não pode superar uma composição com mais evidência revisada.");

const generatedFunction = extractFunction("generateTeamSuggestions");
function runSuggestions(total, unlockedIndexes) {
  const characters = Array.from({ length: total }, (_, index) => ({ id: `ninja-${index + 1}` }));
  const unlockedCharacterIds = new Set(unlockedIndexes.map((index) => characters[index].id));
  const sandbox = {
    characters,
    unlockedCharacterIds,
    generatedSuggestions: [],
    synergyGraphCandidates: [],
    GRAPH_CONFLICT_RELATIONS: new Set(),
    semanticSynergyMatches: (profiles) => {
      const ids = new Set(profiles.map((profile) => profile.character.id));
      const matches = [];
      if (ids.has("ninja-1") && ids.has("ninja-2")) matches.push({
        consumer: { character: { id: "ninja-1" } }, providerHits: [{ characterId: "ninja-2" }]
      });
      if (ids.has("ninja-25") && ids.has("ninja-26")) matches.push({
        consumer: { character: { id: "ninja-25" } }, providerHits: [{ characterId: "ninja-26" }]
      });
      return matches;
    },
    candidateInteractionMatches: () => [],
    graphCandidatesForPair: () => [],
    explicitInternalCombos: () => [],
    teamCoverage: () => [],
    profileCharacter: (character) => ({ character, skills: [], roles: {} }),
    scoreProfiles: (profiles) => ({
      reviewedSynergies: 0,
      graphConflicts: 0,
      candidateSynergies: 0,
      kitSequences: 0,
      coveredRoles: 0,
      multiRoleDepth: 0
    }),
    compareTeamScores: () => 0,
    renderSuggestions: () => {},
    $: () => ({ innerHTML: "" })
  };
  vm.runInNewContext(`${generatedFunction}\ngenerateTeamSuggestions();`, sandbox);
  return sandbox.generatedSuggestions;
}

const three = runSuggestions(3, [0, 1, 2]);
assert.equal(three.length, 1, "Com três desbloqueados existe exatamente uma composição possível.");

const four = runSuggestions(4, [0, 1, 2, 3]);
assert.equal(four.length, 3, "Com quatro desbloqueados o recomendador deve apresentar três trios distintos.");
assert.equal(new Set(four.map((team) => [...team.ids].sort().join("|"))).size, 3,
  "As três sugestões devem ser composições diferentes.");
assert.ok(four[0].ids.includes("ninja-1") && four[0].ids.includes("ninja-2"),
  "O primeiro time deve priorizar uma dupla com sinergia revisada, em vez de zerar a pontuação de sinergias.");

const largePool = runSuggestions(26, Array.from({ length: 26 }, (_, index) => index));
assert.ok(largePool.some((team) => team.ids.includes("ninja-25") || team.ids.includes("ninja-26")),
  "Personagens que participam de sinergias revisadas devem entrar na amostra de 24, mesmo quando aparecem no fim do catálogo.");

const partial = runSuggestions(8, [1, 3, 5, 7]);
assert.equal(partial.length, 3, "Quatro personagens desbloqueados dentro de uma coleção maior devem gerar três opções.");
assert.ok(partial.every((team) => team.ids.every((id) => ["ninja-2", "ninja-4", "ninja-6", "ninja-8"].includes(id))),
  "Nenhuma sugestão pode incluir personagem não desbloqueado.");

const two = runSuggestions(5, [0, 2]);
assert.equal(two.length, 0, "Com menos de três desbloqueados, nenhuma equipe pode ser sugerida.");

assert.ok(appSource.includes('const available = characters.filter((character) => unlockedCharacterIds.has(character.id));'),
  "A geração de sugestões deve partir somente da coleção desbloqueada.");
assert.ok(appSource.includes('if (ids.some((id) => !unlockedCharacterIds.has(id)))'),
  "O salvamento manual deve rejeitar personagens não desbloqueados.");
assert.ok(appSource.includes('team.character_ids.every((id) => validIds.has(id) && unlockedCharacterIds.has(id))'),
  "A importação deve descartar equipes com personagens não desbloqueados.");
assert.ok(appSource.includes('const graphConflicts = graphConflictCandidatesForPair(profiles).length;') &&
  appSource.includes('return b.graphConflicts - a.graphConflicts;'),
  "O ranking deve contabilizar conflitos semânticos do grafo e preferir menos conflitos quando as sinergias revisadas empatam.");
assert.ok(appSource.includes("if (providerStun && hasStunnedTargetCondition && hasDamagePayoff)"),
  "Stun só pode ser sugerido como preparação quando a habilidade beneficiada exige explicitamente um alvo atordoado.");
assert.ok(appSource.includes("stunned|(?:se|quando|enquanto).{0,70}(?:inimigo|alvo).{0,45}atordoado"),
  "A detecção de condição de stun não pode tratar alvo marcado como alvo atordoado.");
assert.ok(appSource.includes('const allyHealing = allyTarget && effectTypeIncludes(effect, ["healing", "ally_heal", "conditional_heal"]);'),
  "O matcher de custo próprio deve aceitar cura de aliado, não qualquer defesa genérica.");
assert.ok(appSource.includes("const explicitSelfCost = /self_affliction_damage|self_affliction_cost|self_affliction_increase|self_health_cost|life_cost|health_cost/"),
  "Custo próprio deve ser reconhecido por tipo semântico revisado e destinatário, não por palavra solta.");
assert.ok(!appSource.includes("(?:sofre|sofrerá|recebe|causa a si mesmo)"),
  "Descrição genérica de dano recebido não pode ser confundida com custo próprio.");
assert.ok(!appSource.includes("if (hasAllyTarget && allyProtection)"),
  "O matcher não deve criar proteção complementar só porque ambas as habilidades mencionam aliados.");
assert.ok(appSource.includes('"enemy_ability_replacement_timing_interaction"'),
  "Substituição de habilidades do inimigo deve aparecer como risco temporal no montador.");
assert.ok(appSource.includes('"enemy_skill_delay_timing_interaction"'),
  "Atraso de habilidade inimiga deve aparecer como risco temporal no montador.");
assert.ok(appSource.includes('pairRisks.graphConflicts') && appSource.includes('graphConflicts.length'),
  "Os cartões e a síntese do trio devem expor conflitos semânticos do grafo.");

console.log("Montador validado: somente desbloqueados, três sugestões distintas quando há quatro opções, importação/salvamento protegidos e conflitos do grafo visíveis no ranking.");

assert.ok(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").includes('id="synergy-required-second"'),
  "O montador deve oferecer dois campos de personagens obrigatórios para missões.");
assert.ok(fs.readFileSync(new URL("../assets/js/synergy-discovery.js", import.meta.url), "utf8").includes("selectThreeTeams(available, pinnedIds.length ?"),
  "A descoberta deve encaminhar a dupla fixa ao seletor de equipes.");
assert.ok(fs.readFileSync(new URL("../assets/js/synergy-discovery.js", import.meta.url), "utf8").includes("if (pinnedIds.length === 1)"),
  "Uma seleção parcial não pode ser interpretada como dupla obrigatória.");

const discoverySource = fs.readFileSync(new URL("../assets/js/synergy-discovery.js", import.meta.url), "utf8");
assert.ok(discoverySource.includes('window.addEventListener("arenaHub:data-ready", refreshRequiredCharacters)'),
  "Os seletores da dupla obrigatória devem ser preenchidos quando a base terminar de carregar.");
assert.ok(discoverySource.includes('!fullPool && !pinnedIds.length && provider.id !== anchorId'),
  "A busca por dupla obrigatória deve incluir sinergias revisadas, mesmo sem ninja âncora.");
assert.ok(discoverySource.includes('pinnedIds.length === 2'),
  "O modo de missão deve manter exatamente dois personagens fixos.");

assert.ok(discoverySource.includes('pinnedIds.length === 2 ? available.length < 3 : available.length < 4'),
  "Com uma dupla obrigatória, basta haver um terceiro personagem desbloqueado; a busca normal mantém o mínimo para comparar equipes.");
assert.ok(discoverySource.includes("Encontramos 1 opção para completar a dupla."),
  "O resultado deve aceitar e explicar uma única opção válida para completar a dupla.");
assert.ok(discoverySource.includes("Encontramos ' + teams.length + ' opções para comparar"),
  "O montador deve informar quantas opções de terceiro personagem realmente encontrou.");

assert.ok(discoverySource.includes('const banMode = Boolean($("#synergy-ban-mode")?.checked)'),
  "A descoberta deve reconhecer quando o modo banimento está ativo.");
assert.ok(discoverySource.includes('!bannedIds.has(character.id)'),
  "Personagens banidos não podem entrar nas equipes recomendadas.");
assert.ok(discoverySource.includes('window.ArenaHubRecordDiscovery(teams.slice(0, 3)'),
  "As três recomendações principais devem ser registradas no histórico local.");
assert.ok(appSource.includes('localStorage.setItem(DISCOVERY_HISTORY_KEY'),
  "O histórico de recomendações deve persistir no navegador.");
assert.ok(appSource.includes('window.ArenaHubGetBannedCharacterIds = () => new Set(bannedCharacterIds)'),
  "A descoberta deve receber uma cópia isolada da seleção de banimentos.");
assert.ok(appSource.includes('data-history-use'),
  "O histórico deve permitir carregar uma composição de volta ao montador.");
assert.ok(appSource.includes('const selectedAbilityClass = $("#ability-class-filter")?.value || "";'),
  "A enciclopédia deve filtrar personagens por classe das habilidades.");
assert.ok(appSource.includes('const selectedChakra = $("#ability-chakra-filter")?.value || "";'),
  "A enciclopédia deve filtrar personagens por custo de chakra.");
assert.ok(appSource.includes('selectedChakra === "none" ? energy.length === 0 : energy.includes(selectedChakra)'),
  "O filtro de chakra deve distinguir habilidades sem custo das que exigem um tipo de chakra.");
assert.ok(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").includes('id="synergy-ban-mode"'),
  "O montador deve expor a ativação do modo banimento.");
assert.ok(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").includes('id="discovery-history"'),
  "O montador deve expor o histórico de recomendações.");
