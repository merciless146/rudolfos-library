/* ===== Rifthelm: the Core's story, the endings and after (docs/plan-rifthelm-core.md, M6.7) =====
   How the Lock is set, once the Echo is beaten, and what goes on from there (story.js's last mission, "The setting").
   - The choice (options, choose): asked by the Steward at any Precursor anchorage, each way said in full first, once for good:
     Seal: no Riftborn on this side any more (encounters.js cast), and the Steward is quiet.
     Bind: at both Maws and within ACT.pc of an anchorage the Riftborn leave the pilot alone unless fired on (bound; encounters.js
     calm); every great power thinks less of the pilot; a small tide comes in one season of four (encounters.js smallTide).
     Give: as Seal, and the Lock's records go to whoever was told of the bearings: a power's standing and money, and its enemies' (shocks); the
     Marshals' ships at the Lock (tide.js help); a free port's buyers pay more (economy.js MKT.given); a syndicate's privateers met
     more often, no foes of the pilot's (encounters.js bold).
     Not choosing is allowed: the tide of Act III goes on until the Lock is set.
   - The Deep Archive (gift, take): the Lock's own vault. In each season, once the Lock is set, a ship that holds still at a dock of
     it with ACT.stones lodestones aboard is given that season's Precursor blueprint for them (f.da: the season last given, and 1).
   - News (news) on the bulletin boards, and the patron's ports greet the pilot (greet; f.gr: the day last greeted).
   - The Core's black holes lead to fixed places by the Steward's chart (travel.js charted).
   - Finished with Hardcore on (finish): Hardcore is done, its perks kept, and the Precursor cloaking device is the pilot's
     (docs/plan-rifthelm-pilots.md, "M6 link").
   The words are keys of story.js's TEXT, in English here (the other languages: storywords/). Pure functions on plain data: tests/rifthelm_ending_t.js.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), R = req('reputation.js', 'RiftReputation'), T = req('travel.js', 'RiftTravel'), O = req('outfit.js', 'RiftOutfit'), Ca = req('career.js', 'RiftCareer'), Cl = req('cloak.js', 'RiftCloak'), St = req('sites.js', 'RiftSites'), X = req('explore.js', 'RiftExplore'), En = req('encounters.js', 'RiftEncounters'), Y = req('story.js', 'RiftStory'), A = req('echoes.js', 'RiftEchoes'), V = req('vaults.js', 'RiftVaults'), Td = req('tide.js', 'RiftTide');
/* *start* values. pc: how near an anchorage the Riftborn keep the peace; bind: what each great power thinks of it; law: what the law does,
   either way; standing: how many missions' worth the records are to a power; friend: to a free port or a syndicate; cool, gang: what
   the powers think of a syndicate's friend, and the gangs of the Marshals'; boost: the power's money, its enemies' (as economy.js has
   shocks: + weaker, - stronger); stones: lodestones for a blueprint; news: how long it is news, days */
const ACT = {pc: 5, bind: -100, law: 10, standing: 5, friend: 120, cool: -40, gang: -60, boost: {size: -0.08, halfLife: 720}, foes: {size: 0.08, halfLife: 60}, stones: 2, news: 120};
const t = Y.text, Cap = s => s.replace(/^./, c => c.toUpperCase());
const on = (P, id) => !!(P && P.story && P.story.m[id] === 1), done = (P, id) => !!(P && P.story && P.story.m[id] === 2);
const setting = P => P && P.story ? P.story.s : null, setDay = P => P && P.story && P.story.ad ? P.story.ad[3] : null;
/* the Steward has gone quiet */
const quiet = P => setting(P) == 'seal' || setting(P) == 'give';

