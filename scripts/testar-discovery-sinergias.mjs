import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const discoverySource = fs.readFileSync(new URL("../assets/js/synergy-discovery.js", import.meta.url), "utf8");
const rules = JSON.parse(fs.readFileSync(new URL("../data/sinergias.json", import.meta.url), "utf8")).rules;

function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Função ausente no novo motor: ${name}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  throw new Error(`Função não fechada: ${name}`);
}

const relationForRule = vm.runInNewContext(extractFunction(discoverySource, "relationForRule") + "\nrelationForRule;");
const konan = rules.find((rule) => rule.id === "konan-sword-of-paper-stun");
const kakashi = rules.find((rule) => rule.id === "hatake-kakashi-s-finishing-raikiri-stun");
const kurenai = rules.find((rule) => rule.id === "kurenai-tree-binding-itachi-tsukuyomi");
assert.equal(konan?.relation, "setup_payoff", "O catálogo mantém a família de dados compatível com o schema.");
assert.equal(kakashi?.relation, "setup_payoff", "O catálogo mantém a família de dados compatível com o schema.");
assert.equal(kurenai?.relation, "setup_payoff", "O catálogo mantém a família de dados compatível com o schema.");
assert.equal(relationForRule(konan), "setup_payoff_stun", "O motor deve mapear setup de stun para a estratégia correspondente.");
assert.equal(relationForRule(kakashi), "setup_payoff_stun", "Kakashi (S) deve ser reconhecido como preparação por stun.");
assert.equal(relationForRule(kurenai), "damage_amplification", "Kurenai + Itachi deve ser reconhecido como amplificação de dano.");
assert.match(discoverySource, /setup_payoff_stun/, "O novo Montador precisa reconhecer setup_payoff_stun nas estratégias.");

const strategyStart = discoverySource.indexOf("const strategyDefinitions = [");
const strategyEnd = discoverySource.indexOf("\n  ];", strategyStart) + 5;
assert.ok(strategyStart >= 0 && strategyEnd > strategyStart, "As estratégias reais do novo motor precisam estar declaradas.");
const strategyDeclaration = discoverySource.slice(strategyStart, strategyEnd);
const strategyDefinitions = vm.runInNewContext(strategyDeclaration + "\nstrategyDefinitions;");
const extracted = [
  extractFunction(discoverySource, "relationStrength"),
  extractFunction(discoverySource, "pairEvidenceScore"),
  extractFunction(discoverySource, "selectDiversePairSeeds"),
  extractFunction(discoverySource, "teamResourceConflictCount"),
  extractFunction(discoverySource, "teamPairRecords"),
  extractFunction(discoverySource, "teamCategoryScore"),
  extractFunction(discoverySource, "buildTeamSeeds"),
  extractFunction(discoverySource, "makeFallbackTeams"),
  extractFunction(discoverySource, "teamOverlapCount"),
  extractFunction(discoverySource, "selectionOverlapCount"),
  extractFunction(discoverySource, "selectThreeTeams")
].join("\n");

const sandbox = {
  strategyDefinitions,
  GRAPH_CONFLICT_RELATIONS: new Set(["enemy_skill_interference", "enemy_named_skill_termination_interference"]),
  pairKey: (a, b) => [a, b].sort().join("|"),
  teamCoverage: () => [{ count: 1 }, { count: 1 }],
  explicitInternalCombos: () => [],
  teamUtilityScore: () => 0,
  pairResourceConflicts: (profiles) => profiles.some((profile) => profile.character.id === "resource-conflict") ? [{ type: "reviewed-cost-conflict" }] : []
};
vm.createContext(sandbox);
vm.runInContext(extracted, sandbox);

const anchor = "kakashi-s";
const partnerA = "ino-s";
const partnerB = "tsuchi-kin";
const thirdA = "shizune";
const thirdB = "orochimaru";
const available = [anchor, partnerA, partnerB, thirdA, thirdB].map((id) => ({ id }));
const profiles = new Map(available.map((character) => [character.id, { character, roles: {} }]));
const pairMap = new Map();
function addPair(a, b, relation, reviewed = true) {
  pairMap.set([a, b].sort().join("|"), {
    ids: [a, b],
    relations: [{ relation, reviewed }],
    reviewed: reviewed ? 1 : 0,
    conflicts: 0
  });
}
addPair(anchor, partnerA, "setup_payoff_stun");
addPair(anchor, partnerB, "setup_payoff_stun");
addPair(partnerA, thirdA, "damage_amplification");
addPair(partnerB, thirdB, "damage_amplification");


const repeatedCandidateStrength = sandbox.relationStrength({
  relations: Array.from({ length: 40 }, () => ({ relation: "damage_amplification", reviewed: false }))
}, "damage");
assert.equal(repeatedCandidateStrength, 1,
  "Quarenta habilidades candidatas da mesma família não podem valer mais que uma única família de interação.");
