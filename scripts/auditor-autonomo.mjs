import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const outputDir = path.join(root, "artifacts", "auditoria");
const logsDir = path.join(outputDir, "logs");
fs.mkdirSync(logsDir, { recursive: true });

const checks = [
  ["validar-interpretacoes", "scripts/validar-interpretacoes.mjs"],
  ["cobertura-semantica", "scripts/auditar-cobertura-sinergias.mjs"],
  ["validar-regras-sinergia", "scripts/validar-sinergias.mjs"],
  ["gerar-grafo", "scripts/gerar-grafo-sinergias.mjs"],
  ["testar-grafo", "scripts/testar-grafo-sinergias.mjs"],
  ["testar-montador", "scripts/testar-montador-equipes.mjs"],
  ["testar-descoberta-ranking", "scripts/testar-discovery-sinergias.mjs"],
  ["testar-simulador", "scripts/testar-simulador.mjs"],
  ["testar-interface-simulador", "scripts/testar-interface-simulador.mjs"],
  ["cobertura-simulador", "scripts/auditar-cobertura-simulador.mjs"],
  ["major-update-2.1.4", "scripts/testar-major-update-2.1.4.mjs"],
  ["triagem-habilidades-staging", "scripts/revisar-staging-habilidades.mjs"],
  ["fila-revisao-por-personagem", "scripts/relatorio-revisao-semantica.mjs"],
  ["integridade-missoes-oficiais", "scripts/validar-missoes-oficiais.mjs"],
  ["testar-missoes-por-nivel", "scripts/testar-missoes-por-nivel.mjs"]
];

const startedAt = new Date().toISOString();
const results = [];
for (const [name, file] of checks) {
  const started = Date.now();
  const result = spawnSync(process.execPath, [file], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 30 * 1024 * 1024
  });
  const stdout = result.stdout || "";
  const stderr = result.stderr || "";
  let metrics = null;
  if (name === "cobertura-simulador") {
    const marker = "AUDITORIA EM LOTE DO SIMULADOR";
    const position = stdout.indexOf(marker);
    if (position >= 0) {
      try { metrics = JSON.parse(stdout.slice(position + marker.length).trim()).totals || null; } catch {}
    }
  }
  if (name === "gerar-grafo") {
    const marker = "Grafo candidato gerado: ";
    const position = stdout.indexOf(marker);
    if (position >= 0) {
      try { metrics = JSON.parse(stdout.slice(position + marker.length).trim()); } catch {}
    }
  }
  const logPath = path.join(logsDir, name + ".log");
  fs.writeFileSync(logPath, [
    "$ node " + file,
    "",
    stdout,
    stderr ? "\n[stderr]\n" + stderr : ""
  ].join("\n"), "utf8");
  results.push({
    name,
    file,
    status: result.status === 0 ? "passed" : "failed",
    exit_code: result.status,
    signal: result.signal || null,
    duration_ms: Date.now() - started,
    log: "logs/" + name + ".log",
    metrics,
    stdout_tail: stdout.slice(-5000),
    stderr_tail: stderr.slice(-3000)
  });
  process.stdout.write((result.status === 0 ? "PASS " : "FAIL ") + name + " (" + (Date.now() - started) + "ms)\n");
  if (result.status !== 0) {
    process.stdout.write("STDOUT " + name + ":\\n" + stdout.slice(-6000) + "\\n");
    if (stderr) process.stdout.write("STDERR " + name + ":\\n" + stderr.slice(-4000) + "\\n");
  }
}

const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), "utf8"));
const characters = readJson("data/personagens.json").records || [];
const abilities = readJson("data/habilidades.json").records || [];
const interpretationsData = readJson("data/interpretacoes-habilidades.json");
const interpretations = interpretationsData.records || [];
const graph = readJson("data/relacoes-sinergias-candidatas.json");
const staging = readJson("data/importacao-oficial/revisao-major-update-2.1.4.json");
const officialMissions = readJson("data/importacao-oficial/missoes-extraidas.json").missions || [];
const canonicalMissions = readJson("data/missoes.json").records || [];
const simulator = results.find((item) => item.name === "cobertura-simulador")?.metrics || null;
const graphMetrics = results.find((item) => item.name === "gerar-grafo")?.metrics || graph.summary || null;
const stagedCharacterIds = new Set((staging.variants || []).map((item) =>
  characters.find((character) => character.variant_name === item.name)?.id).filter(Boolean));
const stagedAbilities = abilities.filter((ability) => stagedCharacterIds.has(ability.character_variant_id));
const interpretationByAbilityId = new Map(interpretations.map((item) => [item.ability_id, item]));
const stagedReviewedCount = stagedAbilities.filter((ability) =>
  interpretationByAbilityId.get(ability.id)?.review_status === "manually_reviewed").length;
