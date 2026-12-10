/* Draws every Flashpoint concept sheet into a folder (the owner, 2026-12-09). Concepts only: nothing here is in a game.
     node tools/flashpoint-concepts/all.js OUTDIR      (then rsvg-convert each .svg for a picture)
   GPL-2.0-or-later. */
const fs = require('fs'), path = require('path'), out = process.argv[2] || '.';
for (const k of ['maps', 'suits', 'weapons', 'models', 'bulwark', 'modes']) fs.writeFileSync(path.join(out, 'flashpoint-' + k + '.svg'), require('./' + k + '.js').sheet());
