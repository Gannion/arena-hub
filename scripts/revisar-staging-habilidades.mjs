import fs from "node:fs";

const staging = JSON.parse(fs.readFileSync(
  new URL("../data/importacao-oficial/revisao-major-update-2.1.4.json", import.meta.url), "utf8"
));
const cueTags = ["Damage", "Effects", "Defense", "Classes", "Improvements", "SkillName"];
const patterns = [
  ["damage", /causando?|causa|causar|causará|causam|dano|damage|explode/i],
  ["healing", /cura|curar|healing|recupera(?:r)? vida/i],
  ["stun", /atordo|stun/i],
  ["invulnerability", /invulner|invenc[ií]vel/i],
  ["removal", /remov|retir|remove/i],
  ["transfer", /transfer|transfere/i],
  ["termination", /acaba se|termina se|encerra se|ends if|ends when/i],
  ["replacement", /re-aplicada|substitu[ií]d[ao]|se torna|becomes/i],
  ["resource", /chakra|recarga|cooldown|custa|custar|roubando|removendo/i],
  ["defense", /defesa|escudo|shield|redução de dano/i],
  ["conditional", /se |sempre que|quando|enquanto|por cada|para cada|no próximo turno/i],
  ["passive", /passive:|sempre que|todo turno|começa a partida/i]
];
function decode(text) {
  return String(text || "").replace(/<[^>]+>/g, " ").replace(/\\s+/g, " ").trim();
}
function taggedEvidence(description) {
  const found = [];
  for (const tag of cueTags) {
    const re = new RegExp("<" + tag + ">([\\s\\S]*?)<" + tag + ">", "gi");
    for (const match of description.matchAll(re)) {
      const value = decode(match[1]);
      if (value) found.push({ tag, text: value });
    }
  }
  return found;
}
function inspect(skill) {
  const description = skill.description || "";
  const plain = decode(description);
  const cues = patterns.filter(([, re]) => re.test(plain)).map(([type]) => type);
  const amounts = [...plain.matchAll(/\\b\\d+(?:[.,]\\d+)?\\s*(?:%|de dano|dano|pontos?|turnos?|turno|chakra|marcas?|bolhas?|vezes?)?/gi)]
    .map((m) => m[0].trim());
  const durations = [...plain.matchAll(/(?:por|durante|até|no próximo)\\s+(?:1|2|3|4|5|\\d+)\\s+turnos?/gi)].map((m) => m[0]);
  const conditions = [...plain.matchAll(/(?:se |sempre que|quando|enquanto|por cada|para cada)[^.!?;]*/gi)]
    .map((m) => m[0].trim());
  return {
    name: skill.name, slot: skill.slot, classes: skill.classes || [],
    chakra_cost: skill.energy || [], cooldown: skill.cooldown,
    source_description: description, extracted_cues: cues,
    tagged_evidence: taggedEvidence(description),
    numeric_mentions: [...new Set(amounts)],
    duration_mentions: [...new Set(durations)],
    conditional_phrases: [...new Set(conditions)],
    automatic_review: "draft_only", manual_validation_required: true
  };
}
const variants = (staging.variants || []).map((variant) => ({
  name: variant.name, skills: (variant.skills || []).map(inspect)
}));
const report = {
  generated_at: new Date().toISOString(), source: staging.source,
  status: "draft_analysis_only",
  policy: "Extração de sinais literais para acelerar a revisão. Não promove efeitos, não altera dados canônicos e não libera habilidades para o simulador.",
  totals: {
    variants: variants.length,
    skills: variants.reduce((sum, item) => sum + item.skills.length, 0),
    skills_with_conditional_phrases: variants.reduce((sum, item) => sum + item.skills.filter((skill) => skill.conditional_phrases.length).length, 0),
    skills_with_tagged_evidence: variants.reduce((sum, item) => sum + item.skills.filter((skill) => skill.tagged_evidence.length).length, 0)
  }, variants
};
console.log(JSON.stringify(report, null, 2));
