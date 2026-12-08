#!/usr/bin/env node
/**
 * Coleta dados públicos do Naruto Arena Classic para staging.
 * Uso: node scripts/coletar-dados-oficiais.mjs
 * Requer Node.js 18+. Não faz login, não executa bundles e não sobrescreve data/*.json.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data", "importacao-oficial");
const SITE = "https://www.naruto-arena.site";

async function getText(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(25000),
    headers: { "User-Agent": "ArenaHub-DataResearch/1.0 (public game data)" }
  });
  if (!response.ok) throw new Error("HTTP " + response.status + " ao consultar " + url);
  return response.text();
}
async function getJson(url) { return JSON.parse(await getText(url)); }

function findBuildId(html) {
  return html.match(/"buildId"\s*:\s*"([^"]+)"/)?.[1]
    || html.match(/\/_next\/static\/([^/]+)\/_buildManifest\.js/)?.[1]
    || null;
}

function extractLiteral(source, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === "\\") { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "{" || ch === "[") depth++;
    else if (ch === "}" || ch === "]") {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error("Literal JavaScript não balanceado.");
}

// Converte apenas literais de dados conhecidos. Nunca usa eval ou executa o bundle.
function jsLiteralToJson(literal) {
  let out = "";
  for (let i = 0; i < literal.length;) {
    const ch = literal[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      let j = i + 1;
      let value = "";
      while (j < literal.length) {
        const c = literal[j];
        if (c === "\\") {
          const next = literal[j + 1];
          if (next === "x") {
            value += String.fromCharCode(parseInt(literal.slice(j + 2, j + 4), 16));
            j += 4;
          } else if (next === "u") {
            value += String.fromCharCode(parseInt(literal.slice(j + 2, j + 6), 16));
            j += 6;
          } else {
            const escapes = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", "\\": "\\", "/": "/", '"': '"', "'": "'" };
            value += escapes[next] !== undefined ? escapes[next] : next;
            j += 2;
          }
          continue;
        }
        if (c === q) break;
        value += c;
        j++;
      }
      if (j >= literal.length) throw new Error("String não terminada no bundle.");
      out += JSON.stringify(value);
      i = j + 1;
      continue;
    }
    if (literal.startsWith("!0", i)) { out += "true"; i += 2; continue; }
    if (literal.startsWith("!1", i)) { out += "false"; i += 2; continue; }
    if (literal.startsWith("void 0", i)) { out += "null"; i += 6; continue; }
    const key = /^([A-Za-z_$][A-Za-z0-9_$]*)\s*:/.exec(literal.slice(i, i + 100));
    if (key && (i === 0 || literal[i - 1] === "{" || literal[i - 1] === ",")) {
      out += JSON.stringify(key[1]) + ":";
      i += key[0].length;
      continue;
    }
    out += ch;
    i++;
  }
  return JSON.parse(out);
}

function save(name, value) {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(value, null, 2) + "\n", "utf8");
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  console.log("1/4 · Identificando o build público do jogo…");
  const home = await getText(SITE + "/");
  const buildId = findBuildId(home);
  if (!buildId) throw new Error("Build ID não encontrado; a estrutura do site pode ter mudado.");

  const manifestUrl = SITE + "/_next/static/" + buildId + "/_buildManifest.js";
  const manifest = await getText(manifestUrl);
  const ingameChunk = manifest.match(/static\/chunks\/pages\/ingame-[a-z0-9]+\.js/)?.[0];
  if (!ingameChunk) throw new Error("Chunk da página de seleção não encontrado.");

  console.log("2/4 · Consultando catálogo oficial de personagens…");
  const ingameSource = await getText(SITE + "/_next/" + ingameChunk);
  const versionVariable = ingameSource.match(/selectionCatalogVersion:([A-Za-z_$][A-Za-z0-9_$]*)/)?.[1];
  let catalogVersion = null;
  if (versionVariable) {
    const escaped = versionVariable.replace(/\$/g, "\\$");
    catalogVersion = ingameSource.match(new RegExp("\\b" + escaped + '="([0-9a-f]{20,})"'))?.[1] || null;
  }
  const catalogUrl = SITE + "/api/selection-catalog" + (catalogVersion ? "?v=" + encodeURIComponent(catalogVersion) : "");
  const catalog = await getJson(catalogUrl);
  const characters = catalog.characters || catalog.content || catalog;
  if (!Array.isArray(characters) || !characters.length) {
    throw new Error("Resposta do catálogo sem lista válida de personagens.");
  }

  const names = characters.map(x => x && x.name).filter(Boolean);
  const duplicates = [...new Set(names.filter((name, i) => names.indexOf(name) !== i))];
  const missingSkills = characters.filter(x => !Array.isArray(x.skills)).length;
  const collectedAt = new Date().toISOString();
  const summary = {
    collected_at: collectedAt,
    source: catalogUrl,
    build_id: buildId,
    catalog_version: catalog.version || catalogVersion,
    character_count: characters.length,
    characters_without_skills_array: missingSkills,
    duplicate_names: duplicates,
    note: "Snapshot bruto de staging; não é validação editorial nem substitui os dados canônicos."
  };
  save("catalogo-personagens.json", characters);
  save("resumo-coleta.json", summary);
  console.log("   " + characters.length + " personagens; " + missingSkills + " sem array de habilidades; " + duplicates.length + " nomes duplicados.");

  console.log("3/4 · Localizando dados de missões nos bundles públicos…");
  // O Next.js também publica bundles de página (pages/missions-*.js),
  // que não seguem o padrão numérico dos chunks compartilhados.
  const chunks = [...new Set(manifest.match(/static\/chunks\/[A-Za-z0-9_./-]+\.js/g) || [])];
  let missionSource = null;
  let missionChunk = null;
  for (const chunk of chunks) {
    const source = await getText(SITE + "/_next/" + chunk);
    const hasMissionGoals = /missionGoals\s*:/.test(source);
    const hasMissionGroups = /All Characters\s*['"]?\s*:\s*\[/.test(source);
    if (hasMissionGoals && hasMissionGroups) {
      missionSource = source;
      missionChunk = chunk;
      break;
    }
  }
  if (!missionSource) {
    summary.missions_status = "not_found";
    summary.missions_note = "Módulo não localizado no formato esperado; nenhuma missão foi presumida.";
    save("resumo-coleta.json", summary);
    save("manifesto-coleta.json", {
      collected_at: collectedAt,
      game_site: SITE,
      build_id: buildId,
      manifest_url: manifestUrl,
      catalog_url: catalogUrl,
      catalog_version: summary.catalog_version,
      character_chunk: ingameChunk,
      mission_chunk: null,
      missions_status: "not_found",
      policy: "Coleta parcial: catálogo público de personagens salvo; missões permanecem pendentes e não são presumidas. Nenhum JSON canônico é sobrescrito."
    });
    console.warn("Coleta parcial: " + characters.length + " personagens salvos; módulo de missões não localizado. O snapshot de personagens pode ser revisado sem bloquear a atualização.");
    return;
  }

  const groupMarker = /All Characters\s*['"]?\s*:\s*\[/.exec(missionSource);
  if (!groupMarker) throw new Error("Grupos de missões não localizados no bundle identificado.");
  const groupsStart = missionSource.lastIndexOf("{", groupMarker.index);
  const groups = jsLiteralToJson(extractLiteral(missionSource, groupsStart));
  const firstGoal = missionSource.indexOf("missionGoals:", groupsStart);
  const missionsStart = missionSource.lastIndexOf("=[{", firstGoal) + 1;
  if (missionsStart <= 0) throw new Error("Array de missões não localizado.");
  const missions = jsLiteralToJson(extractLiteral(missionSource, missionsStart));
  if (!Array.isArray(missions) || !missions.length) throw new Error("Array de missões vazio ou inválido.");

  save("missoes-extraidas.json", { groups, missions });
  summary.missions_status = "collected";
  summary.missions_count = missions.length;
  summary.mission_groups_count = Object.keys(groups).length;
  summary.missions_chunk = missionChunk;

  console.log("4/4 · Gravando manifesto e resumo…");
  save("resumo-coleta.json", summary);
  save("manifesto-coleta.json", {
    collected_at: collectedAt,
    game_site: SITE,
    build_id: buildId,
    manifest_url: manifestUrl,
    catalog_url: catalogUrl,
    catalog_version: summary.catalog_version,
    character_chunk: ingameChunk,
    mission_chunk: missionChunk,
    policy: "Dados públicos sem login; arquivos de staging; nenhum JSON canônico sobrescrito."
  });
  console.log("Coleta concluída em data/importacao-oficial/.");
  console.log("Personagens: " + characters.length + " · Missões: " + missions.length + " · Grupos: " + Object.keys(groups).length);
  console.log("Revise os snapshots antes de qualquer importação para data/*.json.");
}

main().catch(error => {
  console.error("Falha na coleta:", error.message);
  process.exitCode = 1;
});
