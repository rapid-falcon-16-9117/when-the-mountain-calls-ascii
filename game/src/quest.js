// quest.js — each seed sets exactly ONE quest, and Mara's clue is always true:
// it names the quest, the gear that gates it, and where that gear lies.
'use strict';

MTN.QUESTS = [
  {
    id: 'relic',
    title: 'RECOVER THE SUN RELIC',
    goal: 'Take the Sun Relic ($) from the Summit Shrine (region 9/9) and carry it home to Pine Gate.',
    clue: 'Mara: "True clue — the Relic waits east of the ice wall (^) at the Shrine. ' +
          'The Ice Axe lies in Chasm Bridge (5/9), west of its chasm (=). Take the Rope here first."',
    objective: 'Reach the shrine (&) and take the Relic.',
    homecoming: 'Bring the Relic back to Mara at Pine Gate (region 1/9).',
  },
  {
    id: 'curse',
    title: 'BREAK THE SHRINE CURSE',
    goal: 'Reach the Summit Shrine (region 9/9) carrying the Lantern, and perform the rite at the altar (&).',
    clue: 'Mara: "True clue — the curse breaks only by lantern-light at the altar (&). ' +
          'The Lantern glints in Wolf Hollow (4/9); the Ice Axe for the wall (^) is in Chasm Bridge (5/9)."',
    objective: 'Stand at the altar (&) with the Lantern to break the curse.',
    homecoming: 'The curse is broken. Return alive to Pine Gate (region 1/9).',
  },
  {
    id: 'beast',
    title: 'DRIVE OUT THE SUMMIT BEAST',
    goal: 'Drive the great beast (B) from its den by the Summit Shrine (region 9/9), then come home.',
    clue: 'Mara: "True clue — the Beast dens east of the ice wall (^). No blade drives it out: ' +
          'bring the Flare from the Icefall (6/9) and the Ice Axe from Chasm Bridge (5/9)."',
    objective: 'Face the Beast (B) at its den — a Flare ends it without blood.',
    homecoming: 'The beast is gone. Return alive to Pine Gate (region 1/9).',
  },
];

MTN.questForSeed = function (seed) {
  return MTN.QUESTS[Math.abs(seed) % 3];
};
