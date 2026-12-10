// regions.js — the nine connected regions of the seeded pass (a 3x3 grid,
// Pine Gate in the south-west, Summit Shrine in the north-east) and how each
// region's ASCII map is generated, gated, and changed on the way back.
'use strict';

MTN.W = 38;
MTN.H = 19;

MTN.REGIONS = [
  { name: 'Pine Gate',     desc: 'Old Mara keeps the gate. The pass begins here — and ends here.',
    scatter: [['T', 14], ['.', 86]], foes: [] },
  { name: 'Scree Slope',   desc: 'Loose stone underfoot. Crampons are cached somewhere on this slope.',
    scatter: [['o', 16], ['T', 4], ['.', 80]], foes: ['bandit'] },
  { name: 'Frozen Tarn',   desc: 'A black lake under clear ice. A warm cloak hangs in the bothy.',
    scatter: [['%', 22], ['T', 5], ['.', 73]], foes: ['wolf'] },
  { name: 'Wolf Hollow',   desc: 'Tracks everywhere. Something brass glints in the den shadows.',
    scatter: [['T', 18], ['.', 82]], foes: ['wolf', 'wolf'] },
  { name: 'Chasm Bridge',  desc: 'A chasm (=) splits the region. No rope, no crossing.',
    scatter: [['o', 10], ['.', 90]], foes: ['troll'] },
  { name: 'Icefall',       desc: 'Blue ice (%) pours down the gully. Bare boots slip and bleed.',
    scatter: [['%', 30], ['o', 6], ['.', 64]], foes: ['leopard'] },
  { name: 'Dark Cave',     desc: 'Pitch dark without a lantern. Bandits like it that way.',
    scatter: [['#', 12], ['.', 88]], foes: ['bandit', 'bandit'] },
  { name: 'Blizzard Col',  desc: 'Wind that strips heat and HP. A warm cloak or a short life.',
    scatter: [[',', 26], ['%', 10], ['.', 64]], foes: ['leopard', 'wolf'] },
  { name: 'Summit Shrine', desc: 'An ice wall (^) guards the shrine. Only an ice axe climbs it.',
    scatter: [[',', 18], ['%', 14], ['.', 68]], foes: ['troll'] },
];

MTN.neighbors = function (i) {
  const col = i % 3, row = Math.floor(i / 3), out = {};
  if (col < 2) out.east = i + 1;
  if (col > 0) out.west = i - 1;
  if (row < 2) out.north = i + 3;
  if (row > 0) out.south = i - 3;
  return out;
};

function blankGrid(rng, def) {
  const grid = [];
  for (let y = 0; y < MTN.H; y++) {
    const row = [];
    for (let x = 0; x < MTN.W; x++) {
      if (x === 0 || y === 0 || x === MTN.W - 1 || y === MTN.H - 1) { row.push('#'); continue; }
      let roll = rng() * 100, ch = '.';
      for (const [c, pct] of def.scatter) { if (roll < pct) { ch = c; break; } roll -= pct; }
      row.push(ch);
    }
    grid.push(row);
  }
  return grid;
}

function carveCross(grid) {
  // A walked path across every region, so the pass is always traversable.
  const mx = Math.floor(MTN.W / 2), my = Math.floor(MTN.H / 2);
  for (let x = 1; x < MTN.W - 1; x++) if (grid[my][x] !== '=') grid[my][x] = '.';
  for (let y = 1; y < MTN.H - 1; y++) if (grid[y][mx] !== '=') grid[y][mx] = '.';
}

function openExits(grid, index) {
  const n = MTN.neighbors(index), mx = Math.floor(MTN.W / 2), my = Math.floor(MTN.H / 2);
  if (n.east !== undefined) grid[my][MTN.W - 1] = '+';
  if (n.west !== undefined) grid[my][0] = '+';
  if (n.north !== undefined) grid[0][mx] = '+';
  if (n.south !== undefined) grid[MTN.H - 1][mx] = '+';
}

function place(grid, rng, ch, avoid) {
  for (let tries = 0; tries < 200; tries++) {
    const x = 2 + Math.floor(rng() * (MTN.W - 4));
    const y = 2 + Math.floor(rng() * (MTN.H - 4));
    if (grid[y][x] === '.' && !(avoid && avoid(x, y))) { grid[y][x] = ch; return { x, y }; }
  }
  return null;
}

MTN.buildRegion = function (index, seed) {
  const rng = MTN.makeRng(seed * 31 + index * 1013 + 7);
  const def = MTN.REGIONS[index];
  const grid = blankGrid(rng, def);
  if (index === 4) { // the chasm: a full-height split, crossable only by rope
    for (let y = 1; y < MTN.H - 1; y++) grid[y][24] = '=';
  }
  if (index === 8) { // the ice wall guarding the shrine, climbable only by axe
    for (let y = 1; y < MTN.H - 1; y++) grid[y][27] = '^';
    grid[4][32] = '&'; // the shrine altar
  }
  if (index === 2) { // the tarn itself
    for (let y = 5; y < 13; y++) for (let x = 14; x < 26; x++)
      if (grid[y][x] === '.' || grid[y][x] === '%') grid[y][x] = '~';
  }
  carveCross(grid);
  openExits(grid, index);
  if (index === 4) for (let y = 1; y < MTN.H - 1; y++) grid[y][24] = '=';
  if (index === 8) for (let y = 1; y < MTN.H - 1; y++) grid[y][27] = '^';

  const items = [];
  const gear = MTN.gearAtRegion(index);
  if (gear) {
    // Gear west of the gates it precedes, so the pass is always solvable.
    const spot = place(grid, rng, gear.glyph, (x) => (index === 4 && x > 22));
    if (spot) items.push({ kind: 'gear', id: gear.id, x: spot.x, y: spot.y });
  }
  if (index === 0) { grid[9][6] = 'M'; grid[9][7] = '!'; } // Mara + her signpost
  if (index % 2 === 0 && index !== 8) {
    const cache = place(grid, rng, '*');
    if (cache) items.push({ kind: 'food', x: cache.x, y: cache.y });
  }
  const foes = def.foes.map((kind) => {
    const spot = place(grid, rng, '.') || { x: 30, y: 4 };
    return { kind, x: spot.x, y: spot.y, alive: true };
  });
  return { index, name: def.name, desc: def.desc, grid, items, foes, visited: false };
};

MTN.buildPass = function (seed) {
  const regions = [];
  for (let i = 0; i < 9; i++) regions.push(MTN.buildRegion(i, seed));
  return regions;
};

// The return journey: once the quest objective is done, the mountain moves.
MTN.changePass = function (regions) {
  const bridge = regions[4];
  for (let y = 1; y < MTN.H - 1; y++) bridge.grid[y][30] = 'X'; // avalanche wall
  const tarn = regions[2];
  for (let y = 3; y < 16; y++) for (let x = 10; x < 30; x++)
    if (tarn.grid[y][x] === '.' || tarn.grid[y][x] === '%') tarn.grid[y][x] = '~'; // river rises
  regions[1].foes.push({ kind: 'wolf', x: 28, y: 5, alive: true });  // wolves migrate south
  regions[3].foes.push({ kind: 'wolf', x: 30, y: 13, alive: true });
  return 'THE PASS HAS CHANGED: avalanche seals Chasm Bridge (X) · the tarn ford ' +
         'is swollen (~ needs Rope) · wolves have migrated south. Find another way home!';
};