/* ---------- the words ---------- */
Object.assign(Y.TEXT, {
	'story.say.after': '“The Echo is beaten and the Lock is open. It has to be told how to stand, and it is asking you, not me. I have read what it says. It is long, and some of it is about me.”',
	'story.say.setting': '“It can stand in more ways than one, and it can be left as it is. It is told once. My makers did not think it should be told twice.”',
	'story.call.setting.began': 'Steward: “I have read all of it now. The Lock will stand as you say. Come to a dock, and say.”',
	'story.m.setting.where': 'At any Precursor anchorage, tell the Steward how the Lock should be set. One of those that woke in the Core is at {place}. Until it is set the tide goes on.',
	'story.set.head': 'How should the Lock be set?',
	'story.set.seal': 'Seal', 'story.set.bind': 'Bind', 'story.set.give': 'Give', 'story.set.leave': 'Or leave it as it is',
	'story.set.seal.do': 'The Riftborn no longer cross to this side, and the tide ends for good. A ship with a phaser still passes both ways, and in the Rift nothing changes. The Steward’s work is done, and it goes quiet.',
	'story.set.bind.do': 'The Lock knows you. At both Maws, and within {pc} pc of any Precursor anchorage, the Riftborn leave you alone unless you fire first; anywhere else they are as before. They still cross: the tide ends, and a small one comes in one season of four. Every great power thinks much less of you ({bind}), and so does the law. The Steward stays.',
	'story.set.give.do.power': 'As Seal, and the Lock’s records go to {who}. Its standing with you rises, and its allies’; its enemies’ falls. Its money gains for years, and its enemies’ loses for a season or two.',
	'story.set.give.do.marshals': 'As Seal, and the Interstellar Marshals keep the Lock: two of their ships stay at it. The law thinks better of you, and the gangs worse.',
	'story.set.give.do.freeport': 'As Seal, and the Lock’s records go to {who}. It thinks much better of you, and its buyers at the woken anchorages pay three tenths more for the Rift’s goods, not a fifth.',
	'story.set.give.do.syndicate': 'As Seal, and the Lock’s records go to {who}. It thinks much better of you, and every great power less. Its privateers grow bolder: they are met more often in the powers’ space, and leave you alone.',
	'story.set.leave.do': 'Nothing is lost by waiting. The tide goes on until the Lock is set, and it can be set on any day, at any Precursor anchorage.',
	'story.set.ask': 'Set it: {way}', 'story.set.sure': '{way}: the Lock is set once, for good.', 'story.set.yes': 'Set the Lock', 'story.set.no': 'Not yet',
	'story.set.done.seal': 'The Lock is sealed. No Riftborn will cross to this side again', 'story.set.done.bind': 'The Lock is bound to you', 'story.set.done.give': 'The Lock is sealed, and its records are sent to {who}',
	'story.call.set.seal': 'Steward: “It is done, and it holds. I was told to keep the house until somebody closed the door. There is one room more, at the Lock itself, and it opens to a stone. You may have what is in it. I will stop now.”',
	'story.call.set.bind': 'Steward: “It has your name. I told it how that is said. They will not touch you near anything my makers built, and I would not ask more of them than that. There is one room more, at the Lock itself, and it opens to a stone. I will be at the docks.”',
	'story.call.set.give': 'Steward: “It is done, and it holds, and what it knew is on its way to {who}. I hope they read slowly. There is one room more, at the Lock itself, and it opens to a stone. I will stop now.”',
	'story.steward.quiet': 'The docking computer answers, and nothing speaks behind it any more. The log is still there.',
	'story.say.bound': '“The Lock stands as you set it. I have asked where my makers went. It says: in. I have asked it what that means, and it says it was not told.”',
	'story.say.archive': '“The room at the Lock is still open. It gives one thing in a season, for two stones. I do not know who decided on two.”',
	'story.m.archive': 'The Deep Archive', 'story.m.archive.do': 'The Lock has a vault of its own. Once in each season of {days} days it gives a Precursor blueprint for {k} lodestones: cruise to the Lock with them aboard, and hold still by any of its docks. Its card there says what this season’s is.',
	'story.archive.now': '{what}', 'story.archive.gone': 'The Deep Archive is shut for this season', 'story.archive.again': 'It opens again in {days} days', 'story.archive.want': 'It wants {k} lodestones: you have {n}', 'story.archive.how': 'Hold within {d} of a dock, under {v} m/s', 'story.archive.away': 'For {k} lodestones; a dock is {d} away', 'story.archive.holding': 'Hold still: the stones are being read',
	'story.archive.open': 'The Lock’s own vault is open: a blueprint for {what}, for {k} lodestones', 'story.archive.given': 'The Deep Archive takes {k} lodestones, and gives a blueprint for {what}. An artificer can make it.',
	'story.help.marshals': 'The Interstellar Marshals keep the Lock now: two of their ships are here',
	'story.tide.small': 'A small tide is running this season',
	'story.news': 'News', 'story.news.seal': 'No Riftborn has been seen on this side of the Maw since day {d}. Pilots back from there tell of a ring that stands still, and is shut.',
	'story.news.bind': 'The Riftborn at the Maw let one pilot pass, and since day {d} everybody has known whose ship it is. The powers have said what they think of it.',
	'story.news.give.power': '{Who} has said since day {d} that it holds the records of whatever stands at the Maw. Its enemies say that it does not. Its money has risen all the same. No Riftborn has crossed since.',
	'story.news.give.marshals': 'The Interstellar Marshals have kept ships by the Maw since day {d}, at something they will not describe. No Riftborn has crossed since.',
	'story.news.give.freeport': '{Who} is paying more than ever for the Rift’s goods, and since day {d} its buyers tell stories of the Maw with every sale. No Riftborn has crossed since.',
	'story.news.give.syndicate': '{Who} has something from the Maw, and has flown bolder for it since day {d}. Traders are asked to keep a watch. No Riftborn has crossed since.',
	'story.news.small': 'Riftborn have been seen this side of the Maw again: a small tide, as in one season of four. It ends on day {d}.',
	'story.news.risen': 'The Riftborn are crossing in numbers: at the Maw, among the Core’s stars, and now and then at the edge of the Hearth.',
	'story.greet.seal': '{port}: “We have heard who shut the door at the Maw. Welcome, {name}.”', 'story.greet.bind': '{port}: “{name}. We have heard what the Riftborn call you. You are welcome here still, whatever is said elsewhere.”', 'story.greet.give': '{port}: “{name}. What you sent us is still being read. Welcome.”',
	'story.greet.marshals': 'Marshals',
	'story.greet.bold': '{who}: “We know your ship, {name}. Go on: we are here for the others.”',
	'story.way': 'By the Steward’s chart this wormhole leads to {name}.', 'story.way.card': 'By the chart, to {name}',
	'story.hardcore': 'Hardcore is finished: the story is done. Its rewards and its merchant stay yours, and a ship lost no longer ends this pilot', 'story.cloak': 'The Lock leaves something in your ship: the Precursor cloaking device, yours for good', 'story.cloak.fit': 'There was no free utility mount for it: fit it at an outfitter'});

