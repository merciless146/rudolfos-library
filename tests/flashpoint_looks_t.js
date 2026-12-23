/* Rifthelm: Flashpoint 0.33.1's makers' looks, without a browser (docs/plan-flashpoint.md Part 2c item 4, Part 2b item 4;
   "The next items", entry 6): every maker's colour band and mark (a great power's from its flag, a corporation's its own),
   each tier's finish (Standard plain, Advanced trimmed, Prototype with lit seams, Contraband scuffed and unmarked), on the
   plates and the pack (fp-body.js), on every weapon (onGun), in a suit's numbers (fp-gear.js derive's look) and on the
   fitting screen's plate (badge); no new hit boxes.
     node tests/flashpoint_looks_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Lk = require(W + '/flashpoint/fp-look.js'), Gr = require(W + '/flashpoint/fp-gear.js'), Bd = require(W + '/flashpoint/fp-body.js'), Mo = require(W + '/flashpoint/fp-models.js'), B = require(W + '/flashpoint/fp-battle.js');
const F = require(W + '/factions.js'), Fl = require(W + '/flags.js');
let P = 0, Fa = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { Fa++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const hex = /^#[0-9a-f]{6}$/i, tris = m => m.p.length / 9, sound = m => m.p.length % 9 == 0 && m.c.length == m.p.length / 3 * 4 && m.p.every(Number.isFinite) && m.c.every(x => Number.isFinite(x) && x >= 0 && x <= 1.0001);
const MK = Gr.makers(), powers = MK.filter(m => m.kind == 'power'), corps = MK.filter(m => m.kind == 'corp');
/* ---- the makers ---- */
const looks = MK.map(m => Lk.maker(m.id));
ok('1. every maker has a look: a colour band, a mark\'s colour and a mark of its own shapes', looks.every(l => l && hex.test(l.band) && hex.test(l.mark) && Lk.GLYPHS[l.glyph] && Lk.GLYPHS[l.glyph].length >= 2), looks.filter(l => !l || !Lk.GLYPHS[l.glyph]));
ok('2. a great power\'s look is its flag\'s: the field as the band, its emblem\'s device as the mark', powers.every(m => { const S = Fl.spec(F.byId(m.power)), l = Lk.maker(m.id); return l.band == S.field && l.glyph == S.device }));
ok('3. a corporation\'s, its own hue and one of six marks of its own', corps.every(m => { const l = Lk.maker(m.id); return Lk.CORP_GLYPHS.includes(l.glyph) && !powers.some(p => Lk.maker(p.id).band == l.band) }) && corps.length >= 3);
const sig = new Set(looks.map(l => l.band + l.mark + l.glyph));
ok('4. no two makers look the same (band, mark and its shape)', sig.size == MK.length, {makers: MK.length, looks: sig.size});
ok('5. the mark stands out on its band (a contrast of at least 1.5)', looks.every(l => { const L = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }; const a = L(l.band), b = L(l.mark); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 1.5 }));
/* ---- the tiers ---- */
const mk = powers[2].id, c0 = corps[0].id, it = t => Lk.item({id: 'carbine', tier: t, maker: mk});
ok('6. Standard plain and Contraband unmarked (no band, no mark); Advanced and Prototype in their maker\'s look', !it('std').band && !it('cb').band && it('adv').band == Lk.maker(mk).band && it('pro').glyph == Lk.maker(mk).glyph && Lk.item(null) === null);
ok('7. the looks\' names part them: by tier and maker, Contraband and Standard alike whoever made them', Lk.key(it('adv')) != Lk.key(it('pro')) && Lk.key(it('adv')) != Lk.key(Lk.item({id: 'carbine', tier: 'adv', maker: c0})) && Lk.key(it('cb')) == Lk.key(Lk.item({id: 'x', tier: 'cb', maker: c0})) && Lk.key(it('std')) == 's');
/* ---- in a suit's numbers ---- */
const st = Gr.starting(powers[0].id), dStd = Gr.derive(st.fits[0]), dAdv = Gr.derive(st.fits[1]);
ok('8. a suit\'s numbers say what its looks come from: Standard issue plain, the starting Advanced fitting\'s frame and carbine by the home maker', dStd.look.plate.tier == 'std' && dStd.look.pack.tier == 'std' && Object.values(dStd.look.w).every(r => r.tier == 'std') && dAdv.look.plate.maker == powers[0].id && dAdv.look.w.carbine.tier == 'adv' && dAdv.look.w.pistol.tier == 'std' && dAdv.look.pack.tier == 'std', dAdv.look);
const L1 = Lk.suit(dAdv.look);
ok('9. resolved: the plates and the carbine in the home power\'s colours, the pack and the pistol plain', L1.plate.band == Fl.spec(F.byId(powers[0].power)).field && L1.w.carbine.band == L1.plate.band && L1.pack.tier == 'std' && L1.w.pistol.tier == 'std');
ok('10. a fallen-back fitting (no stock left) wears Standard\'s plain look', Gr.derive(Gr.effective(st.fits[1], {})).look.plate.tier == 'std');
ok('11. the looks change nothing else: the bots\' suits as before (no look on them is plain)', B.SUIT0 ? !B.SUIT0.look || B.SUIT0.look.plate.tier == 'std' : true);
/* ---- on the plates and the pack ---- */
const cols = {field: '#9fcbe8', second: '#5a1420', visor: '#ffcc66'}, T = {};
const fb = t => Lk.forBody(Lk.suit({plate: {id: 'medium-assault', tier: t, maker: mk}, pack: {id: 'jets', tier: t, maker: c0}}));
let allSound = true;
for (const t of ['std', 'adv', 'pro', 'cb']) for (const b of ['light', 'balanced', 'heavy']) for (const s of ['light', 'medium', 'heavy']) { const Pb = Bd.body({build: b, size: s, cols, seed: 4, look: fb(t)}), A = Bd.arms({build: b, size: s, cols, seed: 4, look: fb(t)});
	for (const k of Bd.PARTS) if (!sound(Pb[k])) allSound = false; for (const k of ['laL', 'laR', 'uaL', 'uaR']) if (!sound(A[k])) allSound = false;
	if (b == 'balanced' && s == 'medium') T[t] = {torso: tris(Pb.torso), la: tris(A.laR), body: Pb, arms: A} }
