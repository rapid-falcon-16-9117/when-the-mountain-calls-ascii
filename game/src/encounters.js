// encounters.js — ordinary encounters are the tactical heart of the game.
// Every beast offers four real choices with visible odds and costs, and the
// right answer changes with your HP, your food, and the gear you carry.
'use strict';

MTN.FOES = {
  wolf:    { glyph: 'w', name: 'Grey Wolf',    fight: 75, bite: 3,  foodLure: 2, run: 80,
             text: 'A grey wolf circles, ribs showing. It wants your food more than your life.' },
  bandit:  { glyph: 'b', name: 'Pass Bandit',  fight: 60, bite: 4,  foodLure: 3, run: 65,
             text: 'A bandit steps out, knife low. "Toll for the pass, friend. Food or blood."' },
  leopard: { glyph: 'L', name: 'Snow Leopard', fight: 55, bite: 5,  foodLure: 2, run: 50,
             text: 'A snow leopard melts out of the white, already inside your guard.' },
  troll:   { glyph: 'O', name: 'Rock Troll',   fight: 40, bite: 7,  foodLure: 4, run: 85,
             text: 'A rock troll unfolds from the scree, slow as weather, strong as a landslide.' },
  beast:   { glyph: 'B', name: 'Summit Beast', fight: 25, bite: 9,  foodLure: 6, run: 40,
             text: 'The Summit Beast fills the den mouth — antlers, old scars, and eyes like coals.' },
};

// Build the four options for this foe against this adventurer, numbers shown.
MTN.encounterOptions = function (state, foe) {
  const def = MTN.FOES[foe.kind];
  const axeBonus = state.gear.axe ? 25 : 0;
  const fightPct = Math.min(95, def.fight + axeBonus);
  const opts = [
    { key: '1', verb: 'FIGHT', ok: true,
      detail: fightPct + '% to drive it off' + (axeBonus ? ' (Ice Axe +25%)' : ' (no axe: base odds)') +
              ' · failure costs ' + def.bite + ' HP' },
    { key: '2', verb: 'THROW FOOD', ok: state.food >= def.foodLure,
      detail: 'lose ' + def.foodLure + ' food (you carry ' + state.food + ') · 100% safe passage' },
    { key: '3', verb: 'RUN', ok: true,
      detail: def.run + '% to escape back the way you came · failure: ' + def.bite +
              ' HP and you drop 1 food' },
  ];
  if (state.gear.flare) {
    opts.push({ key: '4', verb: 'BURN THE FLARE', ok: true,
      detail: '100% safe, no HP or food lost · consumes your only Flare' });
  } else if (state.gear.rope) {
    opts.push({ key: '4', verb: 'ROPE SNARE', ok: true,
      detail: '70% to snare and slip past · failure costs ' + Math.ceil(def.bite / 2) +
              ' HP, rope kept' });
  } else {
    opts.push({ key: '4', verb: 'USE GEAR', ok: false,
      detail: 'no Flare or Rope carried — this door is closed to you' });
  }
  return opts;
};

// Resolve a chosen option. Returns a log line; mutates state.
MTN.resolveEncounter = function (state, foe, choice, rng) {
  const def = MTN.FOES[foe.kind];
  const roll = Math.floor(rng() * 100) + 1;
  if (choice === 0) {
    const pct = Math.min(95, def.fight + (state.gear.axe ? 25 : 0));
    if (roll <= pct) { foe.alive = false; return 'You drive off the ' + def.name + ' (rolled ' + roll + ' vs ' + pct + '%). The pass is yours.'; }
    state.hp -= def.bite;
    return 'The ' + def.name + ' mauls you for ' + def.bite + ' HP (rolled ' + roll + ' vs ' + pct + '%). It still blocks the way.';
  }
  if (choice === 1) {
    state.food -= def.foodLure; foe.alive = false;
    return 'You throw ' + def.foodLure + ' food. The ' + def.name + ' takes the toll and lets you pass.';
  }
  if (choice === 2) {
    if (roll <= def.run) { state.flee = true; return 'You run (rolled ' + roll + ' vs ' + def.run + '%) and break away, back down the path.'; }
    state.hp -= def.bite; state.food = Math.max(0, state.food - 1);
    return 'Too slow — ' + def.bite + ' HP and a dropped ration (rolled ' + roll + ' vs ' + def.run + '%).';
  }
  if (state.gear.flare) {
    state.gear.flare = false; foe.alive = false;
    return 'The flare blooms red. The ' + def.name + ' flees the firelight. Your Flare is spent.';
  }
  if (roll <= 70) { foe.alive = false; return 'The rope snare holds (rolled ' + roll + ' vs 70%). You slip past the ' + def.name + '.'; }
  const hurt = Math.ceil(def.bite / 2); state.hp -= hurt;
  return 'The snare snaps — ' + hurt + ' HP lost (rolled ' + roll + ' vs 70%).';
};