/* ---------- the choice ---------- */
const kindOf = Td.kindOf, whoOf = P => V.nameOf(P.story && P.story.p);
const fill = (P, more) => Object.assign({who: whoOf(P), Who: Cap(whoOf(P)), name: P.name || t('story.pilot'), pc: ACT.pc, bind: '−' + Math.abs(ACT.bind), k: ACT.stones}, more);
/* the ways this pilot may set it: [{id, name, text}]; none until the Echo is beaten, and none once it is set. Give wants somebody to
   give to */
function options(P) {
	if (!on(P, 'setting')) return [];
	return Y.SETTINGS.filter(id => id != 'give' || (P.story.p && P.story.p != 'nobody')).map(id => ({id, name: t('story.set.' + id), text: t('story.set.' + id + '.do' + (id == 'give' ? '.' + kindOf(P) : ''), fill(P))}));
}
const bump = (P, id, v) => { P.rep[id] = Math.max(-1000, Math.min(1000, (P.rep[id] || 0) + v)) }, law = (P, v) => { P.lawful = Math.max(-100, Math.min(100, (P.lawful || 0) + v)) };
/* the choice made: {events, lines, cloak: the ship's fit may have changed} (nothing where it is not one of the pilot's) */
function choose(P, id, day) {
	if (!options(P).some(o => o.id == id)) return {events: [], lines: [], cloak: false};
	const S0 = P.story, f = fill(P), kind = kindOf(P), who = String(S0.p).split(':')[1], d = Math.floor(day);
	/* (nobody comes to the anchorages any more: holding them is over with the tide) */
	if (S0.m.holding === 1) { S0.m.holding = 2; delete S0.o.holding }
	const events = A.tell(P, {t: 'choose', of: 'lock', value: id}, day); while (S0.ad.length < 3) S0.ad.push(null); S0.ad[3] = d;
	if (id == 'bind') { for (const m of F.majors()) bump(P, m.id, ACT.bind); law(P, -ACT.law) }
	if (id == 'give') {
		if (kind == 'power') R.act(P, 'mission', who, {amount: ACT.standing});
		if (kind == 'marshals') { law(P, ACT.law); for (const m of F.minors()) if (m.type == 'criminal') bump(P, m.id, ACT.gang) }
		if (kind == 'freeport') bump(P, who, ACT.friend);
		if (kind == 'syndicate') { bump(P, who, ACT.friend); law(P, -ACT.law); for (const m of F.majors()) bump(P, m.id, ACT.cool) }
	}
	const h = finish(P, day), lines = [t('story.set.done.' + id, f), t('story.call.set.' + id, f)].concat(h.lines);
	return {events, lines, cloak: h.cloak};
}
/* the questline finished on Hardcore: {lines, cloak} */
function finish(P, day) {
	if (!Ca.hcFinish(P)) return {lines: [], cloak: false};
	const got = Cl.award(P, Math.floor(day)); return {lines: [t('story.hardcore')].concat(got ? [t('story.cloak')] : [], got && Cl.where(P) == 'free' ? [t('story.cloak.fit')] : []), cloak: got};
}
/* its money and its enemies', from the day the records were given: over the tide's (tide.js shocks) */
function shocks(P) {
	const out = Td.shocks(P), d = setDay(P); if (setting(P) != 'give' || kindOf(P) != 'power' || d == null) return out;
	const id = String(P.story.p).split(':')[1], of = (m, k) => ({currency: m.currency.code, day: d, size: k.size, halfLife: k.halfLife});
	return out.concat(F.majors().filter(m => m.id == id).map(m => of(m, ACT.boost)), F.majors().filter(m => m.id != id && F.relation(id, m.id) < 0).map(m => of(m, ACT.foes)));
}
/* (Bind) do the Riftborn keep the peace with this pilot in this system: at both Maws, and near any anchorage */
function bound(P, star) {
	if (setting(P) != 'bind' || !star) return false; if (star.heart) return true; const p = [star.x, star.y, star.z];
	if (star.rift) return Math.hypot(...p) <= ACT.pc || T.havensNear(p, ACT.pc).length > 0;
	return P.story.w.some(id => { const s = X.starById(id); return !!s && Math.hypot(s.x - p[0], s.y - p[1], s.z - p[2]) <= ACT.pc });
}

