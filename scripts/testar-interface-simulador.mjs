import fs from "node:fs";
import assert from "node:assert/strict";

const source = fs.readFileSync(new URL("../assets/js/simulator-ui.js", import.meta.url), "utf8");
const start = source.indexOf("function targetChoices(unit, skill)");
const end = source.indexOf("\n  function defaultTarget", start);
assert.ok(start >= 0 && end > start, "Função targetChoices precisa existir.");
const body = source.slice(start, end);
assert.match(body, /if\s*\(\/all_enemies\/\.test\(target\)\)\s*return\s*\[\]\s*;/,
  "all_enemies não deve exigir seleção manual de alvo.");
assert.match(body, /if\s*\(\/all_other_enemies\/\.test\(target\)\)\s*return\s*match\.teams\[1\]\.members\.filter\(\(item\)\s*=>\s*item\.alive\)/,
  "all_other_enemies precisa permitir escolher o inimigo que será excluído do efeito.");
console.log("PASS interface do simulador: seleção de alvo para all_other_enemies.");
