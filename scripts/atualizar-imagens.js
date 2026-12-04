#!/usr/bin/env node
// Gera URLs de retratos e ícones a partir do catálogo público do Naruto Arena.
// Não copia nem redistribui os binários: o site carrega as URLs oficiais como imagens remotas.
const fs = require("node:fs");
const path = require("node:path");
const API = "https://www.naruto-arena.site/api/selection-catalog";
const normalize = (value) => String(value || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
(async () => {
  const response = await fetch(API, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error("Catálogo oficial respondeu HTTP " + response.status);
  const catalog = await response.json();
  if (!Array.isArray(catalog.characters) || !catalog.characters.length) throw new Error("Catálogo sem personagens");
  const characters = {};
  const abilities = {};
  for (const character of catalog.characters) {
    const characterKey = normalize(character.name);
    if (character.url) characters[characterKey] = character.url;
    for (const skill of character.skills || []) {
      if (skill.name && skill.url) abilities[characterKey + "|" + normalize(skill.name)] = skill.url;
    }
  }
  const output = { source: API, catalog_version: catalog.version || null, generated_at: new Date().toISOString(), characters, abilities };
  fs.mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), "data/imagens.json"), JSON.stringify(output, null, 2) + "\n");
  console.log("Imagens catalogadas:", Object.keys(characters).length, "retratos e", Object.keys(abilities).length, "ícones");
})().catch(error => { console.error(error); process.exit(1); });
