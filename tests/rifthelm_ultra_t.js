/* Rifthelm's Ultra quality (docs/plan-rifthelm-ultra-worlds.md, Part 7 items 1 to 3 and 6), in node: the setting and its
   effects' switches (ultra.js, settings.js), what the renderer is told, the offer to go back to High, the sky from the
   place in the galaxy, and the words in the nine languages.
     node tests/rifthelm_ultra_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Ux = require(path.join(DIR, 'ultra.js')), St = require(path.join(DIR, 'settings.js')), I = require(path.join(DIR, 'i18n.js')), G = require(path.join(DIR, 'galaxy.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const SRC = f => fs.readFileSync(path.join(DIR, f), 'utf8');
try {
	/* the setting */
	const D = St.DEFAULTS();
	ok('1. a new pilot has High: Ultra is never chosen by the game; its seven effects (and the particles and clouds) are each on, ready for when it is', D.graphics.quality == 'high' && Ux.FX.join() == 'hdr,bloom,flare,shafts,grade,vignette,grain,particles,clouds' && Ux.FX.every(k => D.graphics.fx[k] === true), D.graphics);
	const kept = St.sanitise({graphics: {quality: 'ultra', fx: {bloom: false, grain: false, flare: 'no', bogus: true}}}).graphics;
	ok('2. Ultra and its switches are kept through a save; nonsense falls back (an unknown quality to High, a switch to on)', kept.quality == 'ultra' && kept.fx.bloom === false && kept.fx.grain === false && kept.fx.flare === true && !('bogus' in kept.fx)
		&& St.sanitise({graphics: {quality: 'extreme'}}).graphics.quality == 'high' && St.sanitise({quality: 'low'}).graphics.quality == 'low' && St.sanitise({graphics: {quality: 'ultra', fx: 7}}).graphics.fx.hdr === true, kept);
	const s1 = St.slim(St.sanitise({graphics: {quality: 'ultra'}})), s2 = St.slim(St.sanitise({graphics: {fx: {vignette: false}}})), whole = St.sanitise({graphics: {fx: {vignette: false}}});
	ok('3. a save is no longer for the switches until one is turned off, and comes back the same either way', !('fx' in s1.graphics) && s1.graphics.quality == 'ultra' && s2.graphics.fx.vignette === false && St.sanitise(s1).graphics.fx.bloom === true && St.sanitise(s2).graphics.fx.vignette === false && 'fx' in whole.graphics, s1.graphics);
	const PLAY = SRC('play.js');
	ok('4. the game itself never sets Ultra: only Settings and the address a tester opens it with do; low-power mode keeps its Low', !/quality = 'ultra'/.test(PLAY.replace(/Q\.get\('quality'\) == 'ultra' \? 'ultra'/, '')) && /Q\.get\('quality'\) == 'ultra' \? 'ultra' : 'high'/.test(PLAY) && /lowPower\(\) \|\| S\.graphics\.quality == 'low' \? 'low' : 'high'/.test(PLAY));
	/* what the renderer is told */
	const U = {quality: 'ultra', fx: Ux.DEFAULTS()}, calm0 = {flash: false, motion: false};
	ok('5. nothing over the frame at High or Low, in low-power mode, or on the Canvas fallback', Ux.post({quality: 'high', fx: Ux.DEFAULTS()}, calm0, {}) === null && Ux.post({quality: 'low'}, calm0, {}) === null && Ux.post(U, calm0, {lowPower: true}) === null && Ux.post(U, calm0, {webgl: false}) === null && !Ux.on(U, {lowPower: true}) && Ux.on(U, {}));
	const all = Ux.post(U, calm0, {lowPower: false, webgl: true});
	ok('6. at Ultra every effect is on, the flare shimmers and the grain moves', all && Ux.FX.every(k => all[k] === true) && all.flicker === true, all);
	const each = Ux.FX.map(k => { const fx = Ux.DEFAULTS(); fx[k] = false; const p = Ux.post({quality: 'ultra', fx}, calm0, {}); return p[k] === false && Ux.FX.filter(x => x != k).every(x => p[x] === true) });
	ok('7. each effect can be turned off on its own', each.every(Boolean), each);
	const fl = Ux.post(U, {flash: true, motion: false}, {}), mo = Ux.post(U, {flash: false, motion: true}, {}), noFlare = Ux.post({quality: 'ultra', fx: Object.assign(Ux.DEFAULTS(), {flare: false})}, calm0, {});
	ok('8. Reduce flashing and Reduce motion each turn the flare\'s flicker and the grain off, and nothing else', fl.flicker === false && fl.grain === false && mo.flicker === false && mo.grain === false && ['hdr', 'bloom', 'flare', 'shafts', 'grade', 'vignette'].every(k => fl[k] && mo[k]) && noFlare.flicker === false, {fl, mo});
	/* the offer */
	const run = (ms, st) => { st = st || {}; return {st, at: ms.map(m => Ux.offer(st, m))} };
	const slow = {fps: 22, secs: 2, ultra: true, floor: true};
	const a = run([slow, slow, slow, slow]);
	ok('9. under 30 frames a second for six seconds together, with nothing lower for the resolution to go to: the offer, once', a.at.join() == 'false,false,true,false', a);
	const b = run([slow, slow, {fps: 45, secs: 2, ultra: true, floor: true}, slow, slow]), c = run([slow, Object.assign({}, slow, {floor: false}), slow, slow]);
	ok('10. a good measurement between starts the count again; so does the resolution still having room to fall', b.at.every(x => !x) && c.at.every(x => !x), {b, c});
	const d = run(Array(6).fill(Object.assign({}, slow, {ultra: false}))), e = run(Array(6).fill(slow), {declined: true}), f = run([{fps: 29.9, secs: 3, ultra: true, floor: true}, {fps: 29.9, secs: 3, ultra: true, floor: true}]), g = run(Array(4).fill({fps: 30, secs: 2, ultra: true, floor: true}));
	ok('11. never at High or Low; never again once declined; 30 itself is enough', d.at.every(x => !x) && e.at.every(x => !x) && f.at.join() == 'false,true' && g.at.every(x => !x) && Ux.OFFER.fps == 30, {d, e, f, g});
	/* the sky */
	const home = {x: 60, y: -20, z: 8}, near = {x: 61.5, y: -19, z: 8.6}, P1 = Ux.place(home, G.GAL.rMax), P2 = Ux.place(near, G.GAL.rMax), S1 = Ux.moreStars(P1), S1b = Ux.moreStars(Ux.place(home, G.GAL.rMax)), S2 = Ux.moreStars(P2);
	const n1 = S1.length / 7, dirs = S => { const o = new Set(); for (let i = 0; i < S.length; i += 7) o.add(S[i].toFixed(6) + ',' + S[i + 1].toFixed(6) + ',' + S[i + 2].toFixed(6)); return o }, A1 = dirs(S1), A2 = dirs(S2);
	let shared = 0; for (const k of A1) if (A2.has(k)) shared++;
	ok('12. the same place gives the same sky: its far stars and its nebula, number for number', JSON.stringify(S1) == JSON.stringify(S1b) && JSON.stringify(Ux.nebula(P1)) == JSON.stringify(Ux.nebula(Ux.place(home, G.GAL.rMax))) && n1 > 2000 && n1 < Ux.NEB.stars, n1);
	ok('13. a neighbouring star sees nearly the same far stars, and nearly the same nebula', shared / A1.size > 0.97 && Math.abs(Ux.nebula(P1).strength - Ux.nebula(P2).strength) < 0.02, {shared, of: A1.size, a: Ux.nebula(P1), b: Ux.nebula(P2)});
	let plane = 0, pole = 0, toCore = 0, away = 0, bright = 0, unit = true;
	for (let i = 0; i < S1.length; i += 7) { const z = S1[i + 2], t = S1[i] * P1.core[0] + S1[i + 1] * P1.core[1] + S1[i + 2] * P1.core[2]; if (Math.abs(z) < 0.2) plane++; if (Math.abs(z) > 0.8) pole++; if (t > 0.5) toCore++; if (t < -0.5) away++; bright = Math.max(bright, S1[i + 3], S1[i + 4], S1[i + 5]); if (Math.abs(Math.hypot(S1[i], S1[i + 1], z) - 1) > 1e-6) unit = false }
	/* (both slices hold a fifth of the sphere: 0.2 of its height each) */
	ok('14. they crowd towards the galaxy\'s plane and towards its centre, and are faint (the neighbours\' light stays the brightest)', plane > 2 * pole && toCore > 1.2 * away && bright < 0.56 && unit, {plane, pole, toCore, away, bright});
	const centre = Ux.nebula(Ux.place({x: 0.5, y: 0, z: 0}, G.GAL.rMax)), edge = Ux.nebula(Ux.place({x: 230, y: 0, z: 0}, G.GAL.rMax)), rift = Ux.nebula(Ux.place({x: 60, y: -20, z: 8, rift: true}, G.GAL.rMax)), here = Ux.nebula(P1);
	ok('15. the nebula is thicker near the centre than at the edge, gathers towards the centre from far out, and has the Rift\'s own colours there', centre.strength > edge.strength && edge.gather > centre.gather && edge.strength >= 0.55 && JSON.stringify(rift.a) != JSON.stringify(here.a) && rift.seed != here.seed && Math.abs(Math.hypot(...here.core) - 1) < 1e-9 && here.core[0] < 0, {centre, edge, rift});
	const origin = Ux.place({x: 0, y: 0, z: 0}, G.GAL.rMax);
	ok('16. at the very centre there is still a sky (no way to the centre to divide by)', origin.core.every(isFinite) && origin.far == 0 && Ux.moreStars(origin).every(isFinite));
	/* the words */
	const codes = I.LANGS.slice(1).map(l => l[0]), W = Ux.WORDS, gaps = Object.entries(W).filter(([en, by]) => !codes.every(c => typeof by[c] == 'string' && by[c].trim()));
	ok('17. every word of Ultra is there in all nine languages', Object.keys(W).length == 16 && !gaps.length && Object.values(Ux.LABEL).every(l => W[l]), gaps.map(x => x[0]));
	const SET = SRC('settings.js'), asked = ['Ultra', 'Ultra effects', 'Go back to High', 'Keep Ultra', 'Ultra is drawing fewer than 30 frames a second on this computer.'];
	ok('18. Settings lists Low, High and Ultra, the seven switches while Ultra is chosen, and both notes; the offer has its two buttons', /\[\['low', T\('Low'\)\], \['high', T\('High'\)\], \['ultra', T\('Ultra'\)\]\]/.test(SET) && /Ux\.FX\.map\(k => row\(Ux\.LABEL\[k\], onOff\('graphics\.fx\.' \+ k/.test(SET) && /g\.quality == 'ultra' \?/.test(SET)
		&& asked.every(x => W[x] && (SET + PLAY).includes("'" + x + "'")) && /<script src="ultra\.js"><\/script>\n<script src="settings\.js">/.test(SRC('index.html')));
	I.add(W); I.setLang('de'); const de = I.T('Go back to High'); I.setLang('ja'); const ja = I.T('Film grain'); I.setLang('en');
	ok('19. they are shown in the chosen language', de == 'Zurück zu Hoch' && ja == 'フィルムグレイン' && I.T('Bloom') == 'Bloom', {de, ja});
	/* the renderer */
	const REN = SRC('render.js');
	ok('20. without Ultra the renderer draws as before: what gives light is as bright as it was (uEm 1), no frame of its own, no pass', /const em = post && post\.hdr && O\.float \? 2 : 1;/.test(REN) && /post = F\.post \|\| null, O = post \? offscreen\(W0, H0, !!post\.hdr\) : sc != 1 \|\| F\.sharpen > 0 \?/.test(REN) && /if \(post\) postPass\(O, W0, H0, F, B, K\);\n\t\telse if \(O && !OFF\.upscale\) toCanvas/.test(REN) && /const nebT = F\.nebula > 0 && !OFF\.sky \? nebulaTex\(\) : null;/.test(REN));
} catch (e) { N++; console.log('FAIL threw: ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