const distinctFamilyStrength = sandbox.relationStrength({
  relations: [
    { relation: "damage_amplification", reviewed: false },
    { relation: "setup_payoff_stun", reviewed: false }
  ]
});
assert.equal(distinctFamilyStrength, 2,
  "Famílias distintas continuam contribuindo separadamente para a diversidade de interações.");
assert.equal(sandbox.pairEvidenceScore({
  relations: Array.from({ length: 40 }, () => ({ relation: "damage_amplification", reviewed: false }))
}), 1, "A pontuação adicional do par também não pode reintroduzir inflação por habilidades repetidas.");
assert.equal(sandbox.pairEvidenceScore({
  relations: [{ relation: "setup_payoff_stun", reviewed: false }]
}, "damage"), 0, "Uma interação de atordoamento não pode aumentar a pontuação da estratégia de dano.");
assert.equal(sandbox.pairEvidenceScore({
  relations: [{ relation: "setup_payoff_stun", reviewed: false }]
}, "control"), 1, "A interação de atordoamento só pontua dentro da estratégia de controle.");
const diversePairRecords = Array.from({ length: 18 }, (_, index) => ({
  ids: ["anchor", "partner-" + index], relations: [{ relation: "damage_amplification", reviewed: true }],
  reviewed: 1, conflicts: 0
}));
const diversePairSelection = sandbox.selectDiversePairSeeds(diversePairRecords, "damage", "anchor", 12);
assert.equal(diversePairSelection.length, 12, "O seletor deve preencher o limite quando há pares suficientes.");
assert.equal(new Set(diversePairSelection.map((record) => record.ids[1])).size, 12,
  "A seleção de pares deve evitar favorecer sempre os primeiros personagens da ordem do catálogo.");
const pinnedSeeds = sandbox.buildTeamSeeds(available, "", pairMap, profiles, [anchor, partnerA]);
assert.ok(pinnedSeeds.length >= 3, "A dupla fixa deve gerar opções para completar o trio.");
assert.ok(pinnedSeeds.every((seed) => seed.ids.includes(anchor) && seed.ids.includes(partnerA) && seed.ids.length === 3),
  "O modo de missão nunca pode substituir nenhum dos dois personagens obrigatórios.");
assert.ok(pinnedSeeds.every((seed) => new Set(seed.ids).size === 3),
  "O terceiro personagem precisa ser diferente dos dois obrigatórios.");

const reviewedStrength = sandbox.relationStrength(pairMap.get([anchor, partnerA].sort().join("|")), "control");
assert.equal(reviewedStrength, 5, "Uma regra revisada compatível deve valer mais que uma relação candidata.");
const seeds = sandbox.buildTeamSeeds(available, anchor, pairMap, profiles);
const setupSeeds = seeds.filter((seed) => seed.strategy.id === "control");
assert.ok(setupSeeds.some((seed) => seed.ids.includes(partnerA)), "A primeira dupla válida precisa ser considerada.");
assert.ok(setupSeeds.some((seed) => seed.ids.includes(partnerB)), "O motor não pode parar após o primeiro par: deve avaliar alternativas da mesma estratégia.");
assert.ok(setupSeeds.length >= 2, "A estratégia deve produzir mais de uma equipe candidata quando há parceiros distintos.");

const selectionSandbox = {
  ...sandbox,
  teamCoverage: () => [{ count: 1 }, { count: 1 }, { count: 1 }],
  explicitInternalCombos: () => [],
  teamUtilityScore: () => 0
};
vm.createContext(selectionSandbox);
vm.runInContext(extracted, selectionSandbox);
const diversePool = ["kakashi-s", "ino-s", "tsuchi-kin", "shizune", "orochimaru", "anko", "hayate"]
  .map((id) => ({ id }));
const diverseProfiles = new Map(diversePool.map((character) => [character.id, {
  character, roles: { offense: true, defense: true }, skills: []
}]));
const diversePairs = new Map();
[
  ["kakashi-s", "ino-s", "setup_payoff_stun"],
  ["kakashi-s", "tsuchi-kin", "setup_payoff_stun"],
  ["ino-s", "shizune", "damage_amplification"],
  ["tsuchi-kin", "orochimaru", "damage_amplification"],
  ["anko", "hayate", "counter_reflection_payoff"]
].forEach(([a, b, relation]) => diversePairs.set([a, b].sort().join("|"), {
  ids: [a, b], relations: [{ relation, reviewed: true }], reviewed: 1, conflicts: 0
}));
// Simula o viés observado: a mesma dupla-base tem evidências em várias estratégias,
// o que antes permitia que ela ocupasse as três primeiras posições mudando só o terceiro ninja.
const repeatedCore = diversePairs.get(["kakashi-s", "ino-s"].sort().join("|"));
repeatedCore.relations.push(
  { relation: "damage_amplification", reviewed: true },
  { relation: "counter_reflection_payoff", reviewed: true }
);
const selectedTeams = selectionSandbox.selectThreeTeams(diversePool, "", diversePairs, diverseProfiles);
assert.ok(selectedTeams.length >= 3, "O seletor final deve retornar equipes quando há candidatos válidos.");
assert.equal(new Set(selectedTeams.map((team) => team.ids.slice().sort().join("|"))).size, selectedTeams.length,
  "O conjunto final não pode repetir composições.");
