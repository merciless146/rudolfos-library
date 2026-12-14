/* ===== Rifthelm's app: the choice of its two games (docs/plan-flashpoint.md Part 0, item 1) =====
   Rifthelm (www/index.html) and Rifthelm: Flashpoint (www/flashpoint/index.html) are one app, one game id and one
   galaxy. The app opens on a choice of the two, remembered in the record 'app' ({game}); from then on it goes
   straight to the game chosen last, and each game's pause menu switches to the other. Which game a page runs:
     ?game=rifthelm or ?game=flashpoint     that one, remembered
     any other setting in the address      the page's own game, nothing remembered (Rifthelm's ?duel, ?pilots, a
                                           set start, the tests' ?debug); Rudolf OS's ?theme and ?flash don't count
     otherwise                             the game remembered, or the choice when there is none
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const GAMES = ['rifthelm', 'flashpoint'];
const PAGE = {rifthelm: 'index.html', flashpoint: 'flashpoint/index.html'};
const PASS = ['theme', 'flash'];
const I = () => root.RiftI18n;
const tr = (t, v) => I() ? I().T(t, v) : t;
const STR = {
	'Choose a game': {es: 'Elige un juego', pt: 'Escolha um jogo', fr: 'Choisissez un jeu', de: 'Wähle ein Spiel', ru: 'Выберите игру', zh: '选择游戏', ja: 'ゲームを選択', ko: '게임 선택'},
	'Fly, trade and fight across the galaxy as a pilot.': {es: 'Vuela, comercia y combate por toda la galaxia como piloto.', pt: 'Voe, negocie e lute pela galáxia como piloto.', fr: 'Pilotez, commercez et combattez à travers la galaxie.', de: 'Fliege, handle und kämpfe als Pilot quer durch die Galaxis.', ru: 'Летайте, торгуйте и сражайтесь по всей галактике как пилот.', zh: '作为飞行员，在整个银河中飞行、贸易和战斗。', ja: 'パイロットとして銀河を飛び、交易し、戦う。', ko: '파일럿으로 은하를 누비며 비행하고, 거래하고, 싸웁니다.'},
	'Fight on the ground as a mercenary, in the same galaxy.': {es: 'Combate en tierra como mercenario, en la misma galaxia.', pt: 'Lute em terra como mercenário, na mesma galáxia.', fr: 'Combattez au sol en mercenaire, dans la même galaxie.', de: 'Kämpfe als Söldner am Boden, in derselben Galaxis.', ru: 'Сражайтесь на земле как наёмник, в той же галактике.', zh: '作为雇佣兵在同一个银河的地面上作战。', ja: '同じ銀河の地上で、傭兵として戦う。', ko: '같은 은하의 지상에서 용병으로 싸웁니다.'},
	'Both games share one galaxy: its wars, its calendar, its colonies and its names. The choice is remembered; either game\'s pause menu switches to the other.': {es: 'Los dos juegos comparten una galaxia: sus guerras, su calendario, sus colonias y sus nombres. La elección se recuerda; el menú de pausa de cada juego cambia al otro.', pt: 'Os dois jogos partilham uma galáxia: as suas guerras, o seu calendário, as suas colónias e os seus nomes. A escolha é lembrada; o menu de pausa de cada jogo muda para o outro.', fr: 'Les deux jeux partagent une galaxie : ses guerres, son calendrier, ses colonies et ses noms. Le choix est retenu ; le menu pause de chaque jeu permet de passer à l\'autre.', de: 'Beide Spiele teilen eine Galaxis: ihre Kriege, ihren Kalender, ihre Kolonien und ihre Namen. Die Wahl wird gemerkt; das Pausenmenü jedes Spiels wechselt zum anderen.', ru: 'Обе игры делят одну галактику: её войны, календарь, колонии и названия. Выбор запоминается; меню паузы каждой игры переключает на другую.', zh: '两个游戏共享同一个银河：它的战争、日历、殖民地和名称。选择会被记住；任一游戏的暂停菜单都可切换到另一个。', ja: '二つのゲームは一つの銀河を共有します：戦争、暦、植民地、名前。選択は記憶され、どちらのゲームのポーズメニューからでももう一方に切り替えられます。', ko: '두 게임은 하나의 은하를 공유합니다: 전쟁, 달력, 식민지, 이름. 선택은 기억되며, 각 게임의 일시정지 메뉴에서 다른 게임으로 바꿀 수 있습니다.'},
	'Play Flashpoint': {es: 'Jugar a Flashpoint', pt: 'Jogar Flashpoint', fr: 'Jouer à Flashpoint', de: 'Flashpoint spielen', ru: 'Играть во Flashpoint', zh: '玩 Flashpoint', ja: 'Flashpoint をプレイ', ko: 'Flashpoint 플레이'},
	'Play Rifthelm': {es: 'Jugar a Rifthelm', pt: 'Jogar Rifthelm', fr: 'Jouer à Rifthelm', de: 'Rifthelm spielen', ru: 'Играть в Rifthelm', zh: '玩 Rifthelm', ja: 'Rifthelm をプレイ', ko: 'Rifthelm 플레이'},
	'Wipe the galaxy: sure? (all pilots and mercenaries are lost)': {es: '¿Borrar la galaxia? (se pierden todos los pilotos y mercenarios)', pt: 'Apagar a galáxia? (todos os pilotos e mercenários são perdidos)', fr: 'Effacer la galaxie ? (tous les pilotes et mercenaires sont perdus)', de: 'Galaxis löschen? (alle Piloten und Söldner gehen verloren)', ru: 'Стереть галактику? (все пилоты и наёмники будут потеряны)', zh: '清除银河？（所有飞行员和雇佣兵都将丢失）', ja: '銀河を消去しますか？（すべてのパイロットと傭兵が失われます）', ko: '은하를 초기화할까요? (모든 파일럿과 용병이 사라집니다)'}};
let added = false;
const strings = () => { if (!added && I() && I().add) { I().add(STR); added = true } };
/* the address of a game's page from the page this is (here), keeping Rudolf OS's settings */
function url(game, here) {
	const q = new URLSearchParams(), cur = new URLSearchParams(root.location ? root.location.search : '');
	for (const k of PASS) if (cur.has(k)) q.set(k, cur.get(k));
	const s = q.toString(), path = here == game ? 'index.html' : here == 'flashpoint' ? '../' + PAGE[game] : PAGE[game];
	return path + (s ? '?' + s : '');
}
/* the page's own decision, before any record is read (null: ask the records, or the player) */
function fromAddress(Q, here) {
	const g = Q.get('game'); if (GAMES.includes(g)) return {game: g, remember: true};
	for (const k of Q.keys()) if (!PASS.includes(k) && k != 'game') return {game: here, remember: false};
	return null;
}
async function remembered(RG) { try { const r = await RG.load('app'); return r && GAMES.includes(r.game) ? r.game : null } catch (e) { return null } }
const remember = (RG, game) => RG.save({game}, 'app').catch(() => {});
/* which game this page runs: resolves to 'rifthelm' or 'flashpoint' (o: {RG, Q, here}) */
async function pick(o) {
	strings();
	const a = fromAddress(o.Q, o.here);
	if (a) { if (a.remember) await remember(o.RG, a.game); return a.game }
	const r = await remembered(o.RG); if (r) return r;
	const g = await ask(o.here); await remember(o.RG, g); return g;
}
/* switch to the other game: remembered, then its page */
async function go(RG, game, here) { await remember(RG, game); root.location.href = url(game, here) }
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
/* the emblems: Rifthelm a ship over a world's ring, Flashpoint a soldier's visor over the cannon's beam (original art) */
const ICON = {
	rifthelm: '<svg viewBox="0 0 120 80" aria-hidden="true"><ellipse cx="60" cy="52" rx="50" ry="12" fill="none" stroke="#6cc9e8" stroke-width="2" opacity=".6"/><circle cx="60" cy="52" r="15" fill="#16233d" stroke="#6cc9e8" stroke-width="1.5"/><path d="M60 8 L74 40 L60 34 L46 40 Z" fill="#f2a33a"/><path d="M60 34 L60 46" stroke="#f6c27a" stroke-width="2"/></svg>',
	flashpoint: '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M60 0 L62 44 L58 44 Z" fill="#9fe3c7" opacity=".85"/><path d="M14 74 L46 52 L74 52 L106 74 Z" fill="#3a3f2e"/><path d="M38 40 Q60 18 82 40 L80 54 L40 54 Z" fill="#5d6446" stroke="#a3a77f" stroke-width="1.5"/><path d="M44 42 L76 42 L73 49 L47 49 Z" fill="#e0a24a" opacity=".9"/></svg>'};
