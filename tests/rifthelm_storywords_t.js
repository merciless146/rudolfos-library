/* Rifthelm: the Core's story in Rudolf OS's other eight languages (apps/rudolf-rifthelm/www/storywords/; docs/plan-rifthelm-core.md,
   question 7), in node: every key in each, with the same things filled in; the Steward's own lines known as its own; and the story
   played to each of its ends in each language, for each patron, with nothing left in English and nothing unfilled.
     node tests/rifthelm_storywords_t.js */
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const I = req('i18n.js'), F = req('factions.js'), G = req('galaxy.js'), R = req('reputation.js'), Sy = req('story.js'), A = req('echoes.js'), V = req('vaults.js'), Td = req('tide.js'), Ed = req('ending.js'), X = req('explore.js'), Ca = req('career.js'), T = req('travel.js'), O = req('outfit.js'), En = req('encounters.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 1500) : '')) } };
const LANGS = I.LANGS.map(l => l[0]).filter(l => l != 'en');
/* what stays as it is in every language: a part of an English sentence, and a key that is only what is filled in */
const SAME = ['story.lock.hit', 'story.archive.now'], keys = Object.keys(Sy.TEXT);
const before = LANGS.map(l => !!Sy.LINES[l]); for (const l of LANGS) req('storywords/' + l + '.js');
const each = f => { const bad = []; for (const l of LANGS) for (const k of keys) { if (SAME.includes(k)) continue; const s = Sy.LINES[l] && Sy.LINES[l][k]; if (!f(s, Sy.TEXT[k], l, k)) bad.push([l, k, s]) } return bad };
const holes = s => [...new Set(String(s).match(/\{\w+\}/g))].sort().join();
try {
	{ const b = each(s => typeof s == 'string' && s.trim()), more = LANGS.flatMap(l => Object.keys(Sy.LINES[l]).filter(k => Sy.TEXT[k] == null || SAME.includes(k)).map(k => l + ' ' + k)); ok('1. each of the story\'s ' + keys.length + ' keys is in all eight, and none that the story has not', keys.length > 250 && !before.some(Boolean) && !b.length && !more.length, [b.slice(0, 8), more.slice(0, 8)]) }
	{ const b = each((s, e) => holes(s) == holes(e)); ok('2. with the same things filled in', !b.length, b.slice(0, 8)) }
	{ const NAME = ['The Maw', '{name}', 'Marshals', 'Hardcore', ', ', '、'], b = each((s, e, l, k) => s != e || NAME.includes(s) || (l == 'fr' && k == 'story.journal')); ok('3. and none left in English', !b.length, b.slice(0, 8)) }
	/* the Steward's lines: its name, then its words in the language's own quotes */
	{ const Q = {es: '«»', pt: '“”', fr: '«»', de: '„“', ru: '«»', zh: '“”', ja: '「」', ko: '“”'}, n = (s, c) => s.split(c).length - 1, b = each((s, e, l, k) => { const said = /“/.test(e), own = /^Steward: /.test(e); I.setLang(l); const r = !said || (n(s, Q[l][0]) == n(e, '“') && n(s, Q[l][1]) == n(e, '”')); return r && Sy.speaks(s) == own });
		I.setLang('en'); ok('4. what is spoken is in the language\'s own quotes, and the Steward\'s lines, and no others, begin with its name', !b.length && Sy.speaks(Sy.text('story.call.lock')) && !Sy.speaks(Sy.text('story.lock.open')), b.slice(0, 8)) }
	{ const b = each((s, e, l) => !{zh: /[ぁ-ヿ가-힣а-я]/, ja: /[가-힣а-я]/, ko: /[ぁ-ヿ一-鿿а-я]/, ru: /[ぁ-ヿ一-鿿가-힣]/}[l]?.test(s) && (!['es', 'pt', 'fr', 'de'].includes(l) || !/[Ѐ-ӿ぀-鿿가-힣]/.test(s)) && !/'|"|  /.test(s) && (l != 'fr' || !/[^ ][:;!?»]|«[^ ]/.test(s.replace(/\{\w+\}/g, 'x').replace(/\d:\d/g, '')))); ok('5. each in its own letters; French with its spaces before : ; ! ? and in its quotes', !b.length, b.slice(0, 8)) }
	/* the story played, in a language: every line it says and shows */
	const anch = {cls: 'trefoil', anchorage: true}, maw = {cls: 'trefoil', anchorage: true, maw: true}, D = 300, v = Sy.places().vaults, lode = n => [...Array(n)].map((_, i) => ({k: 'lodestone', s: 'x|' + i, n: 'L'}));
	const play = (who, way, o, fight) => {
		const out = [], put = x => { if (x == null) return; if (typeof x == 'string') out.push(x); else if (Array.isArray(x)) x.forEach(put); else for (const k of ['now', 'before', 'lines', 'name', 'text', 'kind', 'line1', 'line2', 'title', 'actName', 'current', 'done', 'learned', 'wait']) if (typeof x == 'object') put(x[k]) };
		const me = R.newPlayer(o); Ca.make(me, {name: 'Ada', hardcore: way == 'seal'}); const look = () => { put(Sy.journal(me)); put(Ed.said(me, D)); put(Ed.news(me, D)); put(V.options(me, D).map(x => [x.name, x.text])); put(Ed.options(me)) }, ev = r => { put(r && r.lines); for (const e of (r && r.events) || r || []) if (e.id) { put(Td.call(me, e.id, e.what)); put(Sy.text('story.tell.' + (e.what == 'lost' ? 'step' : e.what), {name: Sy.text('story.m.' + e.id), text: '', n: 1, need: 3})) } look() };
		A.marshals(me, maw); ev(A.ask(me, maw, 200)); me.artifacts = lode(3); ev(Sy.docked(me, anch, 200)); ev(Sy.hear(me, anch, 200)); for (let i = 0; i < 3; i++) ev(A.read(me, anch, 200));
		const port = {owner: 'major1'}; put(Sy.text(A.harbour(me, me.story.n, port).line)); ev(A.settled(me, fight ? 'fight' : 'warn', 200));
		ev(V.arrived(me, v[0].star, D)); ev(V.opened(me, v[0].star, V.site(0).id, D)); ev(V.choose(me, who, D));
		put(V.card(me, v[1].star, '14 km')); put(V.seen(me, v[1].star)); if (fight) { ev(V.lost(me, v[1].star, D)); const b = V.base(me).star; put(V.card(me, b, '14 km')); put(V.seen(me, b)); ev(V.beaten(me, b, D)) } else { ev(V.opened(me, v[1].star, V.site(1).id, D)); ev(V.away(me, v[2].star, D)) } ev(V.beaten(me, v[2].star, D)); ev(V.opened(me, v[2].star, V.site(2).id, D));
		for (let i = 0; i < 3; i++) { const d = Td.dockAt(me); if (!d) break; put(Td.waveCard(me, '14 km')); if (fight && !i) ev(Td.fell(me, d.star, D)); else ev(Td.held(me, d.star, D)) }
		put(Td.lockCard(me, {dark: '2 km'})); put(Td.help(me, () => 0.3).filter(x => x.mends).map(x => x.name)); if (['power', 'syndicate'].includes(Td.kindOf(me))) put(Td.helpLine(me, '1.5 km')); for (let i = 0; i < 3; i++) { ev(Td.fit(me, i, D)); put(Td.lockCard(me, {near: true, reach: '300 m'})) } ev(Td.echoDown(me, D)); ev(Ed.choose(me, way, D));
		me.artifacts = lode(1); put(Ed.card(me, D, {away: '3 km'}).line2); me.artifacts = lode(2); for (const q of [{away: '3 km'}, {near: true, reach: '300 m'}, {holding: true}]) { const c = Ed.card(me, D, q); put([c.kind, c.line2]) } const what = O.bpName(Ed.gift(D)); put(Ed.openLine(D).split(what).join('')); put(Ed.take(me, D).lines.map(l => l.split(what).join(''))); put(Ed.card(me, D, {})); put(Ed.greet(me, {owner: String(me.story.p).split(':')[1], woken: true, maw: true, name: 'Port'}, D)); put(Ed.hail(me)); return {out, me} };
	/* the names that stay: the powers' and the others', stars', and those kept in every language */
	const NAMES = F.majors().concat(F.minors()).map(m => m.name.replace(/^The /, '')).sort((a, b) => b.length - a.length), KEPT = /Riftborn|The Maw|Maws?|Hearth|Hardcore|hardcore|lodestone|artificer|Contacts|Marshals|marshal|Port|Ada|SU|pc|km|m\/s/g;
	const ENGLISH = /\b(the|The|and|of|with|you|your|nobody|whoever|ships?|Interstellar|navy|pilot|Steward|Lock|two|three|have|has|from|this|that|it)\b/;
	for (const l of LANGS) {
		I.setLang(l); const bad = [], says = new Set(); let n = 0;
		for (const [who, way, o, fight] of [['power:major9', 'give', 'major9', false], ['power:major9', 'seal', 'major9', true], ['marshals', 'give', 'major3', true], ['freeport', 'give', 'major5', false], ['syndicate', 'give', 'major1', true], ['nobody', 'bind', 'major9', false]]) {
			let r; try { r = play(who, way, o, fight) } catch (e) { bad.push([who, String(e.stack).slice(0, 300)]); continue }
			if (r.me.story.s != way) bad.push([who, way, r.me.story]);
			const W = v.map(x => x.name).concat(v.map((x, i) => V.site(i).world), r.me.story.w.map(i => X.starById(i).name), [X.starById(r.me.story.n).name], V.base(r.me) ? [V.base(r.me).name] : []).concat(NAMES).sort((a, b) => b.length - a.length);
			for (const s of r.out) { n++; says.add(s); let q = s; for (const w of W) q = q.split(w).join('·'); q = q.replace(KEPT, '·').replace(/\d[\d,.]* [A-Z]{3}\b/g, '·'); if (/…|undefined|null|NaN|\{\w+\}|story\.[a-z]/.test(s) || ENGLISH.test(q) || (['ru', 'zh', 'ja', 'ko'].includes(l) && /[A-Za-z]{4,}/.test(q))) bad.push(s) }
		}
		I.setLang('en'); ok('6. ' + l + ': the story played six ways, ' + says.size + ' different lines: none in English, none unfilled', n > 600 && says.size > 150 && !bad.length, bad.slice(0, 6));
	}
	/* a language is a choice at any time: the same save, read in another */
	{ const me = play('power:major9', 'give', 'major9').me, a = Sy.journal(me).learned.join(), j = l => { I.setLang(l); const x = Sy.journal(me); I.setLang('en'); return x }; ok('7. the same save reads in whichever language is chosen, and in English again', j('de').title == 'Das Schloss' && j('ja').title == '錠前' && Sy.journal(me).title == 'The Lock' && Sy.journal(me).learned.join() == a && j('fr').learned.length == Sy.journal(me).learned.length) }
	{ const was = Sy.LINES.de['story.lock']; delete Sy.LINES.de['story.lock']; I.setLang('de'); const t = Sy.text('story.lock'); I.setLang('en'); Sy.LINES.de['story.lock'] = was; ok('8. a line missing from a language is said in English', t == 'The Lock') }
	/* the page loads them, after the story */
	{ const h = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), at = n => h.indexOf('<script src="' + n + '"></script>'); ok('9. the page loads all eight, after the story\'s files and before the game', LANGS.every(l => at('storywords/' + l + '.js') > at('ending.js') && at('storywords/' + l + '.js') < at('play.js')) && at('i18n.js') < at('story.js') && at('i18n.js') > 0 && fs.readdirSync(path.join(DIR, 'storywords')).length == 8) }
	{ const src = ['story.js', 'echoes.js', 'vaults.js', 'tide.js', 'ending.js'].map(f => [f, fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/'story\.[\w.]+': '(?:[^'\\]|\\.)*'/g, '')]), left = src.flatMap(([f, s]) => [...s.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1]).filter(t => /^ ?(the|and|The) |^[A-Z][a-z]+ [a-z]/.test(t) || ['nobody ', ' and '].includes(t)).map(t => f + ': ' + t)); ok('10. no words of the story are written outside its keys', !left.length, left) }
} catch (e) { ok('threw', false, String(e && e.stack || e)) }
console.log(`\n${P} passed, ${N} failed`); process.exit(N ? 1 : 0);