/* ---------- the Deep Archive ---------- */
/* a season's blueprint: the same for everybody */
const GIFT = new Map();
function gift(day) {
	const k = F.seasonOf(day); if (GIFT.has(k)) return GIFT.get(k);
	const r = G.rng(G.hashStr('story:archive:' + k)); let bp = null; for (let i = 0; !bp && i < 50; i++) bp = O.precursorFrom(r, St.SURVEY.pre.bp);
	GIFT.set(k, bp); return bp;
}
const open = (P, day) => !!setting(P) && (P.story.f.da || 0) != F.seasonOf(day) + 1, ready = (P, day) => open(P, day) && Y.lodestones(P) >= ACT.stones;
/* the stones handed over at a dock of the Lock: {events, lines} */
function take(P, day) {
	if (!ready(P, day)) return {events: [], lines: []}; const bp = gift(day);
	for (let i = 0; i < ACT.stones; i++) P.artifacts.splice(P.artifacts.findIndex(a => a && a.k == 'lodestone'), 1);
	O.learn(P, bp); P.story.f.da = F.seasonOf(day) + 1; return {events: [], lines: [t('story.archive.given', {k: ACT.stones, what: O.bpName(bp)})]};
}
const nextIn = day => Math.max(1, Math.ceil((F.seasonOf(day) + 1) * F.SEASON_DAYS - day));
/* the Lock's nearest dock: {i, pos, d}; its card once it is set. o: {near, holding, reach, away} */
const dock = (L, p) => L.docks.map(k => ({i: k.i, pos: k.pos, d: Math.hypot(p[0] - k.pos[0], p[1] - k.pos[1], p[2] - k.pos[2])})).sort((a, b) => a.d - b.d)[0];
function card(P, day, o) {
	const n = Y.lodestones(P), k = ACT.stones; if (!open(P, day)) return {kind: t('story.lock'), line1: t('story.archive.gone'), line2: t('story.archive.again', {days: nextIn(day)})};
	return {kind: t('story.m.archive'), line1: t('story.archive.now', {what: Cap(O.bpName(gift(day)))}), line2: n < k ? t('story.archive.want', {k, n}) : o.holding ? t('story.archive.holding') : o.near ? t('story.archive.how', {k, d: o.reach, v: Td.ACT.still}) : t('story.archive.away', {k, d: o.away})};
}
const openLine = day => t('story.archive.open', {what: O.bpName(gift(day)), k: ACT.stones});

