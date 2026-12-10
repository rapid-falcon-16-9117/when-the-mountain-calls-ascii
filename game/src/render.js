// render.js — draws the ASCII map, the always-visible panel (seed, region,
// quest, true clue, gear, vitals, log), encounter choices and run outcomes.
'use strict';

const TILE_CLASS = {
  '#': 'wall', 'T': 'tree', '~': 'water', '%': 'ice', 'o': 'rock', '=': 'gate',
  '^': 'gate', 'X': 'lava', '+': 'gate', '&': 'shrine', 'M': 'npc', '!': 'npc',
  '*': 'item', '$': 'item', ',': 'snow',
};

function esc(ch) {
  return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch;
}

MTN.renderMap = function (state) {
  const region = state.regions[state.region];
  const dark = state.region === 6 && !state.gear.lantern;
  let html = '';
  for (let y = 0; y < MTN.H; y++) {
    for (let x = 0; x < MTN.W; x++) {
      let ch = region.grid[y][x], cls = TILE_CLASS[ch] || '';
      for (const item of region.items) {
        if (item.x === x && item.y === y && item.taken) { ch = '.'; cls = ''; }
        if (item.x === x && item.y === y && !item.taken) {
          ch = item.kind === 'food' ? '*' : MTN.gearById(item.id).glyph;
          cls = 'item';
        }
      }
      for (const foe of region.foes) {
        if (foe.alive && foe.x === x && foe.y === y) {
          ch = MTN.FOES[foe.kind].glyph; cls = 'foe';
        }
      }
      if (state.quest.id === 'relic' && state.region === 8 && x === 33 && y === 4 && !state.objectiveDone) {
        ch = '$'; cls = 'item';
      }
      if (state.quest.id === 'beast' && state.region === 8 && x === 33 && y === 6 && !state.objectiveDone) {
        ch = 'B'; cls = 'foe';
      }
      if (x === state.x && y === state.y) { ch = '@'; cls = 'hero'; }
      if (dark && Math.abs(x - state.x) + Math.abs(y - state.y) > 3 && cls !== 'hero') {
        ch = '·'; cls = 'dark';
      }
      html += cls ? '<span class="' + cls + '">' + esc(ch) + '</span>' : esc(ch);
    }
    html += '\n';
  }
  return html;
};

MTN.renderPanel = function (state) {
  const region = state.regions[state.region];
  document.getElementById('seedline').textContent =
    'SEED ' + state.seed + ' · quest: ' + state.quest.title + ' · turn ' + state.turns;
  let mini = '';
  for (let row = 2; row >= 0; row--) {
    for (let col = 0; col < 3; col++) {
      const i = row * 3 + col;
      const mark = i === state.region ? '<b>[' + (i + 1) + ']</b>'
        : state.regions[i].visited ? ' ' + (i + 1) + ' '
        : '<span style="opacity:.45"> ' + (i + 1) + ' </span>';
      mini += mark;
    }
    mini += '<br>';
  }
  document.getElementById('minigrid').innerHTML = mini + '<span style="font-size:12px">9 regions</span>';
  document.getElementById('regionname').textContent =
    'Region ' + (state.region + 1) + '/9 — ' + region.name;
  document.getElementById('regiondesc').textContent = region.desc;
  document.getElementById('quest').textContent =
    (state.objectiveDone ? '✓ ' + state.quest.homecoming : '▸ ' + state.quest.objective);
  document.getElementById('clue').textContent = state.quest.clue;
  document.getElementById('gear').innerHTML = MTN.GEAR.map((g) => {
    const have = state.gear[g.id];
    return '<div class="gearline ' + (have ? 'have' : 'lack') + '">' +
      (have ? '✓ ' : '· ') + g.glyph + ' ' + g.name + ' — ' + g.unlocks + '</div>';
  }).join('');
  document.getElementById('stats').innerHTML =
    '<span class="hp">HP ' + state.hp + '/' + state.maxHp + '</span> &nbsp; ' +
    '<span class="food">Food ' + state.food + '</span> &nbsp; Turn ' + state.turns +
    ' &nbsp; Seen ' + state.regions.filter((r) => r.visited).length + '/9 regions';
  document.getElementById('log').innerHTML =
    state.log.slice(0, 3).map((l) => '<div>' + l + '</div>').join('');
  const banner = document.getElementById('banner');
  if (state.changed) { banner.style.display = 'block'; banner.textContent = state.changedText; }
  else banner.style.display = 'none';
};

MTN.renderEncounter = function (state) {
  const box = document.getElementById('overlay');
  if (!state.encounter) { box.style.display = 'none'; return; }
  const foe = state.encounter, def = MTN.FOES[foe.kind];
  const opts = MTN.encounterOptions(state, foe);
  box.innerHTML =
    '<h2>' + def.glyph + ' ENCOUNTER — ' + def.name + '</h2>' +
    '<p>' + def.text + ' Your HP <b class="bad">' + state.hp + '</b>, food ' +
    '<b class="cost">' + state.food + '</b>. Every choice costs something — choose:</p>' +
    opts.map((o) =>
      '<div class="opt" style="' + (o.ok ? '' : 'opacity:.45') + '"><b>[' + o.key + '] ' +
      o.verb + '</b> — ' + o.detail + '</div>').join('') +
    '<p style="font-size:15px;color:#cbb">Press 1–4. Gear you carried here decides which doors are open.</p>';
  box.style.display = 'block';
};

MTN.renderEnd = function (state) {
  const box = document.getElementById('endscreen');
  if (!state.over) { box.style.display = 'none'; return; }
  const seen = state.regions.filter((r) => r.visited).length;
  box.innerHTML =
    '<h2>' + (state.won ? '★ The Mountain Lets You Go ★' : '† The Mountain Keeps You †') + '</h2>' +
    '<p>' + state.endText + '</p>' +
    '<div class="big">OUTCOME: ' + (state.won ? 'QUEST COMPLETE' : 'DIED — ' + state.cause) +
    '<br>Quest: ' + state.quest.title +
    '<br>Turns ' + state.turns + ' · Regions visited ' + seen + '/9 · HP left ' + Math.max(0, state.hp) +
    ' · Food left ' + state.food +
    '<br>Seed ' + state.seed + ' — replay it with ?seed=' + state.seed + '</div>' +
    '<pre>        /\\\n       /  \\\n      / /\\ \\\n     / /  \\ \\\n    /_/____\\_\\\n   ~  summit  ~</pre>' +
    '<p>Press R for a new run on this seed, or change ?seed= for a new mountain.<br>' +
    'All ASCII art drawn in code; no external assets.</p>';
  box.style.display = 'block';
};

MTN.render = function (state) {
  document.getElementById('map').innerHTML = MTN.renderMap(state);
  MTN.renderPanel(state);
  MTN.renderEncounter(state);
  MTN.renderEnd(state);
};
