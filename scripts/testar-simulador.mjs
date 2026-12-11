import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const source = fs.readFileSync(new URL("../assets/js/simulator-engine.js", import.meta.url), "utf8");
const context = { setTimeout };
vm.runInNewContext(source, context);
const engine = context.ArenaSimulatorEngine;
assert.ok(engine, "O motor precisa ser exposto para a interface e os testes.");

assert.ok(engine.abilityClassProfile && engine.abilityMatchesClassScope,
  "O motor deve expor a camada central de interpretação das classes.");
const physicalMelee = { effect_type: ["Physical", "Instant", "Melee"] };
const mentalRanged = { effect_type: ["Mental", "Action", "Ranged"] };
const affliction = { effect_type: ["Affliction", "Instant", "Ranged"] };
const passive = { effect_type: ["Passive"] };
assert.deepEqual(Array.from(engine.abilityClassProfile(physicalMelee).families), ["physical"]);
assert.equal(engine.abilityMatchesClassScope(physicalMelee, "physical"), true);
assert.equal(engine.abilityMatchesClassScope(physicalMelee, "melee"), true,
  "Características como Melee devem continuar distintas das famílias de efeito.");
assert.equal(engine.abilityMatchesClassScope(physicalMelee, "chakra"), false,
  "Physical não pode ser tratado como Chakra.");
assert.equal(engine.abilityMatchesClassScope(physicalMelee, "ranged"), false,
  "Melee não pode ser tratado como Ranged.");
assert.equal(engine.abilityMatchesClassScope(physicalMelee, "non_mental"), true);
assert.equal(engine.abilityMatchesClassScope(physicalMelee, "non_physical"), false);
assert.equal(engine.abilityMatchesClassScope(mentalRanged, "mental"), true);
assert.equal(engine.abilityMatchesClassScope(mentalRanged, "non_mental"), false);
assert.equal(engine.abilityMatchesClassScope(affliction, "affliction"), true);
assert.equal(engine.abilityMatchesClassScope(affliction, "non_affliction"), false);
assert.equal(engine.abilityClassProfile(passive).offensive, false,
  "Habilidades Passive não devem ser classificadas como ofensivas apenas por possuírem classe.");
const customTagAbility = {effect_type:["Physical","CustomTag"]};
const customTagProfile = engine.abilityClassProfile(customTagAbility);
assert.equal(engine.abilityMatchesClassScope(customTagAbility, "customtag"), false,
  "Metadados desconhecidos não podem participar de correspondência de classe.");
assert.deepEqual(Array.from(customTagProfile.unknownTokens), ["CustomTag"],
  "Tokens desconhecidos devem continuar disponíveis para auditoria, sem serem tratados como classe.");
const starredAbility = {id:"starred-affliction",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Affliction*","Instant"]};
const starredResult = engine.abilitySupport(starredAbility,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"enemy",amount:10,damage_type:"affliction",evidence:"10 affliction damage",review_status:"manually_reviewed"}
]});
assert.equal(starredResult.supported,true,
  "Marcador por asterisco não deve bloquear efeitos estruturados que o motor reproduz; sua semântica continua opaca.");
assert.equal(engine.abilityMatchesClassScope(starredAbility,"affliction"),false,
  "Affliction* não pode ser equiparada automaticamente a Affliction.");
assert.equal(engine.abilityMatchesClassScope(starredAbility,"affliction*"),true,
  "O token original com asterisco deve permanecer consultável exatamente.");
assert.equal(engine.abilityClassProfile({effect_type:["Physical","Instant*"]}).classModifiers[0],"Instant*",
  "O perfil deve preservar o marcador literal para auditoria.");
