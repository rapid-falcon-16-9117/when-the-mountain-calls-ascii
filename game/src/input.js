// input.js — keyboard turns: arrows / WASD / hjkl to move (bump to interact),
// '.' to wait, 1-4 to answer an encounter, R to restart after the run ends.
'use strict';

MTN.KEY_DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
};

MTN.bindKeys = function (onMove, onWait, onChoice, onRestart) {
  document.addEventListener('keydown', (ev) => {
    const dir = MTN.KEY_DIRS[ev.key];
    if (dir) { ev.preventDefault(); onMove(dir[0], dir[1]); return; }
    if (ev.key === '.' || ev.key === ' ') { ev.preventDefault(); onWait(); return; }
    if (ev.key >= '1' && ev.key <= '4') { onChoice(Number(ev.key) - 1); return; }
    if (ev.key === 'r' || ev.key === 'R') onRestart();
  });
};
