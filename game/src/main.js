// main.js — game state and turn loop: movement, gear gates, encounters,
// the quest objective, the changed pass, and death or homecoming.
'use strict';

function newGame(seed) {
  const regions = MTN.buildPass(seed);
  regions[0].visited = true;
  return {
    seed, regions, region: 0, x: 4, y: 9, prevX: 4, prevY: 9,
    hp: 20, maxHp: 20, food: 8, turns: 0,
    gear: {}, quest: MTN.questForSeed(seed),
    objectiveDone: false, changed: false, changedText: '',
    encounter: null, over: false, won: false, cause: '', endText: '',
    rng: MTN.makeRng(seed * 7 + 13),
    log: ['Mara nods at the signpost (!). Read her true clue in the panel, take the Rope (R), and climb.'],
  };
}

let S = null;

function say(line) { S.log.unshift(line); S.log = S.log.slice(0, 6); }

function die(cause, text) {
  S.over = true; S.won = false; S.cause = cause; S.endText = text; S.encounter = null;
}

function checkDeath(cause) {
  if (S.hp <= 0 && !S.over) {
    die(cause, 'Your pack is found in spring, ' + (S.objectiveDone
      ? 'the quest done but the mountain not finished with you.'
      : 'the quest unfinished.') + ' The pass keeps its own counsel.');
    return true;
  }
  return false;
}

function completeObjective(line) {
  S.objectiveDone = true;
  S.changed = true;
  S.changedText = MTN.changePass(S.regions);
  say(line);
  say('The mountain answers: the pass has changed for the journey home.');
}

function gateMessage(ch) {
  if (ch === '=') return 'A chasm (=) yawns here. You need the Rope (region 1/9) to cross.';
  if (ch === '^') return 'An ice wall (^). You need the Ice Axe (region 5/9) to climb it.';
  if (ch === '~') return 'Deep, fast water (~). You need the Rope to ford it safely.';
  if (ch === 'X') return 'Avalanche debris (X) seals this way. The pass has changed — go around.';
  return 'The mountain says no.';
}

function passable(ch) {
  if (ch === '#' || ch === 'X') return false;
  if (ch === '=' || ch === '~') return !!S.gear.rope;
  if (ch === '^') return !!S.gear.axe;
  return true;
}

function foeAt(region, x, y) {
  return region.foes.find((f) => f.alive && f.x === x && f.y === y) || null;
}

function startEncounter(foe) {
  S.encounter = foe;
  say('A ' + MTN.FOES[foe.kind].name + ' blocks you. Choose: 1 fight · 2 food · 3 run · 4 gear.');
}

function afterTurn() {
  S.turns++;
  if (S.turns % 12 === 0) {
    if (S.food > 0) { S.food--; say('You eat a ration. Food left: ' + S.food + '.'); }
    else { S.hp -= 2; say('Starving: -2 HP. Find a food cache (*).'); }
  }
  if (S.region === 7 && !S.gear.cloak) {
    S.hp -= 1; say('The blizzard strips 1 HP. A Warm Cloak (region 3/9) would stop this.');
  }
  if (checkDeath('the mountain itself')) return;
  // Beasts take their turn: drift toward you, and pounce when adjacent.
  const region = S.regions[S.region];
  for (const foe of region.foes) {
    if (!foe.alive) continue;
    const dist = Math.abs(foe.x - S.x) + Math.abs(foe.y - S.y);
    if (dist === 1) { startEncounter(foe); return; }
    if (dist <= 6 && MTN.chance(S.rng, 55)) {
      const dx = Math.sign(S.x - foe.x), dy = Math.sign(S.y - foe.y);
      const nx = foe.x + (Math.abs(S.x - foe.x) >= Math.abs(S.y - foe.y) ? dx : 0);
      const ny = foe.y + (Math.abs(S.x - foe.x) >= Math.abs(S.y - foe.y) ? 0 : dy);
      const ch = region.grid[ny] && region.grid[ny][nx];
      if (ch && ch !== '#' && ch !== '=' && ch !== '^' && !(nx === S.x && ny === S.y)) {
        foe.x = nx; foe.y = ny;
      }
      if (Math.abs(foe.x - S.x) + Math.abs(foe.y - S.y) === 1) { startEncounter(foe); return; }
    }
  }
}