const specialClassAbilities = [
  {id:"helpful-stun-exception",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant","CanOnlyBeStunnedByHelpfulStuns"]},
  {id:"enemy-bypass",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant","enemyBypass"]},
  {id:"ally-bypass",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant","allyBypass"]}
];
for (const ability of specialClassAbilities) {
  const result = engine.abilitySupport(ability,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]});
  assert.equal(result.supported,false,
    ability.id + " não pode ser simulado até que sua regra especial esteja modelada: " + result.reason);
}
assert.equal(engine.abilityClassProfile({effect_type:["Mental","Instant","CanOnlyBeStunnedByHelpfulStuns"]}).unmodeledRules[0],
  "CanOnlyBeStunnedByHelpfulStuns","Regras especiais de stun devem ser identificadas sem inferir a mecânica.");


const characters = ["a1","a2","a3","b1","b2","b3"].map((id) => ({
  id, base_name: id.toUpperCase(), variant_name: id.toUpperCase(), status: "confirmed"
}));
const abilities = [
  { id:"a1-hit", character_variant_id:"a1", name:"Hit", status:"confirmed", cooldown:"0", chakra_cost:{energy:["Random"]}, effect_type:["Physical","Instant","Melee"] },
  { id:"a2-guard", character_variant_id:"a2", name:"Guard", status:"confirmed", cooldown:"0", chakra_cost:{energy:["Random"]}, effect_type:["Physical","Instant"] },
  { id:"a3-control", character_variant_id:"a3", name:"Control Hit", status:"confirmed", cooldown:"1", chakra_cost:{energy:["Random"]}, effect_type:["Physical","Instant","Melee"] },
  { id:"b1-hit", character_variant_id:"b1", name:"Enemy Hit", status:"confirmed", cooldown:"0", chakra_cost:{energy:["Random"]}, effect_type:["Physical","Instant","Melee"] },
  { id:"b2-hit", character_variant_id:"b2", name:"Mental Enemy Hit", status:"confirmed", cooldown:"0", chakra_cost:{energy:["Random"]}, effect_type:["Mental","Instant","Ranged"] },
  { id:"b3-hit", character_variant_id:"b3", name:"Enemy Hit", status:"confirmed", cooldown:"0", chakra_cost:{energy:["Random"]}, effect_type:["Physical","Instant","Melee"] }
];
const interpretations = new Map([
  ["a1-hit",{effects:[{type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"}]}],
  ["a2-guard",{effects:[{type:"damage_reduction",target:"self",amount:10,duration:"2 turns",evidence:"10 reduction for 2 turns",review_status:"manually_reviewed"}]}],
  ["a3-control",{effects:[
    {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"},
    {type:"stun",target:"enemy",scope:["non_mental"],duration:"1 turn",evidence:"stun 1 turn",review_status:"manually_reviewed"}
  ]}],
  ...["b1","b2","b3"].map((id) => [id+"-hit",{effects:[{type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}]}])
]);
const data = {characters,abilities,interpretations};
const teams = {teamA:["a1","a2","a3"],teamB:["b1","b2","b3"]};
const state = engine.createMatch({...teams,data,maxHealth:100,maxRounds:10,seed:42});
assert.equal(engine.totalChakra(state.teams[0]),1,"Primeiro jogador recebe um chakra no primeiro turno.");
assert.equal(engine.totalChakra(state.teams[1]),0,"A equipe adversária ainda não iniciou o turno.");
const first = engine.commitTurn(state,0,[
  {characterId:"a1",abilityId:"a1-hit",targetId:"b1"},
  {characterId:"a1",abilityId:"a1-hit",targetId:"b2"}
]);
assert.equal(first.filter((item)=>item.ok).length,1,"Um ninja só pode usar uma habilidade por turno.");
assert.equal(state.teams[1].members[0].hp,80,"Dano direto deve reduzir a vida do alvo.");
assert.equal(engine.totalChakra(state.teams[1]),3,"A segunda equipe recebe um chakra por ninja vivo.");
assert.equal(engine.availableSkills(state,1,state.teams[1].members[0]).length,1,"Habilidade inimiga fica disponível sem status impeditivo.");

const stopAfterWinState = engine.createMatch({...teams,data,maxHealth:100,maxRounds:10,seed:8});
stopAfterWinState.teams[1].members[0].hp = 10;
stopAfterWinState.teams[1].members[1].alive = false;
stopAfterWinState.teams[1].members[1].hp = 0;
stopAfterWinState.teams[1].members[2].alive = false;
stopAfterWinState.teams[1].members[2].hp = 0;
stopAfterWinState.teams[0].chakra.Tai = 2;
const stopAfterWinResults = engine.commitTurn(stopAfterWinState,0,[
  {characterId:"a1",abilityId:"a1-hit",targetId:"b1"},
  {characterId:"a2",abilityId:"a2-guard",targetId:"a2"}
]);
assert.equal(stopAfterWinState.finished,true,"Eliminar o último adversário deve encerrar imediatamente a partida.");
assert.equal(stopAfterWinResults.length,1,"Ações posteriores à condição de vitória não podem ser resolvidas.");
assert.equal(stopAfterWinState.teams[0].skillsUsed,1,"Ações após o fim não podem consumir uso de habilidade.");
assert.equal(stopAfterWinState.teams[0].members[1].damageReduction,0,"Efeitos de ações posteriores à vitória não podem ser aplicados.");

const controlState = engine.createMatch({...teams,data,maxHealth:100,maxRounds:10,seed:9});
engine.commitTurn(controlState,0,[{characterId:"a3",abilityId:"a3-control",targetId:"b1"}]);
assert.equal(controlState.teams[1].members[0].hp,80,"O golpe de controle aplica seu dano.");
assert.equal(engine.availableSkills(controlState,1,controlState.teams[1].members[0]).length,0,"Stun não-Mental bloqueia habilidade Physical do alvo.");
assert.equal(engine.availableSkills(controlState,1,controlState.teams[1].members[1]).length,1,"Stun não-Mental preserva habilidade Mental do alvo.");

const killAbility = { id:"b1-nuke", character_variant_id:"b1", name:"Knockout", status:"confirmed", cooldown:"0", chakra_cost:{energy:["Random"]}, effect_type:["Physical","Instant","Melee"] };
const killInterpretations = new Map(interpretations);
killInterpretations.set("b1-nuke",{effects:[{type:"damage",target:"enemy",amount:100,evidence:"100 damage",review_status:"manually_reviewed"}]});
const killAbilities = abilities.filter((item)=>item.id!=="b1-hit").concat(killAbility);
const killData = {characters,abilities:killAbilities,interpretations:killInterpretations};
const chakraTiming = engine.createMatch({...teams,data:killData,maxHealth:100,maxRounds:10,seed:19});
engine.commitTurn(chakraTiming,0,[]);
engine.commitTurn(chakraTiming,1,[{characterId:"b1",abilityId:"b1-nuke",targetId:"a1"}]);
assert.equal(chakraTiming.teams[0].members.filter((unit)=>unit.alive).length,2,"O adversário pode eliminar um ninja antes do próximo turno próprio.");
assert.equal(engine.totalChakra(chakraTiming.teams[0]),4,
  "O chakra do turno deve usar a quantidade de ninjas vivos ao fim do próprio turno anterior, não após a ação adversária.");

const cooldownState = engine.createMatch({...teams,data,maxHealth:100,maxRounds:10,seed:11});
engine.commitTurn(cooldownState,0,[{characterId:"a3",abilityId:"a3-control",targetId:"b1"}]);
engine.commitTurn(cooldownState,1,[]);
assert.equal(engine.availableSkills(cooldownState,0,cooldownState.teams[0].members[2]).some((item)=>item.ability.id==="a3-control"),false,
  "Cooldown 1 mantém a habilidade indisponível no próximo turno próprio.");
engine.commitTurn(cooldownState,0,[]);
engine.commitTurn(cooldownState,1,[]);
assert.equal(engine.availableSkills(cooldownState,0,cooldownState.teams[0].members[2]).some((item)=>item.ability.id==="a3-control"),true,
  "A habilidade volta a ficar disponível após cumprir o cooldown.");

// Redução de cooldown usa o turno da equipe, não uma propriedade inexistente no ninja.
const longCooldownAbility={id:"a2-long-cooldown",character_variant_id:"a2",name:"Long Cooldown",status:"confirmed",
  cooldown:"3",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const cooldownReducer={id:"a1-cooldown-reducer",character_variant_id:"a1",name:"Cooldown Support",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
assert.equal(engine.abilitySupport(cooldownReducer,{review_status:"manually_reviewed",effects:[
  {type:"cooldown_reduction",target:"ally_abilities",amount:1,duration:"3 turns",
    evidence:"reduce cooldowns by 1 for 3 turns",review_status:"manually_reviewed"}
]}).supported,false,
  "Redução de cooldown contínua por 3 turnos não pode ser simulada como se fosse uma aplicação pontual.");
for (const invalid of [
  {type:"cooldown_reduction",target:"ally",amount:0,evidence:"reduce cooldown by 0",review_status:"manually_reviewed"},
  {type:"cooldown_reduction",target:"ally",amount:-1,evidence:"reduce cooldown by -1",review_status:"manually_reviewed"},
  {type:"cooldown_reduction",target:"enemy",amount:1,evidence:"reduce enemy cooldown",review_status:"manually_reviewed"},
  {type:"cooldown_reduction",target:"self",amount:1,evidence:"reduce own cooldown",review_status:"manually_reviewed"},
  {type:"cooldown_suppression",target:"enemy",duration:"0 turn",evidence:"freeze cooldown",review_status:"manually_reviewed"},
  {type:"cooldown_suppression",target:"self",duration:"1 turn",evidence:"freeze cooldown",review_status:"manually_reviewed"},
  {type:"cooldown_suppression",target:"enemy",duration:"permanent",evidence:"freeze cooldown",review_status:"manually_reviewed"}
]) {
  assert.equal(engine.abilitySupport(cooldownReducer,{review_status:"manually_reviewed",effects:[invalid]}).supported,false,
    "Operação de cooldown com valor, alvo ou duração inválidos deve ficar fora do simulador.");
}
assert.equal(engine.abilitySupport(cooldownReducer,{review_status:"manually_reviewed",effects:[
  {type:"cooldown_suppression",target:"all_enemies",duration:"1 turn",evidence:"freeze enemy cooldowns",review_status:"manually_reviewed"}
]}).supported,true,
  "Paralisação explícita de cooldown de todos os inimigos por duração finita deve ser elegível.");
for (const unsupportedCooldown of [
  {type:"cooldown_increase",target:"all_enemies",amount:1,duration:"1 turn",evidence:"increase all enemy cooldowns",review_status:"manually_reviewed"},
  {type:"cooldown_increase",target:"enemy skills",amount:2,duration:"1 turn",evidence:"increase the target's skill cooldowns",review_status:"manually_reviewed"},
  {type:"cooldown_increase",target:"self_abilities",amount:1,trigger:"each new skill used",evidence:"increase base cooldowns",review_status:"manually_reviewed"},
  {type:"cooldown_increase",target:"active_cooldowns",amount:1,duration:"1 turn",evidence:"increase active cooldowns",review_status:"manually_reviewed"},
  {type:"cooldown_increase",target:"countered_ability",amount:3,trigger:"successful counter",evidence:"increase the countered ability cooldown",review_status:"manually_reviewed"},
  {type:"cooldown_reset",target:"self_ability",affected_ability:"Spreading Amaterasu",evidence:"reset named ability cooldown",review_status:"manually_reviewed"},
  {type:"cooldown_reset",target:"self_abilities",affected_ability:"all",evidence:"reset all cooldowns",review_status:"manually_reviewed"},
  {type:"cooldown_reset",target:"self_ability",trigger:"target dies",evidence:"reset cooldown after target death",review_status:"manually_reviewed"},
  {type:"cooldown_reset",target:"self",evidence:"reset after a three-turn sequence",review_status:"manually_reviewed"}
]) {
  assert.equal(engine.abilitySupport(cooldownReducer,{review_status:"manually_reviewed",effects:[unsupportedCooldown]}).supported,false,
    "Aumento e reset de cooldown ainda não modelados não podem ser aceitos como redução ou paralisação.");
}
assert.equal(engine.abilitySupport(cooldownReducer,{review_status:"manually_reviewed",effects:[
  {type:"cooldown_reset",target:"self_ability",affected_ability:"Spreading Amaterasu",
    trigger:"target dies",evidence:"reset named ability cooldown after target death",review_status:"manually_reviewed"}
]}).supported,true,
  "Reset de cooldown de habilidade nomeada após morte do alvo deve ser aceito.");
const cooldownReductionInterpretations=new Map(interpretations);
cooldownReductionInterpretations.set(longCooldownAbility.id,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"enemy",amount:5,evidence:"5 damage",review_status:"manually_reviewed"}
]});
cooldownReductionInterpretations.set(cooldownReducer.id,{review_status:"manually_reviewed",effects:[
  {type:"cooldown_reduction",target:"ally",amount:1,evidence:"reduce an ally's cooldown by 1",review_status:"manually_reviewed"}
]});
const cooldownReductionData={characters,abilities:[...abilities,longCooldownAbility,cooldownReducer],
  interpretations:cooldownReductionInterpretations};
const cooldownReductionState=engine.createMatch({...teams,data:cooldownReductionData,maxHealth:100,maxRounds:10,seed:12});
engine.commitTurn(cooldownReductionState,0,[{characterId:"a2",abilityId:longCooldownAbility.id,targetId:"b1"}]);
engine.commitTurn(cooldownReductionState,1,[]);
assert.equal(cooldownReductionState.teams[0].members[1].cooldownReady[longCooldownAbility.id],5,
  "A habilidade com cooldown 3 deve ficar pronta no terceiro turno próprio após o uso.");
engine.commitTurn(cooldownReductionState,0,[{characterId:"a1",abilityId:cooldownReducer.id,targetId:"a2"}]);
assert.equal(cooldownReductionState.teams[0].members[1].cooldownReady[longCooldownAbility.id],4,
  "Reduzir cooldown em 1 deve diminuir exatamente um turno, sem zerar a recarga.");
assert.equal(engine.availableSkills(cooldownReductionState,0,cooldownReductionState.teams[0].members[1])
  .some((item)=>item.ability.id===longCooldownAbility.id),false,
  "A habilidade ainda deve permanecer indisponível enquanto o cooldown reduzido não terminar.");

const damageTypes = [
  ["damage",95,0],
  ["piercing_damage",90,0],
  ["affliction_damage",80,10]
];
for (const [type,expectedHp,expectedShield] of damageTypes) {
  const id = "a1-"+type;
  const testAbility = {id,character_variant_id:"a1",name:type,status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
  const localData = {...data,abilities:[testAbility]};
  const localInterpretations = new Map([[id,{effects:[{type,target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"}]}]]);
  const localState = engine.createMatch({teamA:["a1","a2","a3"],teamB:["b1","b2","b3"],data:{...localData,interpretations:localInterpretations},maxHealth:100,seed:3});
  localState.teams[1].members[0].shield = 10;
  localState.teams[1].members[0].shieldUntil = 5;
  localState.teams[1].members[0].damageReduction = 5;
  localState.teams[1].members[0].damageReductionUntil = 5;
  engine.commitTurn(localState,0,[{characterId:"a1",abilityId:id,targetId:"b1"}]);
  assert.equal(localState.teams[1].members[0].hp,expectedHp,type+" must respect the documented defense interaction.");
  assert.equal(localState.teams[1].members[0].shield,expectedShield,type+" must respect destructible defense interaction.");
}


const reactiveAbilities = abilities.concat([
  {id:"a1-counter",character_variant_id:"a1",name:"Protective Counter",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"a1-trap",character_variant_id:"a1",name:"Reactive Trap",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]}
]);
const reactiveInterpretations = new Map(interpretations);
reactiveInterpretations.set("a1-counter",{effects:[{type:"counter",target:"ally",scope:["offensive"],duration:"1 turno",trigger:"primeira habilidade ofensiva usada no aliado",evidence:"counter first offensive skill",review_status:"manually_reviewed"}]});
reactiveInterpretations.set("a1-trap",{effects:[{type:"reactive_damage",target:"enemy",amount:10,duration:"1 turno",trigger:"inimigo usar nova habilidade ofensiva",evidence:"10 reactive damage",review_status:"manually_reviewed"}]});
const reactiveData={characters,abilities:reactiveAbilities,interpretations:reactiveInterpretations};
assert.equal(engine.abilitySupport(reactiveAbilities.find((item)=>item.id==="a1-counter"),reactiveInterpretations.get("a1-counter")).supported,true,
  "Counter reativo com alvo, escopo, duração e gatilho explícitos deve ser elegível.");
const ambiguousCounter={id:"a1-ambiguous-counter",character_variant_id:"a1",name:"Ambiguous Counter",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const ambiguousCounterInterpretation={effects:[{type:"counter",target:"ally",duration:"1 turno",trigger:"uma habilidade usada no aliado",evidence:"counter",review_status:"manually_reviewed"}]};
assert.equal(engine.abilitySupport(ambiguousCounter,ambiguousCounterInterpretation).supported,false,
  "Counter sem classe/gatilho operacional explícito deve permanecer fora do simulador.");
assert.equal(engine.abilitySupport(reactiveAbilities.find((item)=>item.id==="a1-trap"),reactiveInterpretations.get("a1-trap")).supported,true,
  "Dano reativo com alvo, duração, valor e gatilho explícitos deve ser elegível.");
const counterState=engine.createMatch({...teams,data:reactiveData,maxHealth:100,maxRounds:5,seed:77});
engine.commitTurn(counterState,0,[{characterId:"a1",abilityId:"a1-counter",targetId:"a2"}]);
engine.commitTurn(counterState,1,[{characterId:"b1",abilityId:"b1-hit",targetId:"a2"}]);
assert.equal(counterState.teams[0].members[1].hp,100,"Counter deve anular a habilidade ofensiva usada contra o aliado protegido.");
assert.ok(counterState.log.some((entry)=>entry.type==="reactive" && /counterada/.test(entry.text)),"O log deve registrar o acionamento do counter.");

// Uma habilidade de área sem targetId ainda atinge aliados protegidos e deve acionar seu counter.
const areaAttack={id:"b1-area-hit",character_variant_id:"b1",name:"Area Strike",status:"confirmed",cooldown:"0",
  chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const areaInterpretations=new Map(reactiveInterpretations);
areaInterpretations.set(areaAttack.id,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"all_enemies",amount:15,evidence:"15 damage to all enemies",review_status:"manually_reviewed"}
]});
const areaData={characters,abilities:reactiveAbilities.concat(areaAttack),interpretations:areaInterpretations};
assert.equal(engine.abilitySupport(areaAttack,areaInterpretations.get(areaAttack.id)).supported,true,
  "Ataque de área com dano explícito deve ser elegível.");
const areaCounterState=engine.createMatch({...teams,data:areaData,maxHealth:100,maxRounds:5,seed:771});
engine.commitTurn(areaCounterState,0,[{characterId:"a1",abilityId:"a1-counter",targetId:"a2"}]);
engine.commitTurn(areaCounterState,1,[{characterId:"b1",abilityId:areaAttack.id}]);
assert.deepEqual(Array.from(areaCounterState.teams[0].members.map((unit)=>unit.hp)),[100,100,100],
  "Counter instalado em um aliado atingido por ataque de área deve anular a habilidade antes que qualquer aliado receba dano.");
assert.ok(areaCounterState.log.some((entry)=>entry.type==="reactive" && /counterada/.test(entry.text)),
  "O counter disparado por ataque de área deve aparecer no log.");

const allOtherAttack={...areaAttack,id:"b1-all-other-hit",name:"Selective Area Strike"};
const allOtherInterpretations=new Map(areaInterpretations);
allOtherInterpretations.set(allOtherAttack.id,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"all_other_enemies",amount:15,evidence:"15 damage to all other enemies",review_status:"manually_reviewed"}
]});
const allOtherData={characters,abilities:reactiveAbilities.concat(allOtherAttack),interpretations:allOtherInterpretations};
const allOtherCounterState=engine.createMatch({...teams,data:allOtherData,maxHealth:100,maxRounds:5,seed:772});
engine.commitTurn(allOtherCounterState,0,[{characterId:"a1",abilityId:"a1-counter",targetId:"a2"}]);
// a1 is spared; a2 remains in the affected group and its counter must stop the attack.
engine.commitTurn(allOtherCounterState,1,[{characterId:"b1",abilityId:allOtherAttack.id,targetId:"a1"}]);
assert.deepEqual(Array.from(allOtherCounterState.teams[0].members.map((unit)=>unit.hp)),[100,100,100],
  "Counter em aliado atingido por all_other_enemies deve disparar; targetId identifica quem será poupado, não o alvo atingido.");

const oneShotCounter={id:"a1-one-shot-counter",character_variant_id:"a1",name:"Crystal Clone",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const oneShotInterpretation={effects:[
  {type:"reactive_counter",target:"attacking_enemy",scope:["offensive"],duration:"1 turno",trigger:"primeira habilidade ofensiva contra Guren",evidence:"counter first offensive skill",review_status:"manually_reviewed"},
  {type:"effect_termination",target:"self_ability",trigger:"counter bem-sucedido",evidence:"termina quando ativada",review_status:"manually_reviewed"}
]};
const oneShotAbilities=reactiveAbilities.concat(oneShotCounter);
const oneShotInterpretations=new Map(reactiveInterpretations);
oneShotInterpretations.set(oneShotCounter.id,oneShotInterpretation);
const oneShotData={characters,abilities:oneShotAbilities,interpretations:oneShotInterpretations};
assert.equal(engine.abilitySupport(oneShotCounter,oneShotInterpretation).supported,true,
  "Counter reativo com encerramento após sucesso deve ser elegível.");
const oneShotState=engine.createMatch({...teams,data:oneShotData,maxHealth:100,maxRounds:6,seed:781});
engine.commitTurn(oneShotState,0,[{characterId:"a1",abilityId:oneShotCounter.id,targetId:"b1"}]);
assert.equal(oneShotState.teams[1].members[0].reactiveEffects.length,1,
  "Crystal Clone deve manter um counter armado no atacante marcado antes do gatilho.");
engine.commitTurn(oneShotState,1,[{characterId:"b1",abilityId:"b1-hit",targetId:"a1"}]);
assert.equal(oneShotState.teams[0].members[0].hp,100,
  "O primeiro ataque deve ser counterado.");
assert.equal(oneShotState.teams[1].members[0].reactiveEffects.length,0,
  "O efeito reativo deve terminar depois do counter bem-sucedido.");
engine.commitTurn(oneShotState,0,[]);
engine.commitTurn(oneShotState,1,[{characterId:"b1",abilityId:"b1-hit",targetId:"a1"}]);
assert.equal(oneShotState.teams[0].members[0].hp,85,
  "O segundo ataque não deve ser counterado pelo efeito já encerrado.");

// Izanami: o counter permanente aumenta o cooldown atual da habilidade interceptada em 3.
const izanamiFixture={id:"a1-izanami-fixture",character_variant_id:"a1",name:"Izanami Fixture",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const izanamiTargetSkill={id:"b1-izanami-target-skill",character_variant_id:"b1",name:"Target Skill",status:"confirmed",
  cooldown:"2",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const izanamiInterpretation={review_status:"manually_reviewed",effects:[
  {type:"use_limit",target:"self_ability",max_uses:1,evidence:"só pode ser usada uma vez",review_status:"manually_reviewed"},
  {type:"enemy_mark",target:"enemy",evidence:"marca permanentemente um inimigo",review_status:"manually_reviewed"},
  {type:"reactive_counter",target:"enemy",trigger:"alvo usar nova habilidade",
    evidence:"a próxima habilidade do alvo será counterada",review_status:"manually_reviewed"},
  {type:"effect_termination",target:"self_ability",trigger:"nova habilidade do alvo counterada",
    evidence:"Izanami termina após counterar a nova habilidade do alvo",review_status:"manually_reviewed"},
  {type:"cooldown_increase",target:"countered_ability",amount:3,trigger:"counter bem-sucedido",
    evidence:"o cooldown atual da habilidade counterada aumenta em 3",review_status:"manually_reviewed"},
  {type:"invisibility",target:"self_ability",evidence:"Izanami fica invisível até ser ativada",review_status:"manually_reviewed"}
]};
const izanamiInterpretations=new Map(interpretations);
izanamiInterpretations.set(izanamiFixture.id,izanamiInterpretation);
izanamiInterpretations.set(izanamiTargetSkill.id,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}
]});
const izanamiData={characters,abilities:[...abilities,izanamiFixture,izanamiTargetSkill],interpretations:izanamiInterpretations};
assert.equal(engine.abilitySupport(izanamiFixture,izanamiInterpretation).supported,true,
  "Izanami com marca permanente, counter e aumento explícito do cooldown counterado deve ser elegível.");
const izanamiState=engine.createMatch({...teams,data:izanamiData,maxHealth:100,maxRounds:8,seed:932});
izanamiState.teams[0].chakra.Tai=10;
izanamiState.teams[1].chakra.Tai=10;
engine.commitTurn(izanamiState,0,[{characterId:"a1",abilityId:izanamiFixture.id,targetId:"b1"}]);
assert.equal(izanamiState.teams[1].members[0].reactiveEffects.length,1,
  "Izanami deve armar um counter no inimigo marcado.");
engine.commitTurn(izanamiState,1,[{characterId:"b1",abilityId:izanamiTargetSkill.id,targetId:"a1"}]);
const izanamiExpectedReadyAt=izanamiState.teams[1].ownTurn+Number(izanamiTargetSkill.cooldown)+1+3;
assert.equal(izanamiState.teams[1].members[0].cooldownReady[izanamiTargetSkill.id],izanamiExpectedReadyAt,
  "Após o counter, o cooldown atual da habilidade usada deve receber exatamente +3.");
assert.equal(izanamiState.teams[1].members[0].reactiveEffects.length,0,
  "Izanami deve terminar após o counter bem-sucedido.");
engine.commitTurn(izanamiState,0,[]);
engine.commitTurn(izanamiState,1,[]);
assert.equal(engine.availableSkills(izanamiState,1,izanamiState.teams[1].members[0])
  .some((item)=>item.ability.id===izanamiTargetSkill.id),false,
  "A habilidade counterada deve continuar indisponível em turno posterior pelo cooldown aumentado.");
const izanamiSecondUse=engine.commitTurn(izanamiState,0,[{characterId:"a1",abilityId:izanamiFixture.id,targetId:"b1"}]);
assert.equal(izanamiSecondUse[0].ok,false,
  "Izanami não pode ser reutilizada após consumir seu único uso.");
assert.match(izanamiSecondUse[0].reason,/limite de usos/i,
  "O bloqueio deve informar que o limite de uso foi atingido.");
assert.equal(engine.availableSkills(izanamiState,0,izanamiState.teams[0].members[0])
  .some((item)=>item.ability.id===izanamiFixture.id),false,
  "Izanami deve desaparecer das habilidades disponíveis após consumir seu único uso.");

// Encerramento por morte é uma mecânica de ciclo de vida, não um encerramento genérico.
const deathTerminationAbility = {
  id:"audit-test--death-termination",character_variant_id:"a1",name:"Death Termination",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]
};
const deathTerminationInterpretations = [
  {ability_id:deathTerminationAbility.id,review_status:"manually_reviewed",effects:[
    {type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"termina quando o usuário morrer",review_status:"manually_reviewed"}
  ]},
  {ability_id:deathTerminationAbility.id,review_status:"manually_reviewed",effects:[
    {type:"effect_termination",target:"enemy",trigger:"morte do usuário",evidence:"efeito vinculado termina quando o usuário morrer",review_status:"manually_reviewed"}
  ]},
  {ability_id:deathTerminationAbility.id,review_status:"manually_reviewed",effects:[
    {type:"death_persistence",target:"self_ability",trigger:"morte do usuário",scope:"o efeito continua após a morte",evidence:"continua mesmo que o usuário morra",review_status:"manually_reviewed"}
  ]}
];
for (const interpretation of deathTerminationInterpretations) {
  assert.equal(engine.abilitySupport(deathTerminationAbility,interpretation).supported,false,
    "Encerramento ou persistência por morte exige rastreamento de fonte e vínculo; não pode ser aceito como efeito comum.");
}

const officialAbilities = JSON.parse(fs.readFileSync(new URL("../data/habilidades.json", import.meta.url), "utf8")).records;
const officialInterpretations = JSON.parse(fs.readFileSync(new URL("../data/interpretacoes-habilidades.json", import.meta.url), "utf8")).records;
const lifecycleInterpretations = officialInterpretations.filter((record) =>
  (record.effects || []).some((effect) =>
    ["effect_termination", "death_persistence"].includes(effect.type) &&
    /morte|morrer|morto|dies|death/i.test(String(effect.trigger || "") + " " + String(effect.evidence || ""))));
for (const record of lifecycleInterpretations) {
  const ability = officialAbilities.find((item) => item.id === record.ability_id);
  assert.ok(ability, "Toda interpretação de ciclo de vida deve apontar para uma habilidade existente: " + record.ability_id);
  const isolatedAbility = {...ability,effect_type:["Physical","Instant"]};
  const deathEffects = (record.effects || []).filter((effect) =>
    ["effect_termination", "death_persistence"].includes(effect.type) &&
    /morte|morrer|morto|dies|death/i.test(String(effect.trigger || "") + " " + String(effect.evidence || "")));
  for (const effect of deathEffects) {
    if (effect.type === "death_persistence") {
      assert.equal(engine.abilitySupport(isolatedAbility, {...record,effects:[effect]}).supported,false,
        "Persistência após morte não pode ser confundida com encerramento: " + record.ability_id);
    } else {
      const terminationTarget=String(effect.target || "").toLowerCase();
      const companionEffect = ["self","self_ability"].includes(terminationTarget)
        ? {type:"damage_reduction",target:"self",amount:1,duration:"1 turn",review_status:"manually_reviewed"}
        : terminationTarget==="self_and_allies"
          ? {type:"damage_reduction",target:"ally",amount:1,duration:"1 turn",review_status:"manually_reviewed"}
          : {type:"stun",target:"enemy",scope:["physical"],duration:"1 turn",review_status:"manually_reviewed"};
      const linkedInterpretation={...record,effects:[companionEffect,effect]};
      assert.equal(engine.abilitySupport(isolatedAbility, linkedInterpretation).supported,true,
        "Regra de encerramento deve ser reconhecida quando a mesma habilidade cria um estado rastreável: " + record.ability_id + " " + JSON.stringify(engine.abilitySupport(isolatedAbility, linkedInterpretation)));
    }
  }
  if (record.ability_id === "kankuro-s--sanshouo-shield-3") {
    assert.equal(engine.abilitySupport(ability, record).supported, true,
      "Sanshouo Shield pode ser suportada porque redução de dano, imunidade affliction, substituição e encerramento por morte têm execução coberta.");
  } else {
    assert.equal(engine.abilitySupport(ability, record).supported, false,
      "Habilidades com outras mecânicas ainda não reproduzidas não podem ser promovidas só porque a terminação foi implementada: " + record.ability_id);
  }
}
assert.ok(lifecycleInterpretations.length >= 8,
  "A auditoria precisa continuar encontrando os casos reais de encerramento/persistência por morte.");

const crystalClone = officialAbilities.find((item)=>item.id==="guren-s--crystal-clone-3");
const crystalCloneRecord = officialInterpretations.find((item)=>item.ability_id===crystalClone.id);
const gurenId = crystalClone.character_variant_id;
assert.equal(engine.abilitySupport(crystalClone,crystalCloneRecord).supported,true,
  "Crystal Clone oficial deve ser elegível com counter, dano reativo e encerramento explícitos: " +
  JSON.stringify(engine.abilitySupport(crystalClone,crystalCloneRecord)));
const crystalCloneData={characters:[...characters,{id:gurenId,base_name:"Guren",variant_name:"Guren",status:"confirmed"}],
  abilities:[crystalClone,{...abilities.find((item)=>item.id==="b1-hit"),character_variant_id:"b1"}],
  interpretations:new Map([[crystalClone.id,crystalCloneRecord],["b1-hit",interpretations.get("b1-hit")]])};
const crystalCloneState=engine.createMatch({teamA:[gurenId,"a2","a3"],teamB:["b1","b2","b3"],data:crystalCloneData,maxHealth:100,maxRounds:6,seed:782});
crystalCloneState.teams[0].chakra.Blood = 1;
engine.commitTurn(crystalCloneState,0,[{characterId:gurenId,abilityId:crystalClone.id,targetId:"b1"}]);
engine.commitTurn(crystalCloneState,1,[{characterId:"b1",abilityId:"b1-hit",targetId:gurenId}]);
assert.equal(crystalCloneState.teams[1].members[0].hp,80,
  "Crystal Clone deve causar 20 de dano perfurante ao atacante counterado.");
assert.equal(crystalCloneState.teams[0].members[0].reactiveEffects.length,0,
  "Crystal Clone deve terminar após o counter bem-sucedido.");
assert.ok(crystalCloneState.log.some((entry)=>entry.type==="reactive" && /dano reativo/.test(entry.text)),
  "O log deve registrar o dano reativo aplicado após o counter.");

const replaceSource={id:"a1-replace-source",character_variant_id:"a1",name:"Base Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const replaceAlternate={id:"a1-replace-alt",character_variant_id:"a1",name:"Enhanced Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const replaceInterpretations=new Map([
  [replaceSource.id,{effects:[
    {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"},
    {type:"ability_replacement",target:"self_ability",evidence:"Enhanced Strike",duration:"1 turno",review_status:"manually_reviewed"}
  ]}],
  [replaceAlternate.id,{effects:[{type:"damage",target:"enemy",amount:25,evidence:"25 damage",review_status:"manually_reviewed"}]}]
]);
const replaceData={characters,abilities:[replaceSource,replaceAlternate],interpretations:replaceInterpretations};
assert.equal(engine.abilitySupport(replaceSource,replaceInterpretations.get(replaceSource.id)).supported,true,
  "Substituição temporária com nome e duração explícitos deve ser elegível.");
const replaceState=engine.createMatch({...teams,data:replaceData,maxHealth:100,maxRounds:6,seed:783});
engine.commitTurn(replaceState,0,[{characterId:"a1",abilityId:replaceSource.id,targetId:"b1"}]);
engine.commitTurn(replaceState,1,[]);
const replaceUnit=replaceState.teams[0].members[0];
assert.equal(engine.availableSkills(replaceState,0,replaceUnit).some((item)=>item.ability.id===replaceSource.id),false,
  "A habilidade original deve ficar indisponível enquanto a substituição estiver ativa.");
assert.equal(engine.availableSkills(replaceState,0,replaceUnit).some((item)=>item.ability.id===replaceAlternate.id),true,
  "A habilidade substituta deve ficar disponível durante a janela.");
engine.commitTurn(replaceState,0,[{characterId:"a1",abilityId:replaceAlternate.id,targetId:"b1"}]);
assert.equal(replaceState.teams[1].members[0].hp,55,
  "A habilidade substituta deve executar seu próprio efeito, causando 25 de dano.");
engine.commitTurn(replaceState,1,[]);
assert.equal(engine.availableSkills(replaceState,0,replaceUnit).some((item)=>item.ability.id===replaceSource.id),true,
  "A habilidade original deve retornar depois de expirar a substituição.");
assert.equal(engine.availableSkills(replaceState,0,replaceUnit).some((item)=>item.ability.id===replaceAlternate.id),false,
  "A habilidade substituta deve voltar a ficar indisponível após a janela.");

const replacementBoundaryCases=[
  {id:"a1-replace-multiple",name:"Multiple Replacement",effect:{type:"ability_replacement",target:"self_abilities",
    affected_abilities:["Base Strike","Enhanced Strike"],duration:"2 turnos",review_status:"manually_reviewed"}},
  {id:"a1-replace-enemy",name:"Enemy Replacement",effect:{type:"ability_replacement",target:"attacking_enemy",
    affected_ability:"Enhanced Strike",duration:"2 turnos",review_status:"manually_reviewed"}},
  {id:"a1-replace-no-window",name:"Unbounded Replacement",effect:{type:"ability_replacement",target:"self_ability",
    affected_ability:"Enhanced Strike",review_status:"manually_reviewed"}}
];
for(const item of replacementBoundaryCases){
  const ability={...replaceSource,id:item.id,name:item.name};
  const interpretation={effects:[{type:"damage",target:"enemy",amount:1,evidence:"1 damage",review_status:"manually_reviewed"},item.effect]};
  assert.equal(engine.abilitySupport(ability,interpretation).supported,false,
    "Substituições múltiplas, aplicadas ao inimigo ou sem janela temporal explícita devem permanecer bloqueadas até terem runtime próprio: "+item.name);
}

const officialSasoriAbilities=JSON.parse(fs.readFileSync(new URL("../data/habilidades.json",import.meta.url),"utf8")).records;
const officialSasoriRecords=JSON.parse(fs.readFileSync(new URL("../data/interpretacoes-habilidades.json",import.meta.url),"utf8")).records;
const satetsu=officialSasoriAbilities.find((item)=>item.id==="sasori-of-the-red-sand-s--satetsu-kaiho-5");
const satetsuRecord=officialSasoriRecords.find((item)=>item.ability_id===satetsu.id);
const sasoriId=satetsu.character_variant_id;
const suppressionDefense={id:"b1-suppression-defense",character_variant_id:"b1",name:"Defensive Stance",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const suppressionAttack={id:"a2-suppression-attack",character_variant_id:"a2",name:"Follow-up Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const suppressionRecords=new Map([
  [satetsu.id,satetsuRecord],
  [suppressionDefense.id,{effects:[
    {type:"damage_reduction",target:"self",amount:10,duration:"1 turno",evidence:"10 reduction",review_status:"manually_reviewed"},
    {type:"invulnerability",target:"self",duration:"1 turno",evidence:"invulnerable",review_status:"manually_reviewed"}
  ]}],
  [suppressionAttack.id,{effects:[{type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"}]}]
]);
const suppressionData={characters:[...characters,{id:sasoriId,base_name:"Sasori",variant_name:"Sasori (S)",status:"confirmed"}],
  abilities:[satetsu,suppressionDefense,suppressionAttack],interpretations:suppressionRecords};
assert.equal(engine.abilitySupport(satetsu,satetsuRecord).supported,true,
  "Satetsu Kaiho deve ser elegível com supressão explícita de redução de dano e invulnerabilidade.");
const suppressionState=engine.createMatch({teamA:[sasoriId,"a2","a3"],teamB:["b1","b2","b3"],data:suppressionData,maxHealth:100,maxRounds:6,seed:784});
suppressionState.teams[0].chakra.Nin=1;
suppressionState.teams[0].chakra.Tai=1;
engine.commitTurn(suppressionState,0,[{characterId:sasoriId,abilityId:satetsu.id,targetId:"b1"}]);
assert.equal(suppressionState.teams[1].members[0].hp,70,
  "Satetsu Kaiho deve causar 30 de dano perfurante.");
engine.commitTurn(suppressionState,1,[{characterId:"b1",abilityId:suppressionDefense.id,targetId:"b1"}]);
assert.equal(suppressionState.teams[1].members[0].damageReduction,0,
  "O alvo não pode ganhar redução de dano enquanto estiver suprimido.");
assert.equal(suppressionState.teams[1].members[0].invulnerableUntil,0,
  "O alvo não pode ganhar invulnerabilidade enquanto estiver suprimido.");
suppressionState.teams[1].members[0].damageReduction=10;
suppressionState.teams[1].members[0].damageReductionUntil=2;
engine.commitTurn(suppressionState,0,[{characterId:"a2",abilityId:suppressionAttack.id,targetId:"b1"}]);
assert.equal(suppressionState.teams[1].members[0].hp,50,
  "A supressão deve impedir que a redução de dano existente diminua o dano recebido.");

const kankuroAbilities=officialSasoriAbilities.filter((item)=>["kankuro-s--karasu-knives-2","kankuro-s--karasu-finishing-knive-5"].includes(item.id));
const kankuroRecords=officialSasoriRecords.filter((item)=>kankuroAbilities.some((ability)=>ability.id===item.ability_id));
const kankuroId=kankuroAbilities[0].character_variant_id;
const kankuroInterpretations=new Map(kankuroRecords.map((item)=>[item.ability_id,item]));
const karasuKnives=kankuroAbilities.find((item)=>item.id==="kankuro-s--karasu-knives-2");
const karasuFinishing=kankuroAbilities.find((item)=>item.id==="kankuro-s--karasu-finishing-knive-5");
assert.equal(engine.abilitySupport(karasuKnives,kankuroInterpretations.get(karasuKnives.id)).supported,true,
  "Karasu Knives deve ser elegível com dano atrasado e substituição de habilidade explícitos.");
const kankuroData={characters:[...characters,{id:kankuroId,base_name:"Kankuro",variant_name:"Kankuro (S)",status:"confirmed"}],
  abilities:kankuroAbilities,interpretations:kankuroInterpretations};
const kankuroState=engine.createMatch({teamA:[kankuroId,"a2","a3"],teamB:["b1","b2","b3"],data:kankuroData,maxHealth:100,maxRounds:6,seed:785});
kankuroState.teams[0].chakra.Tai=2;
engine.commitTurn(kankuroState,0,[{characterId:kankuroId,abilityId:karasuKnives.id,targetId:"b1"}]);
assert.equal(kankuroState.teams[1].members[0].hp,65,
  "Karasu Knives deve aplicar 25 de dano imediato e 10 affliction no próximo turno do alvo.");
engine.commitTurn(kankuroState,1,[]);
const kankuroUnit=kankuroState.teams[0].members[0];
assert.equal(engine.availableSkills(kankuroState,0,kankuroUnit).some((item)=>item.ability.id===karasuKnives.id),false,
  "Karasu Knives deve ficar substituída durante a janela.");
assert.equal(engine.availableSkills(kankuroState,0,kankuroUnit).some((item)=>item.ability.id===karasuFinishing.id),true,
  "Karasu: Finishing Knive deve ser liberada durante a substituição.");
engine.commitTurn(kankuroState,0,[{characterId:kankuroId,abilityId:karasuFinishing.id,targetId:"b1"}]);
assert.equal(kankuroState.teams[1].members[0].hp,45,
  "Karasu: Finishing Knive deve executar seu dano perfurante de 20.");
engine.commitTurn(kankuroState,1,[]);
assert.equal(engine.availableSkills(kankuroState,0,kankuroUnit).some((item)=>item.ability.id===karasuKnives.id),true,
  "Karasu Knives deve retornar após a expiração da substituição.");
assert.equal(engine.availableSkills(kankuroState,0,kankuroUnit).some((item)=>item.ability.id===karasuFinishing.id),false,
  "Karasu: Finishing Knive deve voltar a ficar indisponível após a janela.");

const gurenAbilities=officialSasoriAbilities.filter((item)=>["guren-s--crystal-dragon-1","guren-s--crystal-barrage-5"].includes(item.id));
const gurenRecords=officialSasoriRecords.filter((item)=>gurenAbilities.some((ability)=>ability.id===item.ability_id));
const crystalDragon=gurenAbilities.find((item)=>item.id==="guren-s--crystal-dragon-1");
const crystalBarrage=gurenAbilities.find((item)=>item.id==="guren-s--crystal-barrage-5");
const gurenReplacementId=crystalDragon.character_variant_id;
const gurenInterpretations=new Map(gurenRecords.map((item)=>[item.ability_id,item]));
assert.equal(engine.abilitySupport(crystalDragon,gurenInterpretations.get(crystalDragon.id)).supported,true,
  "Crystal Dragon deve ser elegível com stun total, bônus nomeado e substituição explícita.");
assert.equal(engine.abilitySupport(crystalBarrage,gurenInterpretations.get(crystalBarrage.id)).supported,true,
  "Crystal Barrage deve ser elegível com substituição após uso.");
const gurenData={characters:[...characters,{id:gurenReplacementId,base_name:"Guren",variant_name:"Guren (S)",status:"confirmed"}],
  abilities:gurenAbilities,interpretations:gurenInterpretations};
const gurenState=engine.createMatch({teamA:[gurenReplacementId,"a2","a3"],teamB:["b1","b2","b3"],data:gurenData,maxHealth:100,maxRounds:7,seed:786});
gurenState.teams[0].chakra.Blood=1;
gurenState.teams[0].chakra.Tai=1;
const crystalDragonResult=engine.commitTurn(gurenState,0,[{characterId:gurenReplacementId,abilityId:crystalDragon.id,targetId:"b1"}]);
assert.equal(gurenState.teams[1].members[0].hp,65,
  "Crystal Dragon deve causar 35 de dano no alvo: " + JSON.stringify({result:crystalDragonResult,chakra:gurenState.teams[0].chakra,skills:gurenState.teams[0].members[0].skills.map((item)=>({id:item.ability.id,supported:item.support.supported,reason:item.support.reason}))}));
engine.commitTurn(gurenState,1,[]);
gurenState.teams[0].chakra.Blood=1;
const gurenUnit=gurenState.teams[0].members[0];
assert.equal(engine.availableSkills(gurenState,0,gurenUnit).some((item)=>item.ability.id===crystalDragon.id),false,
  "Crystal Dragon deve ser substituída por Crystal Barrage.");
assert.equal(engine.availableSkills(gurenState,0,gurenUnit).some((item)=>item.ability.id===crystalBarrage.id),true,
  "Crystal Barrage deve ficar disponível após a substituição: " + JSON.stringify({
    replacements:gurenUnit.skillReplacements, ownTurn:gurenState.teams[0].ownTurn,
    available:engine.availableSkills(gurenState,0,gurenUnit).map((item)=>item.ability.name),
    chakra:gurenState.teams[0].chakra
  }));
engine.commitTurn(gurenState,0,[{characterId:gurenReplacementId,abilityId:crystalBarrage.id,targetId:"b1"}]);
assert.equal(gurenState.teams[1].members[0].hp,30,
  "Crystal Barrage deve causar 25 base e mais 10 ao alvo preparado por Crystal Dragon.");
assert.equal(gurenState.teams[1].members[1].hp,75,
  "O bônus de Crystal Dragon não deve atingir inimigos não preparados.");
engine.commitTurn(gurenState,1,[]);
gurenState.teams[0].chakra.Blood=1;
assert.equal(engine.availableSkills(gurenState,0,gurenUnit).some((item)=>item.ability.id===crystalDragon.id),true,
  "Crystal Dragon deve retornar após Crystal Barrage.");
assert.equal(engine.availableSkills(gurenState,0,gurenUnit).some((item)=>item.ability.id===crystalBarrage.id),false,
  "Crystal Barrage deve ficar indisponível após a troca de volta.");

const venomAbility=officialSasoriAbilities.find((item)=>item.id==="hiruko-sasori-s--poisonous-tail-stab-1");
const venomRecord=officialSasoriRecords.find((item)=>item.ability_id===venomAbility.id);
const hirukoId=venomAbility.character_variant_id;
assert.equal(engine.abilitySupport(venomAbility,venomRecord).supported,true,
  "Poisonous Tail Stab deve ser elegível com stacks, bônus por stack e custo temporário: " +
  JSON.stringify(engine.abilitySupport(venomAbility,venomRecord)));
const venomData={characters:[...characters,{id:hirukoId,base_name:"Hiruko Sasori",variant_name:"Hiruko Sasori (S)",status:"confirmed"}],
  abilities:[venomAbility],interpretations:new Map([[venomAbility.id,venomRecord]])};
const venomState=engine.createMatch({teamA:[hirukoId,"a2","a3"],teamB:["b1","b2","b3"],data:venomData,maxHealth:100,maxRounds:8,seed:787});
venomState.teams[0].chakra.Tai=1;
engine.commitTurn(venomState,0,[{characterId:hirukoId,abilityId:venomAbility.id,targetId:"b1"}]);
assert.equal(venomState.teams[1].members[0].hp,85,
  "O primeiro uso causa somente 15 de dano affliction, sem bônus por stack inexistente.");
assert.equal(venomState.teams[1].members[0].stacks.reduce((sum,item)=>sum+item.count,0),1,
  "O primeiro uso aplica um Venom Stack ao alvo principal.");
assert.equal(venomState.teams[1].members[0].stacks[0].sourceId,hirukoId,
  "Stacks aplicados precisam preservar o ID da unidade que os originou.");
assert.equal(venomState.teams[1].members[1].stacks.length,0,
  "O primeiro uso não espalha Venom Stack quando o alvo não tinha stacks antes.");
engine.commitTurn(venomState,1,[]);
venomState.teams[0].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
const venomUnit=venomState.teams[0].members[0];
assert.equal(engine.availableSkills(venomState,0,venomUnit).some((item)=>item.ability.id===venomAbility.id),false,
  "O custo temporário deve exigir um chakra aleatório adicional no turno seguinte.");
venomState.teams[0].chakra.Gen=1;
assert.equal(engine.availableSkills(venomState,0,venomUnit).some((item)=>item.ability.id===venomAbility.id),true,
  "A habilidade volta a ficar disponível quando há chakra para o custo adicional.");
engine.commitTurn(venomState,0,[{characterId:hirukoId,abilityId:venomAbility.id,targetId:"b1"}]);
assert.equal(venomState.teams[1].members[0].hp,65,
  "Com um stack prévio, o segundo uso causa 15 base + 5 de dano affliction adicional.");
assert.equal(venomState.teams[1].members[0].stacks.reduce((sum,item)=>sum+item.count,0),2,
  "O segundo uso acumula um segundo Venom Stack no alvo principal.");
assert.equal(venomState.teams[1].members[1].stacks.reduce((sum,item)=>sum+item.count,0),1,
  "Com stack prévio, um Venom Stack é aplicado aos outros inimigos.");
engine.commitTurn(venomState,1,[]);
venomState.teams[0].chakra={Tai:1,Blood:0,Nin:0,Gen:1};
assert.equal(engine.availableSkills(venomState,0,venomUnit).some((item)=>item.ability.id===venomAbility.id),true,
  "O custo adicional continua ativo após um novo uso da habilidade.");
engine.commitTurn(venomState,0,[{characterId:hirukoId,abilityId:venomAbility.id,targetId:"b1"}]);
assert.equal(venomState.teams[1].members[0].hp,40,
  "Com dois stacks prévios, o terceiro uso causa 15 base + 10 de bônus affliction.");
assert.equal(venomState.teams[1].members[1].stacks.reduce((sum,item)=>sum+item.count,0),2,
  "O terceiro uso acumula Venom Stack novamente nos outros inimigos.");

const kimimaroAbilities=officialSasoriAbilities.filter((item)=>["edo-tensei-kimimaro-s--bone-rush-1","edo-tensei-kimimaro-s--skeleton-splinters-2"].includes(item.id));
const kimimaroRecords=officialSasoriRecords.filter((item)=>kimimaroAbilities.some((ability)=>ability.id===item.ability_id));
const kimimaroId=kimimaroAbilities[0].character_variant_id;
const kimimaroInterpretations=new Map(kimimaroRecords.map((item)=>[item.ability_id,item]));
const boneRush=kimimaroAbilities.find((item)=>item.id==="edo-tensei-kimimaro-s--bone-rush-1");
const skeletonSplinters=kimimaroAbilities.find((item)=>item.id==="edo-tensei-kimimaro-s--skeleton-splinters-2");
assert.equal(engine.abilitySupport(boneRush,kimimaroInterpretations.get(boneRush.id)).supported,true,
  "Bone Rush deve ser elegível com ganho e bônus por limiar de stacks.");
assert.equal(engine.abilitySupport(skeletonSplinters,kimimaroInterpretations.get(skeletonSplinters.id)).supported,true,
  "Skeleton Splinters deve ser elegível com ganho, dano em área e bônus por limiar.");
const kimimaroData={characters:[...characters,{id:kimimaroId,base_name:"Kimimaro",variant_name:"Kimimaro (S)",status:"confirmed"}],
  abilities:kimimaroAbilities,interpretations:kimimaroInterpretations};
const kimimaroState=engine.createMatch({teamA:[kimimaroId,"a2","a3"],teamB:["b1","b2","b3"],data:kimimaroData,maxHealth:100,maxRounds:10,seed:788});
for(let use=1;use<=3;use+=1){
  kimimaroState.teams[0].chakra.Tai=1;
  engine.commitTurn(kimimaroState,0,[{characterId:kimimaroId,abilityId:boneRush.id,targetId:"b1"}]);
  if(use===1)assert.equal(kimimaroState.teams[1].members[0].hp,75,"Primeiro Bone Rush causa 25, sem bônus.");
  if(use===2)assert.equal(kimimaroState.teams[1].members[0].hp,50,"Segundo Bone Rush ainda não cruza o limiar de 3 stacks.");
  if(use<3)engine.commitTurn(kimimaroState,1,[]);
}
assert.equal(kimimaroState.teams[0].members[0].stacks.find((item)=>item.name==="Bone Spikes").count,3,
  "Três usos de Bone Rush acumulam três Bone Spikes.");
assert.equal(kimimaroState.teams[1].members[0].hp,15,
  "O terceiro Bone Rush causa 25 base + 10 ao atingir três stacks.");
engine.commitTurn(kimimaroState,1,[]);
kimimaroState.teams[0].chakra.Blood=1;
engine.commitTurn(kimimaroState,0,[{characterId:kimimaroId,abilityId:skeletonSplinters.id,targetId:"b1"}]);
assert.equal(kimimaroState.teams[1].members[0].hp,0,
  "Skeleton Splinters deve causar 15 perfurante + 5 de bônus no alvo primário, derrotando-o.");
assert.equal(kimimaroState.teams[1].members[1].hp,80,
  "Skeleton Splinters deve atingir todos os inimigos com 15 + 5 de bônus por três stacks.");
assert.equal(kimimaroState.teams[1].members[2].hp,80,
  "O bônus por Bone Spikes deve ser aplicado a todos os inimigos atingidos.");

const kidoumaruAbilities=officialSasoriAbilities.filter((item)=>["edo-tensei-kidoumaru-s--sticky-gold-kunai-2","edo-tensei-kidoumaru-s--sticky-golden-arrow-5"].includes(item.id));
const kidoumaruRecords=officialSasoriRecords.filter((item)=>kidoumaruAbilities.some((ability)=>ability.id===item.ability_id));
const kidoumaruId=kidoumaruAbilities[0].character_variant_id;
const kidoumaruInterpretations=new Map(kidoumaruRecords.map((item)=>[item.ability_id,item]));
const stickyKunai=kidoumaruAbilities.find((item)=>item.id==="edo-tensei-kidoumaru-s--sticky-gold-kunai-2");
const stickyArrow=kidoumaruAbilities.find((item)=>item.id==="edo-tensei-kidoumaru-s--sticky-golden-arrow-5");
const webSetup={id:"kidoumaru-web-setup-test",character_variant_id:kidoumaruId,name:"Web Stack Setup",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const webSetupRecord={effects:[{type:"stack_application",target:"all_enemies",amount:2,affected_ability:"Web Stack",evidence:"2 Web Stacks",review_status:"manually_reviewed"}]};
assert.equal(engine.abilitySupport(stickyKunai,kidoumaruInterpretations.get(stickyKunai.id)).supported,true,
  "Sticky Gold Kunai deve ser elegível com dano por Web Stack.");
assert.equal(engine.abilitySupport(stickyArrow,kidoumaruInterpretations.get(stickyArrow.id)).supported,true,
  "Sticky Golden Arrow deve ser elegível com consumo de Web Stack e bônus por stack.");
const kidoumaruData={characters:[...characters,{id:kidoumaruId,base_name:"Kidoumaru",variant_name:"Kidoumaru (S)",status:"confirmed"}],
  abilities:[webSetup,stickyKunai,stickyArrow],
  interpretations:new Map([[webSetup.id,webSetupRecord],...kidoumaruInterpretations])};
const webState=engine.createMatch({teamA:[kidoumaruId,"a2","a3"],teamB:["b1","b2","b3"],data:kidoumaruData,maxHealth:100,maxRounds:8,seed:789});
webState.teams[0].chakra.Tai=1;
engine.commitTurn(webState,0,[{characterId:kidoumaruId,abilityId:webSetup.id,targetId:"b1"}]);
assert.equal(webState.teams[1].members[0].stacks.find((item)=>item.name==="Web Stack").count,2,
  "A aplicação inicial deve conceder dois Web Stacks ao alvo principal.");
assert.equal(webState.teams[1].members[1].stacks.find((item)=>item.name==="Web Stack").count,2,
  "A aplicação em área deve conceder dois Web Stacks aos demais inimigos.");
engine.commitTurn(webState,1,[]);
webState.teams[0].chakra.Tai=1;
engine.commitTurn(webState,0,[{characterId:kidoumaruId,abilityId:stickyKunai.id,targetId:"b1"}]);
assert.equal(webState.teams[1].members[0].hp,70,
  "Sticky Gold Kunai deve causar 20 base + 10 por dois Web Stacks no alvo principal.");
assert.equal(webState.teams[1].members[1].hp,90,
  "O bônus de Sticky Gold Kunai deve atingir os outros inimigos conforme seus próprios stacks.");
engine.commitTurn(webState,1,[]);
webState.teams[0].chakra.Tai=1;
engine.commitTurn(webState,0,[{characterId:kidoumaruId,abilityId:stickyArrow.id,targetId:"b1"}]);
assert.equal(webState.teams[1].members[0].hp,25,
  "Sticky Golden Arrow deve causar 25 base + 20 por dois Web Stacks consumidos.");
assert.equal(webState.teams[1].members[0].stacks.filter((item)=>item.name==="Web Stack").length,0,
  "Sticky Golden Arrow deve consumir todos os Web Stacks do alvo escolhido.");
assert.equal(webState.teams[1].members[1].stacks.find((item)=>item.name==="Web Stack").count,2,
  "Consumir stacks de um inimigo não deve remover os stacks dos outros.");

const spiderWeb=officialSasoriAbilities.find((item)=>item.id==="edo-tensei-kidoumaru-s--the-spider-s-web-1");
const spiderWebRecord=officialSasoriRecords.find((item)=>item.ability_id===spiderWeb.id);
const spiderAlt=stickyArrow;
const spiderKidoumaruId=spiderWeb.character_variant_id;
const spiderData={characters:[...characters,{id:spiderKidoumaruId,base_name:"Kidoumaru",variant_name:"Kidoumaru (S)",status:"confirmed"}],
  abilities:[spiderWeb,spiderAlt,abilities.find((item)=>item.id==="b1-hit")],
  interpretations:new Map([[spiderWeb.id,spiderWebRecord],[spiderAlt.id,kidoumaruInterpretations.get(spiderAlt.id)],["b1-hit",interpretations.get("b1-hit")]])};
assert.equal(engine.abilitySupport(spiderWeb,spiderWebRecord).supported,true,
  "The Spider's Web deve ser elegível com marca permanente, ganho reativo de stack e substituição: " +
  JSON.stringify(engine.abilitySupport(spiderWeb,spiderWebRecord)));
const spiderState=engine.createMatch({teamA:[spiderKidoumaruId,"a2","a3"],teamB:["b1","b2","b3"],data:spiderData,maxHealth:100,maxRounds:7,seed:790});
engine.commitTurn(spiderState,0,[{characterId:spiderKidoumaruId,abilityId:spiderWeb.id}]);
assert.equal(engine.availableSkills(spiderState,0,spiderState.teams[0].members[0]).some((item)=>item.ability.id===spiderAlt.id),false,
  "Sticky Golden Arrow deve ficar oculta antes da ativação de The Spider's Web.");
engine.commitTurn(spiderState,1,[{characterId:"b1",abilityId:"b1-hit",targetId:"a1"}]);
assert.equal(spiderState.teams[1].members[0].stacks.find((item)=>item.name==="Web Stack").count,1,
  "O primeiro ataque ofensivo do inimigo marcado deve conceder um Web Stack.");
assert.equal(spiderState.teams[1].members[1].stacks.length,0,
  "Inimigos marcados que ainda não atacaram não devem receber Web Stack.");
const spiderUnit=spiderState.teams[0].members[0];
assert.equal(engine.availableSkills(spiderState,0,spiderUnit).some((item)=>item.ability.id===spiderWeb.id),false,
  "The Spider's Web deve ser substituída após o uso.");
assert.equal(engine.availableSkills(spiderState,0,spiderUnit).some((item)=>item.ability.id===spiderAlt.id),true,
  "Sticky Golden Arrow deve ficar disponível após a substituição.");
spiderState.teams[0].chakra.Blood=1;
spiderState.teams[0].chakra.Tai=1;
engine.commitTurn(spiderState,0,[{characterId:spiderKidoumaruId,abilityId:spiderAlt.id,targetId:"b1"}]);
assert.equal(spiderState.teams[1].members[0].hp,65,
  "Sticky Golden Arrow deve consumir o Web Stack reativo e causar 25 + 10 de dano.");
assert.equal(spiderState.teams[1].members[0].stacks.length,0,
  "O Web Stack reativo deve ser consumido pelo ataque final.");

const giantSpiderWeb=officialSasoriAbilities.find((item)=>item.name==="Giant Spider Web"&&item.character_variant_id===kidoumaruId);
const giantSpiderWebRecord=officialSasoriRecords.find((item)=>item.ability_id===giantSpiderWeb.id);
const giantData={characters:[...characters,{id:kidoumaruId,base_name:"Kidoumaru",variant_name:"Kidoumaru (S)",status:"confirmed"}],
  abilities:[giantSpiderWeb,stickyArrow,abilities.find((item)=>item.id==="b1-hit")],
  interpretations:new Map([[giantSpiderWeb.id,giantSpiderWebRecord],[stickyArrow.id,kidoumaruInterpretations.get(stickyArrow.id)],["b1-hit",interpretations.get("b1-hit")]])};
assert.equal(engine.abilitySupport(giantSpiderWeb,giantSpiderWebRecord).supported,true,
  "Giant Spider Web deve ser elegível com stack em área, debuff de dano e imunidade a counter.");
const giantState=engine.createMatch({teamA:[kidoumaruId,"a2","a3"],teamB:["b1","b2","b3"],data:giantData,maxHealth:100,maxRounds:6,seed:791});
giantState.teams[0].chakra.Blood=1;
engine.commitTurn(giantState,0,[{characterId:kidoumaruId,abilityId:giantSpiderWeb.id}]);
assert.equal(giantState.teams[1].members[0].stacks.find((item)=>item.name==="Web Stack").count,1,
  "Giant Spider Web concede um Web Stack a cada inimigo.");
assert.equal(giantState.teams[1].members[0].damageDealtReduction,10,
  "Giant Spider Web reduz o dano não-affliction causado por cada inimigo.");
engine.commitTurn(giantState,1,[{characterId:"b1",abilityId:"b1-hit",targetId:"a2"}]);
assert.equal(giantState.teams[0].members[1].hp,95,
  "O inimigo afetado deve causar 10 a menos de dano não-affliction (15 vira 5).");
giantState.teams[0].chakra.Blood=1;
giantState.teams[0].chakra.Tai=1;
engine.commitTurn(giantState,0,[{characterId:kidoumaruId,abilityId:stickyArrow.id,targetId:"b1"}]);
assert.equal(giantState.teams[1].members[0].hp,65,
  "Sticky Golden Arrow consome o stack concedido por Giant Spider Web e causa 25 + 10.");
assert.equal(giantState.teams[1].members[0].stacks.length,0,
  "O Web Stack aplicado por Giant Spider Web deve ser consumido.");

const eightWaves=officialSasoriAbilities.find((item)=>item.id==="hiruko-sasori-s--eight-waves-of-needles-5");
const eightWavesRecord=officialSasoriRecords.find((item)=>item.ability_id===eightWaves.id);
const hirukoNeedlesId=eightWaves.character_variant_id;
const alliedNeedleHit={id:"a2-needle-hit",character_variant_id:"a2",name:"Needle Follow-up",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const needleData={characters:[...characters,{id:hirukoNeedlesId,base_name:"Hiruko Sasori",variant_name:"Hiruko Sasori (S)",status:"confirmed"}],
  abilities:[eightWaves,alliedNeedleHit,abilities.find((item)=>item.id==="a3-control"),abilities.find((item)=>item.id==="b1-hit")],
  interpretations:new Map([[eightWaves.id,eightWavesRecord],
    [alliedNeedleHit.id,{effects:[{type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"}]}],
    ["a3-control",interpretations.get("a3-control")],["b1-hit",interpretations.get("b1-hit")]])};
assert.equal(engine.abilitySupport(eightWaves,eightWavesRecord).supported,true,
  "Eight Waves of Needles deve ser elegível com Needle Marks temporárias e consumo reativo.");
const needleState=engine.createMatch({teamA:[hirukoNeedlesId,"a2","a3"],teamB:["b1","b2","b3"],data:needleData,maxHealth:100,maxRounds:8,seed:792});
needleState.teams[0].chakra.Tai=1;
engine.commitTurn(needleState,0,[{characterId:hirukoNeedlesId,abilityId:eightWaves.id}]);
assert.equal(needleState.teams[1].members[0].stacks.find((item)=>item.name==="Needle Marks").count,2,
  "Eight Waves of Needles aplica duas Needle Marks ao alvo.");
needleState.teams[1].chakra.Tai=1;
engine.commitTurn(needleState,1,[{characterId:"b1",abilityId:"b1-hit",targetId:"a2"}]);
assert.equal(needleState.teams[1].members[0].stacks.find((item)=>item.name==="Needle Marks").count,2,
  "Dano causado pelo inimigo não consome as marcas aplicadas por Hiruko.");
needleState.teams[0].chakra.Tai=1;
engine.commitTurn(needleState,0,[
  {characterId:"a2",abilityId:alliedNeedleHit.id,targetId:"b1"},
  {characterId:"a3",abilityId:"a3-control",targetId:"b1"}
]);
assert.equal(needleState.teams[1].members[0].hp,40,
  "Dois danos aliados no período ativo causam 20 + 10 affliction cada e consomem as duas Needle Marks.");
assert.equal(needleState.teams[1].members[0].stacks.filter((item)=>item.name==="Needle Marks").length,0,
  "As duas reações consomem as duas Needle Marks.");
assert.equal(needleState.teams[1].members[0].stacks.filter((item)=>item.name==="Needle Marks").length,0,
  "A segunda reação consome a última Needle Mark.");

const sandCloneTrap=officialSasoriAbilities.find((item)=>item.id==="hiruko-sasori-s--sand-clone-trap-2");
const sandCloneRecord=officialSasoriRecords.find((item)=>item.ability_id===sandCloneTrap.id);
const hirukoTrapId=sandCloneTrap.character_variant_id;
const b2Hit={id:"b2-hit",character_variant_id:"b2",name:"Second Attacker",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const trapData={characters:[...characters,{id:hirukoTrapId,base_name:"Hiruko Sasori",variant_name:"Hiruko Sasori (S)",status:"confirmed"}],
  abilities:[sandCloneTrap,abilities.find((item)=>item.id==="b1-hit"),b2Hit],
  interpretations:new Map([[sandCloneTrap.id,sandCloneRecord],["b1-hit",interpretations.get("b1-hit")],
    [b2Hit.id,{effects:[{type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}]}]])};
assert.equal(engine.abilitySupport(sandCloneTrap,sandCloneRecord).supported,true,
  "Sand Clone Trap deve ser elegível com counter global, dano e aplicação reativa de Venom Stack.");
const sandCloneState=engine.createMatch({teamA:[hirukoTrapId,"a2","a3"],teamB:["b1","b2","b3"],data:trapData,maxHealth:100,maxRounds:6,seed:793});
sandCloneState.teams[0].chakra.Tai=1;
engine.commitTurn(sandCloneState,0,[{characterId:hirukoTrapId,abilityId:sandCloneTrap.id}]);
sandCloneState.teams[1].chakra.Tai=2;
engine.commitTurn(sandCloneState,1,[
  {characterId:"b1",abilityId:"b1-hit",targetId:"a2"},
  {characterId:"b2",abilityId:b2Hit.id,targetId:"a2"}
]);
assert.equal(sandCloneState.teams[0].members[1].hp,85,
  "A primeira habilidade ofensiva é counterada; apenas o segundo atacante causa 15 de dano.");
assert.equal(sandCloneState.teams[1].members[0].hp,90,
  "O primeiro atacante recebe 10 de dano affliction após o counter.");
assert.equal(sandCloneState.teams[1].members[0].stacks.find((item)=>item.name==="Venom Stack").count,1,
  "O primeiro atacante recebe um Venom Stack após ser counterado.");
assert.equal(sandCloneState.teams[1].members[1].stacks.length,0,
  "O segundo atacante não deve receber Venom Stack porque a armadilha já foi consumida.");

const trapState=engine.createMatch({...teams,data:reactiveData,maxHealth:100,maxRounds:5,seed:78});
engine.commitTurn(trapState,0,[{characterId:"a1",abilityId:"a1-trap",targetId:"b1"}]);
engine.commitTurn(trapState,1,[{characterId:"b1",abilityId:"b1-hit",targetId:"a1"}]);
assert.equal(trapState.teams[1].members[0].hp,90,"Dano reativo deve ser aplicado ao atacante antes da resolução da habilidade.");
assert.ok(trapState.log.some((entry)=>entry.type==="reactive" && /dano reativo/.test(entry.text)),"O log deve registrar o gatilho de dano reativo.");


const reflectionAbility={id:"a1-reflect",character_variant_id:"a1",name:"Reflective Barrier",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const reflectionAttack={id:"b1-reflectable",character_variant_id:"b1",name:"Reflected Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const reflectionAbilities=abilities.filter((item)=>item.id!=="b1-hit").concat([reflectionAbility,reflectionAttack]);
const reflectionInterpretations=new Map(interpretations);
reflectionInterpretations.set("a1-reflect",{effects:[{type:"skill_reflection",target:"ally",scope:["offensive"],duration:"1 turno",trigger:"nova habilidade ofensiva usada no aliado",evidence:"reflect offensive skill",review_status:"manually_reviewed"}]});
reflectionInterpretations.set("b1-reflectable",{effects:[{type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}]});
const reflectionData={characters,abilities:reflectionAbilities,interpretations:reflectionInterpretations};
assert.equal(engine.abilitySupport(reflectionAbility,reflectionInterpretations.get("a1-reflect")).supported,true,
  "Reflexão reativa com classe, destinatário, duração e gatilho explícitos deve ser elegível.");
const reflectionState=engine.createMatch({...teams,data:reflectionData,maxHealth:100,maxRounds:5,seed:79});
engine.commitTurn(reflectionState,0,[{characterId:"a1",abilityId:"a1-reflect",targetId:"a2"}]);
engine.commitTurn(reflectionState,1,[{characterId:"b1",abilityId:"b1-reflectable",targetId:"a2"}]);
assert.equal(reflectionState.teams[0].members[1].hp,100,"A habilidade refletida não deve atingir o aliado protegido.");
assert.equal(reflectionState.teams[1].members[0].hp,85,"A habilidade ofensiva refletida deve atingir o usuário original.");
assert.ok(reflectionState.log.some((entry)=>entry.type==="reactive" && /refletida/.test(entry.text)),
  "O log deve registrar a reflexão.");

const areaReflectionInterpretations=new Map(reflectionInterpretations);
areaReflectionInterpretations.set(areaAttack.id,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"all_enemies",amount:15,evidence:"15 damage to all enemies",review_status:"manually_reviewed"}
]});
const areaReflectionData={characters,abilities:reflectionAbilities.concat(areaAttack),interpretations:areaReflectionInterpretations};
const areaReflectionState=engine.createMatch({...teams,data:areaReflectionData,maxHealth:100,maxRounds:5,seed:793});
engine.commitTurn(areaReflectionState,0,[{characterId:"a1",abilityId:"a1-reflect",targetId:"a2"}]);
engine.commitTurn(areaReflectionState,1,[{characterId:"b1",abilityId:areaAttack.id}]);
assert.deepEqual(Array.from(areaReflectionState.teams[0].members.map((unit)=>unit.hp)),[100,100,100],
  "Reflexão instalada em aliado atingido por ataque de área deve impedir que a área o atinja.");
assert.equal(areaReflectionState.teams[1].members[0].hp,85,
  "A habilidade de área refletida deve atingir o atacante original.");

const immuneAttack={id:"b1-immune",character_variant_id:"b1",name:"Uncounterable Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const immuneInterpretation={effects:[
  {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"},
  {type:"counter_reflect_immunity",target:"self_ability",evidence:"não pode ser counterada",review_status:"manually_reviewed"},
  {type:"counter_reflect_immunity",target:"self_ability",evidence:"não pode ser refletida",review_status:"manually_reviewed"}
]};
const immuneAbilities=reflectionAbilities.concat(immuneAttack);
const immuneInterpretations=new Map(reflectionInterpretations);
immuneInterpretations.set(immuneAttack.id,immuneInterpretation);
const immuneData={characters,abilities:immuneAbilities,interpretations:immuneInterpretations};
assert.equal(engine.abilitySupport(immuneAttack,immuneInterpretation).supported,true,
  "Imunidade explícita a counter/reflection deve ser elegível.");
const immuneCounterState=engine.createMatch({...teams,data:immuneData,maxHealth:100,maxRounds:5,seed:791});
engine.commitTurn(immuneCounterState,0,[{characterId:"a1",abilityId:"a1-counter",targetId:"a2"}]);
engine.commitTurn(immuneCounterState,1,[{characterId:"b1",abilityId:"b1-immune",targetId:"a2"}]);
assert.equal(immuneCounterState.teams[0].members[1].hp,85,
  "Habilidade explicitamente imune a counter deve causar seu dano normalmente.");
const immuneReflectionState=engine.createMatch({...teams,data:immuneData,maxHealth:100,maxRounds:5,seed:792});
engine.commitTurn(immuneReflectionState,0,[{characterId:"a1",abilityId:"a1-reflect",targetId:"a2"}]);
engine.commitTurn(immuneReflectionState,1,[{characterId:"b1",abilityId:"b1-immune",targetId:"a2"}]);
assert.equal(immuneReflectionState.teams[0].members[1].hp,85,
  "Habilidade explicitamente imune a reflexão deve atingir o alvo original.");
assert.equal(immuneReflectionState.teams[1].members[0].hp,100,
  "Imunidade à reflexão impede que o dano seja redirecionado ao usuário.");

const conditionalAbility={id:"a1-conditional",character_variant_id:"a1",name:"Punish Stunned",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const conditionalInterpretation={effects:[
  {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"},
  {type:"conditional_damage_bonus",target:"enemy",amount:10,trigger:"alvo atordoado",evidence:"10 extra damage",review_status:"manually_reviewed"}
]};
assert.equal(engine.abilitySupport(conditionalAbility,conditionalInterpretation).supported,true,
  "Bônus condicional genérico por alvo atordoado deve ser elegível.");
const conditionalData={characters,abilities:[conditionalAbility],interpretations:new Map([[conditionalAbility.id,conditionalInterpretation]])};
const conditionalState=engine.createMatch({...teams,data:conditionalData,maxHealth:100,maxRounds:5,seed:80});
conditionalState.teams[1].members[0].stunned.push({classes:[],until:1});
engine.commitTurn(conditionalState,0,[{characterId:"a1",abilityId:"a1-conditional",targetId:"b1"}]);
assert.equal(conditionalState.teams[1].members[0].hp,70,
  "O bônus condicional só deve ser aplicado quando o alvo está efetivamente atordoado.");

const sasukeMarkAbility={id:"uchiha-sasuke--sharingan-3",character_variant_id:"a1",name:"Sharingan",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const sasukeBonusAbility={id:"uchiha-sasuke--lion-combo-1",character_variant_id:"a1",name:"Lion Combo",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const sasukeMarkInterpretation={effects:[
  {type:"mark",target:"enemy",duration:"4 turnos",evidence:"marks target",review_status:"manually_reviewed"},
  {type:"conditional_damage_bonus",target:"enemy_marked",amount:15,scope:["uchiha-sasuke--lion-combo-1"],duration:"4 turnos",evidence:"marked target receives bonus",review_status:"manually_reviewed"}
]};
const sasukeBonusInterpretation={effects:[{type:"damage",target:"enemy",amount:30,evidence:"30 damage",review_status:"manually_reviewed"}]};
assert.equal(engine.abilitySupport(sasukeMarkAbility,sasukeMarkInterpretation).supported,true,
  "Marca com bônus de habilidade nomeada e duração explícita deve ser elegível.");
const sasukeAbilities=[sasukeMarkAbility,sasukeBonusAbility];
const sasukeData={characters,abilities:sasukeAbilities,interpretations:new Map([[sasukeMarkAbility.id,sasukeMarkInterpretation],[sasukeBonusAbility.id,sasukeBonusInterpretation]])};
const sasukeState=engine.createMatch({...teams,data:sasukeData,maxHealth:100,maxRounds:5,seed:88});
engine.commitTurn(sasukeState,0,[{characterId:"a1",abilityId:sasukeMarkAbility.id,targetId:"b1"}]);
assert.equal(sasukeState.teams[1].members[0].marks.length,1,"Sharingan deve deixar uma marca ativa no alvo escolhido.");
engine.commitTurn(sasukeState,1,[]);
engine.commitTurn(sasukeState,0,[{characterId:"a1",abilityId:sasukeBonusAbility.id,targetId:"b1"}]);
assert.equal(sasukeState.teams[1].members[0].hp,55,"Lion Combo deve aplicar 30 de dano base e 15 adicionais ao alvo marcado pelo Sharingan.");
const unmarkedState=engine.createMatch({...teams,data:sasukeData,maxHealth:100,maxRounds:5,seed:89});
engine.commitTurn(unmarkedState,0,[{characterId:"a1",abilityId:sasukeBonusAbility.id,targetId:"b1"}]);
assert.equal(unmarkedState.teams[1].members[0].hp,70,"O bônus de Sharingan não pode ser aplicado a um alvo sem a marca correspondente.");

const narutoRecords = JSON.parse(fs.readFileSync(new URL("../data/interpretacoes-habilidades.json", import.meta.url), "utf8")).records;
const narutoAbilities = JSON.parse(fs.readFileSync(new URL("../data/habilidades.json", import.meta.url), "utf8")).records;
const shadowClones = narutoAbilities.find((item)=>item.id==="uzumaki-naruto--shadow-clones-3");
const narutoCombo = narutoAbilities.find((item)=>item.id==="uzumaki-naruto--uzumaki-naruto-combo-1");
const shadowRecord = narutoRecords.find((item)=>item.ability_id===shadowClones.id);
const comboRecord = narutoRecords.find((item)=>item.ability_id===narutoCombo.id);
assert.equal(engine.abilitySupport(shadowClones,shadowRecord).supported,true,
  "Shadow Clones deve ser elegível com bônus explícito e duração declarada no estado defensivo.");
assert.equal(engine.abilitySupport(narutoCombo,comboRecord).supported,true,
  "Uzumaki Naruto Combo deve ser elegível com bônus condicionado ao estado do próprio Naruto.");
const narutoData={characters:[...characters,{id:"uzumaki-naruto",base_name:"Naruto",variant_name:"Naruto",status:"confirmed"}],
  abilities:[shadowClones,narutoCombo],interpretations:new Map([[shadowClones.id,shadowRecord],[narutoCombo.id,comboRecord]])};
const narutoState=engine.createMatch({teamA:["uzumaki-naruto","a2","a3"],teamB:["b1","b2","b3"],data:narutoData,maxHealth:100,maxRounds:8,seed:91});
engine.commitTurn(narutoState,0,[{characterId:"uzumaki-naruto",abilityId:shadowClones.id}]);
engine.commitTurn(narutoState,1,[]);
engine.commitTurn(narutoState,0,[{characterId:"uzumaki-naruto",abilityId:narutoCombo.id,targetId:"b1"}]);
assert.equal(narutoState.teams[1].members[0].hp,70,
  "Naruto Combo deve causar 20 base + 10 enquanto Shadow Clones estiver ativo.");
const narutoExpired=engine.createMatch({teamA:["uzumaki-naruto","a2","a3"],teamB:["b1","b2","b3"],data:narutoData,maxHealth:100,maxRounds:10,seed:92});
engine.commitTurn(narutoExpired,0,[{characterId:"uzumaki-naruto",abilityId:shadowClones.id}]);
for(let turn=0;turn<5;turn+=1){engine.commitTurn(narutoExpired,1,[]);engine.commitTurn(narutoExpired,0,[]);}
assert.equal(narutoExpired.teams[0].members[0].abilityStates.some((item)=>item.mode==="damage_bonus"&&item.abilityId===narutoCombo.id),false,
  "O bônus do Shadow Clones deve expirar ao fim dos cinco turnos.");

const activeForm={id:"a1-active-form",character_variant_id:"a1",name:"Active Form",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const activeFormHit={id:"a1-active-form-hit",character_variant_id:"a1",name:"Form Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const activeFormRecords=new Map(interpretations);
activeFormRecords.set(activeForm.id,{effects:[{type:"damage_reduction",target:"self",amount:5,duration:"2 turnos",evidence:"5 reduction for 2 turns",review_status:"manually_reviewed"}]});
activeFormRecords.set(activeFormHit.id,{effects:[
  {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"},
  {type:"conditional_damage_bonus",target:"enemy",amount:10,trigger:"Active Form ativo",evidence:"10 extra damage while Active Form is active",review_status:"manually_reviewed"}
]});
const activeFormData={characters,abilities:[activeForm,activeFormHit],interpretations:activeFormRecords};
assert.equal(engine.abilitySupport(activeForm,activeFormRecords.get(activeForm.id)).supported,true,
  "Uma habilidade com estado defensivo temporário explícito deve ser elegível.");
assert.equal(engine.abilitySupport(activeFormHit,activeFormRecords.get(activeFormHit.id)).supported,true,
  "Um bônus condicionado ao estado nomeado deve ser elegível.");
const activeFormState=engine.createMatch({...teams,data:activeFormData,maxHealth:100,maxRounds:5,seed:93});
engine.commitTurn(activeFormState,0,[{characterId:"a1",abilityId:activeForm.id}]);
engine.commitTurn(activeFormState,1,[]);
engine.commitTurn(activeFormState,0,[{characterId:"a1",abilityId:activeFormHit.id,targetId:"b1"}]);
assert.equal(activeFormState.teams[1].members[0].hp,70,
  "Bônus nomeado deve ser aplicado enquanto o estado temporário da habilidade estiver ativo.");

const sasukeRealRecords = JSON.parse(fs.readFileSync(new URL("../data/interpretacoes-habilidades.json", import.meta.url), "utf8")).records;
const sasukeRealAbilities = JSON.parse(fs.readFileSync(new URL("../data/habilidades.json", import.meta.url), "utf8")).records;
const sasukeSharingan = sasukeRealAbilities.find((item)=>item.id==="uchiha-sasuke--sharingan-3");
const sasukeLion = sasukeRealAbilities.find((item)=>item.id==="uchiha-sasuke--lion-combo-1");
const sasukeSharinganRecord = sasukeRealRecords.find((item)=>item.ability_id===sasukeSharingan.id);
const sasukeLionRecord = sasukeRealRecords.find((item)=>item.ability_id===sasukeLion.id);
assert.equal(engine.abilitySupport(sasukeSharingan,sasukeSharinganRecord).supported,true,
  "Sharingan deve ser elegível com marca e bônus condicionado a habilidades nomeadas.");
assert.equal(engine.abilitySupport(sasukeLion,sasukeLionRecord).supported,true,
  "Lion Combo deve ser elegível quando o alvo estiver marcado pelo Sharingan.");
const sasukeChidori = sasukeRealAbilities.find((item)=>item.id==="uchiha-sasuke--chidori-2");
const sasukeChidoriRecord = sasukeRealRecords.find((item)=>item.ability_id===sasukeChidori.id);
assert.equal(engine.abilitySupport(sasukeChidori,sasukeChidoriRecord).supported,true,
  "Chidori deve ser elegível quando o requisito Sharingan e a marca forem modelados.");

const sasukeRealData={characters:[...characters,{id:"uchiha-sasuke",base_name:"Sasuke",variant_name:"Sasuke",status:"confirmed"}],
  abilities:[sasukeSharingan,sasukeLion,sasukeChidori],interpretations:new Map([[sasukeSharingan.id,sasukeSharinganRecord],[sasukeLion.id,sasukeLionRecord],[sasukeChidori.id,sasukeChidoriRecord]])};
const sasukeRealState=engine.createMatch({teamA:["uchiha-sasuke","a2","a3"],teamB:["b1","b2","b3"],data:sasukeRealData,maxHealth:100,maxRounds:5,seed:90});
assert.equal(engine.availableSkills(sasukeRealState,0,sasukeRealState.teams[0].members[0]).some((item)=>item.ability.id===sasukeChidori.id),false,
  "Chidori deve permanecer bloqueado antes da ativação de Sharingan.");
engine.commitTurn(sasukeRealState,0,[{characterId:"uchiha-sasuke",abilityId:sasukeSharingan.id,targetId:"b1"}]);
engine.commitTurn(sasukeRealState,1,[]);
assert.equal(engine.availableSkills(sasukeRealState,0,sasukeRealState.teams[0].members[0]).some((item)=>item.ability.id===sasukeChidori.id),true,
  "Sharingan deve habilitar Chidori durante a janela de quatro turnos.");
engine.commitTurn(sasukeRealState,0,[{characterId:"uchiha-sasuke",abilityId:sasukeLion.id,targetId:"b1"}]);
assert.equal(sasukeRealState.teams[1].members[0].hp,55,
  "O dado oficial deve produzir 30 de dano base mais 15 do bônus contra a marca Sharingan.");

const batch = engine.runBatch({...teams,data,count:10,maxHealth:100,maxRounds:5,seed:123});
assert.equal(batch.count,10,"O modo automático precisa executar o lote solicitado.");
assert.ok(batch.averageRounds > 0 && batch.averageRounds <= 5,"O lote deve reportar rodadas médias válidas.");
assert.equal(batch.winsA+batch.winsB+batch.draws,10,"Todos os resultados do lote precisam ser contabilizados.");
assert.ok(Number.isFinite(batch.averageChakraSpentA) && Number.isFinite(batch.averageSurvivorsB) &&
  Number.isFinite(batch.averageDamageTakenA) && Number.isFinite(batch.averageKnockoutsB),
  "O lote precisa registrar consumo de chakra e sobreviventes.");
assert.ok(batch.eliminationCauses && typeof batch.eliminationCauses === "object",
  "O lote precisa registrar as habilidades associadas aos nocautes.");
let batchProgress = 0;
const asyncBatch = await engine.runBatchAsync({...teams,data,count:21,maxHealth:100,maxRounds:3,seed:456},
  (done) => { batchProgress = done; });
assert.equal(asyncBatch.count,21,"O lote assíncrono precisa concluir a quantidade solicitada.");
const randomBatch = engine.runBatch({...teams,data,count:30,maxHealth:100,maxRounds:3,seed:789,
  randomOpponent:true,opponentPool:["b1","b2","b3","a1","a2","a3"]});
assert.equal(randomBatch.count,30,"O modo de adversário aleatório precisa concluir todas as partidas.");
const sampledA = engine.pickRandomTeam(["x","y","z","w"],123);
assert.equal(sampledA.length,3,"O sorteio precisa selecionar três personagens.");
assert.equal(new Set(sampledA).size,3,"O sorteio não pode repetir personagens.");
assert.deepEqual(sampledA,engine.pickRandomTeam(["x","y","z","w"],123),
  "O sorteio do motor precisa ser reproduzível para testes e comparação.");
assert.equal(batchProgress,21,"O lote assíncrono precisa emitir progresso até a conclusão.");


const realAbilities = JSON.parse(fs.readFileSync(new URL("../data/habilidades.json", import.meta.url), "utf8")).records;
const realInterpretations = new Map(JSON.parse(fs.readFileSync(new URL("../data/interpretacoes-habilidades.json", import.meta.url), "utf8")).records.map((record)=>[record.ability_id,record]));
const supportedRealAbilities = realAbilities.filter((ability) =>
  engine.abilitySupport(ability,realInterpretations.get(ability.id)).supported);
assert.ok(supportedRealAbilities.length > 0,
  "A base oficial precisa conter habilidades simples e totalmente cobertas para iniciar partidas simuladas.");
const sasoriReflection = realAbilities.find((item)=>item.id==="edo-tensei-sasori-s--chakra-threads-puppet-trap-3");
assert.ok(sasoriReflection,"Chakra Threads: Puppet Trap deve existir no catálogo oficial.");
assert.equal(engine.abilitySupport(sasoriReflection,realInterpretations.get(sasoriReflection.id)).supported,true,
  "A reflexão ofensiva de alvo único do Sasori deve ser simulável a partir da duração e do gatilho explicitados nas notas revisadas.");
const chidori = realAbilities.find((item)=>item.id==="uchiha-sasuke--chidori-2");
assert.ok(chidori,"Chidori precisa existir no catálogo oficial.");
assert.equal(engine.abilitySupport(chidori,realInterpretations.get(chidori.id)).supported,true,
  "Chidori deve ser elegível com o requisito de Sharingan e o bônus contra alvo marcado modelados.");

// Execução por limiar: o dano é resolvido antes da checagem de execute.
const realCharacters = JSON.parse(fs.readFileSync(new URL("../data/personagens.json", import.meta.url), "utf8")).records;
const realCombatData = { characters: realCharacters, abilities: realAbilities, interpretations: realInterpretations };
const deathTeams = { teamA: ["baki", "sarutobi-asuma-s", "haruno-sakura"], teamB: ["uchiha-sasuke", "rock-lee", "gaara-of-the-desert"] };
const simulatedIrukaRandomShieldAttack = realAbilities.find((item) => item.id === "umino-iruka--concealed-attack-5");
assert.equal(simulatedIrukaRandomShieldAttack?.cooldown,"0","Concealed Attack deve registrar cooldown None como zero, conforme BU 2.1.3 oficial.");
assert.notEqual(engine.abilitySupport(simulatedIrukaRandomShieldAttack,realInterpretations.get(simulatedIrukaRandomShieldAttack.id)).reason,
  "Custo ou cooldown ausente/não reconhecido.","Cooldown de Concealed Attack não pode continuar como campo ausente.");
const suddenStrike = realAbilities.find((item) => item.id === "baki--sudden-strike-1");
const decapitate = realAbilities.find((item) => item.id === "sarutobi-asuma-s--decapitate-3");
const finalKenjutsu = realAbilities.find((item) => item.id === "killer-bee-s--final-kenjutsu-5");
assert.equal(engine.abilitySupport(suddenStrike, realInterpretations.get(suddenStrike.id)).supported, true,
  "Sudden Strike deve ser elegível com dano perfurante seguido de execute por limite.");
assert.equal(engine.abilitySupport(decapitate, realInterpretations.get(decapitate.id)).supported, true,
  "Decapitate deve ser elegível com morte instantânea por limite e bypass de invulnerabilidade.");
const scopedStunIds = [
  "inuzuka-kiba-s--enhanced-garouga-5",
  "nara-shikaku-s--master-shadow-imitation-1",
  "sennin-naruto-s--frog-kata-kick-1",
  "human-path-pein-s--mind-invasion-1",
  "edo-tensei-kakuzu-s--jiongu-deadly-embrace-1"
];
for (const id of scopedStunIds) {
  const ability = realAbilities.find((item) => item.id === id);
  assert.equal(engine.abilitySupport(ability,realInterpretations.get(id)).supported,true,
    ability.name + " deve aceitar o escopo de stun explicitamente revisado.");
}
const naturalEnergyAssault = realAbilities.find((item) => item.id === "sennin-naruto-s--natural-energy-assault-3");
const mindBodyDisturbance = realAbilities.find((item) => item.id === "yamanaka-ino--mind-body-disturbance-1");
assert.equal(engine.abilitySupport(mindBodyDisturbance,realInterpretations.get(mindBodyDisturbance.id)).supported,false,
  "Mind Body Disturbance permanece bloqueada até o motor resolver dano aleatório em inimigo diferente e bypass de invulnerabilidade.");

assert.equal(engine.abilitySupport(naturalEnergyAssault,realInterpretations.get(naturalEnergyAssault.id)).supported,false,
  "Natural Energy Assault permanece bloqueada porque seu escopo especial combina atordoamento com remoção/roubo de chakra.");
assert.equal(engine.abilitySupport(finalKenjutsu, realInterpretations.get(finalKenjutsu.id)).supported, false,
  "Final Kenjutsu permanece bloqueada até reproduzir o requisito de dano causado pelo próprio Bee no turno anterior.");

const executeState = engine.createMatch({...deathTeams, data:realCombatData, maxHealth:100, maxRounds:6, seed:781});
const executeTarget = executeState.teams[1].members[0];
executeTarget.hp = 24;
executeState.teams[0].chakra.Gen = 1;
engine.commitTurn(executeState,0,[{characterId:"baki",abilityId:suddenStrike.id,targetId:executeTarget.id}]);
assert.equal(executeTarget.alive,false,"Sudden Strike deve executar após o dano deixar o alvo com 5 ou menos de vida.");
assert.equal(executeState.teams[0].knockouts,1,"Execute deve registrar o KO na equipe que usou a habilidade.");

const executeAboveThreshold = engine.createMatch({...deathTeams, data:realCombatData, maxHealth:100, maxRounds:6, seed:782});
const aboveTarget = executeAboveThreshold.teams[1].members[0];
aboveTarget.hp = 26;
executeAboveThreshold.teams[0].chakra.Gen = 1;
engine.commitTurn(executeAboveThreshold,0,[{characterId:"baki",abilityId:suddenStrike.id,targetId:aboveTarget.id}]);
assert.equal(aboveTarget.alive,true,"Sudden Strike não deve executar se o alvo terminar com 6 ou mais de vida.");
assert.equal(aboveTarget.hp,6,"O dano perfurante deve ser aplicado antes da condição de execute.");

const invulnerableExecute = engine.createMatch({...deathTeams, data:realCombatData, maxHealth:100, maxRounds:6, seed:783});
const protectedTarget = invulnerableExecute.teams[1].members[0];
protectedTarget.hp = 24;
protectedTarget.invulnerableUntil = invulnerableExecute.round;
invulnerableExecute.teams[0].chakra.Gen = 1;
engine.commitTurn(invulnerableExecute,0,[{characterId:"baki",abilityId:suddenStrike.id,targetId:protectedTarget.id}]);
assert.equal(protectedTarget.alive,true,"Sudden Strike não ignora invulnerabilidade e não pode executar o alvo protegido.");

const decapitateState = engine.createMatch({...deathTeams, data:realCombatData, maxHealth:100, maxRounds:6, seed:784});
const decapitateTarget = decapitateState.teams[1].members[0];
decapitateTarget.hp = 25;
decapitateTarget.invulnerableUntil = decapitateState.round;
decapitateState.teams[0].chakra.Tai = 1;
engine.commitTurn(decapitateState,0,[{characterId:"sarutobi-asuma-s",abilityId:decapitate.id,targetId:decapitateTarget.id}]);
assert.equal(decapitateTarget.alive,false,"Decapitate deve matar alvo com 25 ou menos de vida mesmo sob invulnerabilidade, conforme bypass explícito.");
assert.equal(decapitateState.teams[0].knockouts,1,"Morte instantânea sem dano deve registrar KO sem inventar dano causado.");

const protectedDecapitateState = engine.createMatch({...deathTeams, data:realCombatData, maxHealth:100, maxRounds:6, seed:786});
const protectedDecapitateTarget = protectedDecapitateState.teams[1].members[0];
protectedDecapitateTarget.hp = 25;
protectedDecapitateTarget.deathImmunities = [{until:protectedDecapitateState.round}];
protectedDecapitateState.teams[0].chakra.Tai = 1;
engine.commitTurn(protectedDecapitateState,0,[{characterId:"sarutobi-asuma-s",abilityId:decapitate.id,targetId:protectedDecapitateTarget.id}]);
assert.equal(protectedDecapitateTarget.alive,true,"Imunidade à morte também deve impedir execução instantânea, mesmo quando a habilidade ignora invulnerabilidade.");

// Imunidade à morte: a unidade continua recebendo dano, mas não pode ser eliminada na janela.
const temariAbility = realAbilities.find((item) => item.id === "temari-s--fan-interception-5");
const fierceBite = realAbilities.find((item) => item.id === "inuzuka-tsume-s--fierce-bite-5");
assert.equal(engine.abilitySupport(temariAbility, realInterpretations.get(temariAbility.id)).supported, true,
  "Fan Interception deve ser elegível com redução de dano e imunidade à morte explícitas.");
assert.equal(engine.abilitySupport(fierceBite, realInterpretations.get(fierceBite.id)).supported, false,
  "Fierce Bite permanece bloqueada porque seu gatilho condicional de morte e os bônus associados ainda não estão implementados.");

const lethalTestAbility = {
  id: "audit-test--lethal-strike", character_variant_id: "audit-test-enemy", name: "Lethal Strike",
  description_raw: "Causa 200 de dano a um inimigo.", chakra_cost: { energy: ["Tai"] },
  effect_type: ["Physical", "Instant", "Melee"], cooldown: "0", status: "confirmed"
};
const lethalTestInterpretation = {
  ability_id: lethalTestAbility.id, review_status: "manually_reviewed",
  effects: [{ type: "damage", target: "enemy", amount: 200, evidence: "200 de dano", review_status: "manually_reviewed" }]
};
const deathProtectionData = {
  characters: [...realCharacters, { id: "audit-test-enemy", base_name: "Audit Test Enemy", variant_name: "Audit Test Enemy", status: "confirmed" }],
  abilities: [...realAbilities, lethalTestAbility],
  interpretations: new Map([...realInterpretations, [lethalTestAbility.id, lethalTestInterpretation]])
};
const protectedTeams = {
  teamA: ["temari-s", "baki", "haruno-sakura"],
  teamB: ["audit-test-enemy", "rock-lee", "gaara-of-the-desert"]
};
const protectedState = engine.createMatch({...protectedTeams, data:deathProtectionData, maxHealth:100, maxRounds:6, seed:785});
const protectedAlly = protectedState.teams[0].members.find((item) => item.id === "baki");
protectedAlly.hp = 10;
protectedState.teams[0].chakra.Tai = 1;
engine.commitTurn(protectedState,0,[{characterId:"temari-s",abilityId:temariAbility.id,targetId:protectedAlly.id}]);
assert.equal(protectedAlly.deathImmunities.length,1,"Fan Interception deve registrar a janela de imunidade à morte no aliado selecionado.");
protectedState.teams[1].chakra.Tai = 1;
engine.commitTurn(protectedState,1,[{characterId:"audit-test-enemy",abilityId:lethalTestAbility.id,targetId:protectedAlly.id}]);
assert.equal(protectedAlly.alive,true,"Imunidade à morte deve impedir o KO durante sua janela.");
assert.equal(protectedAlly.hp,1,"A imunidade à morte preserva 1 ponto de vida e não transforma o efeito em invulnerabilidade.");
assert.equal(protectedState.teams[1].knockouts,0,"Dano letal bloqueado por imunidade não pode ser contado como KO.");
assert.equal(protectedAlly.damageTaken,9,"A unidade protegida ainda recebe dano até o limite de 1 vida.");

// Invulnerabilidade simples: recuperar apenas a duração literal da própria evidência/revisão.
const smokeBomb = realAbilities.find((item) => item.id === "inuzuka-kiba--smoke-bomb-4");
const smokeBombSupport = engine.abilitySupport(smokeBomb, realInterpretations.get(smokeBomb.id));
assert.equal(smokeBombSupport.supported,true,"Smoke Bomb deve ser liberada porque a duração de 1 turno está explícita na descrição revisada.");
assert.equal(smokeBombSupport.effects.find((item) => item.type === "invulnerability")?.duration,"1 turno",
  "A normalização deve transportar a duração explícita sem presumir valor.");

const scopedInvulnerability = {
  id:"audit-test--scoped-invulnerability",character_variant_id:"audit-test-enemy",name:"Scoped Invulnerability",
  description_raw:"Fica invulnerável a habilidades ofensivas por 2 turnos.",chakra_cost:{energy:["Tai"]},
  effect_type:["Physical","Instant","Melee"],cooldown:"0",status:"confirmed"
};
const scopedInterpretation = {
  ability_id:scopedInvulnerability.id,review_status:"manually_reviewed",
  effects:[{type:"invulnerability",target:"self",duration:"2 turnos",scope:["offensive"],evidence:"invulnerável a habilidades ofensivas",review_status:"manually_reviewed"}]
};
assert.equal(engine.abilitySupport(scopedInvulnerability,scopedInterpretation).supported,true,
  "Invulnerabilidade restrita a habilidades ofensivas deve ser elegível sem virar proteção universal.");
const enemyInvulnerability = {
  ...scopedInvulnerability,id:"audit-test--enemy-invulnerability",name:"Enemy Invulnerability"
};
const enemyInvulnerabilityInterpretation = {
  ability_id:enemyInvulnerability.id,review_status:"manually_reviewed",
  effects:[{type:"invulnerability",target:"enemy",duration:"1 turno",evidence:"inimigo fica invulnerável",review_status:"manually_reviewed"}]
};
assert.equal(engine.abilitySupport(enemyInvulnerability,enemyInvulnerabilityInterpretation).supported,false,
  "Invulnerabilidade aplicada ao inimigo permanece bloqueada até a resolução de efeitos sobre o alvo ser modelada.");

// Supressão é diferente de remoção: impede a aplicação de novos efeitos da mecânica durante a janela.
const suppressionAbility = {
  id:"audit-test--suppress-defenses",character_variant_id:"audit-test-suppressor",name:"Suppress Defenses",
  description_raw:"Por 2 turnos, inimigos não podem reduzir dano e não podem se tornar invulneráveis.",
  chakra_cost:{energy:["Tai"]},effect_type:["Mental","Instant"],cooldown:"0",status:"confirmed"
};
const grantDefenseAbility = {
  id:"audit-test--grant-defenses",character_variant_id:"audit-test-target",name:"Grant Defenses",
  description_raw:"Concede invulnerabilidade e 15 de redução de dano por 1 turno.",
  chakra_cost:{energy:["Tai"]},effect_type:["Chakra","Instant"],cooldown:"0",status:"confirmed"
};
const suppressionInterpretation = {
  ability_id:suppressionAbility.id,review_status:"manually_reviewed",
  review_notes:"Por 2 turnos, os inimigos não podem reduzir dano e não podem se tornar invulneráveis.",
  effects:[
    {type:"mechanic_suppression",target:"enemies",duration:"2 turnos",scope:"inimigos não podem reduzir dano",evidence:"reduzir dano",review_status:"manually_reviewed"},
    {type:"mechanic_suppression",target:"enemies",duration:"2 turnos",scope:"inimigos não podem se tornar invulneráveis",evidence:"invulneráveis",review_status:"manually_reviewed"}
  ]
};
const grantDefenseInterpretation = {
  ability_id:grantDefenseAbility.id,review_status:"manually_reviewed",
  effects:[
    {type:"invulnerability",target:"self",duration:"1 turno",evidence:"invulnerabilidade",review_status:"manually_reviewed"},
    {type:"damage_reduction",target:"self",duration:"1 turno",amount:15,evidence:"15 de redução de dano",review_status:"manually_reviewed"}
  ]
};
const auditSuppressionData = {
  characters:[...realCharacters,
    {id:"audit-test-suppressor",base_name:"Audit Test Suppressor",variant_name:"Audit Test Suppressor",status:"confirmed"},
    {id:"audit-test-target",base_name:"Audit Test Target",variant_name:"Audit Test Target",status:"confirmed"}],
  abilities:[...realAbilities,suppressionAbility,grantDefenseAbility],
  interpretations:new Map([...realInterpretations,
    [suppressionAbility.id,suppressionInterpretation],
    [grantDefenseAbility.id,grantDefenseInterpretation]])
};
assert.equal(engine.abilitySupport(suppressionAbility,suppressionInterpretation).supported,true,
  "Supressão global de redução de dano e invulnerabilidade deve aceitar o alvo plural explícito.");
const auditSuppressionState = engine.createMatch({
  teamA:["audit-test-suppressor","baki","haruno-sakura"],
  teamB:["audit-test-target","rock-lee","gaara-of-the-desert"],
  data:auditSuppressionData,maxHealth:100,maxRounds:6,seed:787
});
const suppressedTarget = auditSuppressionState.teams[1].members[0];
auditSuppressionState.teams[0].chakra.Tai = 1;
engine.commitTurn(auditSuppressionState,0,[{characterId:"audit-test-suppressor",abilityId:suppressionAbility.id}]);
assert.ok(suppressedTarget.suppressedMechanics.some((item)=>item.mechanic==="invulnerability"&&item.until>=auditSuppressionState.round),
  "A supressão de invulnerabilidade deve ser aplicada ao grupo de inimigos.");
assert.ok(suppressedTarget.suppressedMechanics.some((item)=>item.mechanic==="damage_reduction"&&item.until>=auditSuppressionState.round),
  "A supressão de redução de dano deve ser aplicada ao grupo de inimigos.");
auditSuppressionState.teams[1].chakra.Tai = 1;
engine.commitTurn(auditSuppressionState,1,[{characterId:"audit-test-target",abilityId:grantDefenseAbility.id}]);
assert.equal(suppressedTarget.invulnerableUntil,0,"Durante a supressão, o alvo não pode receber nova invulnerabilidade.");
assert.equal(suppressedTarget.damageReduction,0,"Durante a supressão, o alvo não pode receber nova redução de dano.");

const scopedStunAbility = {
  id:"audit-test--non-mental-stun",character_variant_id:"audit-test-suppressor",name:"Non-Mental Stun",
  description_raw:"Atordoa habilidades não-mentais do inimigo por 1 turno.",
  chakra_cost:{energy:["Tai"]},effect_type:["Mental","Instant"],cooldown:"0",status:"confirmed"
};
const physicalStunTargetSkill = {
  id:"audit-test--physical-skill",character_variant_id:"audit-test-target",name:"Physical Skill",
  description_raw:"Causa 10 de dano.",chakra_cost:{energy:["Tai"]},
  effect_type:["Physical","Instant","Melee"],cooldown:"0",status:"confirmed"
};
const mentalStunTargetSkill = {
  id:"audit-test--mental-skill",character_variant_id:"audit-test-target",name:"Mental Skill",
  description_raw:"Causa 10 de dano.",chakra_cost:{energy:["Gen"]},
  effect_type:["Mental","Instant","Ranged"],cooldown:"0",status:"confirmed"
};
const scopedStunInterpretation = {
  ability_id:scopedStunAbility.id,review_status:"manually_reviewed",
  effects:[{type:"stun",target:"enemy",duration:"1 turno",scope:"habilidades não-mentais",evidence:"atordoa habilidades não-mentais",review_status:"manually_reviewed"}]
};
const physicalStunInterpretation = {
  ability_id:physicalStunTargetSkill.id,review_status:"manually_reviewed",
  effects:[{type:"damage",target:"enemy",amount:10,evidence:"10 de dano",review_status:"manually_reviewed"}]
};
const mentalStunInterpretation = {
  ability_id:mentalStunTargetSkill.id,review_status:"manually_reviewed",
  effects:[{type:"damage",target:"enemy",amount:10,evidence:"10 de dano",review_status:"manually_reviewed"}]
};
const scopedStunData = {
  ...auditSuppressionData,
  abilities:[...auditSuppressionData.abilities,scopedStunAbility,physicalStunTargetSkill,mentalStunTargetSkill],
  interpretations:new Map([...auditSuppressionData.interpretations,
    [scopedStunAbility.id,scopedStunInterpretation],
    [physicalStunTargetSkill.id,physicalStunInterpretation],
    [mentalStunTargetSkill.id,mentalStunInterpretation]])
};
assert.equal(engine.abilitySupport(scopedStunAbility,scopedStunInterpretation).supported,true,
  "Stun de habilidades não-mentais deve ser elegível com escopo normalizado.");
const physicalStunState = engine.createMatch({
  teamA:["audit-test-suppressor","baki","haruno-sakura"],
  teamB:["audit-test-target","rock-lee","gaara-of-the-desert"],
  data:scopedStunData,maxHealth:100,maxRounds:6,seed:790
});
const physicalStunTarget = physicalStunState.teams[1].members[0];
const physicalStunVictim = physicalStunState.teams[0].members[1];
physicalStunState.teams[0].chakra.Tai = 1;
engine.commitTurn(physicalStunState,0,[{characterId:"audit-test-suppressor",abilityId:scopedStunAbility.id,targetId:physicalStunTarget.id}]);
assert.equal(physicalStunTarget.stunned[0].classes.join(","),"non_mental",
  "O escopo não-mental deve ser guardado como classe, não como atordoamento universal.");
physicalStunState.teams[1].chakra.Tai = 1;
engine.commitTurn(physicalStunState,1,[{characterId:"audit-test-target",abilityId:physicalStunTargetSkill.id,targetId:physicalStunVictim.id}]);
assert.equal(physicalStunVictim.hp,100,"Habilidade Physical deve ser bloqueada pelo stun não-mental.");

const mentalStunState = engine.createMatch({
  teamA:["audit-test-suppressor","baki","haruno-sakura"],
  teamB:["audit-test-target","rock-lee","gaara-of-the-desert"],
  data:scopedStunData,maxHealth:100,maxRounds:6,seed:791
});
const mentalStunTarget = mentalStunState.teams[1].members[0];
const mentalStunVictim = mentalStunState.teams[0].members[1];
mentalStunState.teams[0].chakra.Tai = 1;
engine.commitTurn(mentalStunState,0,[{characterId:"audit-test-suppressor",abilityId:scopedStunAbility.id,targetId:mentalStunTarget.id}]);
mentalStunState.teams[1].chakra.Gen = 1;
engine.commitTurn(mentalStunState,1,[{characterId:"audit-test-target",abilityId:mentalStunTargetSkill.id,targetId:mentalStunVictim.id}]);
assert.equal(mentalStunVictim.hp,90,"Habilidade Mental deve continuar utilizável durante stun não-mental.");

const teamBuffAbility = {
  id:"audit-test--team-protection",character_variant_id:"audit-test-suppressor",name:"Team Protection",
  description_raw:"Concede 10 de redução de dano a si mesmo e a todos os aliados por 1 turno.",
  chakra_cost:{energy:["Tai"]},effect_type:["Chakra","Instant"],cooldown:"0",status:"confirmed"
};
const teamBuffInterpretation = {
  ability_id:teamBuffAbility.id,review_status:"manually_reviewed",
  effects:[{type:"damage_reduction",target:"self_and_allies",duration:"1 turno",amount:10,evidence:"si mesmo e todos os aliados",review_status:"manually_reviewed"}]
};
const teamBuffData = {
  ...auditSuppressionData,
  abilities:[...auditSuppressionData.abilities,teamBuffAbility],
  interpretations:new Map([...auditSuppressionData.interpretations,[teamBuffAbility.id,teamBuffInterpretation]])
};
assert.equal(engine.abilitySupport(teamBuffAbility,teamBuffInterpretation).supported,true,
  "Efeito self_and_allies deve ser elegível quando o alvo coletivo está explícito.");
const teamBuffState = engine.createMatch({
  teamA:["audit-test-suppressor","baki","haruno-sakura"],
  teamB:["audit-test-target","rock-lee","gaara-of-the-desert"],
  data:teamBuffData,maxHealth:100,maxRounds:6,seed:788
});
teamBuffState.teams[0].chakra.Tai = 1;
engine.commitTurn(teamBuffState,0,[{characterId:"audit-test-suppressor",abilityId:teamBuffAbility.id}]);
assert.ok(teamBuffState.teams[0].members.every((unit)=>unit.damageReduction===10),
  "Efeito self_and_allies deve alcançar o usuário e os dois aliados sem exigir três seleções individuais.");

// Redução do dano causado pelo inimigo: efeito plano, não percentual.
const corruptChidori = realAbilities.find((item) => item.id === "cursed-seal-sasuke--corrupt-chidori-1");
const corruptChidoriInterpretation = realInterpretations.get(corruptChidori.id);
assert.equal(engine.abilitySupport(corruptChidori,corruptChidoriInterpretation).supported,true,
  "Corrupt Chidori deve ser elegível com redução plana do dano causado pelo inimigo.");
const weakAttack = {
  id:"audit-test--weak-attack",character_variant_id:"audit-test-enemy",name:"Weak Attack",
  description_raw:"Causa 30 de dano a um inimigo.",chakra_cost:{energy:["Tai"]},
  effect_type:["Physical","Instant","Melee"],cooldown:"0",status:"confirmed"
};
const weakAttackInterpretation = {
  ability_id:weakAttack.id,review_status:"manually_reviewed",
  effects:[{type:"damage",target:"enemy",amount:30,evidence:"30 de dano",review_status:"manually_reviewed"}]
};
const damageDebuffData = {
  ...deathProtectionData,
  abilities:[...deathProtectionData.abilities,weakAttack],
  interpretations:new Map([...deathProtectionData.interpretations,[weakAttack.id,weakAttackInterpretation]])
};
const damageDebuffState = engine.createMatch({
  teamA:["cursed-seal-sasuke","baki","haruno-sakura"],
  teamB:["audit-test-enemy","rock-lee","gaara-of-the-desert"],
  data:damageDebuffData,maxHealth:100,maxRounds:6,seed:789
});
const debuffedEnemy = damageDebuffState.teams[1].members[0];
const damageDebuffVictim = damageDebuffState.teams[0].members[1];
debuffedEnemy.damageReduction = 20;
debuffedEnemy.damageReductionUntil = damageDebuffState.round + 1;
damageDebuffState.teams[0].chakra = Object.fromEntries(Object.keys(damageDebuffState.teams[0].chakra).map((key)=>[key,5]));
engine.commitTurn(damageDebuffState,0,[{characterId:"cursed-seal-sasuke",abilityId:corruptChidori.id,targetId:debuffedEnemy.id}]);
assert.equal(debuffedEnemy.hp,55,"Corrupt Chidori deve aplicar 45 de dano perfurante sem ser reduzido pela redução de dano normal.");
assert.equal(debuffedEnemy.damageDealtReduction,20,"Corrupt Chidori deve aplicar 20 de redução no dano não-Affliction causado pelo alvo.");
damageDebuffState.teams[1].chakra.Tai = 1;
engine.commitTurn(damageDebuffState,1,[{characterId:"audit-test-enemy",abilityId:weakAttack.id,targetId:damageDebuffVictim.id}]);
assert.equal(damageDebuffVictim.hp,90,"A redução deve diminuir o dano causado pelo inimigo de 30 para 10.");

const percentageDebuffAbility = {
  id:"audit-test--percentage-debuff",character_variant_id:"audit-test-enemy",name:"Percentage Debuff",
  description_raw:"Reduz em 50% o dano causado pelo inimigo.",chakra_cost:{energy:["Tai"]},
  effect_type:["Mental","Instant"],cooldown:"0",status:"confirmed"
};
const percentageDebuffInterpretation = {
  ability_id:percentageDebuffAbility.id,review_status:"manually_reviewed",
  effects:[{type:"damage_reduction_debuff",target:"enemy",amount:50,duration:"2 turnos",evidence:"50% a menos de dano",review_status:"manually_reviewed"}]
};
assert.equal(engine.abilitySupport(percentageDebuffAbility,percentageDebuffInterpretation).supported,false,
  "Redução percentual permanece bloqueada até o motor reproduzir percentuais, sem confundi-los com redução plana.");
const eligibleVariants = [...new Set(supportedRealAbilities.map((ability)=>ability.character_variant_id))];
assert.ok(eligibleVariants.length >= 6,"A cobertura inicial deve permitir testar seis variantes distintas em um cenário real do catálogo.");
const realBatch = engine.runBatch({
  teamA: eligibleVariants.slice(0,3),
  teamB: eligibleVariants.slice(3,6),
  data: {
    characters: JSON.parse(fs.readFileSync(new URL("../data/personagens.json", import.meta.url), "utf8")).records,
    abilities: realAbilities,
    interpretations: realInterpretations
  },
  count: 5, maxHealth: 100, maxRounds: 4, seed: 20261205
});
assert.equal(realBatch.count,5,"O lote precisa executar com habilidades reais do catálogo, não apenas fixtures sintéticas.");
assert.ok(Number.isFinite(realBatch.averageDamageA) && Number.isFinite(realBatch.averageDamageTakenB),
  "O cenário real precisa retornar métricas válidas sem falhas de resolução.");

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = fs.readFileSync(new URL("../assets/js/app.js", import.meta.url), "utf8");
const ui = fs.readFileSync(new URL("../assets/js/simulator-ui.js", import.meta.url), "utf8");
assert.ok(html.includes('data-tab="simulator"') && html.includes('id="simulator-panel"') &&
  html.indexOf("simulator-engine.js") < html.indexOf("simulator-ui.js"),
  "A aba do simulador precisa carregar o motor antes da interface.");
assert.ok(app.includes('arenaHub:data-ready') && app.includes('ArenaHubDataReady') && app.includes('!isSimulator'),
  "A interface deve ser inicializada após o carregamento da base e integrada à navegação.");
assert.ok(ui.includes("renderSimulationComparison") &&
  ui.includes("Comparação das equipes contra os mesmos adversários"),
  "O simulador deve comparar lotes de equipes diferentes contra a mesma composição adversária.");
assert.ok(html.includes("Manual · Você vs IA") && html.includes("Automático · IA vs IA") &&
  html.includes("Aleatório · uma equipe nova por partida") && html.includes("Escolher equipe específica / meta") &&
  ui.includes("runBatchAsync") && ui.includes("randomOpponentTeam") && ui.includes("confirmTurn") && ui.includes("Executando…"),
  "Os dois modos do simulador precisam estar ligados à interface.");

// Regressão: imunidade à morte expira no limite exato e o KO posterior é contabilizado.
const expiringProtectionState = engine.createMatch({
  teamA:["temari-s","baki","haruno-sakura"],
  teamB:["audit-test-enemy","rock-lee","gaara-of-the-desert"],
  data:deathProtectionData,maxHealth:100,maxRounds:6,seed:792
});
const expiringProtectedTarget = expiringProtectionState.teams[0].members[1];
expiringProtectedTarget.hp = 10;
expiringProtectedTarget.deathImmunities = [{until:expiringProtectionState.round}];
engine.commitTurn(expiringProtectionState,0,[]);
engine.commitTurn(expiringProtectionState,1,[]);
assert.equal(expiringProtectionState.round,2,"A regressão precisa avançar para o turno seguinte antes do ataque letal.");
assert.equal(expiringProtectedTarget.deathImmunities.length,0,
  "Imunidade de 1 turno não pode permanecer ativa depois de sua rodada final.");
expiringProtectionState.teams[1].chakra.Tai = 1;
engine.commitTurn(expiringProtectionState,0,[]);
engine.commitTurn(expiringProtectionState,1,[{characterId:"audit-test-enemy",abilityId:lethalTestAbility.id,targetId:expiringProtectedTarget.id}]);
assert.equal(expiringProtectedTarget.alive,false,"Depois da expiração, dano letal deve poder eliminar o alvo.");
assert.equal(expiringProtectedTarget.deathRound,2,"A rodada da eliminação precisa ser registrada no estado da unidade.");
assert.equal(expiringProtectionState.teams[1].knockouts,1,"KO após expiração deve ser contabilizado uma única vez.");

// Passivas acionadas por dano seguem bloqueadas até existir um modelo de eventos validado.
const damageTriggeredPassive = {
  id:"audit-test--damage-triggered-passive",character_variant_id:"audit-test-enemy",name:"Damage Triggered Passive",
  description_raw:"Sempre que recebe dano de uma nova habilidade inimiga, ganha uma marca.",
  chakra_cost:{energy:[]},effect_type:["Passive"],cooldown:"0",status:"confirmed"
};
const damageTriggeredPassiveInterpretation = {
  ability_id:damageTriggeredPassive.id,review_status:"manually_reviewed",
  effects:[{type:"stack_gain",target:"self",amount:1,resource:"Damage Mark",trigger:"sempre que recebe dano de uma nova habilidade inimiga",
    evidence:"recebe dano de uma nova habilidade inimiga",review_status:"manually_reviewed"}]
};
assert.equal(engine.abilitySupport(damageTriggeredPassive,damageTriggeredPassiveInterpretation).supported,false,
  "Passiva dependente de dano e identidade da habilidade não pode ser simulada sem gatilho/evento específico validado.");

// Regressão: encerramento explícito remove apenas o efeito da habilidade cuja origem morreu.
const sourceDeathAbilities = [
  {id:"a1-mark-one",character_variant_id:"a1",name:"Mark One",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"a2-mark-two",character_variant_id:"a2",name:"Mark Two",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"b1-source-killer",character_variant_id:"b1",name:"Source Killer",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"b2-source-killer",character_variant_id:"b2",name:"Second Source Killer",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]}
];
const sourceDeathInterpretations = new Map([
  ["a1-mark-one",{effects:[
    {type:"mark",target:"enemy",duration:"3 turns",evidence:"mark target for 3 turns",review_status:"manually_reviewed"},
    {type:"effect_termination",target:"enemy",trigger:"morte do usuário",evidence:"mark ends when source dies",review_status:"manually_reviewed"}
  ]}],
  ["a2-mark-two",{effects:[{type:"mark",target:"enemy",duration:"3 turns",evidence:"mark target for 3 turns",review_status:"manually_reviewed"}]}],
  ["b1-source-killer",{effects:[{type:"damage",target:"enemy",amount:100,evidence:"100 damage",review_status:"manually_reviewed"}]}]
]);
const sourceDeathData={characters,abilities:sourceDeathAbilities,interpretations:sourceDeathInterpretations};
const sourceDeathState=engine.createMatch({...teams,data:sourceDeathData,maxHealth:100,maxRounds:8,seed:794});
sourceDeathState.teams[0].chakra.Tai=2;
engine.commitTurn(sourceDeathState,0,[
  {characterId:"a1",abilityId:"a1-mark-one",targetId:"b1"},
  {characterId:"a2",abilityId:"a2-mark-two",targetId:"b1"}
]);
const markedTarget=sourceDeathState.teams[1].members[0];
assert.equal(markedTarget.marks.length,2,"Duas origens devem manter duas marcas independentes no mesmo alvo.");
sourceDeathState.teams[1].chakra.Tai=1;
engine.commitTurn(sourceDeathState,1,[{characterId:"b1",abilityId:"b1-source-killer",targetId:"a1"}]);
assert.equal(sourceDeathState.teams[0].members[0].alive,false,"O ataque de teste deve eliminar a primeira origem.");
assert.equal(markedTarget.marks.length,1,"A morte da origem deve encerrar somente o efeito vinculado à habilidade com essa regra.");
assert.equal(markedTarget.marks[0].sourceId,"a2","A marca aplicada pela segunda origem deve permanecer ativa.");
assert.equal(markedTarget.marks[0].sourceAbilityId,"a2-mark-two","O encerramento não pode apagar efeitos de outra habilidade.");

// Regressão: estados escalares (redução, escudo e invulnerabilidade) mantêm autoria e são removidos seletivamente.
const scalarDeathAbilities = [
  {id:"a1-protect",character_variant_id:"a1",name:"Source Protection",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"a3-protect",character_variant_id:"a3",name:"Second Protection",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"b1-source-killer",character_variant_id:"b1",name:"Source Killer",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"b2-source-killer",character_variant_id:"b2",name:"Second Source Killer",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]}
];
const scalarDeathInterpretations = new Map([
  ["a1-protect",{effects:[
    {type:"damage_reduction",target:"ally",amount:20,duration:"3 turns",evidence:"20 damage reduction for 3 turns",review_status:"manually_reviewed"},
    {type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"effect ends when source dies",review_status:"manually_reviewed"}
  ]}],
  ["a3-protect",{effects:[
    {type:"damage_reduction",target:"ally",amount:10,duration:"3 turns",evidence:"10 damage reduction for 3 turns",review_status:"manually_reviewed"},
    {type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"effect ends when source dies",review_status:"manually_reviewed"}
  ]}],
  ["b1-source-killer",{effects:[{type:"damage",target:"enemy",amount:100,evidence:"100 damage",review_status:"manually_reviewed"}]}]
]);
const scalarDeathData={characters,abilities:scalarDeathAbilities,interpretations:scalarDeathInterpretations};
for (const kind of ["damage_reduction","invulnerability","shield","damage_dealt_reduction"]) {
  const localAbilities=scalarDeathAbilities.map((item)=>({...item}));
  const effectFor=(amount)=> kind==="damage_reduction"
    ? {type:kind,target:"ally",amount,duration:"3 turns",evidence:amount+" damage reduction",review_status:"manually_reviewed"}
    : kind==="invulnerability"
      ? {type:kind,target:"ally",duration:"3 turns",evidence:"invulnerable for 3 turns",review_status:"manually_reviewed"}
      : kind==="shield"
        ? {type:"destructible_defense_gain",target:"ally",amount,duration:"3 turns",evidence:amount+" destructible defense",review_status:"manually_reviewed"}
        : {type:"damage_reduction_debuff",target:"enemy",amount,duration:"3 turns",evidence:amount+" less damage dealt",review_status:"manually_reviewed"};
  const localInterpretations=new Map([
    ["a1-protect",{effects:[effectFor(20),{type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"effect ends when source dies",review_status:"manually_reviewed"}]}],
    ["a3-protect",{effects:[effectFor(10),{type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"effect ends when source dies",review_status:"manually_reviewed"}]}],
    ["b1-source-killer",scalarDeathInterpretations.get("b1-source-killer")],
    ["b2-source-killer",scalarDeathInterpretations.get("b1-source-killer")]
  ]);
  assert.equal(engine.abilitySupport(localAbilities[0],localInterpretations.get("a1-protect")).supported,true,
    "O teste precisa usar uma habilidade de origem validada: "+JSON.stringify(engine.abilitySupport(localAbilities[0],localInterpretations.get("a1-protect"))));
  const state=engine.createMatch({...teams,data:{characters,abilities:localAbilities,interpretations:localInterpretations},maxHealth:100,maxRounds:8,seed:795});
  state.teams[0].chakra.Tai=2;
  const targetId=kind==="damage_dealt_reduction"?"b1":"a2";
  if(kind==="shield"){const existing=state.teams[0].members.find((unit)=>unit.id==="a2");existing.shield=7;existing.shieldUntil=5;}
  assert.equal(engine.abilitySupport(localAbilities[1],localInterpretations.get("a3-protect")).supported,true,
    "A segunda origem precisa ser elegível: "+JSON.stringify(engine.abilitySupport(localAbilities[1],localInterpretations.get("a3-protect"))));
  const scalarResults=engine.commitTurn(state,0,[
    {characterId:"a1",abilityId:"a1-protect",targetId},
    {characterId:"a3",abilityId:"a3-protect",targetId}
  ]);
  assert.equal(scalarResults.filter((item)=>item.ok).length,2,
    "As duas origens devem resolver suas habilidades: "+JSON.stringify(scalarResults));
  const protectedUnit=state.teams.find((team)=>team.members.some((unit)=>unit.id===targetId)).members.find((unit)=>unit.id===targetId);
  const field=kind==="damage_reduction"?"damageReduction":kind==="invulnerability"?"invulnerableUntil":kind==="shield"?"shield":"damageDealtReduction";
  assert.ok(protectedUnit[field]>0,"O estado escalar "+kind+" deve ser aplicado antes da morte da origem: "+JSON.stringify({scalarResults,protectedUnit,round:state.round,log:state.log.slice(-5)}));
  state.teams[1].chakra.Tai=1;
  const killerId=kind==="damage_dealt_reduction"?"b2":"b1";
  engine.commitTurn(state,1,[{characterId:killerId,abilityId:killerId+"-source-killer",targetId:"a1"}]);
  assert.equal(state.teams[0].members[0].alive,false,"A primeira origem deve morrer para acionar a terminação.");
  assert.equal(protectedUnit[field],kind==="invulnerability"?3:kind==="shield"?17:10,
    "A terminação deve remover a contribuição da primeira origem e preservar a segunda para "+kind+".");
  assert.ok(protectedUnit.sourceBoundStates.every((item)=>item.sourceId!=="a1"),
    "Nenhum estado escalar da origem morta pode permanecer em "+kind+".");
}
// Regressão: dano atrasado também pertence à habilidade que o originou e termina com a morte da fonte.
const delayedDeathAbility={id:"a1-delayed-death",character_variant_id:"a1",name:"Delayed Death Test",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const delayedDeathKiller={id:"b1-delayed-killer",character_variant_id:"b1",name:"Delayed Source Killer",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const delayedDeathData={characters,abilities:[delayedDeathAbility,delayedDeathKiller],interpretations:new Map([
  [delayedDeathAbility.id,{effects:[
    {type:"delayed_damage",target:"enemy",amount:30,duration:"1 turn",evidence:"30 delayed damage",review_status:"manually_reviewed"},
    {type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"ends when source dies",review_status:"manually_reviewed"}
  ]}],
  [delayedDeathKiller.id,{effects:[{type:"damage",target:"enemy",amount:100,evidence:"100 damage",review_status:"manually_reviewed"}]}]
])};
const delayedDeathState=engine.createMatch({...teams,data:delayedDeathData,maxHealth:100,maxRounds:8,seed:796});
delayedDeathState.teams[0].chakra.Tai=1;
assert.equal(engine.abilitySupport(delayedDeathAbility,delayedDeathData.interpretations.get(delayedDeathAbility.id)).supported,true,
  "Dano atrasado com regra de morte deve ser elegível quando sua origem está vinculada: "+JSON.stringify(engine.abilitySupport(delayedDeathAbility,delayedDeathData.interpretations.get(delayedDeathAbility.id))));
const delayedResults=engine.commitTurn(delayedDeathState,0,[{characterId:"a1",abilityId:delayedDeathAbility.id,targetId:"b1"}]);
assert.equal(delayedResults[0]?.ok,true,"A habilidade de dano atrasado deve resolver: "+JSON.stringify(delayedResults));
assert.equal(delayedDeathState.teams[1].members[0].hp,70,
  "O dano atrasado deve ser resolvido no início do próximo turno da equipe-alvo.");
assert.equal(delayedDeathState.teams[1].members[0].delayedDamage.length,0,
  "A fila de dano atrasado deve ser consumida na janela correta.");
delayedDeathState.teams[1].members[0].delayedDamage.push({
  sourceId:"a1",sourceAbilityId:delayedDeathAbility.id,amount:30,damageType:"damage",
  sourceSide:0,abilityName:delayedDeathAbility.name,dueOwnTurn:99
});
delayedDeathState.teams[1].chakra.Tai=1;
engine.commitTurn(delayedDeathState,1,[{characterId:"b1",abilityId:delayedDeathKiller.id,targetId:"a1"}]);
assert.equal(delayedDeathState.teams[0].members[0].alive,false,"A fonte do dano atrasado deve ser eliminada.");
assert.equal(delayedDeathState.teams[1].members[0].delayedDamage.length,0,
  "Dano atrasado pendente e vinculado à fonte morta deve ser removido.");

// Regressão: destruição de escudo elimina a contribuição rastreada e impede que a limpeza por morte a restaure.
const shieldLifecycleAbilities=[
  {id:"a1-shield",character_variant_id:"a1",name:"Source Shield",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"b1-shield-break",character_variant_id:"b1",name:"Shield Break",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]},
  {id:"b2-source-killer",character_variant_id:"b2",name:"Source Killer",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]}
];
const shieldLifecycleData={characters,abilities:shieldLifecycleAbilities,interpretations:new Map([
  ["a1-shield",{effects:[
    {type:"destructible_defense_gain",target:"ally",amount:20,duration:"3 turns",evidence:"20 destructible defense",review_status:"manually_reviewed"},
    {type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"ends when source dies",review_status:"manually_reviewed"}
  ]}],
  ["b1-shield-break",{effects:[{type:"destructible_defense_destruction",target:"enemy",evidence:"destroy destructible defense",review_status:"manually_reviewed"}]}],
  ["b2-source-killer",{effects:[{type:"damage",target:"enemy",amount:100,evidence:"100 damage",review_status:"manually_reviewed"}]}]
])};
const shieldLifecycleState=engine.createMatch({...teams,data:shieldLifecycleData,maxHealth:100,maxRounds:8,seed:797});
shieldLifecycleState.teams[0].chakra.Tai=1;
engine.commitTurn(shieldLifecycleState,0,[{characterId:"a1",abilityId:"a1-shield",targetId:"a2"}]);
const shieldTarget=shieldLifecycleState.teams[0].members.find((unit)=>unit.id==="a2");
assert.equal(shieldTarget.shield,20,"A habilidade de origem deve aplicar o escudo.");
shieldLifecycleState.teams[1].chakra.Tai=2;
engine.commitTurn(shieldLifecycleState,1,[
  {characterId:"b1",abilityId:"b1-shield-break",targetId:"a2"},
  {characterId:"b2",abilityId:"b2-source-killer",targetId:"a1"}
]);
assert.equal(shieldTarget.shield,0,"A destruição deve remover o escudo imediatamente.");
assert.equal(shieldTarget.sourceBoundStates.filter((item)=>item.kind==="shield").length,0,
  "O registro de autoria do escudo destruído também deve ser removido.");
assert.equal(shieldTarget.shield,0,"A morte da origem não pode restaurar um escudo que já foi destruído.");

// Regressão: desbloqueios temporários também carregam a habilidade de origem e são encerrados na morte.
const unlockDeathAbility={id:"a1-unlock-death",character_variant_id:"a1",name:"Unlock Before Death",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const unlockDeathKiller={id:"b1-unlock-killer",character_variant_id:"b1",name:"Unlock Killer",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const unlockDeathData={characters,abilities:[unlockDeathAbility,unlockDeathKiller],interpretations:new Map([
  [unlockDeathAbility.id,{effects:[
    {type:"ability_unlock",target:"self_ability",affected_ability_id:"a1-future-skill",evidence:"unlock future skill",review_status:"manually_reviewed"},
    {type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"ends when source dies",review_status:"manually_reviewed"}
  ]}],
  [unlockDeathKiller.id,{effects:[{type:"damage",target:"enemy",amount:100,evidence:"100 damage",review_status:"manually_reviewed"}]}]
])};
const unlockDeathState=engine.createMatch({...teams,data:unlockDeathData,maxHealth:100,maxRounds:8,seed:798});
unlockDeathState.teams[0].chakra.Tai=1;
engine.commitTurn(unlockDeathState,0,[{characterId:"a1",abilityId:unlockDeathAbility.id}]);
assert.equal(unlockDeathState.teams[0].members[0].abilityStates.length,1,
  "O desbloqueio temporário deve ser registrado com sua origem.");
assert.equal(unlockDeathState.teams[0].members[0].abilityStates[0].sourceAbilityId,unlockDeathAbility.id,
  "O estado de desbloqueio precisa guardar o ID da habilidade que o criou.");
unlockDeathState.teams[1].chakra.Tai=1;
engine.commitTurn(unlockDeathState,1,[{characterId:"b1",abilityId:unlockDeathKiller.id,targetId:"a1"}]);
assert.equal(unlockDeathState.teams[0].members[0].alive,false,"A origem do desbloqueio deve morrer.");
assert.equal(unlockDeathState.teams[0].members[0].abilityStates.length,0,
  "O desbloqueio ligado à habilidade que terminou deve ser removido.");


// Regressão: dano contínuo com ticks no início do turno do alvo, duração finita e expiração.
const dotAbility={id:"a1-dot",character_variant_id:"a1",name:"Periodic Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const dotInterpretation={effects:[{type:"damage_over_time",target:"enemy",amount:10,duration:"2 turns",evidence:"10 damage each turn",review_status:"manually_reviewed"}]};
const dotData={characters,abilities:[dotAbility],interpretations:new Map([[dotAbility.id,dotInterpretation]])};
assert.equal(engine.abilitySupport(dotAbility,dotInterpretation).supported,true,
  "Dano contínuo numérico com alvo e duração explícitos deve ser elegível.");
const dotState=engine.createMatch({...teams,data:dotData,maxHealth:100,maxRounds:8,seed:901});
dotState.teams[0].chakra.Tai=1;
const dotResult=engine.commitTurn(dotState,0,[{characterId:"a1",abilityId:dotAbility.id,targetId:"b1"}]);
assert.equal(dotResult[0]?.ok,true,"Dano contínuo deve ser aplicado sem erro.");
assert.equal(dotState.teams[1].members[0].hp,90,"Primeiro tick ocorre no início do primeiro turno do alvo.");
assert.equal(dotState.teams[1].members[0].damageOverTime.length,1,"O efeito deve permanecer após o primeiro tick.");
assert.equal(dotState.teams[1].members[0].damageOverTime[0].remainingTicks,1,"A duração deve decrementar por turno do alvo.");
engine.commitTurn(dotState,1,[]);
engine.commitTurn(dotState,0,[]);
assert.equal(dotState.teams[1].members[0].hp,80,"Segundo tick ocorre no próximo turno do alvo.");
assert.equal(dotState.teams[1].members[0].damageOverTime.length,0,"O efeito finito termina após o último tick.");

// Regressão: dano contínuo em área aplica um registro independente a cada inimigo vivo.
const areaDotAbility={...dotAbility,id:"a1-area-dot",name:"Area Periodic Strike"};
const areaDotInterpretation={effects:[{type:"damage_over_time",target:"all_enemies",amount:5,duration:"2 turns",damage_type:"affliction",evidence:"5 affliction damage each turn",review_status:"manually_reviewed"}]};
const areaDotData={characters,abilities:[areaDotAbility],interpretations:new Map([[areaDotAbility.id,areaDotInterpretation]])};
assert.equal(engine.abilitySupport(areaDotAbility,areaDotInterpretation).supported,true,
  "Dano contínuo em área com tipo explícito deve ser elegível.");
const areaDotState=engine.createMatch({...teams,data:areaDotData,maxHealth:100,maxRounds:8,seed:902});
areaDotState.teams[0].chakra.Tai=1;
areaDotState.teams[1].members.forEach((unit)=>{unit.shield=20;unit.shieldUntil=8;});
engine.commitTurn(areaDotState,0,[{characterId:"a1",abilityId:areaDotAbility.id}]);
assert.deepEqual(areaDotState.teams[1].members.map((unit)=>unit.hp),[95,95,95],
  "Affliction contínua deve atingir todos os inimigos e não ser absorvida por defesa destrutível.");
assert.deepEqual(areaDotState.teams[1].members.map((unit)=>unit.shield),[20,20,20],
  "Affliction contínua não deve consumir escudos quando a regra de dano affliction os ignora.");

// Regressão: efeito permanente vinculado à fonte termina quando ela morre.
const dotDeathAbility={...dotAbility,id:"a1-dot-death",name:"Permanent Venom"};
const dotDeathKiller={...abilities.find((item)=>item.id==="b1-hit"),id:"b1-dot-killer",name:"Source Killer"};
const dotDeathInterpretation={effects:[
  {type:"damage_over_time",target:"enemy",amount:4,duration:"permanente",damage_type:"affliction",evidence:"4 permanent affliction damage",review_status:"manually_reviewed"},
  {type:"effect_termination",target:"all_targets",trigger:"morte do usuário",evidence:"ends when source dies",review_status:"manually_reviewed"}
]};
const dotDeathKillerInterpretation={effects:[{type:"damage",target:"enemy",amount:100,evidence:"100 damage",review_status:"manually_reviewed"}]};
const dotDeathData={characters,abilities:[dotDeathAbility,dotDeathKiller],interpretations:new Map([
  [dotDeathAbility.id,dotDeathInterpretation],[dotDeathKiller.id,dotDeathKillerInterpretation]
])};
assert.equal(engine.abilitySupport(dotDeathAbility,dotDeathInterpretation).supported,true,
  "Dano contínuo permanente com encerramento explícito por morte deve ser elegível.");
const dotDeathState=engine.createMatch({...teams,data:dotDeathData,maxHealth:100,maxRounds:8,seed:903});
dotDeathState.teams[0].chakra.Tai=1;
engine.commitTurn(dotDeathState,0,[{characterId:"a1",abilityId:dotDeathAbility.id,targetId:"b1"}]);
assert.equal(dotDeathState.teams[1].members[0].damageOverTime.length,1,"O efeito permanente deve ser registrado.");
dotDeathState.teams[1].chakra.Tai=3;
engine.commitTurn(dotDeathState,1,[{characterId:"b1",abilityId:dotDeathKiller.id,targetId:"a1"}]);
assert.equal(dotDeathState.teams[0].members[0].alive,false,"A fonte do efeito deve morrer no teste.");
assert.equal(dotDeathState.teams[1].members[0].damageOverTime.length,0,
  "A morte da fonte deve remover somente o dano contínuo ligado à habilidade encerrada.");

// Regressão: duração e valor ambíguos continuam bloqueados.
const ambiguousDot={...dotAbility,id:"a1-ambiguous-dot",name:"Ambiguous Periodic"};
assert.equal(engine.abilitySupport(ambiguousDot,{effects:[{type:"damage_over_time",target:"enemy",amount:10,duration:"por turno",evidence:"10 damage",review_status:"manually_reviewed"}]}).supported,false,
  "Dano contínuo sem duração operacional explícita permanece bloqueado.");
assert.equal(engine.abilitySupport(ambiguousDot,{effects:[{type:"damage_over_time",target:"enemy",amount:"10 / 2 turns",duration:"2 turns",evidence:"10 damage",review_status:"manually_reviewed"}]}).supported,false,
  "Valores compostos não normalizados permanecem bloqueados.");


// Regressão: Action é classe temporal normal da habilidade, não sinônimo de passiva ou delayed.
const actionClassAbility={...dotAbility,id:"a1-action-class",name:"Action Class Attack",effect_type:["Physical","Action","Melee"]};
const actionClassInterpretation={effects:[{type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"}]};
assert.equal(engine.abilitySupport(actionClassAbility,actionClassInterpretation).supported,true,
  "Habilidades da classe Action com efeitos reproduzidos não podem ser bloqueadas por sua classe.");
const passiveClassAbility={...actionClassAbility,id:"a1-passive-class",name:"Passive Class Attack",effect_type:["Physical","Passive"]};
assert.equal(engine.abilitySupport(passiveClassAbility,actionClassInterpretation).supported,false,
  "Habilidades Passive permanecem bloqueadas até a implementação do ciclo passivo.");
const delayedClassAbility={...actionClassAbility,id:"a1-delayed-class",name:"Delayed Class Attack",effect_type:["Physical","Delayed"]};
assert.equal(engine.abilitySupport(delayedClassAbility,actionClassInterpretation).supported,false,
  "Habilidades Delayed permanecem bloqueadas até a implementação de seus gatilhos.");


// Regressão: redução de chakra aleatório atinge somente as habilidades nomeadas e dura o próximo turno próprio.
const costReducer={id:"a1-cost-reducer",character_variant_id:"a1",name:"Cost Reducer",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Action"]};
const expensiveSkill={id:"a1-expensive",character_variant_id:"a1",name:"Expensive",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random","Random"]},effect_type:["Physical","Instant"]};
const costReductionInterpretation={effects:[{type:"cost_reduction",target:"self_abilities",amount:1,resource:"random chakra",affected_abilities:["Expensive"],duration:"next turn",evidence:"Expensive costs 1 less random chakra next turn",review_status:"manually_reviewed"}]};
const expensiveInterpretation={effects:[{type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}]};
const costData={characters,abilities:[costReducer,expensiveSkill],interpretations:new Map([
  [costReducer.id,costReductionInterpretation],[expensiveSkill.id,expensiveInterpretation]
])};
assert.equal(engine.abilitySupport(costReducer,costReductionInterpretation).supported,true,
  "Redução de custo com alvo nomeado, quantidade e janela explícitos deve ser elegível.");
const costState=engine.createMatch({...teams,data:costData,maxHealth:100,maxRounds:8,seed:904});
costState.teams[0].chakra={Tai:1,Blood:1,Nin:1,Gen:0};
engine.commitTurn(costState,0,[{characterId:"a1",abilityId:costReducer.id}]);
assert.equal(costState.teams[0].members[0].costModifiers.length,1,"O modificador deve ser vinculado à habilidade nomeada.");
assert.equal(costState.teams[0].members[0].costModifiers[0].abilityId,expensiveSkill.id,
  "A redução não pode alterar habilidades que não foram nomeadas.");
engine.commitTurn(costState,1,[]);
engine.commitTurn(costState,0,[{characterId:"a1",abilityId:expensiveSkill.id,targetId:"b1"}]);
assert.equal(costState.teams[0].chakraSpent,2,
  "A habilidade de custo 2 deve consumir apenas 1 chakra aleatório após a redução.");
assert.equal(costState.teams[0].members[0].costModifiers.length,1,
  "O modificador continua válido durante o turno próprio em que foi concedido.");

// Regressão: redução não remove custos fixos e nunca reduz custo aleatório abaixo de zero.
const mixedCostAbility={...expensiveSkill,id:"a1-mixed-cost",name:"Mixed Cost",chakra_cost:{energy:["Tai","Random"]}};
const mixedCostInterpretation={effects:[{type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}]};
const mixedCostData={characters,abilities:[costReducer,mixedCostAbility],interpretations:new Map([
  [costReducer.id,{effects:[{type:"cost_reduction",target:"self_abilities",amount:3,resource:"random chakra",affected_ability:"Mixed Cost",duration:"next turn",evidence:"3 random chakra less",review_status:"manually_reviewed"}]}],
  [mixedCostAbility.id,mixedCostInterpretation]
])};
const mixedCostState=engine.createMatch({...teams,data:mixedCostData,maxHealth:100,maxRounds:8,seed:905});
mixedCostState.teams[0].chakra={Tai:1,Blood:1,Nin:1,Gen:0};
engine.commitTurn(mixedCostState,0,[{characterId:"a1",abilityId:costReducer.id}]);
engine.commitTurn(mixedCostState,1,[]);
engine.commitTurn(mixedCostState,0,[{characterId:"a1",abilityId:mixedCostAbility.id,targetId:"b1"}]);
assert.equal(mixedCostState.teams[0].chakraSpent,2,
  "A redução não pode remover o custo fixo nem criar custo negativo.");


const teamWideCostReduction={...costReducer,id:"a1-team-wide-reducer",name:"Team Wide Reducer"};
assert.equal(engine.abilitySupport(teamWideCostReduction,{effects:[{type:"cost_reduction",target:"self_all_abilities",amount:1,resource:"random_chakra",duration:"2 turns",evidence:"all own abilities cost 1 less random chakra for 2 turns",review_status:"manually_reviewed"}]}).supported,true,
  "Redução temporária de custo em todas as habilidades próprias deve ser reconhecida.");

console.log("Simulador validado: economia de chakra, uma habilidade por ninja, dano, stun, cooldown, defesa e lotes IA vs IA.");
console.log("Cobertura atual do simulador:", supportedRealAbilities.length, "/", realAbilities.length, "habilidades elegíveis sem efeitos fora do escopo.");


// Regressão: stacks nomeados explicitamente funcionam como contadores genéricos, não apenas Bone Spikes/Web Stack.
const rainStackBuilder={id:"a1-rain-stack",character_variant_id:"a1",name:"Rain Stack Builder",status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Physical","Action"]};
const rainStackBlast={id:"a1-rain-blast",character_variant_id:"a1",name:"Rain Stack Blast",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const rainStackData={characters,abilities:[rainStackBuilder,rainStackBlast],interpretations:new Map([
  [rainStackBuilder.id,{effects:[{type:"stack_gain",target:"self",amount:2,resource:"Rain Stack",evidence:"gain 2 Rain Stack",review_status:"manually_reviewed"}]}],
  [rainStackBlast.id,{effects:[{type:"conditional_damage",target:"all_enemies",amount:10,damage_type:"affliction",trigger:"por cada Rain Stack atual de Yota",evidence:"10 affliction damage per current Rain Stack",review_status:"manually_reviewed"}]}]
])};
assert.equal(engine.abilitySupport(rainStackBuilder,rainStackData.interpretations.get(rainStackBuilder.id)).supported,true,
  "Acúmulo explícito de recurso nomeado deve usar o contador genérico.");
assert.equal(engine.abilitySupport(rainStackBlast,rainStackData.interpretations.get(rainStackBlast.id)).supported,true,
  "Dano em área escalado pelo stack atual do próprio usuário deve ser elegível.");
const rainStackState=engine.createMatch({...teams,data:rainStackData,maxHealth:100,maxRounds:8,seed:906});
rainStackState.teams[0].chakra.Tai=1;
engine.commitTurn(rainStackState,0,[{characterId:"a1",abilityId:rainStackBuilder.id}]);
assert.equal(rainStackState.teams[0].members[0].stacks.find(x=>x.name==="Rain Stack")?.count,2,
  "O contador deve armazenar a quantidade acumulada do recurso nomeado.");
rainStackState.teams[0].chakra.Nin=1;
engine.commitTurn(rainStackState,1,[]);
engine.commitTurn(rainStackState,0,[{characterId:"a1",abilityId:rainStackBlast.id}]);
assert.deepEqual(rainStackState.teams[1].members.map(x=>x.hp),[80,80,80],
  "Cada inimigo deve receber 10 de dano affliction por cada um dos 2 Rain Stacks do usuário.");


// Regressão: bônus condicional exige que o stun venha da habilidade nomeada, não de qualquer stun.
const namedStun={id:"a1-starch-syrup",character_variant_id:"a1",name:"Starch Syrup Capturing Field",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const namedStunBonus={id:"a1-mace-crush",character_variant_id:"a1",name:"Mace Crush",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant","Melee"]};
const namedStunData={characters,abilities:[namedStun,namedStunBonus],interpretations:new Map([
  [namedStun.id,{effects:[{type:"stun",target:"enemy",scope:["offensive"],duration:"2 turns",evidence:"stun target for 2 turns",review_status:"manually_reviewed"}]}],
  [namedStunBonus.id,{effects:[{type:"conditional_damage_bonus",target:"enemy",amount:10,trigger:"alvo atordoado por Starch Syrup Capturing Field",evidence:"10 extra damage to target stunned by Starch Syrup Capturing Field",review_status:"manually_reviewed"}]}]
])};
assert.equal(engine.abilitySupport(namedStunBonus,namedStunData.interpretations.get(namedStunBonus.id)).supported,true,
  "Bônus condicionado ao stun de habilidade nomeada deve ser elegível quando a habilidade existe e aplica stun.");
const namedStunState=engine.createMatch({...teams,data:namedStunData,maxHealth:100,maxRounds:8,seed:907});
namedStunState.teams[0].chakra.Tai=1;
engine.commitTurn(namedStunState,0,[{characterId:"a1",abilityId:namedStun.id,targetId:"b1"}]);
assert.equal(namedStunState.teams[1].members[0].stunned[0].sourceAbilityId,namedStun.id,
  "O estado de stun deve preservar a habilidade que o aplicou.");
engine.commitTurn(namedStunState,1,[]);
namedStunState.teams[0].chakra.Nin=1;
engine.commitTurn(namedStunState,0,[{characterId:"a1",abilityId:namedStunBonus.id,targetId:"b1"}]);
assert.equal(namedStunState.teams[1].members[0].hp,90,
  "Mace Crush deve causar 10 de dano quando o alvo está atordoado pela habilidade exigida.");


// Regressão: bônus de dano escala em faixas de vida atualmente perdida pelo usuário.
const lostHealthStrike={id:"b1-lost-health-strike",character_variant_id:"b1",name:"Heavy Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant","Melee"]};
const irukaShuriken={id:"a1-shuriken-throw",character_variant_id:"a1",name:"Shuriken Throw",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant","Ranged"]};
const lostHealthData={characters,abilities:[lostHealthStrike,irukaShuriken],interpretations:new Map([
  [lostHealthStrike.id,{effects:[{type:"damage",target:"enemy",amount:30,evidence:"30 damage",review_status:"manually_reviewed"}]}],
  [irukaShuriken.id,{effects:[
    {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"},
    {type:"conditional_damage_bonus",target:"enemy",amount:10,trigger:"a cada 30 de vida que Iruka tiver perdido",evidence:"10 extra damage per 30 health lost",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(irukaShuriken,lostHealthData.interpretations.get(irukaShuriken.id)).supported,true,
  "Bônus por faixas explícitas de vida perdida deve ser elegível.");
const lostHealthState=engine.createMatch({...teams,data:lostHealthData,maxHealth:100,maxRounds:8,seed:908});
engine.commitTurn(lostHealthState,0,[]);
lostHealthState.teams[1].chakra.Tai=1;
engine.commitTurn(lostHealthState,1,[{characterId:"b1",abilityId:lostHealthStrike.id,targetId:"a1"}]);
assert.equal(lostHealthState.teams[0].members[0].hp,70,
  "O golpe inimigo deve deixar exatamente 30 de vida perdida para o teste de faixa.");
lostHealthState.teams[0].chakra.Nin=1;
engine.commitTurn(lostHealthState,0,[{characterId:"a1",abilityId:irukaShuriken.id,targetId:"b1"}]);
assert.equal(lostHealthState.teams[1].members[0].hp,70,
  "Shuriken Throw deve causar 20 base + 10 por uma faixa de 30 de vida perdida.");


// Regressão: bônus proporcional à defesa destrutível atual do usuário.
const shieldBuilder={id:"a1-susanoo-defense",character_variant_id:"a1",name:"Susanoo Defense",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const shieldScalingAttack={id:"a1-susanoo-arrow",character_variant_id:"a1",name:"Susano'o Arrow",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant","Ranged"]};
const shieldScalingData={characters,abilities:[shieldBuilder,shieldScalingAttack],interpretations:new Map([
  [shieldBuilder.id,{effects:[{type:"destructible_defense_gain",target:"self",amount:20,duration:"3 turns",evidence:"gain 20 destructible defense for 3 turns",review_status:"manually_reviewed"}]}],
  [shieldScalingAttack.id,{effects:[
    {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"},
    {type:"conditional_damage_bonus",target:"enemy",amount:5,trigger:"cada 10 pontos de defesa destrutível de Sasuke Susano'o",evidence:"5 extra damage for every 10 destructible defense",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(shieldScalingAttack,shieldScalingData.interpretations.get(shieldScalingAttack.id)).supported,true,
  "Bônus proporcional à defesa destrutível deve ser elegível.");
const shieldScalingState=engine.createMatch({...teams,data:shieldScalingData,maxHealth:100,maxRounds:8,seed:909});
shieldScalingState.teams[0].chakra.Tai=1;
engine.commitTurn(shieldScalingState,0,[{characterId:"a1",abilityId:shieldBuilder.id}]);
assert.equal(shieldScalingState.teams[0].members[0].shield,20,
  "A habilidade preparatória deve conceder 20 pontos de defesa destrutível.");
engine.commitTurn(shieldScalingState,1,[]);
shieldScalingState.teams[0].chakra.Nin=1;
engine.commitTurn(shieldScalingState,0,[{characterId:"a1",abilityId:shieldScalingAttack.id,targetId:"b1"}]);
assert.equal(shieldScalingState.teams[1].members[0].hp,70,
  "Susano'o Arrow deve causar 20 base + 10 por 20 pontos de defesa destrutível.");


// Regressão: dano condicional por limiar de vida atinge apenas inimigos elegíveis.
const kunaiGrenade={id:"a1-kunai-grenade",character_variant_id:"a1",name:"Kunai Grenade",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const thresholdData={characters,abilities:[kunaiGrenade],interpretations:new Map([
  [kunaiGrenade.id,{effects:[{type:"conditional_damage",target:"enemies",amount:5,damage_type:"affliction",trigger:"inimigo com 35 de vida ou menos",evidence:"5 affliction damage to enemies with 35 health or less",review_status:"manually_reviewed"}]}]
])};
assert.equal(engine.abilitySupport(kunaiGrenade,thresholdData.interpretations.get(kunaiGrenade.id)).supported,true,
  "Dano affliction com limiar explícito de vida deve ser elegível.");
const thresholdState=engine.createMatch({...teams,data:thresholdData,maxHealth:100,maxRounds:8,seed:910});
thresholdState.teams[1].members[0].hp=35;
thresholdState.teams[1].members[1].hp=36;
thresholdState.teams[1].members[2].hp=20;
thresholdState.teams[0].chakra.Tai=1;
engine.commitTurn(thresholdState,0,[{characterId:"a1",abilityId:kunaiGrenade.id}]);
assert.deepEqual(thresholdState.teams[1].members.map(x=>x.hp),[30,36,15],
  "O dano condicional deve atingir os inimigos com 35 ou menos, sem atingir o que tem 36.");


// Regressão: aumento temporário de custo nas habilidades do inimigo.
const chakraTax={id:"a1-chakra-tax",character_variant_id:"a1",name:"Chakra Tax",status:"confirmed",cooldown:"1",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const costIncreaseData={characters,abilities:[chakraTax,...abilities],interpretations:new Map([
  [chakraTax.id,{effects:[{type:"cost_increase",target:"enemy_abilities",amount:1,resource:"random chakra",duration:"2 turns",evidence:"enemy abilities cost 1 additional random chakra for 2 turns",review_status:"manually_reviewed"}]}],
  ...Array.from(interpretations.entries())
])};
assert.equal(engine.abilitySupport(chakraTax,costIncreaseData.interpretations.get(chakraTax.id)).supported,true,
  "Aumento temporário de custo das habilidades inimigas deve ser elegível.");
const costIncreaseState=engine.createMatch({...teams,data:costIncreaseData,maxHealth:100,maxRounds:8,seed:911});
costIncreaseState.teams[0].chakra.Tai=1;
engine.commitTurn(costIncreaseState,0,[{characterId:"a1",abilityId:chakraTax.id,targetId:"b1"}]);
assert.deepEqual(
  Array.from(costIncreaseState.teams[1].members[0].costModifiers, x=>x.abilityId).sort(),
  ["b1-hit"],
  "O aumento de custo deve ser aplicado às habilidades do alvo inimigo."
);

// Regressão: cura adicional calculada pela vida perdida antes da cura base.
const lostHealthHeal={id:"a1-lost-health-heal",character_variant_id:"a1",name:"Fiery Spirit",status:"confirmed",cooldown:"1",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const lostHealthHealData={characters,abilities:[lostHealthHeal],interpretations:new Map([
  [lostHealthHeal.id,{effects:[
    {type:"healing",target:"self",amount:10,evidence:"heal 10 health",review_status:"manually_reviewed"},
    {type:"conditional_healing_bonus",target:"self",amount:10,trigger:"a cada 25 de vida que Lee tenha perdido",evidence:"heal 10 extra per 25 health lost",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(lostHealthHeal,lostHealthHealData.interpretations.get(lostHealthHeal.id)).supported,true,
  "Cura adicional por faixas explícitas de vida perdida deve ser elegível.");
const lostHealthHealState=engine.createMatch({...teams,data:lostHealthHealData,maxHealth:100,maxRounds:8,seed:912});
lostHealthHealState.teams[0].members[0].hp=50;
lostHealthHealState.teams[0].chakra.Tai=1;
engine.commitTurn(lostHealthHealState,0,[{characterId:"a1",abilityId:lostHealthHeal.id}]);
assert.equal(lostHealthHealState.teams[0].members[0].hp,80,
  "Com 50 de vida perdida, a cura deve restaurar 10 base + 20 adicionais.");


// Regressão: imunidade total e imunidade específica a dano affliction.
const totalDamageGuard={id:"a1-total-damage-guard",character_variant_id:"a1",name:"Total Damage Guard",status:"confirmed",cooldown:"1",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const afflictionGuard={id:"a3-affliction-guard",character_variant_id:"a3",name:"Affliction Guard",status:"confirmed",cooldown:"1",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const afflictionStrike={id:"b2-affliction-strike",character_variant_id:"b2",name:"Affliction Strike",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Affliction","Instant","Ranged"]};
const immunityData={characters,abilities:[totalDamageGuard,afflictionGuard,afflictionStrike,...abilities],interpretations:new Map([
  [totalDamageGuard.id,{effects:[{type:"damage_immunity",target:"ally",duration:"1 turn",scope:"todo dano",evidence:"ally ignores all damage",review_status:"manually_reviewed"}]}],
  [afflictionGuard.id,{effects:[{type:"damage_immunity",target:"self",duration:"1 turn",scope:"dano affliction",evidence:"ignore affliction damage",review_status:"manually_reviewed"}]}],
  [afflictionStrike.id,{effects:[{type:"damage",target:"enemy",amount:20,damage_type:"affliction",evidence:"20 affliction damage",review_status:"manually_reviewed"}]}],
  ...Array.from(interpretations.entries())
])};
assert.equal(engine.abilitySupport(totalDamageGuard,immunityData.interpretations.get(totalDamageGuard.id)).supported,true,
  "Imunidade total a dano deve ser elegível.");
assert.equal(engine.abilitySupport(afflictionGuard,immunityData.interpretations.get(afflictionGuard.id)).supported,true,
  "Imunidade específica a dano affliction deve ser elegível.");
const immunityState=engine.createMatch({...teams,data:immunityData,maxHealth:100,maxRounds:8,seed:913});
immunityState.teams[0].chakra.Tai=2;
immunityState.teams[0].chakra.Blood=1;
engine.commitTurn(immunityState,0,[
  {characterId:"a1",abilityId:totalDamageGuard.id,targetId:"a2"},
  {characterId:"a3",abilityId:afflictionGuard.id}
]);
immunityState.teams[1].chakra.Tai=1;
immunityState.teams[1].chakra.Blood=1;
engine.commitTurn(immunityState,1,[
  {characterId:"b1",abilityId:"b1-hit",targetId:"a2"},
  {characterId:"b2",abilityId:afflictionStrike.id,targetId:"a3"}
]);
assert.equal(immunityState.teams[0].members[1].hp,100,
  "Imunidade total deve bloquear dano físico no aliado protegido.");
assert.equal(immunityState.teams[0].members[2].hp,100,
  "Imunidade affliction deve bloquear apenas o dano desse tipo.");


// Regressão: dano próprio letal e não letal como custo explícito da habilidade.
const lifeTransfer={id:"a1-life-transfer",character_variant_id:"a1",name:"Life Transfer",status:"confirmed",cooldown:"1",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const selfDamageData={characters,abilities:[lifeTransfer,...abilities],interpretations:new Map([
  [lifeTransfer.id,{effects:[
    {type:"healing",target:"ally",amount:25,evidence:"heal ally 25",review_status:"manually_reviewed"},
    {type:"self_damage",target:"self",amount:25,evidence:"25 damage to self",review_status:"manually_reviewed"}
  ]}],
  ...Array.from(interpretations.entries())
])};
assert.equal(engine.abilitySupport(lifeTransfer,selfDamageData.interpretations.get(lifeTransfer.id)).supported,true,
  "Dano próprio como custo de habilidade deve ser elegível junto da cura no aliado.");
const selfDamageState=engine.createMatch({...teams,data:selfDamageData,maxHealth:100,maxRounds:8,seed:914});
selfDamageState.teams[0].members[0].hp=80;
selfDamageState.teams[0].members[1].hp=50;
selfDamageState.teams[0].chakra.Tai=1;
engine.commitTurn(selfDamageState,0,[{characterId:"a1",abilityId:lifeTransfer.id,targetId:"a2"}]);
assert.equal(selfDamageState.teams[0].members[0].hp,55,
  "Life Transfer deve cobrar 25 de vida da própria usuária.");
assert.equal(selfDamageState.teams[0].members[1].hp,75,
  "Life Transfer deve curar 25 de vida do aliado selecionado.");

const nonlethalCost={id:"a1-nonlethal-cost",character_variant_id:"a1",name:"Nonlethal Cost",status:"confirmed",cooldown:"1",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const nonlethalData={characters,abilities:[nonlethalCost],interpretations:new Map([
  [nonlethalCost.id,{effects:[{type:"self_damage",target:"self",amount:5,damage_type:"affliction",evidence:"5 affliction damage; cannot kill the user",limitations:["O dano não pode matar o usuário."],review_status:"manually_reviewed"}]}]
])};
assert.equal(engine.abilitySupport(nonlethalCost,nonlethalData.interpretations.get(nonlethalCost.id)).supported,true,
  "Dano próprio explicitamente não letal deve ser elegível.");
const nonlethalState=engine.createMatch({...teams,data:nonlethalData,maxHealth:100,maxRounds:8,seed:915});
nonlethalState.teams[0].members[0].hp=3;
nonlethalState.teams[0].chakra.Tai=1;
engine.commitTurn(nonlethalState,0,[{characterId:"a1",abilityId:nonlethalCost.id}]);
assert.equal(nonlethalState.teams[0].members[0].hp,1,
  "Dano próprio não letal deve deixar o usuário com 1 de vida, nunca eliminá-lo.");
assert.equal(nonlethalState.teams[0].members[0].alive,true,
  "O custo não letal não pode eliminar o usuário.");


// Limpeza de efeitos ofensivos: remover estados rastreados de origem inimiga,
// sem apagar buffs próprios nem confundir limpeza de efeitos com remoção de skills.
const cleanseAbility={id:"a2-cleanse",character_variant_id:"a2",name:"Offensive Effect Cleanse",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const ownBuffAbility={id:"a3-cleanse-buff",character_variant_id:"a3",name:"Own Guard",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const enemyStunAbility={id:"b1-cleanse-stun",character_variant_id:"b1",name:"Enemy Stun",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const cleanseInterpretations=new Map([
  [cleanseAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"effect_removal",target:"ally",evidence:"remove todos os efeitos ofensivos",review_status:"manually_reviewed"}
  ]}],
  [ownBuffAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage_reduction",target:"self",amount:10,duration:"3 turnos",evidence:"10 damage reduction for 3 turns",review_status:"manually_reviewed"}
  ]}],
  [enemyStunAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"stun",target:"enemy",scope:["all"],duration:"2 turnos",evidence:"stun all abilities for 2 turns",review_status:"manually_reviewed"},
    {type:"effect_suppression",target:"enemy",scope:"non_damage_effects",ability_scope:"offensive",duration:"2 turnos",
      trigger:"próxima habilidade ofensiva do alvo",evidence:"anula efeitos não-danosos da próxima habilidade ofensiva",review_status:"manually_reviewed"}
  ]}]
]);
const cleanseData={characters,abilities:[cleanseAbility,ownBuffAbility,enemyStunAbility],interpretations:cleanseInterpretations};
assert.equal(engine.abilitySupport(cleanseAbility,cleanseInterpretations.get(cleanseAbility.id)).supported,true,
  "Limpeza imediata e explícita de efeitos ofensivos próprios deve ser elegível.");
const ownAbilityRemovalSupport=engine.abilitySupport(cleanseAbility,{effects:[
  {type:"effect_removal",target:"ally",scope:"habilidades ofensivas próprias",evidence:"remove habilidades ofensivas",review_status:"manually_reviewed"}
]});
assert.equal(ownAbilityRemovalSupport.supported,true,
  "Remoção explícita de habilidades ofensivas deve ser elegível como mecânica própria, distinta da limpeza de estados.");
assert.equal(ownAbilityRemovalSupport.effects[0].scope,"offensive_abilities",
  "O escopo de remoção de habilidades não pode ser interpretado como limpeza de efeitos.");
assert.equal(engine.abilitySupport(cleanseAbility,{effects:[
  {type:"effect_removal",target:"ally",evidence:"remove todos os efeitos ofensivos",trigger:"Kamui usada no aliado durante Tobi Sharingan",review_status:"manually_reviewed"}
]}).supported,false,
  "Limpeza condicionada a outra habilidade não pode ser executada como efeito imediato.");
assert.equal(engine.abilitySupport(cleanseAbility,{effects:[
  {type:"effect_removal",target:"enemy",scope:"all_offensive_effects",evidence:"remove todos os efeitos ofensivos",review_status:"manually_reviewed"}
]}).supported,false,
  "Limpeza genérica de efeitos ofensivos não pode ser aplicada ao inimigo; esse escopo é reservado ao próprio usuário ou aliado.");
const cleanseState=engine.createMatch({...teams,data:cleanseData,maxHealth:100,maxRounds:8,seed:916});
cleanseState.teams[0].chakra.Tai=1;
engine.commitTurn(cleanseState,0,[{characterId:"a3",abilityId:ownBuffAbility.id,targetId:"a3"}]);
engine.commitTurn(cleanseState,1,[{characterId:"b1",abilityId:enemyStunAbility.id,targetId:"a1"}]);
assert.equal(cleanseState.teams[0].members[0].stunned.length,1,
  "O stun aplicado pelo adversário deve ficar registrado no alvo.");
assert.equal(cleanseState.teams[0].members[2].damageReduction,10,
  "O buff próprio precisa permanecer ativo antes da limpeza.");
// Efeitos aliados e estados sem origem comprovada devem ser preservados.
cleanseState.teams[0].members[0].stacks.push(
  {name:"Ally Stack",count:1,sourceId:"a3",sourceSide:0,sourceAbilityId:"ally-stack"},
  {name:"Unknown Origin",count:1}
);
engine.commitTurn(cleanseState,0,[{characterId:"a2",abilityId:cleanseAbility.id,targetId:"a1"}]);
assert.equal(cleanseState.teams[0].members[0].stunned.length,0,
  "A limpeza deve remover o stun ofensivo aplicado pelo adversário.");
assert.equal(cleanseState.teams[0].members[0].effectSuppressions.length,0,
  "A limpeza de efeitos ofensivos também deve remover a supressão hostil de efeitos não-danosos.");
assert.equal(cleanseState.teams[0].members[2].damageReduction,10,
  "A limpeza não pode apagar buffs próprios nem estados de origem aliada.");
assert.deepEqual(Array.from(cleanseState.teams[0].members[0].stacks,entry=>entry.name),
  ["Ally Stack","Unknown Origin"],
  "A limpeza deve preservar estados de aliados e entradas cuja origem não está comprovada.");
assert.ok(cleanseState.log.some((entry)=>entry.type==="action" &&
  entry.ability==="Offensive Effect Cleanse" &&
  entry.outcomes.some((outcome)=>/efeito\(s\) ofensivo\(s\) removido\(s\)/.test(outcome.value))),
  "O log deve registrar a quantidade de efeitos ofensivos removidos.");


// Imunidade a efeitos não-danosos: não equivale a invulnerabilidade.
// A proteção deve impedir stun inimigo, mas não pode anular dano direto.
const effectImmunityAbility={id:"a1-effect-immunity",character_variant_id:"a1",name:"Inner Sakura",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const effectImmunityStunAbility={id:"b1-immunity-stun",character_variant_id:"b1",name:"Incoming Stun",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const effectImmunityDamageAbility={id:"b2-immunity-damage",character_variant_id:"b2",name:"Incoming Damage",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const effectImmunityInterpretations=new Map([
  [effectImmunityAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"effect_immunity",target:"self",duration:"2 turnos",evidence:"ignorar todos os efeitos exceto dano",review_status:"manually_reviewed"}
  ]}],
  [effectImmunityStunAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"stun",target:"enemy",scope:["all"],duration:"1 turno",evidence:"stun all abilities",review_status:"manually_reviewed"}
  ]}],
  [effectImmunityDamageAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}
  ]}]
]);
const effectImmunityData={characters,abilities:[effectImmunityAbility,effectImmunityStunAbility,effectImmunityDamageAbility],interpretations:effectImmunityInterpretations};
assert.equal(engine.abilitySupport(effectImmunityAbility,effectImmunityInterpretations.get(effectImmunityAbility.id)).supported,true,
  "Imunidade explícita a todos os efeitos exceto dano deve ser elegível.");
assert.equal(engine.abilitySupport(effectImmunityAbility,{effects:[
  {type:"effect_immunity",target:"self",duration:"1 turno",trigger:"reuso durante Eternal Mangekyou",evidence:"ignorar",review_status:"manually_reviewed"}
]}).supported,false,
  "Imunidade condicionada a reuso/estado não pode ser ativada como proteção imediata.");
assert.equal(engine.abilitySupport(effectImmunityAbility,{effects:[
  {type:"effect_immunity",target:"self_abilities",scope:"efeitos não-danosos",duration:"4 turnos",evidence:"não podem ser ignorados",review_status:"manually_reviewed"}
]}).supported,false,
  "Proteção para que os próprios efeitos não sejam ignorados é uma mecânica diferente de imunidade recebida.");
const effectImmunityState=engine.createMatch({...teams,data:effectImmunityData,maxHealth:100,maxRounds:8,seed:917});
effectImmunityState.teams[0].chakra.Tai=1;
engine.commitTurn(effectImmunityState,0,[{characterId:"a1",abilityId:effectImmunityAbility.id,targetId:"a1"}]);
assert.equal(effectImmunityState.teams[0].members[0].effectImmunities.length,1,
  "Inner Sakura deve registrar a janela de imunidade a efeitos não-danosos.");
engine.commitTurn(effectImmunityState,1,[
  {characterId:"b1",abilityId:effectImmunityStunAbility.id,targetId:"a1"},
  {characterId:"b2",abilityId:effectImmunityDamageAbility.id,targetId:"a1"}
]);
assert.equal(effectImmunityState.teams[0].members[0].hp,85,
  "Imunidade a efeitos não-danosos não pode bloquear dano direto.");
assert.equal(effectImmunityState.teams[0].members[0].stunned.length,0,
  "Imunidade a efeitos não-danosos deve impedir stun recebido de inimigo.");


// Supressão dos efeitos não-danosos da próxima habilidade ofensiva.
const nextEffectSuppressionAbility={id:"a1-next-effect-suppression",character_variant_id:"a1",name:"Next Skill Suppression",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const suppressedTargetAbility={id:"b1-suppressed-skill",character_variant_id:"b1",name:"Suppressed Offensive Skill",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const nextSuppressionInterpretations=new Map([
  [nextEffectSuppressionAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"effect_suppression",target:"enemy",duration:"1 turno",trigger:"próxima habilidade ofensiva do alvo",evidence:"anulando os efeitos não-danosos",review_status:"manually_reviewed"}
  ]}],
  [suppressedTargetAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"},
    {type:"stun",target:"enemy",scope:["all"],duration:"1 turno",evidence:"stun all abilities for 1 turn",review_status:"manually_reviewed"}
  ]}]
]);
const nextSuppressionData={characters,abilities:[nextEffectSuppressionAbility,suppressedTargetAbility],interpretations:nextSuppressionInterpretations};
assert.equal(engine.abilitySupport(nextEffectSuppressionAbility,nextSuppressionInterpretations.get(nextEffectSuppressionAbility.id)).supported,true,
  "Supressão explícita dos efeitos não-danosos da próxima habilidade ofensiva deve ser elegível.");
const nextSuppressionState=engine.createMatch({...teams,data:nextSuppressionData,maxHealth:100,maxRounds:8,seed:918});
nextSuppressionState.teams[0].chakra.Tai=1;
engine.commitTurn(nextSuppressionState,0,[{characterId:"a1",abilityId:nextEffectSuppressionAbility.id,targetId:"b1"}]);
assert.equal(nextSuppressionState.teams[1].members[0].effectSuppressions.length,1,
  "A marca de supressão deve ficar armada no inimigo selecionado.");
const suppressedResult=engine.commitTurn(nextSuppressionState,1,[{characterId:"b1",abilityId:suppressedTargetAbility.id,targetId:"a1"}]);
assert.equal(nextSuppressionState.teams[0].members[0].hp,85,
  "A habilidade marcada ainda deve causar seu dano direto.");
assert.equal(nextSuppressionState.teams[0].members[0].stunned.length,0,
  "O stun, como efeito não-danoso, deve ser suprimido.");
assert.equal(nextSuppressionState.teams[1].members[0].effectSuppressions.length,0,
  "A supressão deve ser consumida pela próxima habilidade ofensiva compatível.");
assert.equal(suppressedResult[0].suppressedNonDamageCount,1,
  "O resultado da ação deve informar quantos efeitos não-danosos foram suprimidos.");

const nonMentalSuppressionAbility={...nextEffectSuppressionAbility,id:"a1-nonmental-suppression",name:"Non-Mental Suppression"};
const mentalTargetAbility={...suppressedTargetAbility,id:"b1-mental-skill",name:"Mental Skill",effect_type:["Mental","Instant"]};
const nonMentalSuppressionInterpretations=new Map([
  [nonMentalSuppressionAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"effect_suppression",target:"enemy",duration:"1 turno",trigger:"próxima habilidade ofensiva não-mental do alvo durante 1 turno",evidence:"efeitos não-danosos anulados",review_status:"manually_reviewed"}
  ]}],
  [mentalTargetAbility.id,nextSuppressionInterpretations.get(suppressedTargetAbility.id)]
]);
const nonMentalSuppressionData={characters,abilities:[nonMentalSuppressionAbility,mentalTargetAbility],interpretations:nonMentalSuppressionInterpretations};
assert.equal(engine.abilitySupport(nonMentalSuppressionAbility,nonMentalSuppressionInterpretations.get(nonMentalSuppressionAbility.id)).supported,true,
  "Supressão com restrição não-mental e duração explícita deve ser elegível.");
const nonMentalSuppressionSupport=engine.abilitySupport(nonMentalSuppressionAbility,nonMentalSuppressionInterpretations.get(nonMentalSuppressionAbility.id));
assert.equal(nonMentalSuppressionSupport.effects[0].ability_scope,"non_mental",
  "O normalizador precisa preservar a restrição não-mental: " + JSON.stringify(nonMentalSuppressionSupport));
assert.equal(engine.abilityMatchesClassScope(mentalTargetAbility,nonMentalSuppressionSupport.effects[0].ability_scope),false,
  "Habilidade Mental não corresponde ao escopo non_mental.");

const nonMentalSuppressionState=engine.createMatch({...teams,data:nonMentalSuppressionData,maxHealth:100,maxRounds:8,seed:919});
nonMentalSuppressionState.teams[0].chakra.Tai=1;
engine.commitTurn(nonMentalSuppressionState,0,[{characterId:"a1",abilityId:nonMentalSuppressionAbility.id,targetId:"b1"}]);
const mentalAbilitySupport=engine.abilitySupport(mentalTargetAbility,nonMentalSuppressionInterpretations.get(mentalTargetAbility.id));
assert.equal(mentalAbilitySupport.supported,true,"A habilidade Mental de teste precisa ser simulável: "+JSON.stringify(mentalAbilitySupport));
assert.equal(engine.abilityMatchesClassScope(mentalTargetAbility,"non_mental"),false,"Mental não corresponde a non_mental.");
const mentalActionResults=engine.commitTurn(nonMentalSuppressionState,1,[{characterId:"b1",abilityId:mentalTargetAbility.id,targetId:"a1"}]);
assert.equal(nonMentalSuppressionState.teams[0].members[0].stunned.length,1,
  "A supressão não-mental não pode bloquear uma habilidade Mental. "+JSON.stringify({mentalActionResults,unit:nonMentalSuppressionState.teams[0].members[0],enemy:nonMentalSuppressionState.teams[1].members[0]}));
assert.equal(nonMentalSuppressionState.teams[1].members[0].effectSuppressions.length,1,
  "A marca não-mental permanece disponível para a próxima habilidade compatível.");


// Invulnerabilidade por classe: protege contra habilidades ofensivas,
// mas não bloqueia uma habilidade marcada como Control.
const scopedInvulnerabilityAbility={id:"a1-scoped-invulnerability",character_variant_id:"a1",name:"Offensive Invulnerability",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const offensiveIncomingAbility={id:"b1-scoped-offense",character_variant_id:"b1",name:"Offensive Incoming",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const controlIncomingAbility={id:"b2-scoped-control",character_variant_id:"b2",name:"Control Incoming",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Control","Instant"]};
const scopedInvulnerabilityInterpretations=new Map([
  [scopedInvulnerabilityAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"invulnerability",target:"self",scope:"habilidades ofensivas",duration:"2 turnos",evidence:"invulnerável a todas as habilidades ofensivas",review_status:"manually_reviewed"}
  ]}],
  [offensiveIncomingAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"},
    {type:"stun",target:"enemy",scope:["all"],duration:"1 turno",evidence:"stun all abilities",review_status:"manually_reviewed"}
  ]}],
  [controlIncomingAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}]
]);
const scopedInvulnerabilityData={characters,abilities:[scopedInvulnerabilityAbility,offensiveIncomingAbility,controlIncomingAbility],interpretations:scopedInvulnerabilityInterpretations};
assert.equal(engine.abilitySupport(scopedInvulnerabilityAbility,scopedInvulnerabilityInterpretations.get(scopedInvulnerabilityAbility.id)).supported,true,
  "Invulnerabilidade explicitamente restrita a habilidades ofensivas deve ser elegível.");
const scopedInvulnerabilityState=engine.createMatch({...teams,data:scopedInvulnerabilityData,maxHealth:100,maxRounds:8,seed:920});
scopedInvulnerabilityState.teams[0].chakra.Tai=1;
engine.commitTurn(scopedInvulnerabilityState,0,[{characterId:"a1",abilityId:scopedInvulnerabilityAbility.id,targetId:"a1"}]);
assert.equal(scopedInvulnerabilityState.teams[0].members[0].invulnerabilityScopes.length,1,
  "O escopo ofensivo deve ficar registrado no alvo.");
engine.commitTurn(scopedInvulnerabilityState,1,[
  {characterId:"b1",abilityId:offensiveIncomingAbility.id,targetId:"a1"},
  {characterId:"b2",abilityId:controlIncomingAbility.id,targetId:"a1"}
]);
assert.equal(scopedInvulnerabilityState.teams[0].members[0].hp,90,
  "Habilidade ofensiva deve ser bloqueada, mas a habilidade Control fora do escopo pode causar dano.");
assert.equal(scopedInvulnerabilityState.teams[0].members[0].stunned.length,0,
  "Habilidade ofensiva não pode aplicar efeitos quando o alvo é invulnerável a esse escopo.");


// Remoção de habilidades é diferente de limpeza de estados: skills ofensivas próprias
// e skills defensivas da classe Helpful saem do repertório e não podem ser reutilizadas.
const removeOwnOffense={id:"a1-remove-own-offense",character_variant_id:"a1",name:"Sage Revitalization",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const ownOffensiveSkill={id:"a1-own-offensive",character_variant_id:"a1",name:"Own Offensive Skill",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const removeEnemyDefense={id:"a2-remove-enemy-defense",character_variant_id:"a2",name:"Adamantine Sealing Chains",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Affliction","Instant"]};
const enemyHelpfulSkill={id:"b1-enemy-helpful",character_variant_id:"b1",name:"Enemy Helpful Skill",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Helpful","Instant"]};
const enemyOffensiveSkill={id:"b1-enemy-offensive",character_variant_id:"b1",name:"Enemy Offensive Skill",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const abilityRemovalInterpretations=new Map([
  [removeOwnOffense.id,{review_status:"manually_reviewed",effects:[{type:"effect_removal",target:"self",scope:"habilidades ofensivas próprias",evidence:"remove todas as habilidades ofensivas",review_status:"manually_reviewed"}]}],
  [ownOffensiveSkill.id,{review_status:"manually_reviewed",effects:[{type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}]}],
  [removeEnemyDefense.id,{review_status:"manually_reviewed",effects:[{type:"effect_removal",target:"enemy",evidence:"remove habilidades defensivas",review_status:"manually_reviewed"}]}],
  [enemyHelpfulSkill.id,{review_status:"manually_reviewed",effects:[{type:"healing",target:"self",amount:10,evidence:"heal self 10",review_status:"manually_reviewed"}]}],
  [enemyOffensiveSkill.id,{review_status:"manually_reviewed",effects:[{type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}]}]
]);
const abilityRemovalData={characters,abilities:[removeOwnOffense,ownOffensiveSkill,removeEnemyDefense,enemyHelpfulSkill,enemyOffensiveSkill],interpretations:abilityRemovalInterpretations};
const ownRemovalSupport=engine.abilitySupport(removeOwnOffense,abilityRemovalInterpretations.get(removeOwnOffense.id));
const enemyRemovalSupport=engine.abilitySupport(removeEnemyDefense,abilityRemovalInterpretations.get(removeEnemyDefense.id));
assert.equal(ownRemovalSupport.supported,true,"Remoção das habilidades ofensivas próprias deve ser elegível: "+JSON.stringify(ownRemovalSupport));
assert.equal(ownRemovalSupport.effects[0].scope,"offensive_abilities");
assert.equal(enemyRemovalSupport.supported,true,"Remoção das habilidades defensivas deve ser elegível: "+JSON.stringify(enemyRemovalSupport));
assert.equal(enemyRemovalSupport.effects[0].scope,"defensive_abilities");
const ownRemovalState=engine.createMatch({...teams,data:abilityRemovalData,maxHealth:100,maxRounds:8,seed:921});
ownRemovalState.teams[0].chakra.Tai=2;
engine.commitTurn(ownRemovalState,0,[{characterId:"a1",abilityId:removeOwnOffense.id,targetId:"a1"}]);
assert.ok(ownRemovalState.teams[0].members[0].removedAbilityIds.includes(ownOffensiveSkill.id));
const ownFollowup=engine.commitTurn(ownRemovalState,1,[]);
const ownRemovalAttempt=engine.commitTurn(ownRemovalState,0,[{characterId:"a1",abilityId:ownOffensiveSkill.id,targetId:"b1"}]);
assert.equal(ownRemovalAttempt[0].ok,false,"Habilidade ofensiva removida não pode voltar a ser usada.");
assert.match(ownRemovalAttempt[0].reason,/removida/);
const enemyRemovalState=engine.createMatch({...teams,data:abilityRemovalData,maxHealth:100,maxRounds:8,seed:922});
enemyRemovalState.teams[0].chakra.Tai=2;
engine.commitTurn(enemyRemovalState,0,[{characterId:"a2",abilityId:removeEnemyDefense.id,targetId:"b1"}]);
assert.ok(enemyRemovalState.teams[1].members[0].removedAbilityIds.includes(enemyHelpfulSkill.id));
assert.ok(!enemyRemovalState.teams[1].members[0].removedAbilityIds.includes(enemyOffensiveSkill.id),
  "Remoção defensiva não pode retirar habilidade ofensiva.");
const enemyAttempt=engine.commitTurn(enemyRemovalState,1,[{characterId:"b1",abilityId:enemyHelpfulSkill.id}]);
assert.equal(enemyAttempt[0].ok,false,"Habilidade defensiva removida não pode ser usada.");
assert.match(enemyAttempt[0].reason,/removida/);


// Não simular como custo imediato o dano próprio que depende de cada habilidade futura.
const triggeredSelfCost={id:"a1-triggered-self-cost",character_variant_id:"a1",name:"Triggered Self Cost",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const triggeredSelfCostInterpretation={review_status:"manually_reviewed",effects:[
  {type:"self_damage",target:"self",amount:10,trigger:"cada nova habilidade usada",evidence:"lose 10 health each time a new skill is used",review_status:"manually_reviewed"}
]};
assert.equal(engine.abilitySupport(triggeredSelfCost,triggeredSelfCostInterpretation).supported,false,
  "Dano próprio condicionado ao uso futuro de outra habilidade não pode ser aplicado imediatamente.");

const placeholderProfile = engine.abilityClassProfile({effect_type:["Physical","Instant","_$1","__$","$_2"]});
assert.deepEqual(Array.from(placeholderProfile.classes), ["physical","instant"],
  "Placeholders de markup não podem contaminar as classes funcionais.");
assert.deepEqual(Array.from(placeholderProfile.unknownTokens), ["_$1","__$","$_2"],
  "Placeholders precisam permanecer registrados como metadados desconhecidos.");
assert.equal(engine.abilityMatchesClassScope({effect_type:["Physical","_$1"]},"non_mental"),true,
  "Placeholder não deve alterar a correspondência de escopo non_mental.");
assert.equal(engine.abilityClassProfile({effect_type:["Physical","Helpful"]}).offensive,false,
  "Helpful não pode ser classificado como ofensivo por inferência apenas da família Physical.");


// Counter aplicado pelo segundo jogador precisa sobreviver até o turno seguinte
// do primeiro jogador: o alvo já agiu na rodada em que a armadilha foi criada.
const delayedCounterAbility={id:"b1-delayed-counter",character_variant_id:"b1",name:"Delayed Counter Trap",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const delayedCounterTargetAbility={id:"a1-delayed-counter-target",character_variant_id:"a1",name:"Next Offensive Action",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const delayedCounterInterpretations=new Map([
  [delayedCounterAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"counter",target:"enemy",scope:["offensive"],trigger:"próxima habilidade ofensiva do alvo",duration:"1 turno",
      evidence:"a próxima habilidade ofensiva do alvo será counterada",review_status:"manually_reviewed"}
  ]}],
  [delayedCounterTargetAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"}
  ]}]
]);
const delayedCounterData={characters,abilities:[delayedCounterAbility,delayedCounterTargetAbility],interpretations:delayedCounterInterpretations};
assert.equal(engine.abilitySupport(delayedCounterAbility,delayedCounterInterpretations.get(delayedCounterAbility.id)).supported,true,
  "A armadilha de counter de 1 turno precisa ser simulável.");
const delayedCounterState=engine.createMatch({...teams,data:delayedCounterData,maxHealth:100,maxRounds:8,seed:923});
delayedCounterState.teams[0].chakra.Tai=10;
delayedCounterState.teams[1].chakra.Tai=10;
engine.commitTurn(delayedCounterState,0,[]);
engine.commitTurn(delayedCounterState,1,[{characterId:"b1",abilityId:delayedCounterAbility.id,targetId:"a1"}]);
assert.equal(delayedCounterState.round,2,"A equipe que agiu primeiro precisa chegar à rodada seguinte.");
assert.equal(delayedCounterState.teams[0].members[0].reactiveEffects[0].until,2,
  "A janela de counter lançada pelo segundo jogador deve alcançar o próximo turno do alvo.");
const delayedCounterHp=delayedCounterState.teams[0].members[0].hp;
engine.commitTurn(delayedCounterState,0,[{characterId:"a1",abilityId:delayedCounterTargetAbility.id,targetId:"b1"}]);
assert.equal(delayedCounterState.teams[0].members[0].hp,delayedCounterHp,
  "A primeira habilidade ofensiva do turno seguinte deve ser counterada, sem causar dano.");
assert.ok(delayedCounterState.log.some((entry)=>entry.type==="reactive" && /counterada/.test(entry.text)),
  "O log deve confirmar o counter na rodada seguinte.");


// Proteção reativa lançada pelo segundo jogador em um aliado também precisa
// sobreviver à rodada seguinte: a equipe adversária já agiu quando ela é armada.
const allyCounterAbility={id:"b1-ally-counter",character_variant_id:"b1",name:"Protective Counter",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const allyCounterIncomingAbility={id:"a1-ally-counter-incoming",character_variant_id:"a1",name:"Attack Protected Ally",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const allyCounterInterpretations=new Map([
  [allyCounterAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"counter",target:"ally",scope:["offensive"],trigger:"primeira habilidade ofensiva usada no aliado",duration:"1 turno",
      evidence:"a primeira habilidade ofensiva usada no aliado será counterada",review_status:"manually_reviewed"}
  ]}],
  [allyCounterIncomingAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"}
  ]}]
]);
const allyCounterData={characters,abilities:[allyCounterAbility,allyCounterIncomingAbility],interpretations:allyCounterInterpretations};
assert.equal(engine.abilitySupport(allyCounterAbility,allyCounterInterpretations.get(allyCounterAbility.id)).supported,true,
  "Counter defensivo de aliado precisa ser simulável.");
const allyCounterState=engine.createMatch({...teams,data:allyCounterData,maxHealth:100,maxRounds:8,seed:924});
allyCounterState.teams[0].chakra.Tai=10;
allyCounterState.teams[1].chakra.Tai=10;
engine.commitTurn(allyCounterState,0,[]);
engine.commitTurn(allyCounterState,1,[{characterId:"b1",abilityId:allyCounterAbility.id,targetId:"b2"}]);
assert.equal(allyCounterState.round,2);
assert.equal(allyCounterState.teams[1].members[1].reactiveEffects[0].until,2,
  "Counter lançado pelo segundo jogador em aliado deve durar até o próximo turno do adversário.");
const protectedAllyHp=allyCounterState.teams[1].members[1].hp;
engine.commitTurn(allyCounterState,0,[{characterId:"a1",abilityId:allyCounterIncomingAbility.id,targetId:"b2"}]);
assert.equal(allyCounterState.teams[1].members[1].hp,protectedAllyHp,
  "A primeira ofensiva contra o aliado protegido deve ser counterada na rodada seguinte.");
assert.ok(allyCounterState.log.some((entry)=>entry.type==="reactive" && /counterada/.test(entry.text)),
  "O log deve registrar o counter defensivo na rodada seguinte.");


// Gatilho "Physical ou Chakra" é uma lista de classes permitidas, não um
// counter universal: Mental deve passar sem consumir a reação.
const classLimitedTrap={id:"a1-class-limited-trap",character_variant_id:"a1",name:"Physical or Chakra Trap",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const mentalTrapProbe={id:"b1-mental-trap-probe",character_variant_id:"b1",name:"Mental Trap Probe",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const physicalTrapProbe={id:"b1-physical-trap-probe",character_variant_id:"b1",name:"Physical Trap Probe",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const classLimitedTrapInterpretations=new Map([
  [classLimitedTrap.id,{review_status:"manually_reviewed",effects:[
    {type:"reactive_counter",target:"enemy",trigger:"primeira habilidade ofensiva física ou de chakra usada pelo alvo",
      duration:"2 turnos",evidence:"primeira habilidade física ou de chakra será counterada",review_status:"manually_reviewed"}
  ]}],
  [mentalTrapProbe.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}],
  [physicalTrapProbe.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:20,evidence:"20 damage",review_status:"manually_reviewed"}
  ]}]
]);
const classLimitedTrapData={characters,abilities:[classLimitedTrap,mentalTrapProbe,physicalTrapProbe],interpretations:classLimitedTrapInterpretations};
assert.equal(engine.abilitySupport(classLimitedTrap,classLimitedTrapInterpretations.get(classLimitedTrap.id)).supported,true,
  "Counter com gatilho Physical ou Chakra explícito deve ser elegível.");
const classLimitedTrapState=engine.createMatch({...teams,data:classLimitedTrapData,maxHealth:100,maxRounds:8,seed:925});
classLimitedTrapState.teams[0].chakra.Tai=10;
classLimitedTrapState.teams[1].chakra.Tai=10;
engine.commitTurn(classLimitedTrapState,0,[{characterId:"a1",abilityId:classLimitedTrap.id,targetId:"b1"}]);
const beforeMentalProbe=classLimitedTrapState.teams[0].members[0].hp;
engine.commitTurn(classLimitedTrapState,1,[{characterId:"b1",abilityId:mentalTrapProbe.id,targetId:"a1"}]);
assert.equal(classLimitedTrapState.teams[0].members[0].hp,beforeMentalProbe-10,
  "A habilidade Mental não pertence ao gatilho Physical ou Chakra e deve causar dano normalmente.");
assert.equal(classLimitedTrapState.teams[1].members[0].reactiveEffects.some((item)=>!item.consumed),true,
  "O gatilho de classe restrita não pode ser consumido por habilidade Mental.");
engine.commitTurn(classLimitedTrapState,0,[]);
const beforePhysicalProbe=classLimitedTrapState.teams[0].members[0].hp;
engine.commitTurn(classLimitedTrapState,1,[{characterId:"b1",abilityId:physicalTrapProbe.id,targetId:"a1"}]);
assert.equal(classLimitedTrapState.teams[0].members[0].hp,beforePhysicalProbe,
  "A primeira habilidade Physical posterior deve acionar o counter.");


// Counters descritos como "primeira habilidade usada" são gatilhos universais
// explícitos e não devem ser bloqueados por falta de uma classe específica.
const universalCounter={id:"a1-universal-counter",character_variant_id:"a1",name:"Universal First Skill Trap",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const universalCounterTarget={id:"b1-universal-counter-target",character_variant_id:"b1",name:"Universal Counter Target",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Affliction","Instant"]};
const universalCounterInterpretations=new Map([
  [universalCounter.id,{review_status:"manually_reviewed",effects:[
    {type:"reactive_counter",target:"enemy",trigger:"primeira habilidade usada pelo alvo durante o efeito",
      duration:"1 turno",evidence:"a primeira habilidade usada pelo alvo será counterada",review_status:"manually_reviewed"}
  ]}],
  [universalCounterTarget.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}
  ]}]
]);
const universalCounterData={characters,abilities:[universalCounter,universalCounterTarget],interpretations:universalCounterInterpretations};
assert.equal(engine.abilitySupport(universalCounter,universalCounterInterpretations.get(universalCounter.id)).supported,true,
  "Counter universal com gatilho explícito de primeira habilidade deve ser elegível.");
const universalCounterState=engine.createMatch({...teams,data:universalCounterData,maxHealth:100,maxRounds:8,seed:926});
universalCounterState.teams[0].chakra.Tai=10;
universalCounterState.teams[1].chakra.Tai=10;
engine.commitTurn(universalCounterState,0,[{characterId:"a1",abilityId:universalCounter.id,targetId:"b1"}]);
const universalTargetHp=universalCounterState.teams[1].members[0].hp;
engine.commitTurn(universalCounterState,1,[{characterId:"b1",abilityId:universalCounterTarget.id,targetId:"a1"}]);
assert.equal(universalCounterState.teams[1].members[0].hp,universalTargetHp,
  "Counter universal deve interceptar também habilidade Affliction.");


// Regressão de ordem de turno: uma proteção de 1 turno aplicada pela equipe 1
// precisa sobreviver ao próximo turno da equipe 0, mesmo quando protege o próprio usuário.
const lateImmunity={id:"b1-late-immunity",character_variant_id:"b1",name:"Late Effect Immunity",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const lateAttack={id:"a1-late-attack",character_variant_id:"a1",name:"Late Incoming Attack",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const lateImmunityData={characters,abilities:[lateImmunity,lateAttack],interpretations:new Map([
  [lateImmunity.id,{effects:[{type:"effect_immunity",target:"self",scope:"all_except_damage",duration:"1 turno",evidence:"ignora todos os efeitos exceto dano",review_status:"manually_reviewed"}]}],
  [lateAttack.id,{effects:[
    {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"},
    {type:"stun",target:"enemy",scope:["all"],duration:"1 turno",evidence:"stun all abilities",review_status:"manually_reviewed"}
  ]}]
])};
const lateImmunityState=engine.createMatch({...teams,data:lateImmunityData,maxHealth:100,maxRounds:8,seed:933});
engine.commitTurn(lateImmunityState,0,[]);
lateImmunityState.teams[1].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(lateImmunityState,1,[{characterId:"b1",abilityId:lateImmunity.id,targetId:"b1"}]);
lateImmunityState.teams[0].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(lateImmunityState,0,[{characterId:"a1",abilityId:lateAttack.id,targetId:"b1"}]);
assert.equal(lateImmunityState.teams[1].members[0].hp,85,
  "Imunidade a efeitos não-danosos aplicada pela equipe 1 não pode bloquear dano no turno seguinte.");
assert.equal(lateImmunityState.teams[1].members[0].stunned.length,0,
  "Imunidade a efeitos não-danosos aplicada pela equipe 1 deve continuar ativa na próxima ação da equipe 0.");

// Invulnerabilidade ofensiva própria aplicada pela equipe 1 também precisa alcançar a ação adversária seguinte.
const lateInvulnerability={id:"b1-late-invulnerability",character_variant_id:"b1",name:"Late Offensive Invulnerability",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const lateInvulnerabilityData={characters,abilities:[lateInvulnerability,lateAttack],interpretations:new Map([
  [lateInvulnerability.id,{effects:[{type:"invulnerability",target:"self",scope:["offensive"],duration:"1 turno",evidence:"invulnerável a habilidades ofensivas por 1 turno",review_status:"manually_reviewed"}]}],
  [lateAttack.id,{effects:[{type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}]}]
])};
const lateInvulnerabilityState=engine.createMatch({...teams,data:lateInvulnerabilityData,maxHealth:100,maxRounds:8,seed:934});
engine.commitTurn(lateInvulnerabilityState,0,[]);
lateInvulnerabilityState.teams[1].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(lateInvulnerabilityState,1,[{characterId:"b1",abilityId:lateInvulnerability.id,targetId:"b1"}]);
lateInvulnerabilityState.teams[0].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(lateInvulnerabilityState,0,[{characterId:"a1",abilityId:lateAttack.id,targetId:"b1"}]);
assert.equal(lateInvulnerabilityState.teams[1].members[0].hp,100,
  "Invulnerabilidade ofensiva aplicada pela equipe 1 ao próprio usuário deve sobreviver até a ação adversária seguinte.");


// Redução de dano e marcas também contam a duração a partir da próxima ação
// adversária quando são aplicadas pelo segundo jogador.
const lateDamageReduction={id:"b1-late-damage-reduction",character_variant_id:"b1",name:"Late Damage Reduction",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const lateMark={id:"b1-late-mark",character_variant_id:"b1",name:"Late Mark",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const lateTimingData={characters,abilities:[lateDamageReduction,lateMark,lateAttack],interpretations:new Map([
  [lateDamageReduction.id,{effects:[{type:"damage_reduction",target:"self",amount:10,duration:"1 turno",evidence:"reduz 10 de dano recebido por 1 turno",review_status:"manually_reviewed"}]}],
  [lateMark.id,{effects:[{type:"mark",target:"enemy",duration:"1 turno",evidence:"marca o inimigo por 1 turno",review_status:"manually_reviewed"}]}],
  [lateAttack.id,{effects:[{type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}]}]
])};
const lateReductionState=engine.createMatch({...teams,data:lateTimingData,maxHealth:100,maxRounds:8,seed:935});
engine.commitTurn(lateReductionState,0,[]);
lateReductionState.teams[1].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(lateReductionState,1,[{characterId:"b1",abilityId:lateDamageReduction.id,targetId:"b1"}]);
lateReductionState.teams[0].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(lateReductionState,0,[{characterId:"a1",abilityId:lateAttack.id,targetId:"b1"}]);
assert.equal(lateReductionState.teams[1].members[0].hp,95,
  "Redução de dano própria aplicada pela equipe 1 deve continuar ativa contra o próximo ataque da equipe 0.");

const lateMarkState=engine.createMatch({...teams,data:lateTimingData,maxHealth:100,maxRounds:8,seed:936});
engine.commitTurn(lateMarkState,0,[]);
lateMarkState.teams[1].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(lateMarkState,1,[{characterId:"b1",abilityId:lateMark.id,targetId:"a1"}]);
assert.equal(lateMarkState.teams[0].members[0].marks.length,1,
  "Marca de 1 turno aplicada pela equipe 1 deve sobreviver até a próxima ação da equipe 0.");


// Estados de habilidade com pré-requisito também precisam atravessar a janela
// entre a ação do segundo jogador e o próximo turno próprio.
const lateStateSetup={id:"b1-late-state-setup",character_variant_id:"b1",name:"Late State Setup",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const lateStateFollow={id:"b1-late-state-follow",character_variant_id:"b1",name:"Late State Follow",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const lateStateData={characters,abilities:[lateStateSetup,lateStateFollow],interpretations:new Map([
  [lateStateSetup.id,{effects:[{type:"damage_reduction",target:"self",amount:10,duration:"1 turno",evidence:"reduz 10 de dano por 1 turno",review_status:"manually_reviewed"}]}],
  [lateStateFollow.id,{effects:[{type:"ability_requirement",target:"self_ability",required_ability:"Late State Setup",evidence:"requires Late State Setup to be active",review_status:"manually_reviewed"}]}]
])};
const lateStateMatch=engine.createMatch({...teams,data:lateStateData,maxHealth:100,maxRounds:8,seed:937});
engine.commitTurn(lateStateMatch,0,[]);
lateStateMatch.teams[1].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(lateStateMatch,1,[{characterId:"b1",abilityId:lateStateSetup.id,targetId:"b1"}]);
engine.commitTurn(lateStateMatch,0,[]);
assert.equal(engine.availableSkills(lateStateMatch,1,lateStateMatch.teams[1].members[0]).some((item)=>item.ability.id===lateStateFollow.id),true,
  "Estado ativo criado pelo segundo jogador deve permanecer disponível no próximo turno próprio.");


// Bônus de dano temporário em inimigos afetados: somente o personagem que criou
// a janela recebe o bônus, e ele expira ao fim da duração explícita.
const fangOverFang={id:"a1-fang-over-fang",character_variant_id:"a1",name:"Fang Over Fang",status:"confirmed",
  cooldown:"1",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant","Melee"]};
const kibaFollowUp={id:"a1-kiba-follow-up",character_variant_id:"a1",name:"Kiba Follow-up",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant","Melee"]};
const fangOverFangData={characters,abilities:[fangOverFang,kibaFollowUp],interpretations:new Map([
  [fangOverFang.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"all_enemies",amount:20,evidence:"causa 20 de dano a todos os inimigos",review_status:"manually_reviewed"},
    {type:"conditional_damage_bonus",target:"all_enemies",amount:5,duration:"2 turnos",
      trigger:"alvos afetados por Fang Over Fang",evidence:"Kiba causa 5 de dano adicional aos alvos afetados por 2 turnos",review_status:"manually_reviewed"}
  ]}],
  [kibaFollowUp.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(fangOverFang,fangOverFangData.interpretations.get(fangOverFang.id)).supported,true,
  "Fang Over Fang deve reconhecer o bônus temporário explícito nos alvos afetados.");
const fangState=engine.createMatch({...teams,data:fangOverFangData,maxHealth:100,maxRounds:8,seed:938});
fangState.teams[0].chakra={Tai:5,Blood:0,Nin:0,Gen:0};
engine.commitTurn(fangState,0,[{characterId:"a1",abilityId:fangOverFang.id,targetId:"b1"}]);
assert.equal(fangState.teams[1].members[0].hp,80,
  "O dano inicial de Fang Over Fang não deve receber retroativamente o bônus de 2 turnos.");
assert.equal(fangState.teams[1].members[0].damageTakenBonuses.length,1,
  "O bônus temporário deve ficar registrado nos inimigos atingidos.");
engine.commitTurn(fangState,1,[]);
fangState.teams[0].chakra={Tai:5,Blood:0,Nin:0,Gen:0};
engine.commitTurn(fangState,0,[{characterId:"a1",abilityId:kibaFollowUp.id,targetId:"b1"}]);
assert.equal(fangState.teams[1].members[0].hp,65,
  "A próxima habilidade de Kiba deve causar 5 de dano adicional ao alvo marcado.");
engine.commitTurn(fangState,1,[]);
fangState.teams[0].chakra={Tai:5,Blood:0,Nin:0,Gen:0};
engine.commitTurn(fangState,0,[{characterId:"a1",abilityId:kibaFollowUp.id,targetId:"b1"}]);
assert.equal(fangState.teams[1].members[0].hp,55,
  "O bônus de Fang Over Fang deve expirar após os 2 turnos declarados.");


// Bônus de dano imediato condicionado ao próprio uso: o efeito adicional
// é aplicado junto da habilidade e não fica armazenado como bônus futuro.
const rasenkyugan={id:"a1-rasenkyugan",character_variant_id:"a1",name:"Rasenkyugan",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Nin"]},effect_type:["Chakra","Instant","Melee"]};
const rasenkyuganData={characters,abilities:[rasenkyugan],interpretations:new Map([
  [rasenkyugan.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"all_enemies",amount:15,damage_type:"piercing",duration:"1 turno",evidence:"15 piercing damage",review_status:"manually_reviewed"},
    {type:"conditional_damage_bonus",target:"all_enemies",amount:5,trigger:"ao usar Rasenkyugan",
      evidence:"causa 5 de dano adicional ao ser usada",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(rasenkyugan,rasenkyuganData.interpretations.get(rasenkyugan.id)).supported,true,
  "Bônus adicional explícito no próprio uso deve ser elegível sem virar estado futuro.");
const rasenkyuganState=engine.createMatch({...teams,data:rasenkyuganData,maxHealth:100,maxRounds:8,seed:939});
rasenkyuganState.teams[0].chakra.Nin=1;
engine.commitTurn(rasenkyuganState,0,[{characterId:"a1",abilityId:rasenkyugan.id,targetId:"b1"}]);
assert.equal(rasenkyuganState.teams[1].members[0].hp,80,
  "Rasenkyugan deve somar os 15 de dano perfurante e os 5 adicionais no mesmo uso.");
assert.equal(rasenkyuganState.teams[1].members[0].damageTakenBonuses.length,0,
  "Bônus imediato não deve permanecer armazenado como amplificação futura.");


// Payoff de dano por counter nomeado: o histórico registra quem executou
// o counter e não confunde counters diferentes.
const mindPuppetSwitch={id:"a1-mind-puppet-switch",character_variant_id:"a1",name:"Mind Puppet Switch",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Mental","Instant"]};
const tantoSlash={id:"a2-tanto-slash",character_variant_id:"a2",name:"Tanto Slash",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Tai"]},effect_type:["Physical","Instant","Melee"]};
const incomingCounterAttack={id:"b1-counter-history-attack",character_variant_id:"b1",name:"Incoming Counter History Attack",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const counterPayoffInterpretations=new Map([
  [mindPuppetSwitch.id,{review_status:"manually_reviewed",effects:[
    {type:"reactive_counter",target:"attacking_enemy",scope:["offensive"],duration:"1 turno",
      trigger:"primeira habilidade ofensiva usada pelo alvo",evidence:"countera a primeira habilidade ofensiva do inimigo",review_status:"manually_reviewed"}
  ]}],
  [tantoSlash.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:25,evidence:"25 damage",review_status:"manually_reviewed"},
    {type:"conditional_damage_bonus",target:"enemy",amount:15,trigger:"alvo counterado por Mind Puppet Switch",
      evidence:"15 damage adicional se o alvo foi counterado por Mind Puppet Switch",review_status:"manually_reviewed"}
  ]}],
  [incomingCounterAttack.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}]
]);
const counterPayoffData={characters,abilities:[mindPuppetSwitch,tantoSlash,incomingCounterAttack],interpretations:counterPayoffInterpretations};
assert.equal(engine.abilitySupport(mindPuppetSwitch,counterPayoffInterpretations.get(mindPuppetSwitch.id)).supported,true,
  "Mind Puppet Switch deve ser elegível como counter reativo.");
assert.equal(engine.abilitySupport(tantoSlash,counterPayoffInterpretations.get(tantoSlash.id)).supported,true,
  "Tanto Slash deve reconhecer o bônus condicionado ao counter nomeado.");
const counterPayoffState=engine.createMatch({...teams,data:counterPayoffData,maxHealth:100,maxRounds:8,seed:940});
counterPayoffState.teams[0].chakra.Tai=1;
engine.commitTurn(counterPayoffState,0,[{characterId:"a1",abilityId:mindPuppetSwitch.id,targetId:"b1"}]);
counterPayoffState.teams[1].chakra.Tai=1;
engine.commitTurn(counterPayoffState,1,[{characterId:"b1",abilityId:incomingCounterAttack.id,targetId:"a1"}]);
assert.equal(counterPayoffState.teams[1].members[0].counterHistory.length,1,
  "O counter bem-sucedido deve registrar sua habilidade de origem no atacante.");
counterPayoffState.teams[0].chakra.Tai=1;
engine.commitTurn(counterPayoffState,0,[{characterId:"a2",abilityId:tantoSlash.id,targetId:"b1"}]);
assert.equal(counterPayoffState.teams[1].members[0].hp,60,
  "Tanto Slash deve causar 25 de dano base mais 15 pelo counter de Mind Puppet Switch.");

const otherCounter={...mindPuppetSwitch,id:"a1-other-counter",name:"Other Counter"};
const otherCounterData={characters,abilities:[otherCounter,tantoSlash,incomingCounterAttack],interpretations:new Map([
  [otherCounter.id,{review_status:"manually_reviewed",effects:[
    {type:"reactive_counter",target:"attacking_enemy",scope:["offensive"],duration:"1 turno",
      trigger:"primeira habilidade ofensiva usada pelo alvo",evidence:"countera a primeira habilidade ofensiva do inimigo",review_status:"manually_reviewed"}
  ]}],
  [tantoSlash.id,counterPayoffInterpretations.get(tantoSlash.id)],
  [incomingCounterAttack.id,counterPayoffInterpretations.get(incomingCounterAttack.id)]
])};
const otherCounterState=engine.createMatch({...teams,data:otherCounterData,maxHealth:100,maxRounds:8,seed:941});
otherCounterState.teams[0].chakra.Tai=1;
engine.commitTurn(otherCounterState,0,[{characterId:"a1",abilityId:otherCounter.id,targetId:"b1"}]);
otherCounterState.teams[1].chakra.Tai=1;
engine.commitTurn(otherCounterState,1,[{characterId:"b1",abilityId:incomingCounterAttack.id,targetId:"a1"}]);
otherCounterState.teams[0].chakra.Tai=1;
engine.commitTurn(otherCounterState,0,[{characterId:"a2",abilityId:tantoSlash.id,targetId:"b1"}]);
assert.equal(otherCounterState.teams[1].members[0].hp,75,
  "Um counter de outra habilidade não pode ativar o bônus específico de Mind Puppet Switch.");


// Lockout de habilidades defensivas: "invulnerável a habilidades Helpful"
// bloqueia ações defensivas recebidas, mas não impede o alvo de atacar.
const defensiveAbilityLock={id:"a1-defensive-ability-lock",character_variant_id:"a1",name:"Defensive Ability Lock",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const enemyHelpfulHeal={id:"b1-defensive-helpful-heal",character_variant_id:"b1",name:"Defensive Helpful Heal",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Helpful","Instant"]};
const enemyOffensiveAttack={id:"b1-defensive-offensive-attack",character_variant_id:"b1",name:"Defensive Lock Test Attack",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const defensiveLockData={characters,abilities:[defensiveAbilityLock,enemyHelpfulHeal,enemyOffensiveAttack],interpretations:new Map([
  [defensiveAbilityLock.id,{review_status:"manually_reviewed",review_notes:"Causa 10 de dano e torna o alvo invulnerável a habilidades defensivas por 1 turno.",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"},
    {type:"mechanic_suppression",target:"enemy",scope:"habilidades defensivas",duration:"1 turno",
      evidence:"torna o alvo invulnerável a habilidades defensivas",review_status:"manually_reviewed"}
  ]}],
  [enemyHelpfulHeal.id,{review_status:"manually_reviewed",effects:[
    {type:"healing",target:"self",amount:20,evidence:"heal self 20",review_status:"manually_reviewed"}
  ]}],
  [enemyOffensiveAttack.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(defensiveAbilityLock,defensiveLockData.interpretations.get(defensiveAbilityLock.id)).supported,true,
  "Bloqueio explícito de habilidades defensivas deve ser elegível como imunidade à classe Helpful.");
const defensiveLockState=engine.createMatch({...teams,data:defensiveLockData,maxHealth:100,maxRounds:8,seed:942});
defensiveLockState.teams[0].chakra.Tai=1;
engine.commitTurn(defensiveLockState,0,[{characterId:"a1",abilityId:defensiveAbilityLock.id,targetId:"b1"}]);
assert.equal(defensiveLockState.teams[1].members[0].hp,90,
  "O dano direto da habilidade de lockout deve ser aplicado normalmente.");
defensiveLockState.teams[1].chakra.Tai=1;
engine.commitTurn(defensiveLockState,1,[{characterId:"b1",abilityId:enemyHelpfulHeal.id,targetId:"b1"}]);
assert.equal(defensiveLockState.teams[1].members[0].hp,90,
  "A habilidade Helpful do alvo deve ser bloqueada durante o lockout defensivo.");

const defensiveLockAttackState=engine.createMatch({...teams,data:defensiveLockData,maxHealth:100,maxRounds:8,seed:943});
defensiveLockAttackState.teams[0].chakra.Tai=1;
engine.commitTurn(defensiveLockAttackState,0,[{characterId:"a1",abilityId:defensiveAbilityLock.id,targetId:"b1"}]);
defensiveLockAttackState.teams[1].chakra.Tai=1;
engine.commitTurn(defensiveLockAttackState,1,[{characterId:"b1",abilityId:enemyOffensiveAttack.id,targetId:"a1"}]);
assert.equal(defensiveLockAttackState.teams[0].members[0].hp,90,
  "O lockout de habilidades defensivas não pode bloquear uma habilidade ofensiva do alvo.");




// Combo condicional por habilidade nomeada: Devastate prepara o alvo por
// três turnos; Annihilate só dispara o dano se atingir o mesmo inimigo.
const devastate={id:"a1-devastate",character_variant_id:"a1",name:"Devastate",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const annihilate={id:"a1-annihilate",character_variant_id:"a1",name:"Annihilate",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const namedAbilityComboData={characters,abilities:[devastate,annihilate],interpretations:new Map([
  [devastate.id,{review_status:"manually_reviewed",effects:[
    {type:"conditional_damage",target:"enemy",amount:65,trigger:"Annihilate usado no alvo dentro de 3 turnos",
      evidence:"65 de dano",review_status:"manually_reviewed"}
  ]}],
  [annihilate.id,{review_status:"manually_reviewed",effects:[
    {type:"conditional_damage",target:"enemy",amount:65,trigger:"Devastate usado no alvo dentro de 3 turnos",
      evidence:"65 de dano",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(devastate,namedAbilityComboData.interpretations.get(devastate.id)).supported,true,
  "Devastate deve preparar dano condicional por habilidade nomeada.");
assert.equal(engine.abilitySupport(annihilate,namedAbilityComboData.interpretations.get(annihilate.id)).supported,true,
  "Annihilate deve preparar dano condicional por habilidade nomeada.");
const namedAbilityComboState=engine.createMatch({...teams,data:namedAbilityComboData,maxHealth:100,maxRounds:8,seed:944});
namedAbilityComboState.teams[0].chakra.Tai=2;
engine.commitTurn(namedAbilityComboState,0,[{characterId:"a1",abilityId:devastate.id,targetId:"b1"}]);
assert.equal(namedAbilityComboState.teams[1].members[0].hp,100,
  "Devastate não deve causar o dano preparado antes de Annihilate atingir o alvo.");
assert.equal(namedAbilityComboState.teams[1].members[0].pendingConditionalDamage.length,1,
  "Devastate deve registrar a janela condicional no inimigo selecionado.");
engine.commitTurn(namedAbilityComboState,1,[]);
namedAbilityComboState.teams[0].chakra.Tai=2;
engine.commitTurn(namedAbilityComboState,0,[{characterId:"a1",abilityId:annihilate.id,targetId:"b2"}]);
assert.equal(namedAbilityComboState.teams[1].members[0].hp,100,
  "Annihilate usado em outro inimigo não pode disparar a janela de Devastate.");
engine.commitTurn(namedAbilityComboState,1,[]);
namedAbilityComboState.teams[0].chakra.Tai=2;
engine.commitTurn(namedAbilityComboState,0,[{characterId:"a1",abilityId:annihilate.id,targetId:"b1"}]);
assert.equal(namedAbilityComboState.teams[1].members[0].hp,35,
  "Annihilate no mesmo inimigo dentro da janela deve causar 65 de dano condicional.");


// Aplicação de habilidade de proteção em aliado aleatório: Concealed Attack
// causa dano e executa Shield Ally em um único aliado selecionado pelo motor.
const randomAllyApplyTestAttack={id:"a1-concealed-attack",character_variant_id:"a1",name:"Concealed Attack",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const randomAllyApplyTestShield={id:"a1-shield-ally",character_variant_id:"a1",name:"Shield Ally",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Helpful","Instant"]};
const randomAllyApplyTestIncoming={id:"b1-concealed-incoming",character_variant_id:"b1",name:"Incoming Attack",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const randomAllyApplyTestData={characters,abilities:[randomAllyApplyTestAttack,randomAllyApplyTestShield,randomAllyApplyTestIncoming],interpretations:new Map([
  [randomAllyApplyTestAttack.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:20,evidence:"20 de dano",review_status:"manually_reviewed"},
    {type:"ally_protection_application",target:"random_ally",affected_ability:"Shield Ally",evidence:"aplica Shield Ally em um aliado aleatório",review_status:"manually_reviewed"}
  ]}],
  [randomAllyApplyTestShield.id,{review_status:"manually_reviewed",effects:[
    {type:"damage_immunity",target:"ally",scope:"todo dano",duration:"1 turno",evidence:"ignora todo dano por 1 turno",review_status:"manually_reviewed"}
  ]}],
  [randomAllyApplyTestIncoming.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(randomAllyApplyTestAttack,randomAllyApplyTestData.interpretations.get(randomAllyApplyTestAttack.id)).supported,true,
  "Concealed Attack deve ser elegível quando a proteção aleatória referenciada está validada.");
const randomAllyApplyTestState=engine.createMatch({...teams,data:randomAllyApplyTestData,maxHealth:100,maxRounds:8,seed:945});
randomAllyApplyTestState.teams[0].chakra.Tai=1;
engine.commitTurn(randomAllyApplyTestState,0,[{characterId:"a1",abilityId:randomAllyApplyTestAttack.id,targetId:"b1"}]);
assert.equal(randomAllyApplyTestState.teams[1].members[0].hp,80,
  "Concealed Attack deve aplicar os 20 de dano ao inimigo.");
const randomAllyApplyTestProtected=randomAllyApplyTestState.teams[0].members.filter(unit=>unit.id!=="a1" && unit.damageImmunities.length>0);
assert.equal(randomAllyApplyTestProtected.length,1,
  "Shield Ally deve ser aplicado a exatamente um aliado aleatório, sem proteger o próprio usuário.");
randomAllyApplyTestState.teams[1].chakra.Tai=1;
engine.commitTurn(randomAllyApplyTestState,1,[{characterId:"b1",abilityId:randomAllyApplyTestIncoming.id,targetId:randomAllyApplyTestProtected[0].id}]);
assert.equal(randomAllyApplyTestProtected[0].hp,100,
  "O aliado escolhido aleatoriamente deve ignorar o dano durante a janela de Shield Ally.");


// Follow-up automático de counter: Wall of Air aplica Air Cutter ao atacante
// counterado e desbloqueia Extreme Air Cutter para o próximo turno de Zaku.
const zakuWallOfAirFixture={id:"a1-zaku-wall-of-air",character_variant_id:"a1",name:"Wall of Air",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const zakuAirCutterFixture={id:"a1-zaku-air-cutter",character_variant_id:"a1",name:"Air Cutter",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Blood"]},effect_type:["Physical","Instant","Ranged"]};
const zakuExtremeAirCutterFixture={id:"a1-zaku-extreme-air-cutter",character_variant_id:"a1",name:"Extreme Air Cutter",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Blood","Random","Random"]},effect_type:["Physical","Instant","Ranged"]};
const zakuIncomingAttackFixture={id:"b1-zaku-incoming",character_variant_id:"b1",name:"Zaku Counter Test Attack",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const zakuFollowupDataFixture={characters,abilities:[zakuWallOfAirFixture,zakuAirCutterFixture,zakuExtremeAirCutterFixture,zakuIncomingAttackFixture],interpretations:new Map([
  [zakuWallOfAirFixture.id,{review_status:"manually_reviewed",effects:[
    {type:"counter",target:"ally",scope:["offensive"],duration:"1 turno",trigger:"primeira habilidade ofensiva usada no aliado",
      evidence:"countera a primeira habilidade ofensiva usada no aliado",review_status:"manually_reviewed"},
    {type:"skill_application",target:"enemy_countered",affected_ability_id:zakuAirCutterFixture.id,
      trigger:"counter bem-sucedido",evidence:"aplica Air Cutter no inimigo counterado",review_status:"manually_reviewed"}
  ]}],
  [zakuAirCutterFixture.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:25,evidence:"causando 25 de dano",review_status:"manually_reviewed"},
    {type:"ability_unlock",target:"self_ability",affected_ability_id:zakuExtremeAirCutterFixture.id,duration:"2 turnos",
      evidence:"No próximo turno, Zaku poderá usar",review_status:"manually_reviewed"}
  ]}],
  [zakuExtremeAirCutterFixture.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"all_enemies",amount:45,evidence:"45 damage to all enemies",review_status:"manually_reviewed"},
    {type:"chakra_gain",target:"self",amount:1,resource:"random_chakra",evidence:"gain 1 random chakra",review_status:"manually_reviewed"}
  ]}],
  [zakuIncomingAttackFixture.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(zakuWallOfAirFixture,zakuFollowupDataFixture.interpretations.get(zakuWallOfAirFixture.id)).supported,true,
  "Wall of Air deve ser elegível com follow-up validado por ID.");
const zakuFollowupState=engine.createMatch({...teams,data:zakuFollowupDataFixture,maxHealth:100,maxRounds:8,seed:946});
assert.equal(engine.availableSkills(zakuFollowupState,0,zakuFollowupState.teams[0].members[0])
  .some((item)=>item.ability.id===zakuExtremeAirCutterFixture.id),false,
  "Extreme Air Cutter deve permanecer bloqueada antes do desbloqueio.");
zakuFollowupState.teams[0].chakra.Tai=1;
engine.commitTurn(zakuFollowupState,0,[{characterId:"a1",abilityId:zakuWallOfAirFixture.id,targetId:"a2"}]);
zakuFollowupState.teams[1].chakra.Tai=1;
engine.commitTurn(zakuFollowupState,1,[{characterId:"b1",abilityId:zakuIncomingAttackFixture.id,targetId:"a2"}]);
assert.equal(zakuFollowupState.teams[0].members[1].hp,100,
  "O counter deve impedir que o ataque original atinja o aliado protegido.");
assert.equal(zakuFollowupState.teams[1].members[0].hp,75,
  "Air Cutter deve ser aplicada automaticamente ao atacante counterado.");
zakuFollowupState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.availableSkills(zakuFollowupState,0,zakuFollowupState.teams[0].members[0])
  .some((item)=>item.ability.id===zakuExtremeAirCutterFixture.id),true,
  "Air Cutter deve desbloquear Extreme Air Cutter para o próximo turno de Zaku.");


// Habilidades desbloqueadas permanecem disponíveis enquanto o estado da
// habilidade de origem estiver ativo, mesmo após expirar o marcador pontual.
const persistentUnlockSource={id:"a1-persistent-unlock-source",character_variant_id:"a1",name:"Persistent Unlock Source",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const persistentUnlockedSkill={id:"a1-persistent-unlocked-skill",character_variant_id:"a1",name:"Persistent Unlocked Skill",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const persistentUnlockData={characters,abilities:[persistentUnlockSource,persistentUnlockedSkill],interpretations:new Map([
  [persistentUnlockSource.id,{review_status:"manually_reviewed",effects:[
    {type:"damage_reduction",target:"self",amount:5,duration:"3 turnos",evidence:"reduz 5 de dano por 3 turnos",review_status:"manually_reviewed"},
    {type:"ability_unlock",target:"self_ability",affected_ability_id:persistentUnlockedSkill.id,
      duration:"enquanto Persistent Unlock Source estiver ativo",evidence:"desbloqueia Persistent Unlocked Skill enquanto o estado durar",review_status:"manually_reviewed"}
  ]}],
  [persistentUnlockedSkill.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}]
])};
const persistentUnlockState=engine.createMatch({...teams,data:persistentUnlockData,maxHealth:100,maxRounds:8,seed:947});
assert.equal(engine.availableSkills(persistentUnlockState,0,persistentUnlockState.teams[0].members[0])
  .some((item)=>item.ability.id===persistentUnlockedSkill.id),false,
  "A habilidade desbloqueada deve ficar oculta antes da ativação da origem.");
persistentUnlockState.teams[0].chakra.Tai=1;
engine.commitTurn(persistentUnlockState,0,[{characterId:"a1",abilityId:persistentUnlockSource.id,targetId:"a1"}]);
engine.commitTurn(persistentUnlockState,1,[]);
assert.equal(persistentUnlockState.round,2);
assert.equal(engine.availableSkills(persistentUnlockState,0,persistentUnlockState.teams[0].members[0])
  .some((item)=>item.ability.id===persistentUnlockedSkill.id),true,
  "A habilidade desbloqueada deve continuar disponível enquanto o estado da origem estiver ativo.");


// Paralisação de cooldown: um turno de supressão pausa a progressão do
// cooldown inimigo e desloca a disponibilidade em exatamente um turno próprio.
const cooldownFreezeAbility={id:"a1-cooldown-freeze",character_variant_id:"a1",name:"Cooldown Freeze",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const cooldownTrackedAbility={id:"b1-cooldown-tracked",character_variant_id:"b1",name:"Cooldown Tracked Skill",status:"confirmed",
  cooldown:"2",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const cooldownFreezeData={characters,abilities:[cooldownFreezeAbility,cooldownTrackedAbility],interpretations:new Map([
  [cooldownFreezeAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"},
    {type:"cooldown_suppression",target:"enemy",duration:"1 turno",evidence:"cooldowns ativos serão paralisados",review_status:"manually_reviewed"}
  ]}],
  [cooldownTrackedAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"}
  ]}]
])};
assert.equal(engine.abilitySupport(cooldownFreezeAbility,cooldownFreezeData.interpretations.get(cooldownFreezeAbility.id)).supported,true,
  "Paralisação explícita de cooldown inimigo por 1 turno deve ser elegível.");
const cooldownFreezeState=engine.createMatch({...teams,data:cooldownFreezeData,maxHealth:100,maxRounds:10,seed:948});
engine.commitTurn(cooldownFreezeState,0,[]);
cooldownFreezeState.teams[1].chakra.Tai=1;
engine.commitTurn(cooldownFreezeState,1,[{characterId:"b1",abilityId:cooldownTrackedAbility.id,targetId:"a1"}]);
cooldownFreezeState.teams[0].chakra.Tai=1;
engine.commitTurn(cooldownFreezeState,0,[{characterId:"a1",abilityId:cooldownFreezeAbility.id,targetId:"b1"}]);
assert.equal(cooldownFreezeState.teams[1].members[0].cooldownReady[cooldownTrackedAbility.id],5,
  "A paralisação deve deslocar o cooldown ativo em um turno próprio.");
engine.commitTurn(cooldownFreezeState,1,[]);
engine.commitTurn(cooldownFreezeState,0,[]);
engine.commitTurn(cooldownFreezeState,1,[]);
engine.commitTurn(cooldownFreezeState,0,[]);
assert.equal(cooldownFreezeState.teams[1].ownTurn,4);
assert.equal(engine.availableSkills(cooldownFreezeState,1,cooldownFreezeState.teams[1].members[0])
  .some((item)=>item.ability.id===cooldownTrackedAbility.id),false,
  "A habilidade ainda deve estar em cooldown no quarto turno próprio após a paralisação.");
engine.commitTurn(cooldownFreezeState,1,[]);
engine.commitTurn(cooldownFreezeState,0,[]);
assert.equal(cooldownFreezeState.teams[1].ownTurn,5);
assert.equal(engine.availableSkills(cooldownFreezeState,1,cooldownFreezeState.teams[1].members[0])
  .some((item)=>item.ability.id===cooldownTrackedAbility.id),true,
  "A habilidade deve voltar a ficar disponível no quinto turno próprio.");


// Efeitos hostis de duração curta aplicados pela equipe 1 devem sobreviver
// à transição para a próxima ação da equipe 0 (stun e marca).
const lateControl={id:"b1-late-control",character_variant_id:"b1",name:"Late Control",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const lateControlData={characters,abilities:[lateControl],interpretations:new Map([
  [lateControl.id,{review_status:"manually_reviewed",effects:[
    {type:"stun",target:"enemy",scope:["all"],duration:"1 turno",evidence:"stuns all abilities for 1 turn",review_status:"manually_reviewed"},
    {type:"mark",target:"enemy",duration:"1 turno",evidence:"marks the enemy for 1 turn",review_status:"manually_reviewed"}
  ]}]
])};
const lateControlState=engine.createMatch({...teams,data:lateControlData,maxHealth:100,maxRounds:8,seed:935});
engine.commitTurn(lateControlState,0,[]);
lateControlState.teams[1].chakra.Tai=1;
engine.commitTurn(lateControlState,1,[{characterId:"b1",abilityId:lateControl.id,targetId:"a1"}]);
assert.equal(lateControlState.round,2);
assert.equal(lateControlState.teams[0].members[0].stunned.length,1,
  "Stun de 1 turno aplicado pela equipe 1 deve permanecer na próxima ação da equipe 0.");
assert.equal(lateControlState.teams[0].members[0].marks.length,1,
  "Marca de 1 turno aplicada pela equipe 1 deve permanecer na próxima ação da equipe 0.");
assert.equal(engine.availableSkills(lateControlState,0,lateControlState.teams[0].members[0]).length,0,
  "O stun de equipe 1 deve bloquear a habilidade no próximo turno da equipe 0.");


// Buffs defensivos de duração curta aplicados pela equipe 1 precisam alcançar
// o próximo ataque da equipe 0, incluindo defesa destrutível e redução plana.
const lateDefense={id:"b1-late-defense",character_variant_id:"b1",name:"Late Defense",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const lateDefenseAttack={id:"a1-late-defense-attack",character_variant_id:"a1",name:"Late Defense Incoming",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const lateDefenseData={characters,abilities:[lateDefense,lateDefenseAttack],interpretations:new Map([
  [lateDefense.id,{review_status:"manually_reviewed",effects:[
    {type:"destructible_defense_gain",target:"self",amount:10,duration:"1 turno",evidence:"gains 10 destructible defense for 1 turn",review_status:"manually_reviewed"},
    {type:"damage_reduction",target:"self",amount:5,duration:"1 turno",evidence:"reduces damage by 5 for 1 turn",review_status:"manually_reviewed"}
  ]}],
  [lateDefenseAttack.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}
  ]}]
])};
const lateDefenseState=engine.createMatch({...teams,data:lateDefenseData,maxHealth:100,maxRounds:8,seed:936});
engine.commitTurn(lateDefenseState,0,[]);
lateDefenseState.teams[1].chakra.Tai=1;
engine.commitTurn(lateDefenseState,1,[{characterId:"b1",abilityId:lateDefense.id,targetId:"b1"}]);
lateDefenseState.teams[0].chakra.Tai=1;
engine.commitTurn(lateDefenseState,0,[{characterId:"a1",abilityId:lateDefenseAttack.id,targetId:"b1"}]);
assert.equal(lateDefenseState.teams[1].members[0].hp,100,
  "Defesa destrutível e redução de dano aplicadas pela equipe 1 devem proteger contra o próximo ataque da equipe 0.");


// Defesa destrutível sem duração explícita é persistente até ser consumida.
// A normalização só é permitida quando a evidência nomeia literalmente esse tipo de defesa.
const permanentDefenseAbility={id:"a2-permanent-defense",character_variant_id:"a2",name:"Permanent Destructible Defense",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const permanentDefenseData={characters,abilities:[permanentDefenseAbility],interpretations:new Map([
  [permanentDefenseAbility.id,{review_status:"manually_reviewed",review_notes:"Concede 20 pontos de defesa destrutível.",
    effects:[{type:"destructible_defense_gain",target:"self",amount:20,evidence:"destrutível",review_status:"manually_reviewed"}]}]
])};
assert.equal(engine.abilitySupport(permanentDefenseAbility,permanentDefenseData.interpretations.get(permanentDefenseAbility.id)).supported,true,
  "Defesa destrutível explicitamente descrita sem duração deve ser tratada como persistente, não como duração desconhecida.");
const permanentDefenseState=engine.createMatch({...teams,data:permanentDefenseData,maxHealth:100,maxRounds:8,seed:937});
permanentDefenseState.teams[0].chakra.Tai=1;
engine.commitTurn(permanentDefenseState,0,[{characterId:"a2",abilityId:permanentDefenseAbility.id,targetId:"a2"}]);
engine.commitTurn(permanentDefenseState,1,[]);
engine.commitTurn(permanentDefenseState,0,[]);
engine.commitTurn(permanentDefenseState,1,[]);
assert.equal(permanentDefenseState.round,3);
assert.equal(permanentDefenseState.teams[0].members[1].shield,20,
  "Defesa destrutível sem duração explícita deve persistir entre rodadas até ser consumida.");


// Valores de dano só podem ser extraídos de evidência literal revisada com
// número e unidade explícitos; texto genérico continua não simulável.
const explicitEvidenceDamage={id:"a1-explicit-evidence-damage",character_variant_id:"a1",name:"Explicit Evidence Damage",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const explicitPortugueseDamage=engine.abilitySupport(explicitEvidenceDamage,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"enemy",evidence:"causando 40 de dano a um inimigo",review_status:"manually_reviewed"}
]});
assert.equal(explicitPortugueseDamage.supported,true,
  "Dano com quantidade explícita na evidência revisada deve ser normalizado.");
assert.equal(explicitPortugueseDamage.effects[0].amount,40,
  "O valor normalizado deve preservar a quantidade literal da evidência.");
const explicitEnglishDamage=engine.abilitySupport(explicitEvidenceDamage,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"enemy",evidence:"dealing 15 damage to an enemy",review_status:"manually_reviewed"}
]});
assert.equal(explicitEnglishDamage.supported,true,
  "Dano em inglês com quantidade e unidade explícitas também deve ser normalizado.");
assert.equal(explicitEnglishDamage.effects[0].amount,15);
const vagueDamage=engine.abilitySupport(explicitEvidenceDamage,{review_status:"manually_reviewed",effects:[
  {type:"damage",target:"enemy",evidence:"causes damage to an enemy",review_status:"manually_reviewed"}
]});
assert.equal(vagueDamage.supported,false,
  "Evidência sem valor numérico explícito não pode receber dano presumido.");


// Dano reativo com janela explícita no próprio gatilho: o alvo recebe dano
// Affliction ao usar uma habilidade dentro do turno descrito.
const reactiveTrapAbility={id:"a1-reactive-trap",character_variant_id:"a1",name:"Reactive Trap",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const reactiveTrapAttacker={id:"b1-reactive-attacker",character_variant_id:"b1",name:"Reactive Trap Attacker",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
const reactiveTrapData={characters,abilities:[reactiveTrapAbility,reactiveTrapAttacker],interpretations:new Map([
  [reactiveTrapAbility.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:10,evidence:"10 damage",review_status:"manually_reviewed"},
    {type:"reactive_damage",target:"enemy",amount:10,evidence:"10 affliction damage",
      trigger:"alvo usar uma habilidade durante 1 turno",review_status:"manually_reviewed"}
  ]}],
  [reactiveTrapAttacker.id,{review_status:"manually_reviewed",effects:[
    {type:"damage",target:"enemy",amount:15,evidence:"15 damage",review_status:"manually_reviewed"}
  ]}]
])};
const reactiveTrapSupport=engine.abilitySupport(reactiveTrapAbility,reactiveTrapData.interpretations.get(reactiveTrapAbility.id));
assert.equal(reactiveTrapSupport.supported,true,
  "Dano reativo com janela explícita no gatilho deve ser elegível.");
assert.equal(reactiveTrapSupport.effects[1].duration,"1 turno");
assert.equal(reactiveTrapSupport.effects[1].damage_type,"affliction",
  "A natureza Affliction deve ser preservada pela evidência.");
const reactiveTrapState=engine.createMatch({...teams,data:reactiveTrapData,maxHealth:100,maxRounds:8,seed:938});
reactiveTrapState.teams[0].chakra.Tai=1;
engine.commitTurn(reactiveTrapState,0,[{characterId:"a1",abilityId:reactiveTrapAbility.id,targetId:"b1"}]);
reactiveTrapState.teams[1].chakra.Tai=1;
engine.commitTurn(reactiveTrapState,1,[{characterId:"b1",abilityId:reactiveTrapAttacker.id,targetId:"a1"}]);
assert.equal(reactiveTrapState.teams[1].members[0].hp,80,
  "O alvo deve receber os 10 de dano inicial e 10 de dano Affliction reativo ao usar habilidade.");


// Interpretação pendente nunca pode virar habilidade simulável vazia.
const pendingInterpretationAbility={id:"a1-pending-interpretation",character_variant_id:"a1",name:"Pending Interpretation",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Physical","Instant"]};
assert.equal(engine.abilitySupport(pendingInterpretationAbility,{review_status:"pending_manual_interpretation",effects:[]}).supported,false,
  "Habilidade sem revisão semântica manual deve permanecer fora do simulador, mesmo que não tenha efeitos estruturados.");


// Integração real da Major Update 2.1.4: somente habilidades cuja revisão
// semântica foi concluída entram no simulador; as demais permanecem bloqueadas.
const catalogAbilities=JSON.parse(fs.readFileSync(new URL("../data/habilidades.json",import.meta.url),"utf8")).records;
const catalogInterpretations=JSON.parse(fs.readFileSync(new URL("../data/interpretacoes-habilidades.json",import.meta.url),"utf8")).records;
const catalogAbilityById=new Map(catalogAbilities.map((item)=>[item.id,item]));
const catalogInterpretationById=new Map(catalogInterpretations.map((item)=>[item.ability_id,item]));
const newlySupportedIds=[
  "mitarashi-anko-s--serpent-molting-4",
  "shinobi-alliance-ohnoki-s--dust-release-protective-barrier-4",
  "shinobi-alliance-ay-s--grounded-guard-4",
  "edo-tensei-han-s--five-tails-chakra-arms-2",
  "edo-tensei-han-s--chakra-skin-barrier-4",
  "edo-tensei-utakata-s--rokubi-s-insightful-dodge-4",
  "edo-tensei-madara-s--gunbai-deflection-6",
  "edo-tensei-madara-s--battlefield-rampage-7",
  "mitarashi-anko-s--cursed-seal-of-heaven-surge-2",
  "edo-tensei-utakata-s--six-tails-acidic-haze-3",
  "edo-tensei-hizashi-s--blasting-palm-chakra-expulsion-2",
  "edo-tensei-madara-s--parasitic-blossom-8"
];
for(const id of newlySupportedIds){
  const ability=catalogAbilityById.get(id);
  const interpretation=catalogInterpretationById.get(id);
  assert.ok(ability && interpretation,"Habilidade revisada precisa existir no catálogo e na base semântica: "+id);
  assert.equal(engine.abilitySupport(ability,interpretation).supported,true,
    "Habilidade simples da Major Update 2.1.4 deve estar habilitada no simulador: "+id);
}
const pendingMajorUpdate=catalogInterpretations.filter((item)=>
  item.ability_id && item.review_status==="pending_manual_interpretation");
assert.equal(pendingMajorUpdate.length,28,
  "As 28 habilidades complexas da Major Update 2.1.4 devem continuar explicitamente pendentes.");
assert.ok(pendingMajorUpdate.every((item)=>{
  const ability=catalogAbilityById.get(item.ability_id);
  return ability && engine.abilitySupport(ability,item).supported===false;
}),"Nenhuma habilidade sem revisão manual pode ser aceita pelo simulador.");


// Sequência de Ino: Change of Heart prepara Art of the Valentine sem inventar efeitos.
const inoControlOriginal=catalogAbilityById.get("yamanaka-ino--change-of-heart-2");
const inoValentineOriginal=catalogAbilityById.get("yamanaka-ino--art-of-the-valentine-5");
const inoControlInterpretation=catalogInterpretationById.get(inoControlOriginal.id);
const inoValentineInterpretation=catalogInterpretationById.get(inoValentineOriginal.id);
assert.equal(engine.abilitySupport(inoControlOriginal,inoControlInterpretation).supported,true,
  "Change of Heart deve decompor o controle, os bloqueios defensivos e a substituição temporária.");
assert.equal(engine.abilitySupport(inoValentineOriginal,inoValentineInterpretation).supported,true,
  "Art of the Valentine deve representar 25 de dano base e +5 contra o alvo controlado.");
const inoAbilities=[
  {...inoControlOriginal,character_variant_id:"a1"},
  {...inoValentineOriginal,character_variant_id:"a1"}
];
const inoData={characters,abilities:inoAbilities,interpretations:new Map([
  [inoControlOriginal.id,inoControlInterpretation],
  [inoValentineOriginal.id,inoValentineInterpretation]
])};
const inoState=engine.createMatch({...teams,data:inoData,maxHealth:100,maxRounds:8,seed:952});
inoState.teams[0].chakra={Tai:0,Blood:0,Nin:0,Gen:10};
engine.commitTurn(inoState,0,[{characterId:"a1",abilityId:inoControlOriginal.id,targetId:"b1"}]);
const controlled=inoState.teams[1].members[0];
assert.ok(controlled.stunned.some(item=>item.sourceAbilityId===inoControlOriginal.id && item.until>=inoState.round),
  "Change of Heart deve atordoar o alvo por 3 turnos.");
assert.ok(controlled.suppressedMechanics.some(item=>item.mechanic==="damage_reduction" && item.until>=inoState.round),
  "Change of Heart deve impedir redução de dano.");
assert.ok(controlled.suppressedMechanics.some(item=>item.mechanic==="invulnerability" && item.until>=inoState.round),
  "Change of Heart deve impedir invulnerabilidade.");
assert.ok(inoState.teams[0].members[0].skillReplacements.some(item=>
  item.fromAbilityId===inoControlOriginal.id && item.toAbilityId===inoValentineOriginal.id),
  "Change of Heart deve substituir a própria habilidade por Art of the Valentine.");
engine.commitTurn(inoState,1,[]);
assert.ok(engine.availableSkills(inoState,0,inoState.teams[0].members[0]).some(item=>
  item.ability.id===inoValentineOriginal.id),
  "Art of the Valentine deve ficar disponível após a substituição e no turno de Ino.");
inoState.teams[0].chakra={Tai:0,Blood:0,Nin:0,Gen:10};
engine.commitTurn(inoState,0,[{characterId:"a1",abilityId:inoValentineOriginal.id,targetId:"b1"}]);
assert.equal(controlled.hp,70,
  "Art of the Valentine deve causar 30 de dano (25 base + 5 contra o alvo atordoado por Change of Heart).");


// O auto-dano não letal de Anko preserva o limite mínimo de 1 HP.
const ankoSurgeOriginal=catalogAbilityById.get("mitarashi-anko-s--cursed-seal-of-heaven-surge-2");
const ankoSurgeInterpretation=catalogInterpretationById.get("mitarashi-anko-s--cursed-seal-of-heaven-surge-2");
const ankoSurgeAbility={...ankoSurgeOriginal,character_variant_id:"a1"};
const ankoSurgeData={characters,abilities:[ankoSurgeAbility],interpretations:new Map([[ankoSurgeAbility.id,ankoSurgeInterpretation]])};
const ankoSurgeState=engine.createMatch({...teams,data:ankoSurgeData,maxHealth:100,maxRounds:8,seed:939});
ankoSurgeState.teams[0].members[0].hp=10;
engine.commitTurn(ankoSurgeState,0,[{characterId:"a1",abilityId:ankoSurgeAbility.id,targetId:"a1"}]);
assert.equal(ankoSurgeState.teams[0].members[0].hp,1,
  "Self-damage descrito como incapaz de matar não pode reduzir Anko abaixo de 1 HP.");
assert.equal(ankoSurgeState.teams[0].members[0].stacks.find((item)=>item.name==="Marca de Selo")?.count,2,
  "Cursed Seal of Heaven: Surge deve conceder as duas Marcas de Selo.");


// Chakra removal e theft alteram o pool compartilhado da equipe adversária.
// Blasting Palm remove Taijutsu; Parasitic Blossom remove e transfere dois chakras aleatórios.
const blastingPalmOriginal=catalogAbilityById.get("edo-tensei-hizashi-s--blasting-palm-chakra-expulsion-2");
const blastingPalmInterpretation=catalogInterpretationById.get("edo-tensei-hizashi-s--blasting-palm-chakra-expulsion-2");
const blastingPalmAbility={...blastingPalmOriginal,character_variant_id:"a1"};
const blastingPalmData={characters,abilities:[blastingPalmAbility],interpretations:new Map([[blastingPalmAbility.id,blastingPalmInterpretation]])};
const blastingPalmState=engine.createMatch({...teams,data:blastingPalmData,maxHealth:100,maxRounds:8,seed:940});
blastingPalmState.teams[0].chakra={Tai:1,Blood:1,Nin:0,Gen:0};
blastingPalmState.teams[1].chakra={Tai:1,Blood:0,Nin:0,Gen:0};
engine.commitTurn(blastingPalmState,0,[{characterId:"a1",abilityId:blastingPalmAbility.id,targetId:"b1"}]);
assert.equal(blastingPalmState.teams[1].members[0].hp,80,
  "Blasting Palm Chakra Expulsion deve causar 20 de dano.");
assert.equal(Object.values(blastingPalmState.teams[1].chakra).reduce((sum,value)=>sum+value,0),3,
  "Blasting Palm deve remover um Taijutsu antes do ganho de 3 chakras do turno inimigo.");
const blastingPalmRemoval=blastingPalmState.log.flatMap((entry)=>entry.outcomes||[])
  .find((item)=>item.effect==="chakra_removal");
assert.equal(blastingPalmRemoval?.value,"Tai",
  "O recurso removido por Blasting Palm deve ser Taijutsu, não um chakra aleatório.");

const parasiticOriginal=catalogAbilityById.get("edo-tensei-madara-s--parasitic-blossom-8");
const parasiticInterpretation=catalogInterpretationById.get("edo-tensei-madara-s--parasitic-blossom-8");
const parasiticAbility={...parasiticOriginal,character_variant_id:"a1"};
const parasiticData={characters,abilities:[parasiticAbility],interpretations:new Map([[parasiticAbility.id,parasiticInterpretation]])};
const parasiticState=engine.createMatch({...teams,data:parasiticData,maxHealth:100,maxRounds:8,seed:941});
parasiticState.teams[0].chakra={Tai:0,Blood:1,Nin:0,Gen:0};
parasiticState.teams[1].chakra={Tai:1,Blood:1,Nin:1,Gen:1};
engine.commitTurn(parasiticState,0,[{characterId:"a1",abilityId:parasiticAbility.id,targetId:"b1"}]);
const chakraTotal=(pool)=>Object.values(pool).reduce((sum,value)=>sum+value,0);
assert.equal(chakraTotal(parasiticState.teams[1].chakra),5,
  "Parasitic Blossom deve remover um chakra e roubar outro antes do ganho de 3 chakras do turno inimigo.");
assert.equal(chakraTotal(parasiticState.teams[0].chakra),1,
  "O chakra roubado por Parasitic Blossom deve ser transferido para a equipe de Madara.");

// Redução permanente de dano: dano causado e dano recebido são dimensões distintas.
const kibaPermanentOriginal=catalogAbilityById.get("shinobi-alliance-kiba-s--tail-rotating-fang-5");
const kibaPermanentInterpretation=catalogInterpretationById.get("shinobi-alliance-kiba-s--tail-rotating-fang-5");
const itachiPermanentOriginal=catalogAbilityById.get("et-susanoo-itachi-s--interrupting-slice-2");
const itachiPermanentInterpretation=catalogInterpretationById.get("et-susanoo-itachi-s--interrupting-slice-2");
const raikagePermanentOriginal=catalogAbilityById.get("et-sandaime-raikage-s--four-finger-nukite-1");
const raikagePermanentInterpretation=catalogInterpretationById.get("et-sandaime-raikage-s--four-finger-nukite-1");
for (const [ability, interpretation] of [
  [kibaPermanentOriginal,kibaPermanentInterpretation],
  [itachiPermanentOriginal,itachiPermanentInterpretation]
]) {
  assert.equal(engine.abilitySupport(ability,interpretation).supported,true,
    ability.name + " deve suportar redução permanente do dano não-affliction causado.");
}
const raikageWithoutReplacement={...raikagePermanentInterpretation,
  effects:raikagePermanentInterpretation.effects.filter((effect)=>effect.type!=="ability_replacement")};
assert.equal(engine.abilitySupport(raikagePermanentOriginal,raikageWithoutReplacement).supported,true,
  "Four Finger Nukite deve suportar redução permanente de dano recebido independentemente da substituição.");

const followupAbility={id:"test-permanent-followup",character_variant_id:"a1",name:"Follow-up",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Physical","Instant"]};
const enemyAttackAbility={id:"test-permanent-enemy-attack",character_variant_id:"b1",name:"Enemy Attack",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Physical","Instant"]};
const followupInterpretation={ability_id:followupAbility.id,review_status:"manually_reviewed",
  effects:[{type:"damage",target:"enemy",amount:20,evidence:"20 de dano",review_status:"manually_reviewed"}]};
const enemyAttackInterpretation={ability_id:enemyAttackAbility.id,review_status:"manually_reviewed",
  effects:[{type:"damage",target:"enemy",amount:15,evidence:"15 de dano",review_status:"manually_reviewed"}]};
const kibaPermanentAbility={...kibaPermanentOriginal,character_variant_id:"a1"};
const kibaPermanentData={characters,abilities:[kibaPermanentAbility,followupAbility,enemyAttackAbility],
  interpretations:new Map([[kibaPermanentAbility.id,kibaPermanentInterpretation],
    [followupAbility.id,followupInterpretation],[enemyAttackAbility.id,enemyAttackInterpretation]])};
const kibaPermanentState=engine.createMatch({...teams,data:kibaPermanentData,maxHealth:100,maxRounds:8,seed:942});
kibaPermanentState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
kibaPermanentState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
engine.commitTurn(kibaPermanentState,0,[{characterId:"a1",abilityId:kibaPermanentAbility.id,targetId:"b1"}]);
assert.equal(kibaPermanentState.teams[1].members[0].hp,55,
  "Tail Rotating Fang deve aplicar o dano perfurante antes de ativar as reduções permanentes.");
assert.equal(kibaPermanentState.teams[0].members[0].damageDealtReduction,5,
  "Tail Rotating Fang deve reduzir permanentemente o dano causado por Kiba.");
assert.equal(kibaPermanentState.teams[1].members[0].damageDealtReduction,5,
  "Tail Rotating Fang deve reduzir permanentemente o dano causado pelo inimigo.");
assert.equal(kibaPermanentState.teams[0].members[0].damageDealtReductionUntil,Number.MAX_SAFE_INTEGER,
  "A redução permanente não pode expirar após 99 turnos.");
engine.commitTurn(kibaPermanentState,1,[]);
engine.commitTurn(kibaPermanentState,0,[{characterId:"a1",abilityId:followupAbility.id,targetId:"b2"}]);
assert.equal(kibaPermanentState.teams[1].members[1].hp,85,
  "A redução permanente de Kiba deve subtrair 5 do dano não-affliction causado em turnos posteriores.");
engine.commitTurn(kibaPermanentState,1,[{characterId:"b1",abilityId:enemyAttackAbility.id,targetId:"a1"}]);
assert.equal(kibaPermanentState.teams[0].members[0].hp,90,
  "A redução permanente aplicada ao inimigo também deve reduzir seu dano não-affliction causado.");

const itachiPermanentAbility={...itachiPermanentOriginal,character_variant_id:"a1"};
const itachiPermanentData={characters,abilities:[itachiPermanentAbility,enemyAttackAbility],
  interpretations:new Map([[itachiPermanentAbility.id,itachiPermanentInterpretation],
    [enemyAttackAbility.id,enemyAttackInterpretation]])};
const itachiPermanentState=engine.createMatch({...teams,data:itachiPermanentData,maxHealth:100,maxRounds:8,seed:944});
itachiPermanentState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
itachiPermanentState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
engine.commitTurn(itachiPermanentState,0,[{characterId:"a1",abilityId:itachiPermanentAbility.id,targetId:"b1"}]);
assert.equal(itachiPermanentState.teams[1].members[0].damageDealtReduction,5,
  "Interrupting Slice deve reduzir o dano causado pelo inimigo, não o dano que ele recebe.");
engine.commitTurn(itachiPermanentState,1,[{characterId:"b1",abilityId:enemyAttackAbility.id,targetId:"a1"}]);
assert.equal(itachiPermanentState.teams[0].members[0].hp,90,
  "A redução permanente de dano causado por Itachi deve reduzir o ataque posterior do inimigo.");

const raikagePermanentAbility={...raikagePermanentOriginal,character_variant_id:"a1"};
const raikagePermanentData={characters,abilities:[raikagePermanentAbility,enemyAttackAbility],
  interpretations:new Map([[raikagePermanentAbility.id,raikageWithoutReplacement],
    [enemyAttackAbility.id,enemyAttackInterpretation]])};
const raikagePermanentState=engine.createMatch({...teams,data:raikagePermanentData,maxHealth:100,maxRounds:8,seed:943});
raikagePermanentState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
raikagePermanentState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
engine.commitTurn(raikagePermanentState,0,[{characterId:"a1",abilityId:raikagePermanentAbility.id,targetId:"b1"}]);
assert.equal(raikagePermanentState.teams[0].members[0].damageReduction,5,
  "Four Finger Nukite deve conceder redução permanente de dano recebido ao Raikage.");
engine.commitTurn(raikagePermanentState,1,[{characterId:"b1",abilityId:enemyAttackAbility.id,targetId:"a1"}]);
assert.equal(raikagePermanentState.teams[0].members[0].hp,90,
  "A redução permanente de dano recebido deve permanecer ativa e reduzir o dano posterior.");

// Tobi (S): Kamui protege Tobi apenas contra o inimigo escolhido e atravessa invulnerabilidade.
const tobiKamuiOriginal=catalogAbilityById.get("tobi-s--kamui-1");
const tobiKamuiInterpretation=catalogInterpretationById.get("tobi-s--kamui-1");
assert.equal(engine.abilitySupport(tobiKamuiOriginal,tobiKamuiInterpretation).supported,true,
  "Kamui deve suportar dano perfurante, proteção contra o inimigo escolhido e bônus contra alvo invulnerável.");
const tobiKamuiAbility={...tobiKamuiOriginal,character_variant_id:"a1"};
const enemyAttackAbilityB2={...enemyAttackAbility,id:"test-permanent-enemy-attack-b2",character_variant_id:"b2"};
const tobiKamuiData={characters,abilities:[tobiKamuiAbility,enemyAttackAbility,enemyAttackAbilityB2],
  interpretations:new Map([[tobiKamuiAbility.id,tobiKamuiInterpretation],
    [enemyAttackAbility.id,enemyAttackInterpretation],
    [enemyAttackAbilityB2.id,enemyAttackInterpretation]])};
const tobiKamuiState=engine.createMatch({...teams,data:tobiKamuiData,maxHealth:100,maxRounds:8,seed:945});
tobiKamuiState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
tobiKamuiState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
tobiKamuiState.teams[1].members[0].invulnerableUntil=1;
engine.commitTurn(tobiKamuiState,0,[{characterId:"a1",abilityId:tobiKamuiAbility.id,targetId:"b1"}]);
assert.equal(tobiKamuiState.teams[1].members[0].hp,70,
  "Kamui deve atravessar invulnerabilidade e causar 20 + 10 de dano adicional ao alvo já invulnerável.");
assert.ok(tobiKamuiState.teams[0].members[0].invulnerableUntil < tobiKamuiState.round,
  "O modo ofensivo de Kamui não pode transformar Tobi em invulnerável contra todos os inimigos.");
assert.ok(tobiKamuiState.teams[0].members[0].targetSpecificInvulnerabilities.some((entry)=>entry.enemyId==="b1"),
  "Kamui deve vincular a invulnerabilidade de Tobi ao inimigo selecionado.");
engine.commitTurn(tobiKamuiState,1,[
  {characterId:"b1",abilityId:enemyAttackAbility.id,targetId:"a1"},
  {characterId:"b2",abilityId:enemyAttackAbilityB2.id,targetId:"a1"}
]);
assert.equal(tobiKamuiState.teams[0].members[0].hp,85,
  "O inimigo escolhido por Kamui não deve causar dano, mas outro inimigo ainda deve causar 15.");

// Chouza (S): Jounin Meat Tank combina dano contínuo em área e defesa destrutível periódica.
const chozaTankOriginal=catalogAbilityById.get("akimichi-chouza-s--jounin-meat-tank-2");
const chozaTankInterpretation=catalogInterpretationById.get("akimichi-chouza-s--jounin-meat-tank-2");
assert.equal(engine.abilitySupport(chozaTankOriginal,chozaTankInterpretation).supported,true,
  "Jounin Meat Tank deve suportar dano em área e defesa destrutível periódica da equipe.");
const chozaTankAbility={...chozaTankOriginal,character_variant_id:"a1"};
const chozaTankData={characters,abilities:[chozaTankAbility],
  interpretations:new Map([[chozaTankAbility.id,chozaTankInterpretation]])};
const chozaTankState=engine.createMatch({...teams,data:chozaTankData,maxHealth:100,maxRounds:8,seed:946});
chozaTankState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
engine.commitTurn(chozaTankState,0,[{characterId:"a1",abilityId:chozaTankAbility.id,targetId:"b1"}]);
assert.deepEqual(chozaTankState.teams[1].members.map((unit)=>unit.hp),[85,85,85],
  "Jounin Meat Tank deve causar 15 de dano a todos os inimigos no primeiro tick.");
assert.equal(chozaTankState.teams[0].members[0].shield,0,
  "A defesa periódica começa no próximo turno próprio de Chouza.");
engine.commitTurn(chozaTankState,1,[]);
assert.deepEqual(chozaTankState.teams[0].members.map((unit)=>unit.shield),[15,15,15],
  "A equipe de Chouza deve receber 15 de defesa destrutível no primeiro turno periódico.");
engine.commitTurn(chozaTankState,0,[]);
assert.deepEqual(chozaTankState.teams[1].members.map((unit)=>unit.hp),[70,70,70],
  "O dano em área deve ocorrer novamente no segundo turno de duração.");
engine.commitTurn(chozaTankState,1,[]);
assert.deepEqual(chozaTankState.teams[0].members.map((unit)=>unit.shield),[30,30,30],
  "A segunda concessão periódica deve acumular mais 15 de defesa destrutível para cada aliado.");

// Chouji (S): o counter não-mental causa dano perfurante ao atacante counterado.
const chojiSpikedOriginal=catalogAbilityById.get("akimichi-chouji-s--spiked-meat-tank-2");
const chojiSpikedInterpretation=catalogInterpretationById.get("akimichi-chouji-s--spiked-meat-tank-2");
const chojiSpikedAbility={...chojiSpikedOriginal,character_variant_id:"a1"};
const mentalEnemyAttack={...enemyAttackAbility,id:"test-mental-enemy-attack",character_variant_id:"b2",
  effect_type:["Mental","Instant","Ranged"]};
const chojiSpikedData={characters,abilities:[chojiSpikedAbility,enemyAttackAbility,mentalEnemyAttack],
  interpretations:new Map([[chojiSpikedAbility.id,chojiSpikedInterpretation],
    [enemyAttackAbility.id,enemyAttackInterpretation],[mentalEnemyAttack.id,enemyAttackInterpretation]])};
const chojiSpikedState=engine.createMatch({...teams,data:chojiSpikedData,maxHealth:100,maxRounds:8,seed:947});
chojiSpikedState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
chojiSpikedState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.abilitySupport(chojiSpikedOriginal,chojiSpikedInterpretation).supported,true,
  "Spiked Meat Tank deve suportar o modo de counter não-mental e seu dano perfurante.");
engine.commitTurn(chojiSpikedState,0,[{characterId:"a1",abilityId:chojiSpikedAbility.id,targetId:"a2"}]);
assert.equal(chojiSpikedState.teams[0].members[0].invulnerableUntil,0,
  "O modo de proteção aliado não pode ativar a invulnerabilidade exclusiva do modo ofensivo.");
engine.commitTurn(chojiSpikedState,1,[
  {characterId:"b2",abilityId:mentalEnemyAttack.id,targetId:"a2"},
  {characterId:"b1",abilityId:enemyAttackAbility.id,targetId:"a2"}
]);
assert.equal(chojiSpikedState.teams[0].members[1].hp,85,
  "A habilidade Mental não deve ser counterada pelo modo não-mental de Spiked Meat Tank.");
assert.equal(chojiSpikedState.teams[1].members[0].hp,90,
  "O atacante Physical counterado deve receber 10 de dano perfurante.");
assert.equal(chojiSpikedState.teams[0].members[1].hp,85,
  "A habilidade Physical counterada não deve causar dano ao aliado protegido.");

// Chouza (S): Expansion Smash prepara counter e dano no próximo ataque ofensivo não-mental.
const expansionSmashOriginal=catalogAbilityById.get("akimichi-chouza-s--expansion-smash-3");
const expansionSmashInterpretation=catalogInterpretationById.get("akimichi-chouza-s--expansion-smash-3");
const expansionSmashAbility={...expansionSmashOriginal,character_variant_id:"a1"};
const expansionSmashData={characters,abilities:[expansionSmashAbility,enemyAttackAbility],
  interpretations:new Map([[expansionSmashAbility.id,expansionSmashInterpretation],
    [enemyAttackAbility.id,enemyAttackInterpretation]])};
const expansionSmashState=engine.createMatch({...teams,data:expansionSmashData,maxHealth:100,maxRounds:8,seed:948});
expansionSmashState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
expansionSmashState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.abilitySupport(expansionSmashOriginal,expansionSmashInterpretation).supported,true,
  "Expansion Smash deve suportar os dois modos de counter e o dano causado ao atacante counterado.");
engine.commitTurn(expansionSmashState,0,[{characterId:"a1",abilityId:expansionSmashAbility.id,targetId:"b1"}]);
engine.commitTurn(expansionSmashState,1,[{characterId:"b1",abilityId:enemyAttackAbility.id,targetId:"a2"}]);
assert.equal(expansionSmashState.teams[0].members[1].hp,100,
  "O ataque ofensivo não-mental counterado não deve atingir o aliado.");
assert.equal(expansionSmashState.teams[1].members[0].hp,80,
  "O inimigo counterado por Expansion Smash deve receber 20 de dano.");

// Shino: Bug Wall concede defesa destrutível permanente a todos os aliados.
const bugWallOriginal=catalogAbilityById.get("aburame-shino--bug-wall-3");
const bugWallInterpretation=catalogInterpretationById.get("aburame-shino--bug-wall-3");
const bugWallAbility={...bugWallOriginal,character_variant_id:"a1"};
const bugWallData={characters,abilities:[bugWallAbility,enemyAttackAbility],
  interpretations:new Map([[bugWallAbility.id,bugWallInterpretation],
    [enemyAttackAbility.id,enemyAttackInterpretation]])};
const bugWallState=engine.createMatch({...teams,data:bugWallData,maxHealth:100,maxRounds:8,seed:949});
bugWallState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
bugWallState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.abilitySupport(bugWallOriginal,bugWallInterpretation).supported,true,
  "Bug Wall deve suportar a concessão de defesa destrutível permanente para toda a equipe.");
engine.commitTurn(bugWallState,0,[{characterId:"a1",abilityId:bugWallAbility.id,targetId:"a1"}]);
assert.deepEqual(Array.from(bugWallState.teams[0].members,unit=>unit.shield),[25,25,25],
  "Bug Wall deve conceder 25 de defesa destrutível a Shino e aos dois aliados.");
assert.equal(bugWallState.teams[0].members[0].shieldUntil,Number.MAX_SAFE_INTEGER,
  "A defesa descrita como permanente não pode expirar após 99 turnos.");
engine.commitTurn(bugWallState,1,[{characterId:"b1",abilityId:enemyAttackAbility.id,targetId:"a1"}]);
assert.equal(bugWallState.teams[0].members[0].hp,100,
  "A defesa destrutível deve absorver o dano recebido antes de reduzir a vida.");
assert.equal(bugWallState.teams[0].members[0].shield,10,
  "A defesa destrutível deve ser consumida pelo dano, sem desaparecer por completo.");

// Dodai: Rubber Ball and Rope marca por 4 turnos e depois protege um aliado aleatório.
const dodaiRopeOriginal=catalogAbilityById.get("dodai-s--rubber-ball-and-rope-3");
const dodaiRopeInterpretation=catalogInterpretationById.get("dodai-s--rubber-ball-and-rope-3");
const dodaiRopeAbility={...dodaiRopeOriginal,character_variant_id:"a1"};
const dodaiRopeData={characters,abilities:[dodaiRopeAbility],
  interpretations:new Map([[dodaiRopeAbility.id,dodaiRopeInterpretation]])};
const dodaiRopeState=engine.createMatch({...teams,data:dodaiRopeData,maxHealth:100,maxRounds:10,seed:950});
dodaiRopeState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.abilitySupport(dodaiRopeOriginal,dodaiRopeInterpretation).supported,true,
  "Rubber Ball and Rope deve suportar dano, marca de quatro turnos e invulnerabilidade atrasada.");
engine.commitTurn(dodaiRopeState,0,[{characterId:"a1",abilityId:dodaiRopeAbility.id,targetId:"b1"}]);
assert.equal(dodaiRopeState.teams[1].members[0].hp,65,
  "Rubber Ball and Rope deve causar 35 de dano imediatamente.");
assert.ok(dodaiRopeState.teams[1].members[0].marks.some((mark)=>mark.until===4),
  "O alvo deve permanecer marcado pelos quatro turnos descritos.");
assert.equal(dodaiRopeState.teams[0].members.filter((unit)=>unit.invulnerableUntil>=dodaiRopeState.round).length,0,
  "A invulnerabilidade não deve ser aplicada antes de terminar a janela de quatro turnos.");
for (let turn=0;turn<4;turn+=1) {
  engine.commitTurn(dodaiRopeState,1,[]);
  if (turn<3) engine.commitTurn(dodaiRopeState,0,[]);
}
assert.equal(dodaiRopeState.teams[0].members.filter((unit)=>unit.invulnerableUntil>=dodaiRopeState.round).length,1,
  "Após quatro turnos próprios, exatamente um aliado aleatório deve receber invulnerabilidade.");

// Shino: Chakra Leach rouba vida sem transferir o chakra removido.
const chakraLeachOriginal=catalogAbilityById.get("aburame-shino--chakra-leach-1");
const chakraLeachInterpretation=catalogInterpretationById.get("aburame-shino--chakra-leach-1");
const chakraLeachAbility={...chakraLeachOriginal,character_variant_id:"a1"};
const chakraLeachData={characters,abilities:[chakraLeachAbility],
  interpretations:new Map([[chakraLeachAbility.id,chakraLeachInterpretation]])};
const chakraLeachState=engine.createMatch({...teams,data:chakraLeachData,maxHealth:100,maxRounds:8,seed:951});
chakraLeachState.teams[0].members[0].hp=80;
chakraLeachState.teams[0].chakra={Tai:0,Blood:5,Nin:5,Gen:0};
chakraLeachState.teams[1].chakra={Tai:1,Blood:0,Nin:0,Gen:1};
chakraLeachState.teams[0].chakraToDraw=0;
chakraLeachState.teams[1].chakraToDraw=0;
assert.equal(engine.abilitySupport(chakraLeachOriginal,chakraLeachInterpretation).supported,true,
  "Chakra Leach deve suportar roubo de vida imediato e remoção seletiva de Taijutsu ou Genjutsu.");
engine.commitTurn(chakraLeachState,0,[{characterId:"a1",abilityId:chakraLeachAbility.id,targetId:"b1"}]);
assert.equal(chakraLeachState.teams[1].members[0].hp,80,
  "Chakra Leach deve causar 20 de dano ao inimigo.");
assert.equal(chakraLeachState.teams[0].members[0].hp,100,
  "Shino deve recuperar os 20 pontos de vida roubados.");
assert.equal(chakraLeachState.teams[1].chakra.Tai + chakraLeachState.teams[1].chakra.Gen,1,
  "Chakra Leach deve remover exatamente um chakra Taijutsu ou Genjutsu.");
assert.equal(chakraLeachState.teams[0].chakra.Tai + chakraLeachState.teams[0].chakra.Gen,0,
  "O chakra removido não pode ser transferido para Shino.");



// Imunidade a stun: proteção de equipe impede somente efeitos de atordoamento.
const stunGuardAbility={id:"a1-stun-guard",character_variant_id:"a1",name:"Stun Guard",status:"confirmed",
  cooldown:"0",chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant","Helpful"]};
const stunGuardInterpretation={review_status:"manually_reviewed",effects:[
  {type:"stun_immunity",target:"self and allies",amount:"3 turns",evidence:"allies ignore stun effects for 3 turns",
    review_status:"manually_reviewed",confidence:"high"}
]};
const stunAttackAbility={...abilities.find(item=>item.id==="a3-control"),character_variant_id:"b1"};
const stunGuardData={characters,abilities:[stunGuardAbility,stunAttackAbility],
  interpretations:new Map([[stunGuardAbility.id,stunGuardInterpretation],
    ["a3-control",interpretations.get("a3-control")]])};
const stunGuardState=engine.createMatch({...teams,data:stunGuardData,maxHealth:100,maxRounds:6,seed:952});
stunGuardState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
stunGuardState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.abilitySupport(stunGuardAbility,stunGuardInterpretation).supported,true,
  "Imunidade a stun por três turnos deve aceitar duração informada no campo amount.");
engine.commitTurn(stunGuardState,0,[{characterId:"a1",abilityId:stunGuardAbility.id,targetId:"a1"}]);
assert.equal(stunGuardState.teams[0].members.every(unit=>unit.stunImmunities.some(item=>item.until>=stunGuardState.round)),true,
  "Alvo self and allies deve proteger todos os membros da equipe.");
engine.commitTurn(stunGuardState,1,[{characterId:"b1",abilityId:"a3-control",targetId:"a2"}]);
assert.equal(stunGuardState.teams[0].members[1].stunned.length,0,
  "Imunidade ativa deve impedir a aplicação de stun no aliado.");
assert.ok(stunGuardState.teams[0].members[1].stunImmunities.some(item=>item.until>=stunGuardState.round),
  "A imunidade deve permanecer registrada no aliado protegido após a tentativa de atordoamento.");


// Dodai: Rubber Wall protege toda a equipe contra dano affliction e stun.
const rubberWallOriginal=catalogAbilityById.get("dodai-s--rubber-wall-1");
const rubberWallInterpretation=catalogInterpretationById.get("dodai-s--rubber-wall-1");
const rubberWallAbility={...rubberWallOriginal,character_variant_id:"a1"};
const afflictionAttack={id:"test-affliction-attack",character_variant_id:"b1",name:"Affliction Attack",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Affliction","Instant","Ranged"]};
const afflictionAttackInterpretation={ability_id:afflictionAttack.id,review_status:"manually_reviewed",
  effects:[{type:"affliction_damage",target:"enemy",amount:30,evidence:"30 affliction damage",
    damage_type:"affliction",review_status:"manually_reviewed"}]};
const rubberWallData={characters,abilities:[rubberWallAbility,afflictionAttack],
  interpretations:new Map([[rubberWallAbility.id,rubberWallInterpretation],
    [afflictionAttack.id,afflictionAttackInterpretation]])};
const rubberWallState=engine.createMatch({...teams,data:rubberWallData,maxHealth:100,maxRounds:8,seed:953});
rubberWallState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
rubberWallState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
const rubberWallSupport=engine.abilitySupport(rubberWallOriginal,rubberWallInterpretation);
assert.equal(rubberWallSupport.supported,true,
  "Rubber Wall deve ser suportada com imunidade coletiva a stun e dano affliction. Motivo: "+rubberWallSupport.reason);
engine.commitTurn(rubberWallState,0,[{characterId:"a1",abilityId:rubberWallAbility.id,targetId:"a1"}]);
assert.equal(rubberWallState.teams[0].members.every(unit=>
  unit.damageImmunities.some(item=>item.scope==="affliction"&&item.until>=rubberWallState.round)),true,
  "Rubber Wall deve registrar imunidade affliction em todos os aliados.");
engine.commitTurn(rubberWallState,1,[{characterId:"b1",abilityId:afflictionAttack.id,targetId:"a2"}]);
assert.equal(rubberWallState.teams[0].members[1].hp,100,
  "A imunidade affliction deve bloquear dano affliction sem bloquear outros tipos de dano.");


// Naruto: Shadow Clones habilita o bônus de dano de Uzumaki Naruto Combo.
const narutoComboOriginal=catalogAbilityById.get("uzumaki-naruto--uzumaki-naruto-combo-1");
const shadowClonesOriginal=catalogAbilityById.get("uzumaki-naruto--shadow-clones-3");
const narutoComboInterpretation=catalogInterpretationById.get(narutoComboOriginal.id);
const shadowClonesInterpretation=catalogInterpretationById.get(shadowClonesOriginal.id);
const narutoComboAbility={...narutoComboOriginal,character_variant_id:"a1"};
const shadowClonesAbility={...shadowClonesOriginal,character_variant_id:"a1"};
const narutoComboTestData={characters,abilities:[narutoComboAbility,shadowClonesAbility],
  interpretations:new Map([[narutoComboAbility.id,narutoComboInterpretation],
    [shadowClonesAbility.id,shadowClonesInterpretation]])};
const narutoComboTestState=engine.createMatch({...teams,data:narutoComboTestData,maxHealth:100,maxRounds:8,seed:954});
narutoComboTestState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
narutoComboTestState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.abilitySupport(narutoComboOriginal,narutoComboInterpretation).supported,true,
  "Uzumaki Naruto Combo deve aceitar bônus condicionado ao estado ativo de Shadow Clones.");
assert.equal(engine.abilitySupport(shadowClonesOriginal,shadowClonesInterpretation).supported,true,
  "Shadow Clones deve preparar o bônus na habilidade identificada por ID.");
engine.commitTurn(narutoComboTestState,0,[{characterId:"a1",abilityId:shadowClonesAbility.id,targetId:"a1"}]);
engine.commitTurn(narutoComboTestState,1,[]);
engine.commitTurn(narutoComboTestState,0,[{characterId:"a1",abilityId:narutoComboAbility.id,targetId:"b1"}]);
assert.equal(narutoComboTestState.teams[1].members[0].hp,70,
  "Com Shadow Clones ativo, Naruto Combo deve causar 20 de dano base mais 10 de bônus.");

// Sasuke Mangekyo Sharingan: reset apenas o cooldown ativo da habilidade nomeada.
const namedResetAbility={id:"a1-named-reset",character_variant_id:"a1",name:"Sasuke Mangekyo Sharingan",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Chakra","Instant"]};
const spreadingAmaterasu={id:"a1-spreading-amaterasu",character_variant_id:"a1",name:"Spreading Amaterasu",
  status:"confirmed",cooldown:"3",chakra_cost:{energy:[]},effect_type:["Ninjutsu","Instant"]};
const unrelatedCooldownAbility={id:"a1-unrelated-cooldown",character_variant_id:"a1",name:"Unrelated Skill",
  status:"confirmed",cooldown:"2",chakra_cost:{energy:[]},effect_type:["Ninjutsu","Instant"]};
const namedResetInterpretation={review_status:"manually_reviewed",effects:[
  {type:"cooldown_reset",target:"self_ability",affected_ability:"Spreading Amaterasu",
    evidence:"tempo de recarga de 'Spreading Amaterasu' será reiniciado",review_status:"manually_reviewed",confidence:"high"}
]};
const namedResetData={characters,abilities:[namedResetAbility,spreadingAmaterasu,unrelatedCooldownAbility],
  interpretations:new Map([[namedResetAbility.id,namedResetInterpretation],
    [spreadingAmaterasu.id,{review_status:"manually_reviewed",effects:[{type:"damage",target:"enemy",amount:1,
      evidence:"1 damage",review_status:"manually_reviewed"}]}],
    [unrelatedCooldownAbility.id,{review_status:"manually_reviewed",effects:[{type:"damage",target:"enemy",amount:1,
      evidence:"1 damage",review_status:"manually_reviewed"}]}]])};
const namedResetState=engine.createMatch({...teams,data:namedResetData,maxHealth:100,maxRounds:8,seed:955});
namedResetState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
namedResetState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.abilitySupport(namedResetAbility,namedResetInterpretation).supported,true,
  "Reset imediato de uma habilidade nomeada deve ser elegível quando o alvo é explícito e não há gatilho.");
engine.commitTurn(namedResetState,0,[{characterId:"a1",abilityId:spreadingAmaterasu.id,targetId:"b1"}]);
assert.equal(namedResetState.teams[0].members[0].cooldownReady[spreadingAmaterasu.id],5,
  "Spreading Amaterasu deve entrar em cooldown após o uso.");
engine.commitTurn(namedResetState,1,[]);
engine.commitTurn(namedResetState,0,[{characterId:"a1",abilityId:unrelatedCooldownAbility.id,targetId:"b1"}]);
assert.equal(namedResetState.teams[0].members[0].cooldownReady[spreadingAmaterasu.id],5,
  "Uma habilidade diferente não pode alterar o cooldown nomeado.");
assert.equal(namedResetState.teams[0].members[0].cooldownReady[unrelatedCooldownAbility.id],4,
  "O cooldown da habilidade não relacionada deve permanecer intacto.");
engine.commitTurn(namedResetState,1,[]);
engine.commitTurn(namedResetState,0,[{characterId:"a1",abilityId:namedResetAbility.id,targetId:"a1"}]);
assert.equal(namedResetState.teams[0].members[0].cooldownReady[spreadingAmaterasu.id],namedResetState.teams[0].ownTurn,
  "Sasuke Mangekyo Sharingan deve zerar somente o cooldown ativo de Spreading Amaterasu.");
assert.equal(namedResetState.teams[0].members[0].cooldownReady[unrelatedCooldownAbility.id],4,
  "O reset nomeado não pode zerar cooldowns de outras habilidades.");

// Atsui (S) — Blazing Sword Stance: reactive named cooldown resets on a new offensive skill targeting Atsui.
const atsuiStance={id:"a1-blazing-sword-stance",character_variant_id:"a1",name:"Blazing Sword Stance",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Chakra","Instant"]};
const blazingSlash={id:"a1-blazing-sword-slash",character_variant_id:"a1",name:"Blazing Sword Slash",
  status:"confirmed",cooldown:"3",chakra_cost:{energy:[]},effect_type:["Physical","Instant"]};
const ragingSea={id:"a1-raging-inferno-sea",character_variant_id:"a1",name:"Raging Inferno Sea",
  status:"confirmed",cooldown:"4",chakra_cost:{energy:[]},effect_type:["Affliction","Instant"]};
const atsuiOther={id:"a1-atsui-other",character_variant_id:"a1",name:"Other Atsui Skill",
  status:"confirmed",cooldown:"2",chakra_cost:{energy:[]},effect_type:["Physical","Instant"]};
const atsuiStanceInterpretation={review_status:"manually_reviewed",effects:[
  {type:"cooldown_reset",target:"self_ability",affected_abilities:["Blazing Sword Slash","Raging Inferno Sea"],
    duration:"4 turnos",trigger:"Atsui é alvejado por nova habilidade ofensiva",
    evidence:"Durante esse tempo, se Atsui for alvejado por uma nova habilidade ofensiva, os tempos de recarga ativos de Blazing Sword Slash e Raging Inferno Sea serão resetados.",
    review_status:"manually_reviewed",confidence:"high"}
]};
const enemyOffensive={id:"b1-atsui-test-hit",character_variant_id:"b1",name:"Incoming Offensive",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Physical","Instant"]};
const enemyHelpful={id:"b1-atsui-test-help",character_variant_id:"b1",name:"Incoming Helpful",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Helpful","Instant"]};
const atsuiTestData={characters,abilities:[atsuiStance,blazingSlash,ragingSea,atsuiOther,enemyOffensive,enemyHelpful],
  interpretations:new Map([
    [atsuiStance.id,atsuiStanceInterpretation],
    ...[blazingSlash,ragingSea,atsuiOther,enemyOffensive,enemyHelpful].map((ability)=>[ability.id,
      {review_status:"manually_reviewed",effects:[{type:"damage",target:"enemy",amount:1,
        evidence:"1 damage",review_status:"manually_reviewed"}]}])
  ])};
const atsuiState=engine.createMatch({...teams,data:atsuiTestData,maxHealth:100,maxRounds:8,seed:956});
const atsui=atsuiState.teams[0].members[0];
const opposing=atsuiState.teams[1].members[0];
assert.equal(atsui.skills.find((item)=>item.ability.id===atsuiStance.id).support.supported,true,
  "Reset reativo com duração e duas habilidades nomeadas deve ser elegível.");
atsuiState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
atsuiState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
atsui.cooldownReady[blazingSlash.id]=4;
atsui.cooldownReady[ragingSea.id]=5;
atsui.cooldownReady[atsuiOther.id]=4;
engine.commitTurn(atsuiState,0,[{characterId:"a1",abilityId:atsuiStance.id,targetId:"a1"}]);
assert.ok(atsui.reactiveEffects.some((item)=>item.type==="reactive_cooldown_reset" && item.until>=atsuiState.round),
  "Blazing Sword Stance deve armar o reset reativo em Atsui.");
engine.commitTurn(atsuiState,1,[{characterId:"b1",abilityId:enemyHelpful.id,targetId:"a1"}]);
assert.equal(atsui.cooldownReady[blazingSlash.id],4,
  "Habilidade Helpful não deve disparar o reset ofensivo.");
assert.equal(atsui.cooldownReady[ragingSea.id],5,
  "Habilidade Helpful não deve alterar o segundo cooldown nomeado.");
engine.commitTurn(atsuiState,0,[]);
engine.commitTurn(atsuiState,1,[{characterId:"b1",abilityId:enemyOffensive.id,targetId:"a2"}]);
assert.equal(atsui.cooldownReady[blazingSlash.id],4,
  "Habilidade ofensiva direcionada a outro aliado não pode disparar o reset de Atsui.");
assert.equal(atsui.cooldownReady[ragingSea.id],5,
  "A habilidade precisa ter Atsui como alvo para reiniciar seus cooldowns.");
engine.commitTurn(atsuiState,0,[]);
engine.commitTurn(atsuiState,1,[{characterId:"b1",abilityId:enemyOffensive.id,targetId:"a1"}]);
assert.equal(atsui.cooldownReady[blazingSlash.id],atsuiState.teams[0].ownTurn,
  "Habilidade ofensiva nova alvejada em Atsui deve resetar Blazing Sword Slash.");
assert.equal(atsui.cooldownReady[ragingSea.id],atsuiState.teams[0].ownTurn,
  "O mesmo gatilho deve resetar Raging Inferno Sea.");
assert.equal(atsui.cooldownReady[atsuiOther.id],4,
  "Reset reativo deve preservar cooldowns de habilidades não nomeadas.");

const malformedDamageImmunity = {id:"invalid-damage-immunity",status:"confirmed",cooldown:"0",
  chakra_cost:{energy:["Random"]},effect_type:["Chakra","Instant"]};
const malformedImmunityInterpretation = {review_status:"manually_reviewed",effects:[
  {type:"damage_immunity",target:"enemy",scope:"unknown",evidence:"enemy ignores all damage",
    review_status:"manually_reviewed"}
]};
assert.equal(engine.abilitySupport(malformedDamageImmunity,malformedImmunityInterpretation).supported,false,
  "A evidência textual de imunidade não pode ignorar alvo e duração ausentes/inválidos.");


// Effect removal: class-qualified scopes must not be widened to all offensive abilities.
const removalFixtureAbility = {id:"test-qualified-effect-removal",character_variant_id:"a1",
  name:"Qualified Removal",status:"confirmed",cooldown:"0",chakra_cost:{energy:["Random"]},
  effect_type:["Chakra","Instant"]};
const broadRemovalInterpretation = {review_status:"manually_reviewed",effects:[
  {type:"effect_removal",target:"self",scope:"habilidades ofensivas próprias",
    evidence:"remove todas as habilidades ofensivas",review_status:"manually_reviewed"}
]};
const narrowRemovalInterpretation = {review_status:"manually_reviewed",effects:[
  {type:"effect_removal",target:"self",scope:"habilidades affliction ofensivas próprias",
    evidence:"remove habilidades affliction ofensivas próprias",review_status:"manually_reviewed"}
]};
assert.equal(engine.abilitySupport(removalFixtureAbility,broadRemovalInterpretation).supported,true,
  "Remoção explícita de todas as habilidades ofensivas próprias deve continuar elegível.");
assert.equal(engine.abilitySupport(removalFixtureAbility,narrowRemovalInterpretation).supported,false,
  "Remoção limitada a habilidades Affliction ofensivas não pode ser ampliada para todas as ofensivas.");


// Susanoo Sasuke (S) — Spreading Amaterasu: reset only when the marked target dies.
const spreadingDeathAbility={id:"a1-spreading-death",character_variant_id:"a1",name:"Spreading Amaterasu",
  status:"confirmed",cooldown:"5",chakra_cost:{energy:[]},effect_type:["Affliction","Instant","Ranged"]};
const sasukeDeathOther={id:"a1-spreading-other",character_variant_id:"a1",name:"Other Sasuke Skill",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Ninjutsu","Instant"]};
const lethalEnemyAbility={id:"b1-spreading-lethal",character_variant_id:"b1",name:"Lethal Strike",
  status:"confirmed",cooldown:"0",chakra_cost:{energy:[]},effect_type:["Physical","Instant"]};
const spreadingDeathInterpretation={review_status:"manually_reviewed",effects:[
  {type:"cooldown_reset",target:"self_ability",affected_ability:"Spreading Amaterasu",
    trigger:"alvo morrer",evidence:"O tempo de recarga será reiniciado se o inimigo for morto.",
    review_status:"manually_reviewed",confidence:"high"}
]};
const spreadingDeathData={characters,abilities:[spreadingDeathAbility,sasukeDeathOther,lethalEnemyAbility],
  interpretations:new Map([
    [spreadingDeathAbility.id,spreadingDeathInterpretation],
    [sasukeDeathOther.id,{review_status:"manually_reviewed",effects:[{type:"damage",target:"enemy",amount:100,
      evidence:"1 damage",review_status:"manually_reviewed"}]}],
    [lethalEnemyAbility.id,{review_status:"manually_reviewed",effects:[{type:"damage",target:"enemy",amount:100,
      evidence:"100 damage",review_status:"manually_reviewed"}]}]
  ])};
const spreadingDeathState=engine.createMatch({...teams,data:spreadingDeathData,maxHealth:100,maxRounds:8,seed:957});
const sasukeDeath=spreadingDeathState.teams[0].members[0];
const markedEnemy=spreadingDeathState.teams[1].members[0];
const unmarkedEnemy=spreadingDeathState.teams[1].members[1];
spreadingDeathState.teams[0].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
spreadingDeathState.teams[1].chakra={Tai:5,Blood:5,Nin:5,Gen:5};
assert.equal(engine.abilitySupport(spreadingDeathAbility,spreadingDeathInterpretation).supported,true,
  "Reset de cooldown após morte do alvo deve ser elegível com habilidade nomeada.");
sasukeDeath.cooldownReady[sasukeDeathOther.id]=4;
engine.commitTurn(spreadingDeathState,0,[{characterId:"a1",abilityId:spreadingDeathAbility.id,targetId:"b1"}]);
sasukeDeath.cooldownReady[spreadingDeathAbility.id]=8;
assert.ok(markedEnemy.reactiveEffects.some((item)=>item.type==="target_death_cooldown_reset" &&
  item.sourceId===sasukeDeath.id && item.affectedAbility==="Spreading Amaterasu"),
  "Spreading Amaterasu deve vincular o gatilho de morte somente ao inimigo escolhido.");
assert.equal(sasukeDeath.cooldownReady[spreadingDeathAbility.id],8,
  "O cooldown não pode ser reiniciado enquanto o alvo estiver vivo.");
engine.commitTurn(spreadingDeathState,1,[{characterId:"b1",abilityId:lethalEnemyAbility.id,targetId:"a2"}]);
engine.commitTurn(spreadingDeathState,0,[{characterId:"a1",abilityId:sasukeDeathOther.id,targetId:"b2"}]);
assert.equal(sasukeDeath.cooldownReady[spreadingDeathAbility.id],8,
  "Morte de outro inimigo não pode reiniciar o cooldown de Spreading Amaterasu.");
engine.commitTurn(spreadingDeathState,1,[{characterId:"b1",abilityId:lethalEnemyAbility.id,targetId:"a2"}]);
engine.commitTurn(spreadingDeathState,0,[{characterId:"a1",abilityId:sasukeDeathOther.id,targetId:"b1"}]);
assert.equal(markedEnemy.alive,false,"O alvo marcado deve morrer no cenário de regressão.");
assert.equal(sasukeDeath.cooldownReady[spreadingDeathAbility.id],spreadingDeathState.teams[0].ownTurn,
  "A morte do alvo marcado deve reiniciar o cooldown ativo de Spreading Amaterasu.");
assert.equal(sasukeDeath.cooldownReady[sasukeDeathOther.id],4,
  "O gatilho de morte não pode alterar cooldowns de outras habilidades.");
assert.equal(markedEnemy.reactiveEffects.some((item)=>item.type==="target_death_cooldown_reset"),false,
  "O gatilho deve ser consumido após a morte, sem disparos duplicados.");