const stagedPendingCount = stagedAbilities.filter((ability) =>
  interpretationByAbilityId.get(ability.id)?.review_status === "pending_manual_interpretation").length;
const failed = results.filter((item) => item.status !== "passed");
const report = {
  generated_at: new Date().toISOString(),
  started_at: startedAt,
  commit: process.env.GITHUB_SHA || null,
  overall_status: failed.length ? "failed" : "passed",
  checks_passed: results.length - failed.length,
  checks_failed: failed.length,
  catalog: {
    character_variants: characters.length,
    abilities: abilities.length,
    interpretations: interpretations.length,
    manually_reviewed_abilities: interpretations.filter((item) => item.review_status === "manually_reviewed").length,
    effects: interpretations.reduce((sum, item) => sum + (item.effects || []).length, 0),
    conditions: interpretations.reduce((sum, item) => sum + (item.conditions || []).length, 0)
  },
  candidate_graph: graphMetrics,
  mission_catalog: { official_snapshot: officialMissions.length, canonical_records: canonicalMissions.length },
  simulator_coverage: simulator || null,
  major_update_2_1_4_queue: {
    status: stagedPendingCount > 0 && stagedReviewedCount > 0 ? "partially_reviewed" :
      stagedPendingCount > 0 ? staging.status : "completed",
    variants: staging.variants?.length || 0,
    skills: stagedAbilities.length,
    reviewed_skills: stagedReviewedCount,
    pending_skills: stagedPendingCount
  },
  failed_checks: failed.map(({ name, exit_code, log, stderr_tail }) => ({ name, exit_code, log, stderr_tail })),
  checks: results
};

const markdown = [
  "# Auditoria autônoma do Arena Hub",
  "",
  "- Gerada em: " + report.generated_at,
  "- Commit: " + (report.commit || "execução local"),
  "- Resultado: **" + report.overall_status.toUpperCase() + "**",
  "- Verificações: " + report.checks_passed + " aprovadas / " + report.checks_failed + " com falha",
  "",
  "## Integridade da base",
  "",
  "| Indicador | Total |",
  "|---|---:|",
  "| Variantes no catálogo | " + report.catalog.character_variants + " |",
  "| Habilidades | " + report.catalog.abilities + " |",
  "| Interpretações | " + report.catalog.interpretations + " |",
  "| Habilidades revisadas manualmente | " + report.catalog.manually_reviewed_abilities + " |",
  "| Efeitos estruturados | " + report.catalog.effects + " |",
  "| Condições estruturadas | " + report.catalog.conditions + " |",
  "| Missões no snapshot oficial | " + report.mission_catalog.official_snapshot + " |",
  "| Missões na base do Hub | " + report.mission_catalog.canonical_records + " |",
  "| Relações candidatas no grafo | " + (report.candidate_graph?.candidate_relations ?? "não disponível") + " |",
  "| Variantes consumidoras com candidatos | " + (report.candidate_graph?.consumer_variants_with_candidates ?? "não disponível") + " |",
  "",
  "## Cobertura do simulador",
  "",
  report.simulator_coverage
    ? (report.simulator_coverage.supported + " habilidades suportadas / " +
      report.simulator_coverage.blocked + " bloqueadas / " +
      report.simulator_coverage.coverage_percent + "% de cobertura.")
    : "Métrica não extraída; consulte o log completo.",
  "",
  "## Major Update 2.1.4",
  "",
  "Fila: " + report.major_update_2_1_4_queue.variants + " variantes / " +
    report.major_update_2_1_4_queue.skills + " habilidades · " +
    report.major_update_2_1_4_queue.reviewed_skills + " revisadas / " +
    report.major_update_2_1_4_queue.pending_skills + " pendentes.",
  "",
  "## Verificações executadas",
  "",
  ...results.map((item) => "- " + (item.status === "passed" ? "PASS" : "FAIL") +
    " — " + item.name + " (" + item.duration_ms + " ms) · `" + item.log + "`"),
  "",
  failed.length ? "## Falhas que exigem investigação\n\n" +
    failed.map((item) => "- **" + item.name + "**: código " + item.exit_code +
      " · log: `" + item.log + "`\n  " + (item.stderr_tail || "Sem stderr.").replace(/\n/g, " ").slice(0, 700)).join("\n") :
    "## Resultado\n\nTodas as verificações automatizadas passaram. Isso confirma integridade e regressões cobertas; não transforma relações candidatas em sinergias confirmadas nem substitui validação em partidas reais."
].join("\n");

fs.writeFileSync(path.join(outputDir, "resultado.json"), JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync(path.join(outputDir, "relatorio.md"), markdown + "\n");
console.log("Relatório salvo em artifacts/auditoria/relatorio.md");
console.log("Resumo: " + report.checks_passed + "/" + results.length + " verificações aprovadas.");
if (failed.length) process.exitCode = 1;
