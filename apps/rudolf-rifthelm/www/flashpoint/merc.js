/* ===== Rifthelm: Flashpoint: the mercenary (docs/plan-flashpoint.md Part 0, item 3) =====
   A mercenary is Flashpoint's own character, not a pilot: saved in a record of its own, 'merc-1' to 'merc-6', beside
   the pilots' 'pilot-1' to 'pilot-6', and summed up in the galaxy record's six mercenary slots (save.js: mercs), known
   by an id (m1, m2...) as a pilot is by p1, p2... What a mercenary holds so far: a name, a home power (the great power
   they come from, whose currency they start with), a difficulty (Rookie, Pilot or Admiral, as career.js scales a
   pilot's rewards; no Hardcore: a mercenary is a clone, Part 1b item 10), standing with every faction (reputation.js,
   moved later only by the battles they fight for a side, Part 2c item 3), money in each currency (worth 20,000 SU in
   the home currency to start, Part 2d item 8), and the day; (0.1.0) their record and settings; (0.3.0, Parts 2 and 2c)
   their fittings (up to six, fp-gear.js's form; the one worn) and their stock of gear above Standard ({key: copies}),
   starting with a Standard fitting and five clones' worth of an Advanced one from a maker at home (Part 2d, item 8); a
   mercenary saved before 0.3.0 is given the same when they load; (0.4.0, Parts 2c and 2d) the port they are at (the
   home capital at first, fp-market.js portOk), and the ids of their black-market listings not yet settled; (0.18.0,
   0.19.0) a tour and a retainer; (0.22.0) their standing with independent colonies (cols: {colony id: standing},
   fp-colony.js), which are no faction of reputation.js's.
   (Stage D, Part D10) owed: the completion bonuses that wait at an employer's port.
   (Stage D, Part D9) trades: the trades with other people that are not settled yet (fp-trade.js records).
   unpack() checks everything and gives null for anything it can't trust.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const F = isNode ? require('../factions.js') : root.RiftFactions, R = isNode ? require('../reputation.js') : root.RiftReputation, Ca = isNode ? require('../career.js') : root.RiftCareer, Gr = isNode ? require('./fp-gear.js') : root.RiftFpGear, Mk = isNode ? require('./fp-market.js') : root.RiftFpMarket, Fc = isNode ? require('./fp-colony.js') : root.RiftFpColony, Tx = isNode ? require('./fp-trade.js') : root.RiftFpTrade;
const MAX_FITS = 6;
const MV = 1;
const num = v => typeof v == 'number' && isFinite(v);
const obj = v => v && typeof v == 'object' && !Array.isArray(v);
const idOk = id => typeof id == 'string' && /^m[0-9]{1,6}$/.test(id);
/* (0.1.0) the mercenary's record (battles fought and won, kills, revives, times downed, pay earned in SU) and their
   settings (how quickly the view turns, the volume, which shoulder the camera looks over, or first person) */
const newRec = () => ({battles: 0, wins: 0, kills: 0, revives: 0, downed: 0, paidSU: 0});
const newOpts = () => ({sens: 1, vol: 0.8, shoulder: 1, fp: false});
const pick = (o, keys, lo, hi) => Object.fromEntries(keys.filter(k => num(o[k])).map(k => [k, Math.max(lo, Math.min(hi, o[k]))]));
/* a new mercenary: id (m1...), the home power's id, {name, diff}; day the galaxy's */
function make(id, originId, o, day) {
	o = o || {};
	const P = R.newPlayer(originId);
	return Object.assign({mv: MV, id, name: Ca.cleanName(o.name), diff: Ca.DIFF[o.diff] ? o.diff : 'pilot', origin: P.origin, species: P.species, rep: P.rep, cols: {}, mats: {}, tour: null, retainer: null, start: P.start,
		wallet: P.wallet, day: num(day) ? Math.floor(day) : 0, made: num(day) ? Math.floor(day) : 0, rec: newRec(), opts: newOpts(), port: Mk.capital(P.origin), lists: [], lseq: 0, trades: [], owed: []}, Gr.starting(P.origin));
}
const pack = m => JSON.parse(JSON.stringify(m));
function unpack(raw) {
	if (!obj(raw) || raw.mv !== MV || !idOk(raw.id) || typeof raw.origin != 'string' || !F.byId(raw.origin) || F.byId(raw.origin).kind != 'major') return null;
	const nums = o => obj(o) ? Object.fromEntries(Object.entries(o).filter(([k, v]) => typeof k == 'string' && num(v))) : {};
	const gear = Array.isArray(raw.fits) ? gearOf(raw) : Gr.starting(raw.origin);
	return Object.assign({mv: MV, id: raw.id, name: Ca.cleanName(raw.name), diff: Ca.DIFF[raw.diff] ? raw.diff : 'pilot', origin: raw.origin, species: typeof raw.species == 'string' ? raw.species : '',
		rep: nums(raw.rep), cols: Fc.clean(raw.cols), mats: nums(raw.mats), tour: tourOf(raw.tour), retainer: retOf(raw.retainer), start: nums(raw.start),   /* (0.15.0: mats, Bulwark's materials) */ wallet: nums(raw.wallet), day: num(raw.day) ? raw.day : 0, made: num(raw.made) ? raw.made : 0,
		rec: Object.assign(newRec(), pick(nums(raw.rec), Object.keys(newRec()), 0, 1e9)), opts: Object.assign(newOpts(), pick(nums(raw.opts), ['sens', 'vol'], 0.1, 3), obj(raw.opts) && (raw.opts.shoulder === 1 || raw.opts.shoulder === -1) ? {shoulder: raw.opts.shoulder} : {}, obj(raw.opts) && typeof raw.opts.fp == 'boolean' ? {fp: raw.opts.fp} : {}),
		port: Mk.portOk(raw.port, raw.origin), lists: Array.isArray(raw.lists) ? raw.lists.filter(x => typeof x == 'string' && x.startsWith(raw.id + ':')).slice(-50) : [], lseq: Number.isInteger(raw.lseq) && raw.lseq >= 0 ? raw.lseq : 0, trades: Tx.records(raw.trades), owed: owedOf(raw.owed)}, gear);
}
/* (0.18.0, Part 2d item 1) a tour under way: its assault, war, system, world, the side and its currency, from when, the battles
   fought on it and their pay in SU; null if none or not sound */
