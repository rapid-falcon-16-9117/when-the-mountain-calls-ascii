// gear.js — the six pieces of gear hidden in the pass, and what each unlocks.
// Gear is the game: every dangerous place names the gear that makes it safe.
'use strict';

MTN.GEAR = [
  { id: 'rope',     glyph: 'R', name: 'Rope',       unlocks: 'cross chasms = and fords ~',
    foundIn: 0, blurb: 'Fifty feet of hemp rope, coiled and tarred.' },
  { id: 'lantern',  glyph: 'L', name: 'Lantern',    unlocks: 'see in the Dark Cave (7)',
    foundIn: 3, blurb: 'A brass lantern; the cave hates it.' },
  { id: 'crampons', glyph: 'C', name: 'Crampons',   unlocks: 'walk ice % without slipping',
    foundIn: 1, blurb: 'Steel teeth for your boots.' },
  { id: 'cloak',    glyph: 'K', name: 'Warm Cloak', unlocks: 'survive Blizzard Col (8)',
    foundIn: 2, blurb: 'Sheepskin, hood and all. Smells of smoke.' },
  { id: 'axe',      glyph: 'A', name: 'Ice Axe',    unlocks: 'climb ice walls ^, fight +25%',
    foundIn: 4, blurb: 'Piolet, adze and spike. A climber\'s third hand.' },
  { id: 'flare',    glyph: 'F', name: 'Flare',      unlocks: 'end any encounter (1 use)',
    foundIn: 5, blurb: 'One red signal flare. Beasts remember fire.' },
];

MTN.gearById = function (id) {
  for (const g of MTN.GEAR) if (g.id === id) return g;
  return null;
};

MTN.gearAtRegion = function (regionIndex) {
  for (const g of MTN.GEAR) if (g.foundIn === regionIndex) return g;
  return null;
};
