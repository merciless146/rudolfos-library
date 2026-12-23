/* ===== Rifthelm: what a targeted ship tells you, and who is aboard it (0.9.83) =====
   The owner, 2026-12-22:
   - "Wingmates and friendly ships will show their detailed information immediately when targeted, where
     neutral/hostile ships have to be passively scanned for it. Full information, specifically bounties, cargo,
     passenger info, etc will only immediately be available for wingmates, while friendly/neutral/hostile ships will
     have to be actively scanned."
   - "An unscanned neutral/hostile ship only shows the colored wireframe/orientation and closing-speed/distance (no
     health, cargo, bounty, etc)."
   - "A passive scan is conducted over a brief period of selecting the target ship while holding it within the
     targeting FOV (4 seconds)."
   - The active scan is the warrant and manifest scanners.
   - Passengers: "It should show passengers on the manifest scanner in a separate tab from cargo, with wanted
     passengers showing a red wanted icon."
   So a targeted ship is known at one of three depths:
   - a contact: its wireframe in its colour, its distance and its closing speed, and nothing else;
   - identified (a passive scan; at once for a wingmate or a friendly ship): its name, its kind, its shields and
     armour, its modules to aim at;
   - in full (an active scan, each scanner its own part; at once for a wingmate): its bounty from the warrant scanner;
     its cargo and its passengers from the manifest scanner.
   tier(): which of those a ship is at. identify(): the passive scan's step. passengers(): who is aboard a ship, the
   same for everyone who looks (seeded by the ship). about() / aboutOk(): what a wing's pilot tells the wing of their
   own ship, and its check on arrival. Pure: no game state of its own.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const SCAN = {passive: 4, fov: 0.2};   /* seconds held; the targeting circle's radius as a share of the view's height */
/* the half angle (radians) of the targeting circle, for a view of fovDeg degrees top to bottom */
const cone = fovDeg => Math.atan(2 * SCAN.fov * Math.tan((fovDeg || 70) * Math.PI / 360));
/* what is known of a ship: stance from play.js's stanceOf ('wing', 'friend', 'neutral', 'hostile', 'wingfoe') */
function tier(stance, n) {
	const sc = (n && n.scanned) || {};
	if (stance == 'wing') return {detail: true, bounty: true, manifest: true};
	return {detail: stance == 'friend' || !!(n && (n.known || n.duel)) || !!(sc.warrant || sc.manifest),   /* (a duel's rival is announced) */ bounty: !!sc.warrant, manifest: !!sc.manifest};
}
/* one step of the passive scan on a targeted ship: held (it is inside the targeting circle), ok (the sensors work and
   nothing else stops it). Its progress is n.idT (seconds); let go, it starts again. True the moment it completes. */
function identify(n, dt, held, ok) {
	if (!n || n.known) return false;
	if (!ok || !held) { n.idT = 0; return false }
	n.idT = (n.idT || 0) + dt;
	if (n.idT >= SCAN.passive) { n.known = true; n.idT = 0; return true }
	return false;
}
/* ---- passengers ---- */
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
/* made-up names, from syllables: no one's real name is meant */
const N1 = ['Ta', 'Ori', 'Ke', 'Sa', 'Va', 'Lu', 'Mi', 'Ro', 'Ha', 'Ne', 'Jo', 'Di', 'Ema', 'Ul', 'Pa', 'Zi', 'Ya', 'Be', 'Co', 'Fen'];
const N2 = ['vi', 'ren', 'la', 'mi', 'dra', 'sen', 'ko', 'lis', 'ru', 'tan', 'eth', 'ma', 'nor', 'xa', 'li', 'dos'];
const F1 = ['Or', 'Hal', 'Vess', 'Kar', 'Mon', 'Tre', 'Ash', 'Bel', 'Dun', 'Quil', 'Sor', 'Ty', 'Im', 'Nar', 'Oste', 'Ruk'];
const F2 = ['ren', 'da', 'var', 'mi', 'lo', 'ske', 'tha', 'ni', 'bra', 'ze'];
const F3 = ['ko', 'n', 'ra', 'lis', 'dt', 'mar', 'ven', 'x', 'ssa', 'ro', 'ki', 'l'];
const pick = (r, L) => L[Math.floor(r() * L.length)];
const personName = r => pick(r, N1) + pick(r, N2) + ' ' + pick(r, F1) + (r() < 0.6 ? pick(r, F2) : '') + pick(r, F3);
const SEATS = {XS: 2, S: 4, M: 12, L: 30, XL: 60};
/* who is aboard: ship (its size and what it is for: `who`), role (the part it plays here), seed (the same ship gives
   the same people to everyone who looks), code (the currency a bounty here is in).
   - a ship built for passengers or colonists carries them: half to all of what its size seats;
   - a smuggler's ship now and then, and more of them wanted;
   - a trader now and then takes one or two; warships, pirates and the Riftborn carry none.
   Each is {name, wanted: null or {code, amount}}. */