function enterRegion(index, x, y) {
  S.region = index; S.x = x; S.y = y;
  const region = S.regions[index];
  const first = !region.visited;
  region.visited = true;
  say('Region ' + (index + 1) + '/9 — ' + region.name + (first ? '. ' + region.desc : ' again.'));
  if (index === 6 && !S.gear.lantern) say('Without a Lantern you see only 3 steps. The dark is not empty.');
  if (index === 7 && !S.gear.cloak) say('No Warm Cloak: the blizzard will take 1 HP every turn here.');
}

function tryMove(dx, dy) {
  if (S.over || S.encounter) return;
  const region = S.regions[S.region];
  const nx = S.x + dx, ny = S.y + dy;
  const my = Math.floor(MTN.H / 2), mx = Math.floor(MTN.W / 2);
  // Stepping through a pass (+) crosses into the neighbouring region.
  if (nx < 0 || nx >= MTN.W || ny < 0 || ny >= MTN.H) {
    const n = MTN.neighbors(S.region);
    if (nx >= MTN.W && n.east !== undefined) enterRegion(n.east, 1, my);
    else if (nx < 0 && n.west !== undefined) enterRegion(n.west, MTN.W - 2, my);
    else if (ny < 0 && n.north !== undefined) enterRegion(n.north, mx, MTN.H - 2);
    else if (ny >= MTN.H && n.south !== undefined) enterRegion(n.south, mx, 1);
    else return;
    afterTurn(); MTN.render(S); return;
  }
  const foe = foeAt(region, nx, ny);
  if (foe) { startEncounter(foe); MTN.render(S); return; }
  if (S.quest.id === 'beast' && S.region === 8 && nx === 33 && ny === 6 && !S.objectiveDone) {
    startEncounter({ kind: 'beast', x: nx, y: ny, alive: true, questBeast: true });
    MTN.render(S); return;
  }
  const ch = region.grid[ny][nx];
  if (!passable(ch)) { say(gateMessage(ch)); MTN.render(S); return; }
  S.prevX = S.x; S.prevY = S.y; S.x = nx; S.y = ny;
  if (ch === '%' && !S.gear.crampons && MTN.chance(S.rng, 35)) {
    S.hp -= 1; say('You slip on bare ice (%): -1 HP. Crampons (region 2/9) prevent this.');
  }
  for (const item of region.items) {
    if (!item.taken && item.x === nx && item.y === ny) {
      item.taken = true;
      if (item.kind === 'food') { S.food += 3; say('A food cache (*): +3 food.'); }
      else {
        S.gear[item.id] = true;
        const g = MTN.gearById(item.id);
        say('You take the ' + g.name + ' (' + g.glyph + ') — ' + g.unlocks + '. ' + g.blurb);
      }
    }
  }
  if (S.region === 8 && !S.objectiveDone && nx >= 32 && ny >= 3 && ny <= 5) {
    if (S.quest.id === 'relic') completeObjective('You lift the Sun Relic ($) from the shrine. It is warm as a held hand.');
    else if (S.quest.id === 'curse' && S.gear.lantern) completeObjective('Lantern-light on the altar: the curse sighs and breaks.');
    else if (S.quest.id === 'curse') say('The altar is dark. The rite needs the Lantern (region 4/9) — Mara\'s clue was true.');
  }
  if (S.region === 0 && S.objectiveDone && nx <= 8 && ny >= 7 && ny <= 11) {
    S.over = true; S.won = true;
    S.endText = 'Mara takes one look at your face and puts the kettle on. ' +
      'Nine regions out, a changed pass back, and the quest done: ' + S.quest.title + '.';
  }
  afterTurn();
  MTN.render(S);
}