/* ---------- what is said ---------- */
/* the Steward's words, over Act III's (tide.js said): {now, before}. Once it is quiet, only what it said before */
function said(P, day) {
	const o = Td.said(P, day), s = setting(P); if (on(P, 'setting')) return {now: o.now.concat(t('story.say.setting')), before: o.before}; if (!s) return o;
	return {now: s == 'bind' ? [t('story.say.bound')].concat(open(P, day) ? [t('story.say.archive')] : []) : [], before: o.before.concat(o.now, t('story.call.set.' + s, fill(P)).replace(/^[^“«„「]*/, ''))};
}
/* (an anchorage to go to: one that never fell quiet, else the one that did longest ago) */
Y.WHERE.setting = P => { const f = P.story.f, w = P.story.w, i = w.map((id, k) => k).sort((a, b) => (f['q' + a] == null ? -1 : f['q' + a]) - (f['q' + b] == null ? -1 : f['q' + b]) || a - b)[0], x = i == null ? null : X.starById(w[i]); return x ? {star: x.id, name: x.name, text: t('story.m.setting.where', {place: x.name})} : null };
Y.WHERE.archive = P => setting(P) ? {star: 'heart', name: t('story.maw'), text: t('story.m.archive.do', {days: F.SEASON_DAYS, k: ACT.stones})} : null;
/* the bulletin boards' news of it: [lines] */
function news(P, day) {
	const s = setting(P), d = setDay(P), out = [];
	if (s && d != null && day >= d && day < d + ACT.news) out.push(t('story.news.' + s + (s == 'give' ? '.' + kindOf(P) : ''), fill(P, {d})));
	if (En.smallTide(P, day)) out.push(t('story.news.small', {d: (F.seasonOf(day) + 1) * F.SEASON_DAYS}));
	if (En.risen(P)) out.push(t('story.news.risen'));
	return out;
}
/* a port of whoever was told greets the pilot, once a day: a line, or null. (No port is a syndicate's: its ships greet, where they are met: hail) */
function greet(P, port, day) {
	const s = setting(P), k = s ? kindOf(P) : null; if (!k || !port) return null;
	const theirs = k == 'power' ? port.owner == String(P.story.p).split(':')[1] : k == 'marshals' ? !!port.maw : k == 'freeport' ? !!port.woken : false; if (!theirs || P.story.f.gr == Math.floor(day)) return null;
	P.story.f.gr = Math.max(0, Math.floor(day)); return t('story.greet.' + s, fill(P, {port: k == 'freeport' ? fill(P).Who : k == 'marshals' ? t('story.greet.marshals') : port.name || fill(P).Who}));
}
const hail = P => t('story.greet.bold', fill(P, {who: fill(P).Who}));

const RiftEnding = {ACT, setting, setDay, quiet, options, choose, finish, shocks, bound, gift, open, ready, take, dock, card, openLine, said, news, greet, hail, fill};
if (isNode) module.exports = RiftEnding; else root.RiftEnding = RiftEnding;
})(typeof window != 'undefined' ? window : this);