function passengers(ship, role, seed, code) {
	const r = rng(hashStr('pax:' + seed)), who = (ship && ship.who) || [], seats = SEATS[ship && ship.size] || 4;
	let n = 0, share = 0.05;
	if (['navy', 'patrol', 'marshal', 'pirate', 'riftborn', 'sentinel', 'depot', 'flagship', 'turret', 'duelist', 'wing'].includes(role)) n = 0;
	else if (who.includes('passenger') || who.includes('colonist')) n = Math.max(1, Math.round(seats * (0.5 + 0.5 * r())));
	else if (who.includes('smuggler')) { if (r() < 0.3) { n = 1 + Math.floor(r() * 3); share = 0.35 } }
	else if (role == 'trader' && r() < 0.25) n = 1 + Math.floor(r() * 2);
	const out = [];
	for (let i = 0; i < Math.min(n, 60); i++) { const name = personName(r), w = r() < share; out.push({name, wanted: w ? {code: code || 'CR', amount: Math.round((200 + r() * r() * 4800) / 50) * 50} : null}) }
	return out;
}
/* a hold's goods as rows, the most first: from a list of tonnes (['Coal', 'Coal', …]) or a record ({Coal: 2}) */
function cargoRows(c) {
	const by = Object.create(null);   /* (no inherited names: a good called "constructor" is only a good) */
	if (Array.isArray(c)) for (const g of c) { if (Array.isArray(g)) by[g[0]] = (by[g[0]] || 0) + g[1]; else by[g] = (by[g] || 0) + 1 }
	else for (const [g, t] of Object.entries(c || {})) if (t > 0) by[g] = t;
	return Object.entries(by).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}
/* ---- a wing's pilot, of their own ship: what the others see of it at once ---- */
/* The limits are what an honest game sends, and no more: eight currencies owed, the twelve largest lots of a hold,
   and no passengers (pilots carry none yet; raise it when they do). The whole record is held to LIM.bytes as it
   travels, counted in bytes as the relay counts them: a record of long names in three-byte letters would otherwise
   pass a count of characters and then push the host's message over the relay's limit, which ends the wing. */
const LIM = {wanted: 8, cargo: 12, pax: 0, bytes: 900};
/* a string's length as it travels (UTF-8) */
const bytes = s => typeof TextEncoder != 'undefined' ? new TextEncoder().encode(s).length : unescape(encodeURIComponent(s)).length;
function about(P) {
	const w = Object.entries((P && P.bounties) || {}).filter(([, a]) => a > 0).slice(0, LIM.wanted).map(([c, a]) => [String(c).slice(0, 8), Math.round(a)]);
	const c = cargoRows((P && P.cargo) || {}).slice(0, LIM.cargo).map(([g, t]) => [String(g).slice(0, 40), Math.round(t * 100) / 100]);
	return {w, c, p: []};
}
/* a name: not empty, not too long, and nothing in it that marks up or controls (refused, not cleaned: cleaned here it
   could come out empty and be refused by the next to read it) */
const str = (s, n) => typeof s == 'string' && s.length > 0 && s.length <= n && !/[<>\u0000-\u001f\u007f\u2028\u2029]/.test(s), num = x => typeof x == 'number' && Number.isFinite(x) && x >= 0 && x < 1e10;
const clean = s => s;
/* what arrived, checked: {wanted: [{code, amount}], cargo: [[good, tonnes]], pax: [{name, wanted}]}, or null */
function aboutOk(x) {
	if (!x || typeof x != 'object' || Array.isArray(x) || !Array.isArray(x.w) || !Array.isArray(x.c) || !Array.isArray(x.p)) return null;
	if (x.w.length > LIM.wanted || x.c.length > LIM.cargo || x.p.length > LIM.pax) return null;
	const pair = (e, n) => Array.isArray(e) && e.length == 2 && str(e[0], n) && num(e[1]);
	if (!x.w.every(e => pair(e, 8)) || !x.c.every(e => pair(e, 40))) return null;
	if (!x.p.every(e => e && typeof e == 'object' && str(e.n, 40) && (e.w == null || pair(e.w, 8)))) return null;
	const out = {wanted: x.w.map(e => ({code: clean(e[0]), amount: e[1]})), cargo: x.c.map(e => [clean(e[0]), e[1]]), pax: x.p.map(e => ({name: clean(e.n), wanted: e.w ? {code: clean(e.w[0]), amount: e.w[1]} : null}))};
	return bytes(JSON.stringify(aboutRaw(out))) <= LIM.bytes ? out : null;
}
/* what was checked, as it travels on (the host passes each pilot's on to the others): nothing but what aboutOk read */
const aboutRaw = a => ({w: a.wanted.map(x => [x.code, x.amount]), c: a.cargo.map(x => [x[0], x[1]]), p: a.pax.map(x => ({n: x.name, w: x.wanted ? [x.wanted.code, x.wanted.amount] : null}))});
/* the key's name in Settings, in the game's nine languages */
const WORDS = {'Manifest: cargo or passengers': {es: 'Manifiesto: carga o pasajeros', pt: 'Manifesto: carga ou passageiros', fr: 'Manifeste : cargaison ou passagers', de: 'Manifest: Fracht oder Passagiere', ru: 'Манифест: груз или пассажиры', zh: '舱单：货物或乘客', ja: '積荷目録：貨物／乗客', ko: '적하 목록: 화물 또는 승객'}};
const I = typeof module != 'undefined' && module.exports && typeof window == 'undefined' ? null : root.RiftI18n;
if (I && I.add) I.add(WORDS);
const RiftManifest = {SCAN, cone, tier, identify, passengers, personName, cargoRows, about, aboutOk, aboutRaw, LIM, bytes, WORDS, rng, hashStr};
if (typeof module != 'undefined' && module.exports) module.exports = RiftManifest; else root.RiftManifest = RiftManifest;
})(typeof self != 'undefined' ? self : this);