ok('12. every people in every frame, in every tier\'s look, builds its parts soundly', allSound);
const plain = Bd.body({build: 'balanced', size: 'medium', cols, seed: 4});
ok('13. Standard as before (nothing added); Advanced adds the band, the tag and the trim; Prototype its lit seams too', T.std.torso == tris(plain.torso) && T.adv.torso > T.std.torso + 20 && T.pro.torso > T.adv.torso && T.adv.la > T.std.la && T.pro.la > T.adv.la, {std: T.std.torso, adv: T.adv.torso, pro: T.pro.torso, la: [T.std.la, T.adv.la, T.pro.la]});
const lit = m => { let n = 0; for (let i = 3; i < m.c.length; i += 4) if (m.c[i] > 0.5) n++; return n };
ok('14. a Prototype\'s seams are lit; an Advanced\'s are not', lit(T.pro.body.torso) > lit(T.adv.body.torso) && lit(T.adv.body.torso) == lit(T.std.body.torso) && lit(T.pro.arms.laR) > lit(T.adv.arms.laR));
const hasCol = (m, c, tol) => { for (let i = 0; i < m.c.length; i += 4) if (Math.abs(m.c[i] - c[0]) + Math.abs(m.c[i + 1] - c[1]) + Math.abs(m.c[i + 2] - c[2]) < (tol || 0.25) && m.c[i + 3] == 0) return true; return false };
const near = (m, h) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), g = (c[0] + c[1] + c[2]) / 3; return hasCol(m, c.map(x => (g + (x - g) * 0.75) * 0.86), 0.2) };
ok('15. the band is in the maker\'s colour: the plates\' maker on the chest and pauldron, the pack\'s on the pack', near(T.adv.body.torso, Lk.maker(mk).band) && near(T.adv.body.torso, Lk.maker(c0).band) && !near(T.std.body.torso, Lk.maker(c0).band));
const mean = m => { let s = 0; for (let i = 0; i < m.c.length; i += 4) s += m.c[i] + m.c[i + 1] + m.c[i + 2]; return s / (m.c.length / 4) / 3 }, diff = (a, b) => { let n = 0; for (let i = 0; i < a.c.length; i++) if (Math.abs(a.c[i] - b.c[i]) > 1e-6) n++; return n };
ok('16. Contraband: the same shapes as Standard (no band, no tag), but scuffed to the metal on the plates and the pack', T.cb.torso == T.std.torso && diff(T.cb.body.torso, T.std.body.torso) > 50 && diff(T.cb.body.head, T.std.body.head) > 10, {d: diff(T.cb.body.torso, T.std.body.torso)});
ok('17. the same look, the same body every time (from the seed)', diff(Bd.body({build: 'balanced', size: 'medium', cols, seed: 4, look: fb('pro')}).torso, T.pro.body.torso) == 0);
ok('18. no new hit boxes: the parts the battle aims at are the same eleven', Bd.PARTS.length == 11 && Bd.PARTS.every(k => T.pro.body[k]));
/* ---- on every weapon ---- */
let gunsOk = true, tagged = 0, bad = []; const ids = Object.keys(Mo.GUNS).filter(id => !Gr.MODS[id].found);   /* (a weapon only found is only ever Contraband: unmarked) */
const shape = m => m.p.length % 9 == 0 && m.c.length == m.p.length / 3 * 4 && m.p.every(Number.isFinite) && m.c.every(Number.isFinite);   /* (some weapons' own colours run past 0 to 1: their glow) */
for (const id of ids) { const g = Mo.GUNS[id], m0 = g.mesh, s = Lk.onGun(m0, it('std'), g.mz), a = Lk.onGun(m0, it('adv'), g.mz), p = Lk.onGun(m0, it('pro'), g.mz), c = Lk.onGun(m0, it('cb'), g.mz);
	if (s !== m0 || !shape(a) || !shape(p) || !shape(c) || tris(c) != tris(m0) || tris(a) <= tris(m0) || tris(p) <= tris(a) || lit(p) <= lit(a) || lit(a) != lit(m0) || lit(c) != lit(m0) || Lk.onGun(m0, it('adv'), g.mz) !== a) { gunsOk = false; bad.push(id) }
	if (Lk.sideFace(m0, 1, g.mz) && Lk.sideFace(m0, -1, g.mz)) tagged++ }
