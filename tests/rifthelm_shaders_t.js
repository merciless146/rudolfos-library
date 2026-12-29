/* Rifthelm's and Flashpoint's shaders (docs/plan-flashpoint-stage-d.md, Part D10): every fragment shader render.js makes, read as the
   graphics card is given it. How fast a value changes from one pixel to the next (dFdx, dFdy, fwidth, and texture(), which works it out
   for itself) is worked out from four neighbouring pixels together, so GLSL leaves it undefined inside a branch only some of them take.
   The plating's was in one: at a plate's edge the blur came from whatever the memory held, and pixels sparkled there.
   No browser: render.js is given a stand-in for WebGL that keeps the shaders' text.
     node tests/rifthelm_shaders_t.js [render.js] */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), WWW = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const FILE = process.argv.slice(2).find(a => /\.js$/.test(a)) || path.join(WWW, 'render.js');
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };

/* ---------- the shaders' text ---------- */
const made = [], gl = new Proxy({}, {get(t, k) {
	if (k in t) return t[k]; if (/^[A-Z][A-Z0-9_]+$/.test(String(k))) return String(k);
	if (k == 'createShader') return type => ({type}); if (k == 'shaderSource') return (s, src) => { made.push({type: s.type, src}) };
	if (k == 'getProgramParameter') return (p, q) => q == 'ACTIVE_UNIFORMS' ? 0 : true; if (k == 'getShaderParameter') return () => true;
	if (k == 'getContextAttributes') return () => ({antialias: false}); if (k == 'getExtension') return () => null; if (k == 'getAttribLocation') return () => 0; if (k == 'getParameter') return () => 4;
	return () => ({}) }, set(t, k, v) { t[k] = v; return true }});
const win = {devicePixelRatio: 1}, box = vm.createContext({window: win, console, navigator: {userAgent: ''}, document: {createElement: () => ({getContext: () => gl})}, performance});
win.window = win; for (const f of ['skinuv.js', 'paintlist.js', 'mapworld.js']) vm.runInContext(fs.readFileSync(path.join(WWW, f), 'utf8'), box);
vm.runInContext(fs.readFileSync(FILE, 'utf8'), box);
win.RiftRender.create({width: 64, height: 64, getContext: k => k == 'webgl2' ? gl : null, addEventListener() {}}, {}).mapProg();   /* (and the one version made only when a world's map comes) */

/* ---------- read as a compiler would: comments and what no #define asks for taken out ---------- */
function plain(src) {
	const def = new Set(), on = [true], out = [];
	for (const line of src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*/g, '').split('\n')) { const m = line.match(/^\s*#\s*(\w+)\s*(.*)$/), live = on.every(Boolean);
		if (!m) { if (live) out.push(line); continue }
		const [, d, a] = m; if (d == 'define') { if (live) def.add(a.split(/[\s(]/)[0]) } else if (d == 'ifdef') on.push(def.has(a.trim())); else if (d == 'ifndef') on.push(!def.has(a.trim()));
		else if (d == 'if') on.push(a.split('||').some(x => { const q = x.match(/^\s*defined\s*\(?\s*(\w+)\s*\)?\s*$/); if (!q) throw new Error('an #if this test cannot read: ' + a); return def.has(q[1]) }));
		else if (d == 'else') on.push(!on.pop()); else if (d == 'endif') on.pop(); else if (d != 'version') throw new Error('#' + d) }
	return out.join('\n') }
/* each use of the four, where it stands: fine only in main() itself, in no branch of any kind */
function uses(src) {
	const s = plain(src), L = []; for (const m of s.matchAll(/\b(dFdx|dFdy|fwidth|texture)\s*\(/g)) { let depth = 0, top = 0, inside = 0, from = 0;   /* (from: where its statement begins; a for's own semicolons are none's end) */
		for (let i = 0; i < m.index; i++) { const c = s[i]; if (c == '(') inside++; else if (c == ')') inside--; else if (c == '{') { if (!depth++) top = i } else if (c == '}') depth--; if (!inside && (c == ';' || c == '{' || c == '}')) from = i + 1 }
		const says = s.slice(from, m.index), fn = (s.slice(0, top).match(/(\w+)\s*\([^()]*\)\s*$/) || [])[1];
		L.push({what: m[1], ok: depth == 1 && fn == 'main' && !/\b(if|else|for|while)\b|\?|&&|\|\|/.test(says), at: (fn + ': ' + says + s.slice(m.index, m.index + 50)).replace(/\s+/g, ' ').trim()}) }
	return L }
const all = made.filter(x => x.type == 'FRAGMENT_SHADER').map(x => x.src), mesh = all.filter(s => /uniform vec3 uL; uniform float uAmb/.test(s) || /flat in vec3 vL/.test(s));
ok('1. every version of the solid items\' shader is made and read (' + all.length + ' fragment shaders, ' + mesh.length + ' of them these)', mesh.length >= 10 && mesh.some(s => /#define F_PAINT/.test(s)) && mesh.some(s => /#define F_CITY\b/.test(s)) && mesh.some(s => /#define F_PREC/.test(s)) && mesh.some(s => /#define F_MAP/.test(s)), {all: all.length, mesh: mesh.length});
const found = new Map(); let n = 0; for (const s of all) for (const u of uses(s)) { n++; if (!u.ok) found.set(u.at, (found.get(u.at) || 0) + 1) }
ok('2. in none of them is dFdx, dFdy, fwidth or texture() used in a branch, or in a function one may call (' + n + ' uses)', n > 0 && !found.size, [...found]);
/* the reading itself: each way of being in a branch is seen, and a use outside one passes */
const t = body => uses('#version 300 es\n#define F_A\nfloat g(vec2 q) { return fwidth(q.x); }\nvoid main() { ' + body + ' }').slice(1).map(u => u.ok).join();
ok('3. (the test\'s own reading) outside a branch it passes; in an if, with braces or without, an else, a ?:, a loop, and in a function, it does not', t('vec2 a = dFdx(v);') == 'true' && t('if (x > 0.0) { a = dFdx(v); }') == 'false' && t('if (x > 0.0) a = texture(u, v);') == 'false' && t('if (x > 0.0) a = b; else a = fwidth(v);') == 'false' && t('a = x > 0.0 ? dFdy(v) : b;') == 'false' && t('for (;;) a += dFdy(v);') == 'false' && t('if (x > 0.0) { a = b; } a = textureGrad(u, v, p, q); a = dFdy(v);') == 'true' && t('\n#ifdef F_B\n if (x) a = dFdx(v);\n#endif\n#if defined(F_A) || defined(F_B)\n a = dFdx(v);\n#endif\n') == 'true' && !uses('float g(vec2 q) { return fwidth(q.x); }')[0].ok);
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
