/* ===== Rifthelm: names of one's own (plan-rifthelm-drydock-sectors.md, Part 7; the owner, 2026-12-25) =====
   "Yes, colonizing pilots may name/rename their owned ports, stars, planets, etc so long as the name is not already taken or
   profane in nature. A random name generator function will be added to the name-changing interface."
   - What may be named: in a system where the pilot has a colony whose port is finished: the star (so the system), each of its
     worlds and moons, its belts, the colony's port and each finished facility of the colony's. First discoveries (explore.js)
     and the carrier keep their own naming.
   - Where a name is kept: the pilot's record of names (P.explore.names, which a save keeps and a shared galaxy shares): a world
     under 'star|World name' as before, a belt the same way ('star|Vesh belt A'), the star under 'star|*', the port under
     'star|@', a facility under 'star|#n' (n: its place in the colony's list of builds, which only grows). A facility is a line
     of the colony's books and no place in space: its name is shown where the colony's facilities are listed, and is checked as
     any other, but nothing else the game writes is changed by it. The generated names stay what the game
     works with (they seed orbits and key every record): a name is put on as text is shown (sectors.js show).
   - Not taken: not a star's name within 50 pc, a power's, a capital's, a cluster's, a sector's genus, the Maw's, nor another
     name in the record (the pilot's own, and in a shared galaxy other pilots'); compared without case, accents or spacing.
   - Not profane: what the chat's filter would hide (chat.js, in every language it knows, with its disguises) is refused.
   - Random: a name from the galaxy's own name maker, already checked.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), Se = req('sectors.js', 'RiftSectors'), Ch = req('chat.js', 'RiftChat'), Sc = req('scene.js', 'RiftScene');
const Su = () => req('surface.js', 'RiftSurface'), Co = () => req('colonies.js', 'RiftColonies'), Mi = () => req('mining.js', 'RiftMining');
/* ---------- the naming screen's words (port.js namesBlock, the cartographers), in the other eight languages ---------- */
const WORDS = {
	'Names': {es: 'Nombres', pt: 'Nomes', fr: 'Noms', de: 'Namen', ru: 'Названия', zh: '命名', ja: '名前', ko: '이름'},
	'Yours to name: the system, its worlds and belts, your port and your facilities. A name already taken or a profane one is refused. An empty box gives the default back.': {es: 'Puedes nombrar: el sistema, sus mundos y cinturones, tu puerto y tus instalaciones. Se rechaza un nombre ya usado o uno soez. Una casilla vacía devuelve el nombre por defecto.', pt: 'Você pode nomear: o sistema, seus mundos e cinturões, seu porto e suas instalações. Um nome já usado ou um nome obsceno é recusado. Uma caixa vazia devolve o nome padrão.', fr: 'À vous de nommer : le système, ses mondes et ses ceintures, votre port et vos installations. Un nom déjà pris ou grossier est refusé. Une case vide rend le nom par défaut.', de: 'Du darfst benennen: das System, seine Welten und Gürtel, deinen Hafen und deine Anlagen. Ein schon vergebener oder anstößiger Name wird abgelehnt. Ein leeres Feld stellt den Standardnamen wieder her.', ru: 'Вы можете назвать систему, её миры и пояса, свой порт и свои сооружения. Занятое или непристойное название отклоняется. Пустое поле возвращает название по умолчанию.', zh: '你可以命名：星系、其中的世界与小行星带、你的港口和你的设施。已被使用或不雅的名字会被拒绝。留空则恢复默认名称。', ja: '名前を付けられるもの：星系、その天体と小惑星帯、あなたの港と施設。使用済みの名前や不適切な名前は拒否されます。空欄にすると既定の名前に戻ります。', ko: '이름을 붙일 수 있는 것: 항성계, 그 천체와 소행성대, 내 항구와 시설. 이미 쓰인 이름이나 부적절한 이름은 거부됩니다. 칸을 비우면 기본 이름으로 돌아갑니다.'},
	'The star and its system': {es: 'La estrella y su sistema', pt: 'A estrela e seu sistema', fr: 'L’étoile et son système', de: 'Der Stern und sein System', ru: 'Звезда и её система', zh: '恒星及其星系', ja: '恒星とその星系', ko: '항성과 그 항성계'},
	'World': {es: 'Mundo', pt: 'Mundo', fr: 'Monde', de: 'Welt', ru: 'Мир', zh: '世界', ja: '天体', ko: '천체'},
	'Moon': {es: 'Luna', pt: 'Lua', fr: 'Lune', de: 'Mond', ru: 'Спутник', zh: '卫星', ja: '衛星', ko: '위성'},
	'Belt': {es: 'Cinturón', pt: 'Cinturão', fr: 'Ceinture', de: 'Gürtel', ru: 'Пояс', zh: '小行星带', ja: '小惑星帯', ko: '소행성대'},
	'Your port': {es: 'Tu puerto', pt: 'Seu porto', fr: 'Votre port', de: 'Dein Hafen', ru: 'Ваш порт', zh: '你的港口', ja: 'あなたの港', ko: '내 항구'},
	'Facility': {es: 'Instalación', pt: 'Instalação', fr: 'Installation', de: 'Anlage', ru: 'Сооружение', zh: '设施', ja: '施設', ko: '시설'},
	'A name': {es: 'Un nombre', pt: 'Um nome', fr: 'Un nom', de: 'Ein Name', ru: 'Название', zh: '名字', ja: '名前', ko: '이름'},
	'Random': {es: 'Al azar', pt: 'Aleatório', fr: 'Au hasard', de: 'Zufall', ru: 'Случайное', zh: '随机', ja: 'ランダム', ko: '무작위'},
	'Keep': {es: 'Guardar', pt: 'Manter', fr: 'Garder', de: 'Behalten', ru: 'Сохранить', zh: '保留', ja: '決定', ko: '확정'},
	'Name it': {es: 'Nombrar', pt: 'Nomear', fr: 'Nommer', de: 'Benennen', ru: 'Назвать', zh: '命名', ja: '名付ける', ko: '이름 붙이기'},
	'living world': {es: 'mundo vivo', pt: 'mundo vivo', fr: 'monde vivant', de: 'lebende Welt', ru: 'живой мир', zh: '有生命的世界', ja: '生命のある天体', ko: '생명이 있는 천체'},
	'ruins': {es: 'ruinas', pt: 'ruínas', fr: 'ruines', de: 'Ruinen', ru: 'руины', zh: '遗迹', ja: '遺跡', ko: '유적'},
	'Your colony at {name}': {es: 'Tu colonia en {name}', pt: 'Sua colônia em {name}', fr: 'Votre colonie à {name}', de: 'Deine Kolonie bei {name}', ru: 'Ваша колония в системе {name}', zh: '你在 {name} 的殖民地', ja: '{name} のあなたの植民地', ko: '{name}의 내 식민지'},
	'Named: {name}. The name goes in the charts.': {es: 'Nombrado: {name}. El nombre pasa a las cartas.', pt: 'Nomeado: {name}. O nome vai para as cartas.', fr: 'Nommé : {name}. Le nom entre dans les cartes.', de: 'Benannt: {name}. Der Name kommt in die Karten.', ru: 'Названо: {name}. Название внесено в карты.', zh: '已命名：{name}。该名称已载入星图。', ja: '命名：{name}。名前は星図に載ります。', ko: '명명: {name}. 이름이 성도에 실립니다.'},
	'The default name is back.': {es: 'Vuelve el nombre por defecto.', pt: 'O nome padrão voltou.', fr: 'Le nom par défaut est revenu.', de: 'Der Standardname gilt wieder.', ru: 'Возвращено название по умолчанию.', zh: '已恢复默认名称。', ja: '既定の名前に戻りました。', ko: '기본 이름으로 돌아갔습니다.'},
	'A name is 2 to 24 letters or digits (spaces, apostrophes and hyphens allowed).': {es: 'Un nombre tiene de 2 a 24 letras o cifras (se permiten espacios, apóstrofos y guiones).', pt: 'Um nome tem de 2 a 24 letras ou algarismos (espaços, apóstrofos e hifens são permitidos).', fr: 'Un nom compte de 2 à 24 lettres ou chiffres (espaces, apostrophes et traits d’union permis).', de: 'Ein Name hat 2 bis 24 Buchstaben oder Ziffern (Leerzeichen, Apostrophe und Bindestriche erlaubt).', ru: 'Название — от 2 до 24 букв или цифр (допустимы пробелы, апострофы и дефисы).', zh: '名字为 2 到 24 个字母或数字（可含空格、撇号和连字符）。', ja: '名前は 2〜24 文字の文字か数字です（空白、アポストロフィ、ハイフンも使えます）。', ko: '이름은 글자나 숫자 2~24자입니다(공백, 아포스트로피, 하이픈 가능).'},
	'That name is not allowed.': {es: 'Ese nombre no está permitido.', pt: 'Esse nome não é permitido.', fr: 'Ce nom n’est pas permis.', de: 'Dieser Name ist nicht erlaubt.', ru: 'Такое название недопустимо.', zh: '该名字不被允许。', ja: 'その名前は使えません。', ko: '그 이름은 쓸 수 없습니다.'},
	'That name is taken ({who} has it).': {es: 'Ese nombre ya está usado (lo tiene {who}).', pt: 'Esse nome já está em uso ({who} o tem).', fr: 'Ce nom est déjà pris ({who} le porte).', de: 'Dieser Name ist vergeben ({who} trägt ihn).', ru: 'Это название занято (его носит {who}).', zh: '该名字已被使用（属于{who}）。', ja: 'その名前は使用済みです（{who}の名前）。', ko: '그 이름은 이미 쓰이고 있습니다({who}의 이름).'},
	'the galaxy': {es: 'la galaxia', pt: 'a galáxia', fr: 'la galaxie', de: 'die Galaxie', ru: 'галактика', zh: '银河', ja: '銀河', ko: '은하'},
	'another name': {es: 'otro nombre', pt: 'outro nome', fr: 'un autre nom', de: 'ein anderer Name', ru: 'другое название', zh: '另一个名称', ja: '別の名前', ko: '다른 이름'},
	'a star': {es: 'una estrella', pt: 'uma estrela', fr: 'une étoile', de: 'ein Stern', ru: 'звезда', zh: '一颗恒星', ja: 'ある恒星', ko: '어떤 항성'},
	'Only what is yours can be named: a system where your colony\'s port stands, its worlds, its belts, your port and your facilities.': {es: 'Solo se puede nombrar lo tuyo: un sistema donde está el puerto de tu colonia, sus mundos, sus cinturones, tu puerto y tus instalaciones.', pt: 'Só o que é seu pode ser nomeado: um sistema onde fica o porto da sua colônia, seus mundos, seus cinturões, seu porto e suas instalações.', fr: 'Seul ce qui est à vous peut être nommé : un système où se trouve le port de votre colonie, ses mondes, ses ceintures, votre port et vos installations.', de: 'Nur Eigenes lässt sich benennen: ein System, in dem der Hafen deiner Kolonie steht, seine Welten, seine Gürtel, dein Hafen und deine Anlagen.', ru: 'Назвать можно только своё: систему, где стоит порт вашей колонии, её миры, её пояса, ваш порт и ваши сооружения.', zh: '只能命名属于你的东西：你的殖民地港口所在的星系、其中的世界与小行星带、你的港口和你的设施。', ja: '名付けられるのは自分のものだけです：植民地の港がある星系、その天体と小惑星帯、あなたの港と施設。', ko: '내 것에만 이름을 붙일 수 있습니다: 내 식민지 항구가 있는 항성계, 그 천체와 소행성대, 내 항구와 시설.'}
};
const NAMING = {min: 2, max: 24, near: 50, langs: ['en', 'es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], tries: 60};
const FORM = /^[\p{L}\p{N}][\p{L}\p{N} '\-]{1,23}$/u;
const STAR = '*', PORT = '@', FAC = '#';
/* a name as it is compared: no case, accents, spaces or signs */
const norm = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const record = P => { const X = P.explore = P.explore || {sys: {}, pl: {}, sold: {}, names: {}}; X.names = X.names || {}; return X };
const baseOf = star => star.base || star.name;
const starOf = id => G.byId ? G.byId(id) : null;
/* the pilot's own colonies with a finished port: [{c, star}] */
function colonies(P) {
	return (P.colonies || []).filter(c => c && c.stage == 'done' && !c.foreign && !c.orphan).map(c => ({c, star: starOf(c.id) || (c.star && starOf(c.star.id))})).filter(x => x.star);
}
/* the port's generated name, as the scene and the ground make it */
const SEEN = new Map(), FIELD = new Map();
/* an asteroid port (the colony's own, or one built in a ring over a colony on the ground, which is then its port in space): named for
   its field, so the scene is asked, whether or not the game has been there in this session. null: the colony has none */
function fieldPort(c) {
	const C = Co(), star = c.star && C.portOf ? starOf(c.id) || starOf(c.star.id) : null, q = star && C.portOf({colonies: [c]}, star, 1e9); if (!q || !q.field) return null;
	const k = [c.id, q.cls, q.world, q.field].join('|'); if (!FIELD.has(k)) { const S = Sc.build(star, {day: 0, port: q.cls, portWorld: q.world, portField: q.field, drydock: false}).station; FIELD.set(k, S ? S.name : null) }
	return FIELD.get(k);
}
function portPhrase(c) {
	if (SEEN.has(c.id)) return SEEN.get(c.id);
	const K = Co().PORTS[c.port]; if (!K) return null;
	const g = fieldPort(c); if (g) return g;
	if (K.surface) { const S = Su(); return S && S.KIND[K.surface] ? c.world + ' ' + S.KIND[K.surface].name : null }
	return Sc.STATION[K.cls] ? c.world + ' ' + Sc.STATION[K.cls].name : null;
}
/* a colony's facilities that may be named: its finished builds, each a thing of its own. Not a port grown where it stood (it is
   the port), the drydock (it goes by the port's name), nor the asteroid port that is the colony's port in space (named as the
   port). [{n (its place in c.builds), b, gen: 'Industrial yard at Vesh c'}] */
function facilities(c) {
	const C = Co(), out = []; if (!C) return out;
	(c.builds || []).forEach((b, n) => { const K = b && C.FAC[b.fac]; if (!K || !b.done || K.upgrade || K.drydock || (K.geode && C.isGround(c.port))) return; out.push({n, b, gen: K.name + ' at ' + b.body}) });
	return out;
}
const facKey = (c, n) => c.id + '|' + FAC + n;
/* a facility's own name, or null (the colony's screen writes it before the facility's kind) */
const facName = (P, c, n) => { const v = record(P).names[facKey(c, n)]; return typeof v == 'string' && v ? v : null };
/* what the pilot may name: [{key, kind: 'star' | 'world' | 'moon' | 'belt' | 'port' | 'facility', gen (the generated name), named (the pilot's, or null), col}] */
function targets(P) {
	const X = record(P), out = [];
	for (const {c, star} of colonies(P)) {
		const id = star.id, add = (k, kind, gen) => out.push({key: id + '|' + k, kind, gen, named: X.names[id + '|' + k] || null, col: c.id});
		add(STAR, 'star', baseOf(star));
		const pp = portPhrase(c); if (pp) add(PORT, 'port', pp);
		for (const p of G.system(star).planets) { add(p.name, 'world', p.name); for (const m of p.moons || []) add(m.name, 'moon', m.name) }
		const M = Mi(); if (M && M.beltNames) for (const b of M.beltNames(star)) add(b, 'belt', b);
		for (const f of facilities(c)) add(FAC + f.n, 'facility', f.gen);
	}
	return out;
}
const mayName = (P, key) => targets(P).some(t => t.key == key);
/* ---------- taken, profane ---------- */
let FIXED = null;
function fixed() {
	if (FIXED) return FIXED; const S = new Set(), put = n => { if (n) { S.add(norm(n)); S.add(norm(String(n).replace(/^The /, ''))) } };
	for (const f of [...F.majors(), ...F.minors()]) { put(f.name); put(f.home && f.home.name); put(f.star && f.star.name); put(f.species) }
	for (const c of G.clusters()) put(c.name);
	for (const g of Se.GENERA) { put(g); put(g + ' Sector') }
	for (const w of ['The Maw', 'The Rift', 'Rifthelm', 'Sector', 'Precursor', 'Precursors', 'The Marshals', 'Interstellar Marshals', 'Anchorage', 'Drydock']) put(w);
	S.delete(''); return FIXED = S;
}
/* the names of the stars within reach of one, as compared (kept for the last star asked about) */
let NEAR = null;
function nearNames(star) {
	if (NEAR && NEAR.id == star.id) return NEAR.set;
	const set = new Set(); for (const s of G.starsNear(star.x, star.y, star.z, NAMING.near)) if (s.id != star.id) set.add(norm(baseOf(s)));
	NEAR = {id: star.id, set}; return set;
}
/* is it taken? key: what is being named (its own present name is not in its way) */
function taken(P, text, key) {
	const n = norm(text), X = record(P); if (!n) return false;
	if (fixed().has(n)) return 'the galaxy';
	for (const k in X.names) if (k != key && norm(X.names[k]) == n) return 'another name';
	const C = P.carrier && P.carrier.name; if (C && norm(C) == n) return 'another name';
	const id = String(key || '').split('|')[0], star = starOf(id);
	if (star && nearNames(star).has(n)) return 'a star';
	/* a word of it that the game already writes as something else (a star's name it has met): it would not be shown as given */
	for (const w of String(text).match(/[A-Z][a-z]{2,}/g) || []) if (Se.ALIAS.has(w) || Se.owns(w)) return 'a star';
	return false;
}
const profane = text => { const t = String(text); return NAMING.langs.some(l => Ch.filter(t, l) !== t) || Ch.filter(t) !== t };
/* may text be a name (for key)? {ok, name} or {ok: false, why} */
function check(P, text, key) {
	const t = String(text || '').replace(/\s+/g, ' ').trim();
	if (!FORM.test(t)) return {ok: false, why: 'A name is 2 to 24 letters or digits (spaces, apostrophes and hyphens allowed).'};
	if (profane(t)) return {ok: false, why: 'That name is not allowed.'};
	const tk = taken(P, t, key); if (tk) return {ok: false, why: 'That name is taken (' + tk + ' has it).'};
	return {ok: true, name: t};
}
/* ---------- naming ---------- */
/* name it; an empty text gives the default back */
function set(P, key, text) {
	const X = record(P);
	if (!mayName(P, key)) return {ok: false, why: 'Only what is yours can be named: a system where your colony\'s port stands, its worlds, its belts, your port and your facilities.'};
	if (!String(text || '').trim()) { const had = !!X.names[key]; delete X.names[key]; apply(P); return {ok: true, name: null, cleared: had} }
	const ck = check(P, text, key); if (!ck.ok) return ck;
	X.names[key] = ck.name; apply(P); return ck;
}
/* a name from the galaxy's name maker, allowed for key; seed: any number (the clock's) */
function random(P, key, seed) {
	for (let i = 0; i < NAMING.tries; i++) { const n = G.starName(G.hashStr('own:' + key + ':' + seed + ':' + i)); if (n.length <= NAMING.max && check(P, n, key).ok) return n }
	return null;
}
/* the name shown for a key now: the pilot's, or the default as the game shows it */
function shownOf(P, t) { return t.named || (t.kind == 'star' ? Se.label(starOf(t.key.split('|')[0])) : Se.show(t.gen)) }
/* what a refusal says, for the screen: [text, {what stands in it}], the text one of WORDS' (check's and set's `why` is the same in English) */
function sayOf(r) { const w = r && r.why || '', m = /^That name is taken \((.+) has it\)\.$/.exec(w); return m ? ['That name is taken ({who} has it).', {who: m[1]}] : [w, null] }
/* ---------- showing ---------- */
/* every name in the record as [what the game writes, the name]: a star's generated name, a world's, a port's */
function phrases(P) {
	const X = record(P), out = [], ports = new Map((P.colonies || []).map(c => [c.id, c]));
	for (const k in X.names) { const v = X.names[k], i = k.lastIndexOf('|'), id = k.slice(0, i), what = k.slice(i + 1); if (typeof v != 'string' || !v || i < 0) continue;
		if (what == STAR) { const s = starOf(id); if (s) out.push([baseOf(s), v]) }
		else if (what == PORT) { const c = ports.get(id), ph = c ? portPhrase(c) : SEEN.get(id); if (ph) out.push([ph, v]) }
		else if (what[0] == FAC) continue;   /* (a facility: no place the game writes of) */
		else out.push([what, v]) }
	return out;
}
function apply(P) { if (P && Se.own) Se.own(phrases(P)); return true }
/* the game, arrived at a pilot's colony port: its generated name as the scene made it (an asteroid port is named for its field) */
function atPort(P, id, name) { if (name && SEEN.get(id) !== name) SEEN.set(id, name); return apply(P) }
const RiftNaming = {WORDS, sayOf, facilities, facName, facKey, NAMING, norm, colonies, targets, mayName, taken, profane, check, set, random, shownOf, phrases, apply, atPort, portPhrase};
if (!isNode && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
if (isNode) module.exports = RiftNaming; else root.RiftNaming = RiftNaming;
})(this);
