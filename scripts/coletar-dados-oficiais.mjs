#!/usr/bin/env node
/**
 * Coleta dados públicos do próprio Naruto Arena Classic para uma área de staging.
 *
 * Uso: node scripts/coletar-dados-oficiais.mjs
 *
 * IMPORTANTE:
 * - Não faz login e não acessa dados pessoais.
 * - Não executa os bundles do jogo: lê os textos e extrai literais de dados.
 * - Não sobrescreve os JSONs oficiais do Arena Hub. Gera arquivos em
 *   data/importacao-oficial/ para inspeção, comparação e validação manual.
 * - Requer Node.js 18+ (fetch nativo).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "importacao-oficial");
const SITE = "https://www.naruto-arena.site";
const timeout = 25000;

async function getText(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeout),
    headers: { "User-Agent": "ArenaHub-DataResearch/1.0 (public game data)" }
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} ao consultar ${url}`);
  return response.text();
}

async function getJson(url) {
  return JSON.parse(await getText(url));
}

function findBuildId(html) {
  return html.match(/"buildId"\s*:\s*"([^"]+)"/)?.[1]
    || html.match(/\/_next\/static\/([^/]+)\/_buildManifest\.js/)?.[1]
    || null;
}

function extractLiteral(source, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < source.length; i++) {
    const char = source[i];
    if (quote) {
      if (char === "\\\\") { i++; continue; }
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === "{" || char === "[") depth++;
    else if (char === "}" || char === "]") {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error("Não foi possível delimitar um literal JavaScript.");
}

// Converte somente a sintaxe de literais observada no bundle (strings, chaves sem aspas,
// !0/!1 e void 0). O resultado ainda passa por JSON.parse; nenhum código é avaliado.
function jsLiteralToJson(literal) {
  let output = "";
  for (let i = 0; i < literal.length;) {
    const char = literal[i];
    if (char === '"' || char === "'") {
      const quote = char;
      let j = i + 1;
      let value = "";
      while (j < literal.length) {
        const current = literal[j];
        if (current === "\\\\") {
          const next = literal[j + 1];
          if (next === "x") {
            value += String.fromCharCode(parseInt(literal.slice(j + 2, j + 4), 16));
            j += 4;
          } else if (next === "u") {
            value += String.fromCharCode(parseInt(literal.slice(j + 2, j + 6), 16));
            j += 6;
          } else {
            const escapes = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", "\\\\": "\\\\", "/": "/", '"': '"', "'": "'" };
            value += escapes[next] ?? next;
            j += 2;
          }
          continue;
        }
        if (current === quote) break;
        value += current;
        j++;
      }
      if (j >= literal.length) throw new Error("String não terminada no bundle.");
      output += JSON.stringify(value);
      i = j + 1;
      continue;
    }
    if (literal.startsWith("!0", i)) { output += "true"; i += 2; continue; }
    if (literal.startsWith("!1", i)) { output += "false"; i += 2; continue; }
    if (literal.startsWith("void 0", i)) { output += "null"; i += 6; continue; }
    const key = /^([A-Za-z_$][A-Za-z0-9_$]*)\s*:/.exec(literal.slice(i, i + 100));
    if (key && (i === 0 || literal[i - 1] === "{" || literal[i - 1] === ",")) {
      output += JSON.stringify(key[1]) + ":";
      i += key[0].length;
      continue;
    }
    output += char;
    i++;
  }
  return JSON.parse(output);
}

function save(name, value) {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(value, null, 2) + "\n", "utf8");
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  console.log("1/4 · Consultando página pública e identificando o build…");
  const home = await getText(SITE + "/");
  const buildId = findBuildId(home);
  if (!buildId) throw new Error("Build ID do Next.js não encontrado; a estrutura do site pode ter mudado.");

  const manifestUrl = `${SITE}/_next/static/${buildId}/_buildManifest.js`;
  const manifest = await getText(manifestUrl);
  const ingameChunk = manifest.match(/static\/chunks\/pages\/ingame-[a-z0-9]+\.js/)?.[0];
  if (!ingameChunk) throw new Error("Chunk da página de seleção não encontrado no manifesto.");

  console.log("2/4 · Identificando versão e baixando catálogo oficial…");
  const ingameSource = await getText(`${SITE}/_next/${ingameChunk}`);
  const versionVariable = ingameSource.match(/selectionCatalogVersion:([A-Za-z_$][A-Za-z0-9_$]*)/)?.[1];
  const catalogVersion = versionVariable
    ? ingameSource.match(new RegExp("\\\\b" + versionVariable.replace(/\$/g, "\\\\$") + '="([0-9a-f]{20,})"'))?.[1] || null
    : null;
  const catalogUrl = `${SITE}/api/selection-catalog${catalogVersion ? "?v=" + encodeURIComponent(catalogVersion) : ""}`;
  const catalogResponse = await getJson(catalogUrl);
  const characters = catalogResponse.characters || catalogResponse.content || catalogResponse;
  if (!Array.isArray(characters) || characters.length === 0) {
    throw new Error("A resposta do catálogo não contém uma lista reconhecível de personagens.");
  }

  const names = characters.map((item) => item?.name).filter(Boolean);
  const duplicateNames = names.filter((name, index) => names.indexOf(name) !== index);
  const missingSkills = characters.filter((item) => !Array.isArray(item?.skills)).length;
  const summary = {
    collected_at: new Date().toISOString(),
    source: catalogUrl,
    build_id: buildId,
    catalog_version: catalogResponse.version || catalogVersion,
    character_count: characters.length,
    characters_without_skills_array: missingSkills,
    duplicate_names: [...new Set(duplicateNames)],
    note: "Snapshot bruto de staging. Não representa validação editorial nem substitui os dados canônicos."
  };
  save("catalogo-personagens.json", characters);
  save("resumo-coleta.json", summary);
  console.log(`   ${characters.length} registros; ${missingSkills} sem array skills; ${summary.duplicate_names.length} nomes duplicados.`);

  console.log("3/4 · Localizando definições públicas de missões nos bundles…");
  const chunks = [...new Set(manifest.match(/static\/chunks\/[0-9]+-[a-z0-9]+\.js/g) || [])];
  let missionSource = null;
  let missionChunk = null;
  for (const chunk of chunks) {
    const source = await getText(`${SITE}/_next/${chunk}`);
    if (source.includes("missionGoals:") && source.includes('"All Characters":[')) {
      missionSource = source;
      missionChunk = chunk;
      break;
    }
  }
  if (!missionSource) {
    summary.missions_status = "not_found";
    summary.missions_note = "Não foi localizado o módulo no formato esperado; nenhuma missão foi inferida.";
    save("resumo-coleta.json", summary);
    throw new Error("Módulo de missões não encontrado. O catálogo de personagens foi salvo; missões ficaram pendentes.");
  }

  const groupsStart = missionSource.indexOf('{"All Characters":[');
  const groups = jsLiteralToJson(extractLiteral(missionSource, groupsStart));
  const firstGoal = missionSource.indexOf("missionGoals:", groupsStart);
  const missionsStart = missionSource.lastIndexOf("=[{", firstGoal) + 1;
  if (missionsStart <= 0) throw new Error("Não foi possível localizar o array de missões.");
  const missions = jsLiteralToJson(extractLiteral(missionSource, missionsStart));
  if (!Array.isArray(missions) || !missions.length) throw new Error("Array de missões vazio ou inválido.");

  save("missoes-extraidas.json", { groups, missions });
  summary.missions_status = "collected";
  summary.missions_count = missions.length;
  summary.mission_groups_count = Object.keys(groups).length;
  summary.missions_chunk = missionChunk;

  console.log("4/4 · Salvando manifesto da coleta e resumo…");
  save("resumo-coleta.json", summary);
  save("manifesto-coleta.json", {
    collected_at: summary.collected_at,
    game_site: SITE,
    home_url: SITE + "/",
    build_id: buildId,
    manifest_url: manifestUrl,
    catalog_url: catalogUrl,
    catalog_version: summary.catalog_version,
    character_chunk: ingameChunk,
    mission_chunk: missionChunk,
    policy: "Dados públicos, sem login; conteúdo em staging; nenhum arquivo canônico foi sobrescrito."
  });

  console.log("\nColeta concluída. Arquivos gerados em data/importacao-oficial/.");
  console.log(`Personagens: ${characters.length} · Missões: ${missions.length} · Grupos: ${Object.keys(groups).length}`);
  console.log("Revise os snapshots antes de qualquer importação para data/*.json.");
}

main().catch((error) => {
  console.error("\nFalha na coleta:", error.message);
  process.exitCode = 1;
});