/* the choice itself: a screen of its own over the page (whatever the page's styles); resolves to the game picked */
function ask(here) {
	return new Promise(res => {
		const d = root.document, ld = d.getElementById('load'); if (ld) ld.style.display = 'none';
		const el = d.createElement('div'); el.id = 'gameChoice'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'gcT');
		el.innerHTML = '<style>#gameChoice{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 120%,#1b2a1e 0,#05070b 60%);font:14px Inter,system-ui,sans-serif;color:#e8edf6;overflow:auto}'
			+ '#gameChoice .gc{max-width:min(860px,94vw);padding:20px}#gameChoice h1{margin:0 0 14px;font:600 22px Inter,system-ui,sans-serif;letter-spacing:.02em}'
			+ '#gameChoice .gc-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:14px}'
			+ '#gameChoice button{display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:left;padding:16px 18px;min-height:44px;background:#0b1424;border:1px solid #2a3a5c;color:#e8edf6;font:inherit;cursor:pointer}'
			+ '#gameChoice button svg{width:120px;height:80px}#gameChoice button b{font-size:18px}#gameChoice button span{color:#9fb0cc;line-height:1.5}'
			+ '#gameChoice button[data-g=flashpoint]{background:#11140e;border-color:#4a5236}#gameChoice button:hover,#gameChoice button:focus-visible{border-color:#f2a33a;outline:none}'
			+ '#gameChoice p{color:#9fb0cc;font-size:12px;line-height:1.5;margin:14px 0 0}</style>'
			+ '<div class="gc"><h1 id="gcT">' + esc(tr('Choose a game')) + '</h1><div class="gc-row">'
			+ '<button data-g="rifthelm">' + ICON.rifthelm + '<b>Rifthelm</b><span>' + esc(tr('Fly, trade and fight across the galaxy as a pilot.')) + '</span></button>'
			+ '<button data-g="flashpoint">' + ICON.flashpoint + '<b>Rifthelm: Flashpoint</b><span>' + esc(tr('Fight on the ground as a mercenary, in the same galaxy.')) + '</span></button>'
			+ '</div><p>' + esc(tr('Both games share one galaxy: its wars, its calendar, its colonies and its names. The choice is remembered; either game\'s pause menu switches to the other.')) + '</p></div>';
		d.body.appendChild(el);
		const first = el.querySelector('button[data-g="' + here + '"]'); if (first) first.focus();
		el.onclick = e => { const b = e.target.closest('button[data-g]'); if (!b) return; el.remove(); if (ld) ld.style.display = ''; res(b.dataset.g) };
	});
}
const RiftChoice = {GAMES, PAGE, url, fromAddress, pick, go, ask, strings, STR};
if (typeof module != 'undefined') module.exports = RiftChoice; else root.RiftChoice = RiftChoice;
})(typeof window != 'undefined' ? window : globalThis);
