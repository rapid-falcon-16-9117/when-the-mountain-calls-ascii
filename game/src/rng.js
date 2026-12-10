// rng.js — seeded randomness. One seed builds the whole pass and its quest,
// so a seed in the URL (?seed=1234) always replays the same mountain.
'use strict';
window.MTN = window.MTN || {};

MTN.makeRng = function (seed) {
  // mulberry32: tiny, fast, good enough for scattering pines and wolves.
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

MTN.hashSeed = function (text) {
  // Accept words as seeds too: ?seed=everest hashes to a stable number.
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

MTN.pick = function (rng, list) {
  return list[Math.floor(rng() * list.length)];
};

MTN.chance = function (rng, pct) {
  return rng() * 100 < pct;
};