assert.ok(selectedTeams.slice(0, 3).every((team) => team.ids.length === 3),
  "As três principais precisam ser trios completos.");
for (let i = 0; i < Math.min(3, selectedTeams.length); i += 1) {
  for (let j = i + 1; j < Math.min(3, selectedTeams.length); j += 1) {
    assert.ok(selectionSandbox.teamOverlapCount(selectedTeams[i], selectedTeams[j]) <= 1,
      "Sem dupla obrigatória, as três sugestões principais não podem repetir dois personagens; variar só o terceiro não conta como nova composição principal.");
  }
}
assert.ok(selectedTeams.slice(3).every((team) => team.fallback !== true || /Não foi encontrada evidência suficiente/.test(team.strategy.description)),
  "Fallbacks devem permanecer explicitamente identificados como não comprovados.");
const focusedSelection = selectionSandbox.selectThreeTeams(diversePool, "kakashi-s", diversePairs, diverseProfiles);
for (let i = 0; i < Math.min(3, focusedSelection.length); i += 1) {
  for (let j = i + 1; j < Math.min(3, focusedSelection.length); j += 1) {
    assert.equal(selectionSandbox.selectionOverlapCount(focusedSelection[i], focusedSelection[j], "kakashi-s", []), 0,
      "Na busca focada, a âncora é compartilhada, mas os outros dois integrantes não podem repetir a mesma dupla-base.");
  }
}
const pinnedSelection = selectionSandbox.selectThreeTeams(diversePool, "", diversePairs, diverseProfiles, ["kakashi-s", "ino-s"]);
assert.ok(pinnedSelection.every((team) => team.ids.includes("kakashi-s") && team.ids.includes("ino-s")),
  "Todas as equipes no modo de dupla obrigatória devem preservar os dois personagens.");
assert.ok(pinnedSelection.every((team) => team.ids.length === 3 && new Set(team.ids).size === 3),
  "O modo de dupla obrigatória deve variar apenas o terceiro personagem.");
assert.match(discoverySource, /Ver mais combinações/, "A interface deve oferecer acesso às combinações além das três principais.");
assert.match(discoverySource, /extraCount = Math\.max\(0, teams\.length - 3\)/, "O total de alternativas deve excluir as três principais.");
assert.match(discoverySource, /slice\(0, 18\)/, "O conjunto de combinações deve ser limitado para preservar desempenho.");
assert.match(discoverySource, /teamOverlapCount/, "A seleção deve considerar sobreposição de personagens para ampliar a diversidade.");

console.log("Novo motor de descoberta validado: regras curadas normalizadas, pontuação revisada e múltiplos pares avaliados por estratégia.");

const simulatorUI = fs.readFileSync(new URL("../assets/js/simulator-ui.js", import.meta.url), "utf8");
assert.ok(discoverySource.includes('data-test-team') &&
  discoverySource.includes('arenaHub:simulate-team'),
  "Cada equipe sugerida precisa oferecer ação direta para abrir a composição no simulador.");
assert.ok(simulatorUI.includes('arenaHub:simulate-team') &&
  simulatorUI.includes('Equipe sugerida carregada na Equipe A'),
  "O simulador precisa receber a equipe selecionada sem exigir redigitação dos três ninjas.");
assert.ok(discoverySource.includes("Sugestão inicial") &&
  discoverySource.includes("Simulações") &&
  discoverySource.includes("Partidas reais documentadas") &&
  discoverySource.includes("evidenceReference") &&
  discoverySource.includes("TEAM_EVIDENCE_KEY"),
  "O detalhe da equipe deve separar sugestões ainda não comprovadas, simulações e registros de partidas reais com referência.");
assert.ok(simulatorUI.includes('kind: "simulation_batch"') &&
  simulatorUI.includes('kind: "simulation"'),
  "As simulações manuais e em lote precisam ser registradas localmente como evidência simulada.");


const resourceConflictProfiles = new Map([
  ["a", { character: { id: "a" }, skills: [] }],
  ["b", { character: { id: "b" }, skills: [] }],
  ["resource-conflict", { character: { id: "resource-conflict" }, skills: [] }]
]);
assert.equal(sandbox.teamResourceConflictCount(["a", "b"], resourceConflictProfiles), 0,
  "Equipes sem conflito revisado de custo devem permanecer sem penalidade.");
assert.equal(sandbox.teamResourceConflictCount(["a", "resource-conflict"], resourceConflictProfiles), 1,
  "O motor deve incorporar conflitos revisados de aumento de custo entre aliados.");
assert.ok(
  sandbox.teamResourceConflictCount(["a", "resource-conflict"], resourceConflictProfiles) >
    sandbox.teamResourceConflictCount(["a", "b"], resourceConflictProfiles),
  "Uma equipe com conflito revisado deve receber uma penalidade maior que uma equipe sem conflito."
);
