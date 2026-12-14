/* ===== Rifthelm: Flashpoint: the mercenary (docs/plan-flashpoint.md Part 0, item 3) =====
   A mercenary is Flashpoint's own character, not a pilot: saved in a record of its own, 'merc-1' to 'merc-6', beside
   the pilots' 'pilot-1' to 'pilot-6', and summed up in the galaxy record's six mercenary slots (save.js: mercs), known
   by an id (m1, m2...) as a pilot is by p1, p2... What a mercenary holds so far: a name, a home power (the great power
   they come from, whose currency they start with), a difficulty (Rookie, Pilot or Admiral, as career.js scales a
   pilot's rewards; no Hardcore: a mercenary is a clone, Part 1b item 10), standing with every faction (reputation.js,
   moved later only by the battles they fight for a side, Part 2c item 3), money in each currency (worth 20,000 SU in
   the home currency to start, Part 2d item 8), and the day; (0.1.0) their record and settings. Their fittings, stock
   and contracts come in later parts.
   unpack() checks everything and gives null for anything it can't trust.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const F = isNode ? require('../factions.js') : root.RiftFactions, R = isNode ? require('../reputation.js') : root.RiftReputation, Ca = isNode ? require('../career.js') : root.RiftCareer;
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
	return {mv: MV, id, name: Ca.cleanName(o.name), diff: Ca.DIFF[o.diff] ? o.diff : 'pilot', origin: P.origin, species: P.species, rep: P.rep, start: P.start,
		wallet: P.wallet, day: num(day) ? Math.floor(day) : 0, made: num(day) ? Math.floor(day) : 0, rec: newRec(), opts: newOpts()};
}
const pack = m => JSON.parse(JSON.stringify(m));
function unpack(raw) {
	if (!obj(raw) || raw.mv !== MV || !idOk(raw.id) || typeof raw.origin != 'string' || !F.byId(raw.origin) || F.byId(raw.origin).kind != 'major') return null;
	const nums = o => obj(o) ? Object.fromEntries(Object.entries(o).filter(([k, v]) => typeof k == 'string' && num(v))) : {};
	return {mv: MV, id: raw.id, name: Ca.cleanName(raw.name), diff: Ca.DIFF[raw.diff] ? raw.diff : 'pilot', origin: raw.origin, species: typeof raw.species == 'string' ? raw.species : '',
		rep: nums(raw.rep), start: nums(raw.start), wallet: nums(raw.wallet), day: num(raw.day) ? raw.day : 0, made: num(raw.made) ? raw.made : 0,
		rec: Object.assign(newRec(), pick(nums(raw.rec), Object.keys(newRec()), 0, 1e9)), opts: Object.assign(newOpts(), pick(nums(raw.opts), ['sens', 'vol'], 0.1, 3), obj(raw.opts) && (raw.opts.shoulder === 1 || raw.opts.shoulder === -1) ? {shoulder: raw.opts.shoulder} : {}, obj(raw.opts) && typeof raw.opts.fp == 'boolean' ? {fp: raw.opts.fp} : {})};
}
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
const RiftMerc = {MV, make, pack, unpack, summary, shiftDays, nextId, idOk, newRec, newOpts};
if (isNode) module.exports = RiftMerc; else root.RiftMerc = RiftMerc;
})(typeof window != 'undefined' ? window : globalThis);