function tourOf(t) { const str = (v, n) => typeof v == 'string' && v.length > 0 && v.length <= n;
	if (!obj(t) || !str(t.a, 48) || !str(t.war, 64) || !str(t.system, 64) || !str(t.world, 64) || !str(t.side, 32) || !F.byId(t.side) || !str(t.code, 8) || !num(t.from)) return null;
	return {a: t.a, war: t.war, system: t.system, world: t.world, side: t.side, code: t.code, from: Math.floor(t.from), n: num(t.n) ? Math.max(0, Math.floor(t.n)) : 0, su: num(t.su) ? Math.max(0, Math.round(t.su)) : 0} }
/* (0.19.0, Part 2d item 1) a retainer held: its power and currency, from when, the day its stipend was last paid to, the battles
   fought for it and their 15% in SU; null if none or not sound */
function retOf(r) { if (!obj(r) || typeof r.p != 'string' || !F.byId(r.p) || typeof r.code != 'string' || r.code.length > 8 || !num(r.from) || !num(r.paid)) return null;
	return {p: r.p, code: r.code, from: Math.floor(r.from), paid: Math.floor(r.paid), n: num(r.n) ? Math.max(0, Math.floor(r.n)) : 0, su: num(r.su) ? Math.max(0, Math.round(r.su)) : 0} }
/* (Stage D, Part D10; Part 2d item 5) money a power owes the mercenary, waiting at its ports: {p: the power, code, n: in its currency,
   at the rate of the day it was earned, su, world: the assault it is for}. owe() adds one; collect() pays into the wallet
   what the holder of the port they are at (null at a free port) owes, and gives what was paid */
const OWED = 50;
function owedOf(L) { return !Array.isArray(L) ? [] : L.filter(x => obj(x) && typeof x.p == 'string' && F.byId(x.p) && typeof x.code == 'string' && x.code.length > 0 && x.code.length <= 8 && num(x.n) && x.n >= 1 && num(x.su) && x.su >= 0 && typeof x.world == 'string' && x.world.length <= 64)
	.slice(-OWED).map(x => ({p: x.p, code: x.code, n: Math.round(x.n), su: Math.round(x.su), world: x.world})) }
function owe(m, x) { m.owed = owedOf((m.owed || []).concat([x])) }
function collect(m, holder) { const got = holder ? (m.owed || []).filter(x => x.p == holder) : []; if (!got.length) return got;
	m.owed = m.owed.filter(x => x.p != holder); for (const x of got) { m.wallet[x.code] = (m.wallet[x.code] || 0) + x.n; m.rec.paidSU += x.su } return got }
/* (0.3.0) the fittings and stock from a save: each fitting checked (fp-gear.js clean), at least the Standard one; the
   stock's keys known items, whole copies */
function gearOf(raw) {
	const fits = raw.fits.slice(0, MAX_FITS).map(Gr.clean).filter(Boolean); if (!fits.length) fits.push(Gr.stockFit('medium-assault', 'Standard'));
	const stock = {}; if (obj(raw.stock)) for (const [k, n] of Object.entries(raw.stock)) { const r = Gr.parseKey(k); if (r && r.tier != 'std' && num(n) && n >= 1) stock[Gr.key(r)] = Math.min(9999, Math.floor(n)) }
	const fit = Number.isInteger(raw.fit) && raw.fit >= 0 && raw.fit < fits.length ? raw.fit : 0;
	return {fits, fit, stock};
}
/* the fitting worn, as it can be worn with the stock there is */
const fitting = m => m.fits[m.fit] || m.fits[0];
/* the slot's summary in the galaxy record (save.js mercOk): shown on the mercenaries' screen, and to Rifthelm */
function summary(m) {
	const o = F.byId(m.origin), code = o && o.currency.code;
	return {id: m.id, name: m.name || '', diff: m.diff, origin: m.origin, power: F.majors().findIndex(x => x.id == m.origin), origName: o ? o.name.replace(/^The /, '') : m.origin,
		cash: code ? {code, n: Math.round(m.wallet[code] || 0)} : null, day: Math.floor(m.day || 0)};
}
/* the days that passed in the galaxy while this mercenary wasn't playing (save.js shiftDays, as for a pilot): their
   own day moves on by as much; their deadlines (contracts, stock on its way: later parts) will move with it */
function shiftDays(m, d) { if (!num(d) || d === 0) return m; m.day = (m.day || 0) + d; return m }
/* the next free id: one more than the galaxy has ever handed out (save.js mseq) */
function nextId(gal) { gal.mseq = (gal.mseq || 0) + 1; return 'm' + gal.mseq }
const RiftMerc = {MV, MAX_FITS, owe, collect, fitting, gearOf, make, pack, unpack, summary, shiftDays, nextId, idOk, newRec, newOpts};
if (isNode) module.exports = RiftMerc; else root.RiftMerc = RiftMerc;
})(typeof window != 'undefined' ? window : globalThis);