ok('19. every weapon: Standard as issued (the same mesh), Advanced banded and tagged, Prototype with a lit seam, Contraband scuffed (no more shapes), each made once', gunsOk, bad);
ok('20. the tag finds a face on both sides of every weapon\'s receiver', tagged == ids.length, tagged);
const near2 = (m, h) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), g = (c[0] + c[1] + c[2]) / 3; return hasCol(m, c.map(x => (g + (x - g) * 0.75) * 0.8), 0.12) };
const ga = Lk.onGun(Mo.GUNS.carbine.mesh, it('adv'), Mo.GUNS.carbine.mz), gc = Lk.onGun(Mo.GUNS.carbine.mesh, Lk.item({id: 'carbine', tier: 'adv', maker: c0}), Mo.GUNS.carbine.mz);
ok('21. two makers\' carbines look apart: each in its own band\'s colour', ga !== gc && near2(ga, Lk.maker(mk).band) && near2(gc, Lk.maker(c0).band) && !near2(ga, Lk.maker(c0).band));
/* ---- the fitting screen's plate ---- */
const bd = t => Lk.badge({id: 'carbine', tier: t, maker: mk}, 24, 'x');
ok('22. the fitting screen\'s plate: Standard plain, Advanced in its maker\'s colours with its mark, Prototype with a seam, Contraband scratched and unmarked', /fp-look-std/.test(bd('std')) && !bd('std').includes(Lk.maker(mk).band) && bd('adv').includes(Lk.maker(mk).band) && bd('adv').includes(Lk.maker(mk).mark) && (bd('pro').match(/<rect/g) || []).length == (bd('adv').match(/<rect/g) || []).length + 1 && !bd('cb').includes(Lk.maker(mk).band) && /<path/.test(bd('cb')) && Lk.badge(null) === '');
ok('23. every finish is named, for the screen (and in nine languages)', Lk.TIERS.every(t => { const S = require(W + '/flashpoint/fp-strings.js')[Lk.FINISH[t]]; return S && ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'].every(l => S[l]) }));
console.log(`\n${P} passed, ${Fa} failed`); process.exit(Fa ? 1 : 0);
