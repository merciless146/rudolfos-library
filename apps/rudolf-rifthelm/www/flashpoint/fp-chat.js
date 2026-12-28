/* ===== Rifthelm: Flashpoint: chat on its screens (docs/plan-flashpoint-stage-d.md Part D11, step 2) =====
   What of typed chat is Flashpoint's own; the lines, the panel, mute and block are chatui.js's, the filter chat.js's, both shared with
   Rifthelm. A room (fp-room.js) has two channels: Instance, everyone in it, both sides; Team, one's own side. Who hears what is the
   relay's to say. The lobby opens on Instance, a battle on Team.
   - Over a battle the last lines stand at the left, under the radio's and above the suit's; on a card (the lobby, the fitting, the pay
     slip) they stay at its foot, or beside it on a wide screen, with a Chat button.
   - While the line is open the soldier has none of the keys, and the mouse is let go of (fp-input.js typing()), so that a name can be
     clicked. The battle goes on. A press anywhere outside closes the line; by the mouse, on the battle, it does nothing else.
   - A quick match's people may be strangers: there it is off until this player turns it on (settings().chat.quick: a box in the room and in
     Settings). Off, nothing of it is shown or kept, and nothing can be written.
   - The settings have the keyboard to themselves (a key being bound): no chat there.
   - Voice (../voiceui.js) stands in it: the same channels and names, its keys heard in the lobby and in battle alike.
   env: {el, tr, RG, card (its element), settings() (fp-settings.js's whole), save(), keys(action) (what is bound to it), pad(action) (its gamepad button, or null), keyName(code)}
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const I18 = root.RiftI18n, Ch = root.RiftChat, ChU = root.RiftChatUI, VoU = root.RiftVoiceUI;
const CARD = 980 /* px: the widest a card is */, BESIDE = 290 /* px beside it for the lines to stand there */;
function make(env) {
	const X = {battle: null}, el = env.el, tr = env.tr, S = () => env.settings(), $ = id => document.getElementById(id);
	let ui = null, vo = null, room = null, timer = 0, said = false, phase = null, was = null, tabAt = -1e9, swallow = -1e9;
	const carded = () => !env.card.hidden, touchOn = () => { const t = $('fpTouch'); return !!t && !t.hidden }, coarse = () => matchMedia('(pointer: coarse)').matches;
	const may = () => !(carded() && $('fpSet'));
	X.live = () => !!(ui && ui.live()); X.isOpen = () => !!(ui && ui.isOpen()); X.open = next => !!(ui && may() && ui.open(next)); X.unblock = n => { if (ui) ui.unblock(n) };
	/* voice: whether one may talk now (it is on, with a microphone); a finger on the TALK button of the touch controls */
	X.speaks = () => !!(vo && vo.on && vo.mic()); X.hold = down => { if (vo) vo.hold('finger', down) };
	/* a name as this player should see it: the filter hides rude ones wherever a person's name is shown */
	const names = new Map(); X.shown = n => { if (S().chat.filter === false) return String(n); const k = I18.lang() + ' ' + n; if (!names.has(k)) { if (names.size > 200) names.clear(); names.set(k, Ch.filter(n, I18.lang())) } return names.get(k) };
	function build() {
		ui = ChU.create(el, {T: tr, lang: () => I18.lang(), settings: () => S().chat, save: L => { S().chat.blocked = L; env.save() }, cue: () => { if (X.battle && X.battle.cue) X.battle.cue() },
			want: on => env.RG.wantKeys(on || !!(X.battle && X.battle.active())), may, hide: () => !S().hud.people, nameless: seat => tr('Player {n}', {n: seat + 1}),
			opened: () => { was = document.activeElement; if (X.battle) X.battle.typing(true); place(); vo.draw(true) },
			closed: focus => { if (X.battle) X.battle.typing(false); if (focus && carded()) { const b = was && was.isConnected && was != document.body && !el.contains(was) ? was : env.card.querySelector('.btns button'); if (b) b.focus() } was = null; place(); vo.draw(true) },
			labels: {room: 'Instance', team: 'Team'}, who: (kind, ch) => room && room.quick ? ch == 'team' ? 'Read by those of your own side who have chat on: they may be strangers.' : 'Read by everyone here who has chat on, on both sides: they may be strangers.' : ch == 'team' ? 'Read by your own side only.' : 'Read by everyone in the room, on both sides.'});
		vo = VoU.create({T: tr, RG: env.RG, chat: ui, settings: () => S().voice, save: env.save, codes: a => { const p = env.pad(a); return env.keys(a).filter(Boolean).concat(p == null ? [] : ['pad:' + p]) }, keyName: c => env.keyName(c.startsWith('pad:') ? +c.slice(4) : c), deaf: () => !!$('fpSet'), duck: k => { if (X.battle && X.battle.duck) X.battle.duck(k) },
			coarse, labels: {room: 'Instance', team: 'Team'}, who: {battle: 'With voice on you hear the others who have it on. Team is heard by your own side only, Instance by everyone in the room, on both sides.'}});
		/* the key, as it is pressed: what is typed right after it is the line's already. (chatui.js listens first, and has every key while the line is open) */
		addEventListener('keydown', e => { if (e.key == 'Tab') tabAt = performance.now(); if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !X.live() || X.isOpen() || (e.target && e.target.matches && e.target.matches('input:not([type=checkbox]):not([type=radio]),textarea'))) return;
			const next = env.keys('chatChannel').includes(e.code); if ((next || env.keys('chat').includes(e.code)) && X.open(next)) { e.preventDefault(); e.stopImmediatePropagation() } }, true);
		addEventListener('pointerdown', e => { if (!X.isOpen() || el.contains(e.target)) return; ui.close(false); if (e.pointerType != 'touch' && X.battle && !carded()) swallow = performance.now() }, true);
		addEventListener('mousedown', e => { if (performance.now() - swallow < 400) { swallow = -1e9; e.preventDefault(); e.stopImmediatePropagation() } }, true);
		/* a screen drawn anew under the open line gives the keyboard to its first button: the line keeps it (but for Tab, a person's own doing) */
		addEventListener('focusin', e => { if (X.isOpen() && !el.contains(e.target) && performance.now() - tabAt > 300) $('chatIn').focus() }) }
	/* r: fp-room.js's room; null: none any more */
	X.room = r => {
		clearInterval(timer); timer = 0; room = r; if (!r) { if (ui) { vo.room(null); ui.room(null) } place(); return }
		if (!ui) build(); said = false; phase = null;
		const N = r.room, host = r.role == 'host';
		const names = () => new Map(r.list().concat(r.flyers ? r.flyers() : []).map(p => [p.id, p.name]));
		ui.room({N, kind: 'battle', me: () => host ? 0 : r.id, names, off: r.quick ? () => !S().chat.quick : null, silent: host ? s => { const m = N.members.get(s); return !!m && !!m.silent } : null, silence: host ? (s, on) => N.silence(s, on) : null}); vo.room({N, kind: 'battle', names});
		timer = setInterval(step, 200); step() };
	function step() {
		if (!room) return; const ph = X.battle ? 'battle' : 'lobby';
		if (ph != phase && !X.isOpen()) { phase = ph; ui.pick(ph == 'battle' ? 'team' : 'room') }   /* (never under one's hand: what is being written goes where it was meant to) */
		if (X.live() && X.battle && !said) { said = true; const k = env.keys('chat').find(Boolean); if (k && !touchOn() && !coarse()) ui.note(vo.can() ? 'Chat is on: {k} to write, or to turn voice on.' : 'Chat is on: {k} to write.', {k: env.keyName(k)}) }
		if (X.isOpen()) env.RG.wantKeys(true);   /* (a battle that ends under the open line asks for them no longer) */
		place(); ui.step(); vo.draw() }
	/* where it stands */
	function place() {
		const live = X.live(), card = carded(), open = X.isOpen(), W = innerWidth, Hh = innerHeight, small = W < 700 || Hh < 500, wide = (W - Math.min(CARD, W * 0.94)) / 2 >= BESIDE, dock = live && card && !wide && may();
		document.body.classList.toggle('ch-dock', dock); if (el.classList.contains('dock') != dock) { el.classList.toggle('dock', dock); if (ui) ui.replace() } if (!ui || !live) return;
		const px = v => Math.round(v) + 'px', hk = S().hud.size / 100, size = {'font-size': px(13 * Math.max(1, Math.min(1.3, hk)))}, o = {button: may() && (card || (coarse() && !touchOn())), max: small ? 2 : card ? 4 : 6, stay: card};
		if (card) size['z-index'] = may() ? 21 : 4;   /* (under the settings' card: they may be up while the others write) */
		if (open && small) return ui.place(Object.assign({top: 'env(safe-area-inset-top,0px)', left: 'env(safe-area-inset-left,0px)', right: 'env(safe-area-inset-right,0px)'}, size), o);
		if (card) return ui.place(Object.assign(wide ? {right: '12px', bottom: '12px', width: px(Math.min(open ? 440 : 340, (W - CARD) / 2 - 24))} : {left: 'max(3vw,calc(50vw - ' + CARD / 2 + 'px))', bottom: 'max(8px,env(safe-area-inset-bottom))', width: open ? 'min(560px,94vw)' : 'min(' + CARD + 'px,94vw)'}, open ? null : Object.assign({height: small ? '46px' : wide ? '220px' : '92px'}, wide ? {'justify-content': 'flex-end'} : null), size), o);
		/* over the battle: between the radio's lines and the suit's figure (fp-hud.js, in its own measure) */
		const k = Math.min(W / 1280, Hh / 720) * hk, top = Hh * 0.42 + (S().hud.radio * 20 - 4) * k, bottom = Math.max(200 * k, 60), right = touchOn() && S().touch.left, w = Math.max(190, Math.min(420, W * 0.3));
		ui.place(Object.assign({[right ? 'right' : 'left']: px(Math.max(8, 24 * k)), bottom: px(bottom), width: px(open ? Math.max(420, w) : w)}, open ? null : {'max-height': px(Math.max(40, Hh - bottom - top)), overflow: 'hidden', 'justify-content': 'flex-end'}, size), o) }
	addEventListener('resize', () => { if (room) place() });
	return X }
root.RiftFpChat = {make};
})(window);
