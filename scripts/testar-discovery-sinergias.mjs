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

const relationForRule = vm.runInNewContext(extractFunction(discoverySource, "relationForRule") + "\\nrelationForRule;");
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

const strategyDefinitions = [
  { id: "offense", relations: /damage_amplification|defense_disruption|setup_payoff_stun|defense_window_followup|counter_reflection_payoff/ },
  { id: "control", relations: /setup_payoff_stun|enemy_cooldown_setup|cooldown_support/ },
  { id: "sustain", relations: /resource_support|protection_window|immunity_support|cleanse_support|cooldown_support|defense_window_followup/ },
  { id: "reactive", relations: /counter_reflection_payoff|defense_window_followup|immunity_support/ }
];
const extracted = [
  extractFunction(discoverySource, "relationStrength"),
  extractFunction(discoverySource, "teamPairRecords"),
  extractFunction(discoverySource, "teamCategoryScore"),
  extractFunction(discoverySource, "buildTeamSeeds")
].join("\n");

const sandbox = {
  strategyDefinitions,
  GRAPH_CONFLICT_RELATIONS: new Set(["enemy_skill_interference", "enemy_named_skill_termination_interference"]),
  pairKey: (a, b) => [a, b].sort().join("|"),
  teamCoverage: () => [{ count: 1 }, { count: 1 }],
  explicitInternalCombos: () => [],
  teamUtilityScore: () => 0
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

const reviewedStrength = sandbox.relationStrength(pairMap.get([anchor, partnerA].sort().join("|")), "offense");
assert.equal(reviewedStrength, 5, "Uma regra revisada compatível deve valer mais que uma relação candidata.");
const seeds = sandbox.buildTeamSeeds(available, anchor, pairMap, profiles);
const offenseSeeds = seeds.filter((seed) => seed.strategy.id === "offense");
assert.ok(offenseSeeds.some((seed) => seed.ids.includes(partnerA)), "A primeira dupla válida precisa ser considerada.");
assert.ok(offenseSeeds.some((seed) => seed.ids.includes(partnerB)), "O motor não pode parar após o primeiro par: deve avaliar alternativas da mesma estratégia.");
assert.ok(offenseSeeds.length >= 2, "A estratégia deve produzir mais de uma equipe candidata quando há parceiros distintos.");

console.log("Novo motor de descoberta validado: regras curadas normalizadas, pontuação revisada e múltiplos pares avaliados por estratégia.");