function chooseOption(i) {
  if (!S.encounter || S.over) return;
  const foe = S.encounter;
  const opts = MTN.encounterOptions(S, foe);
  if (!opts[i] || !opts[i].ok) { say('That door is closed: ' + (opts[i] ? opts[i].detail : '')); MTN.render(S); return; }
  S.flee = false;
  say(MTN.resolveEncounter(S, foe, i, S.rng));
  if (checkDeath('the ' + MTN.FOES[foe.kind].name)) { MTN.render(S); return; }
  if (!foe.alive) {
    S.encounter = null;
    if (foe.questBeast && !S.objectiveDone) completeObjective('The Summit Beast is driven from its den. The shrine is quiet.');
  } else if (S.flee) {
    S.encounter = null;
    S.x = Math.max(1, S.prevX - 2); S.y = S.prevY;
  }
  S.turns++;
  MTN.render(S);
}

// Deterministic screenshot states (?shot=...): real game state, seeded,
// arranged mid-story so each frame shows what the brief asks for.
function arrangeShot(name) {
  const visit = (list) => list.forEach((i) => { S.regions[i].visited = true; });
  const takenGear = () => S.regions.forEach((r) => r.items.forEach((it) => {
    if (it.kind === 'gear' && S.gear[it.id]) it.taken = true;
  }));
  if (name === 'encounter') {
    visit([0, 1, 2, 3, 4, 5]);
    S.gear = { rope: true, crampons: true, axe: true, flare: true };
    S.hp = 11; S.food = 4; S.turns = 87;
    enterRegion(5, 17, 9);
    const leopard = { kind: 'leopard', x: 18, y: 9, alive: true };
    S.regions[5].foes = [leopard];
    takenGear();
    S.log = ['Icefall, region 6/9. The leopard was waiting inside your guard.'];
    startEncounter(leopard);
  } else if (name === 'map') {
    visit([0, 1, 3, 4]);
    S.gear = { rope: true, crampons: true, lantern: true };
    S.hp = 16; S.food = 6; S.turns = 54;
    enterRegion(4, 12, 9);
    takenGear();
    S.log = ['Chasm Bridge: the chasm (=) needs your Rope. The Ice Axe (A) lies west of it.'];
  } else if (name === 'return') {
    visit([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    S.gear = { rope: true, crampons: true, lantern: true, cloak: true, axe: true };
    S.hp = 9; S.food = 3; S.turns = 161;
    S.objectiveDone = true; S.changed = true;
    S.changedText = MTN.changePass(S.regions);
    enterRegion(4, 33, 9);
    takenGear();
    S.log = ['Relic in your pack. Avalanche (X) seals the bridge you crossed — go around, south or north.'];
  } else if (name === 'end') {
    visit([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    S.gear = { rope: true, crampons: true, axe: true, flare: true };
    S.hp = 0; S.food = 2; S.turns = 198; S.objectiveDone = true;
    S.changed = true; S.changedText = MTN.changePass(S.regions);
    enterRegion(7, 18, 9);
    die('a snow leopard in Blizzard Col, on the changed way home',
        'The Relic was in your pack and Pine Gate two regions away when the leopard ' +
        'came out of the blizzard. Death ends the run; the seed remembers it.');
  }
}

function boot() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('seed');
  const seed = raw === null ? 777 : (/^\d+$/.test(raw) ? Number(raw) : MTN.hashSeed(raw));
  S = newGame(seed);
  const shot = params.get('shot');
  if (shot) arrangeShot(shot);
  MTN.bindKeys(tryMove,
    () => { if (!S.over && !S.encounter) { afterTurn(); MTN.render(S); } },
    chooseOption,
    () => { S = newGame(S.seed); MTN.render(S); });
  MTN.render(S);
  // Exposed for automated smoke tests: read-only peek at the live state.
  window.MTN.state = () => S;
}

boot();
