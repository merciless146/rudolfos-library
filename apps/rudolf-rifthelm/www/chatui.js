/* ===== Rifthelm and Flashpoint: chat on the screen (0.9.112) =====
   docs/plan-flashpoint-stage-d.md Part D11, items 2 and 8. The page's part of typed chat: the last lines over the HUD, the line
   one writes in, the channel, and mute and block on names. What is said comes through net.js (S.say, 'chat', 'chatno'); who sees
   what is chat.js's (the book). Either game makes one of these and gives it a room at a time.
   - Everything others wrote goes in as textContent: a line is text, never markup, and no link is made of one.
   - While the line is open every key is the line's: none reaches the ship or the soldier. Keys that come to the page beside the
     line (Rudolf OS's Chromium desktop sends them on when the keyboard is off the game's frame, gamekit 1.7.1) are written into it
     here. The key that opened it, or closed it, held down, does nothing more. A key let go is always passed on, so that a
     thruster held as the line opened stops when its key is let go.
   - The game goes on behind it: nothing here pauses anything.
   env: {T(text, vars), lang(), settings() ({filter, blocked}), save(names), cue(name), want(on) (the page's keys wanted while the
     keyboard is elsewhere), opened(), closed(focus), may() (may the line open now), labels: {channel: name}, who(kind, channel): who reads it, a text or [text, vars],
     nameless (what somebody without a name is called), hide() (true: everyone but oneself is shown as nameless() says; blocks still go by the name)}
   room({N, kind, me(), names() (seat -> name), off() (true: this player has chat off in this room: no line is shown, kept or written), silent(seat), silence(seat, on) (a host's, to silence somebody for everyone)}) starts one; room(null) ends it. GPL-2.0-or-later.
   Voice's screens (voiceui.js) stand in it: slot, their part of the open panel; mark; extra(seat, menu), a name's own loudness. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Ch = isNode ? require('./chat.js') : root.RiftChat;
const WORDS = {
	'Chat': {es: 'Chat', pt: 'Chat', fr: 'Discussion', de: 'Chat', ru: 'Чат', zh: '聊天', ja: 'チャット', ko: '채팅'},
	'CHAT': {es: 'CHAT', pt: 'CHAT', fr: 'CHAT', de: 'CHAT', ru: 'ЧАТ', zh: '聊天', ja: 'チャット', ko: '채팅'},
	'Chat: write a line': {es: 'Chat: escribir', pt: 'Chat: escrever', fr: 'Discussion : écrire', de: 'Chat: schreiben', ru: 'Чат: написать', zh: '聊天：输入', ja: 'チャット：入力', ko: '채팅: 입력'},
	'Chat: change channel': {es: 'Chat: cambiar de canal', pt: 'Chat: mudar de canal', fr: 'Discussion : changer de canal', de: 'Chat: Kanal wechseln', ru: 'Чат: сменить канал', zh: '聊天：切换频道', ja: 'チャット：チャンネル切替', ko: '채팅: 채널 바꾸기'},
	'System': {es: 'Sistema', pt: 'Sistema', fr: 'Système', de: 'System', ru: 'Система', zh: '星系', ja: '星系', ko: '항성계'},
	'Team': {es: 'Equipo', pt: 'Equipe', fr: 'Équipe', de: 'Team', ru: 'Команда', zh: '队伍', ja: 'チーム', ko: '팀'},
	'Read by the pilots of your wing in this star system.': {es: 'Lo leen los pilotos de tu ala en este sistema estelar.', pt: 'Lido pelos pilotos da sua ala neste sistema estelar.', fr: 'Lu par les pilotes de votre escadrille dans ce système stellaire.', de: 'Lesen die Piloten deiner Staffel in diesem Sternsystem.', ru: 'Читают пилоты вашего звена в этой звёздной системе.', zh: '本星系中你编队的飞行员可以看到。', ja: 'この星系にいる編隊のパイロットが読めます。', ko: '이 항성계에 있는 편대 조종사들이 읽습니다.'},
	'Read by the pilots of your wing in this star system: {name}.': {es: 'Lo leen los pilotos de tu ala en este sistema estelar: {name}.', pt: 'Lido pelos pilotos da sua ala neste sistema estelar: {name}.', fr: 'Lu par les pilotes de votre escadrille dans ce système stellaire : {name}.', de: 'Lesen die Piloten deiner Staffel in diesem Sternsystem: {name}.', ru: 'Читают пилоты вашего звена в этой звёздной системе: {name}.', zh: '本星系（{name}）中你编队的飞行员可以看到。', ja: 'この星系（{name}）にいる編隊のパイロットが読めます。', ko: '이 항성계({name})에 있는 편대 조종사들이 읽습니다.'},
	'Read by your whole wing, wherever they are.': {es: 'Lo lee toda tu ala, esté donde esté.', pt: 'Lido por toda a sua ala, onde quer que esteja.', fr: 'Lu par toute votre escadrille, où qu’elle soit.', de: 'Liest deine ganze Staffel, wo sie auch ist.', ru: 'Читает всё ваше звено, где бы оно ни было.', zh: '你的整个编队都可以看到，无论身在何处。', ja: 'どこにいても、編隊の全員が読めます。', ko: '어디에 있든 편대 전체가 읽습니다.'},
	'Instance': {es: 'Instancia', pt: 'Instância', fr: 'Instance', de: 'Instanz', ru: 'Бой', zh: '本局', ja: 'インスタンス', ko: '인스턴스'},
	'Read by everyone in the room, on both sides.': {es: 'Lo lee toda la sala, de ambos bandos.', pt: 'Lido por todos na sala, dos dois lados.', fr: 'Lu par toute la salle, dans les deux camps.', de: 'Lesen alle im Raum, auf beiden Seiten.', ru: 'Читают все в комнате, обе стороны.', zh: '房间内双方所有人都可以看到。', ja: '部屋の全員、両陣営が読めます。', ko: '방에 있는 양쪽 모두가 읽습니다.'},
	'Read by your own side only.': {es: 'Solo lo lee tu bando.', pt: 'Lido só pelo seu lado.', fr: 'Lu par votre camp seulement.', de: 'Liest nur deine eigene Seite.', ru: 'Читает только ваша сторона.', zh: '只有己方可以看到。', ja: '自分の陣営だけが読めます。', ko: '우리 편만 읽습니다.'},
	'You have no side yet: write to the instance.': {es: 'Aún no tienes bando: escribe en la instancia.', pt: 'Ainda não tem um lado: escreva na instância.', fr: 'Vous n’avez pas encore de camp : écrivez dans l’instance.', de: 'Du hast noch keine Seite: Schreib in die Instanz.', ru: 'У вас ещё нет стороны: пишите в канал боя.', zh: '你还没有加入任何一方：请在本局频道发言。', ja: 'まだ陣営がありません。インスタンスに書いてください。', ko: '아직 편이 없습니다. 인스턴스에 쓰세요.'},
	'Read by the other pilot.': {es: 'Lo lee el otro piloto.', pt: 'Lido pelo outro piloto.', fr: 'Lu par l’autre pilote.', de: 'Liest der andere Pilot.', ru: 'Читает другой пилот.', zh: '对方飞行员可以看到。', ja: '相手のパイロットが読めます。', ko: '상대 조종사가 읽습니다.'},
	'The other pilot': {es: 'El otro piloto', pt: 'O outro piloto', fr: 'L’autre pilote', de: 'Der andere Pilot', ru: 'Другой пилот', zh: '对方飞行员', ja: '相手のパイロット', ko: '상대 조종사'},
	'You': {es: 'Tú', pt: 'Você', fr: 'Vous', de: 'Du', ru: 'Вы', zh: '你', ja: 'あなた', ko: '나'},
	'Your line': {es: 'Tu mensaje', pt: 'Sua mensagem', fr: 'Votre message', de: 'Deine Nachricht', ru: 'Ваше сообщение', zh: '你的消息', ja: 'メッセージ', ko: '메시지'},
	'Channel: {ch}': {es: 'Canal: {ch}', pt: 'Canal: {ch}', fr: 'Canal : {ch}', de: 'Kanal: {ch}', ru: 'Канал: {ch}', zh: '频道：{ch}', ja: 'チャンネル：{ch}', ko: '채널: {ch}'},
	'Send': {es: 'Enviar', pt: 'Enviar', fr: 'Envoyer', de: 'Senden', ru: 'Отправить', zh: '发送', ja: '送信', ko: '보내기'},
	'Close': {es: 'Cerrar', pt: 'Fechar', fr: 'Fermer', de: 'Schließen', ru: 'Закрыть', zh: '关闭', ja: '閉じる', ko: '닫기'},
	'Enter sends, Tab changes the channel, Esc closes.': {es: 'Intro envía, Tab cambia de canal, Esc cierra.', pt: 'Enter envia, Tab muda de canal, Esc fecha.', fr: 'Entrée envoie, Tab change de canal, Échap ferme.', de: 'Enter sendet, Tab wechselt den Kanal, Esc schließt.', ru: 'Enter — отправить, Tab — сменить канал, Esc — закрыть.', zh: 'Enter 发送，Tab 切换频道，Esc 关闭。', ja: 'Enter で送信、Tab でチャンネル切替、Esc で閉じます。', ko: 'Enter로 보내기, Tab으로 채널 바꾸기, Esc로 닫기.'},
	'Enter sends, Esc closes.': {es: 'Intro envía, Esc cierra.', pt: 'Enter envia, Esc fecha.', fr: 'Entrée envoie, Échap ferme.', de: 'Enter sendet, Esc schließt.', ru: 'Enter — отправить, Esc — закрыть.', zh: 'Enter 发送，Esc 关闭。', ja: 'Enter で送信、Esc で閉じます。', ko: 'Enter로 보내기, Esc로 닫기.'},
	'Chat is on: {k} to write.': {es: 'El chat está activo: {k} para escribir.', pt: 'O chat está ativo: {k} para escrever.', fr: 'La discussion est ouverte : {k} pour écrire.', de: 'Der Chat ist an: {k} zum Schreiben.', ru: 'Чат включён: {k} — написать.', zh: '聊天已开启：按 {k} 输入。', ja: 'チャットが使えます：{k} で入力。', ko: '채팅 사용 가능: {k} 키로 입력.'},
	'One line a second: send it again.': {es: 'Una línea por segundo: envíala otra vez.', pt: 'Uma linha por segundo: envie de novo.', fr: 'Une ligne par seconde : renvoyez-la.', de: 'Eine Zeile pro Sekunde: sende sie noch einmal.', ru: 'Одна строка в секунду: отправьте ещё раз.', zh: '每秒一条：请再次发送。', ja: '1秒に1行です。もう一度送信してください。', ko: '1초에 한 줄입니다. 다시 보내세요.'},
	'The host has silenced you: you can read, not write.': {es: 'El anfitrión te ha silenciado: puedes leer, pero no escribir.', pt: 'O anfitrião silenciou você: pode ler, mas não escrever.', fr: 'L’hôte vous a réduit au silence : vous pouvez lire, pas écrire.', de: 'Der Gastgeber hat dich stummgeschaltet: Du kannst lesen, nicht schreiben.', ru: 'Ведущий лишил вас слова: можно читать, но не писать.', zh: '主机已将你禁言：可以阅读，不能发言。', ja: 'ホストに発言を止められています。読むことはできます。', ko: '호스트가 발언을 막았습니다. 읽을 수만 있습니다.'},
	'Your last line was not sent.': {es: 'Tu última línea no se envió.', pt: 'Sua última linha não foi enviada.', fr: 'Votre dernière ligne n’a pas été envoyée.', de: 'Deine letzte Zeile wurde nicht gesendet.', ru: 'Последняя строка не отправлена.', zh: '你的上一条消息未发送。', ja: '最後の行は送信されませんでした。', ko: '마지막 줄이 전송되지 않았습니다.'},
	'Mute': {es: 'Silenciar', pt: 'Silenciar', fr: 'Masquer', de: 'Ausblenden', ru: 'Скрыть', zh: '静音', ja: 'ミュート', ko: '숨기기'},
	'Unmute': {es: 'Dejar de silenciar', pt: 'Reativar', fr: 'Ne plus masquer', de: 'Wieder einblenden', ru: 'Показывать', zh: '取消静音', ja: 'ミュート解除', ko: '숨기기 해제'},
	'Block': {es: 'Bloquear', pt: 'Bloquear', fr: 'Bloquer', de: 'Blockieren', ru: 'Заблокировать', zh: '屏蔽', ja: 'ブロック', ko: '차단'},
	'Unblock': {es: 'Desbloquear', pt: 'Desbloquear', fr: 'Débloquer', de: 'Freigeben', ru: 'Разблокировать', zh: '取消屏蔽', ja: 'ブロック解除', ko: '차단 해제'},
	'muted': {es: 'silenciado', pt: 'silenciado', fr: 'masqué', de: 'ausgeblendet', ru: 'скрыт', zh: '已静音', ja: 'ミュート中', ko: '숨김'},
	'blocked': {es: 'bloqueado', pt: 'bloqueado', fr: 'bloqué', de: 'blockiert', ru: 'заблокирован', zh: '已屏蔽', ja: 'ブロック中', ko: '차단됨'},
	'Silence for everyone': {es: 'Silenciar para todos', pt: 'Silenciar para todos', fr: 'Réduire au silence pour tous', de: 'Für alle stummschalten', ru: 'Лишить слова', zh: '禁言', ja: '全員に対して発言停止', ko: '모두에게 발언 금지'},
	'Let them write': {es: 'Dejar que escriba', pt: 'Deixar escrever', fr: 'Laisser écrire', de: 'Wieder schreiben lassen', ru: 'Вернуть слово', zh: '允许发言', ja: '発言を許可', ko: '발언 허용'},
	'Mute hides what they write until they leave; Block, always, by their name. Only on your screen: they are not told.': {es: 'Silenciar oculta lo que escribe hasta que se vaya; Bloquear, siempre, por su nombre. Solo en tu pantalla: no se le avisa.', pt: 'Silenciar oculta o que a pessoa escreve até ela sair; Bloquear, sempre, pelo nome. Só na sua tela: ela não é avisada.', fr: 'Masquer cache ce que la personne écrit jusqu’à son départ ; Bloquer, toujours, d’après son nom. Sur votre écran seulement : elle n’en sait rien.', de: 'Ausblenden verbirgt, was jemand schreibt, bis er geht; Blockieren immer, nach dem Namen. Nur auf deinem Bildschirm: Er erfährt es nicht.', ru: '«Скрыть» прячет сообщения игрока, пока он не уйдёт; «Заблокировать» — всегда, по имени. Только на вашем экране: игроку об этом не сообщают.', zh: '静音会隐藏对方的消息，直到其离开；屏蔽则按名字始终隐藏。仅影响你的屏幕，对方不会收到通知。', ja: 'ミュートは相手が抜けるまで、ブロックは名前でずっと、書いたものを隠します。自分の画面だけで、相手には知らされません。', ko: '숨기기는 상대가 나갈 때까지, 차단은 이름을 기준으로 계속 글을 가립니다. 내 화면에서만 적용되며 상대에게 알리지 않습니다.'},
	'Filter profanity in chat': {es: 'Filtrar palabrotas en el chat', pt: 'Filtrar palavrões no chat', fr: 'Filtrer les grossièretés dans la discussion', de: 'Schimpfwörter im Chat filtern', ru: 'Скрывать брань в чате', zh: '过滤聊天中的脏话', ja: 'チャットの不適切な言葉を隠す', ko: '채팅 욕설 가리기'},
	'Hides rude words and names on your screen only, in all nine languages. What others see does not change.': {es: 'Oculta palabras y nombres groseros solo en tu pantalla, en los nueve idiomas. Lo que ven los demás no cambia.', pt: 'Oculta palavras e nomes grosseiros só na sua tela, nos nove idiomas. O que os outros veem não muda.', fr: 'Cache les mots et les noms grossiers sur votre écran seulement, dans les neuf langues. Ce que voient les autres ne change pas.', de: 'Verbirgt grobe Wörter und Namen nur auf deinem Bildschirm, in allen neun Sprachen. Was andere sehen, ändert sich nicht.', ru: 'Скрывает грубые слова и имена только на вашем экране, на всех девяти языках. Для других ничего не меняется.', zh: '仅在你的屏幕上隐藏九种语言中的粗俗词语和名字。其他人看到的内容不变。', ja: '9つの言語の乱暴な言葉や名前を、自分の画面だけで隠します。ほかの人の表示は変わりません。', ko: '아홉 개 언어의 거친 말과 이름을 내 화면에서만 가립니다. 다른 사람이 보는 내용은 그대로입니다.'},
	'Blocked players': {es: 'Jugadores bloqueados', pt: 'Jogadores bloqueados', fr: 'Joueurs bloqués', de: 'Blockierte Spieler', ru: 'Заблокированные игроки', zh: '已屏蔽的玩家', ja: 'ブロック中のプレイヤー', ko: '차단한 플레이어'},
	'Nobody. Block someone by their name in the chat.': {es: 'Nadie. Bloquea a alguien por su nombre en el chat.', pt: 'Ninguém. Bloqueie alguém pelo nome no chat.', fr: 'Personne. Bloquez quelqu’un par son nom dans la discussion.', de: 'Niemand. Blockiere jemanden im Chat über seinen Namen.', ru: 'Никого. Заблокировать можно по имени в чате.', zh: '无。可在聊天中点按名字屏蔽某人。', ja: 'なし。チャットの名前からブロックできます。', ko: '없음. 채팅에서 이름을 눌러 차단할 수 있습니다.'}
};
/* a star's id as a place the relay takes (protocol.mjs atOk: 1 to 24 letters, digits and ._:-): the ids themselves have commas and
   strokes, and are refused, which would put every pilot in one place. The same star gives the same place in every game, and it is
   only ever compared */
function placeOf(id) {
	let a = 0x811c9dc5, b = 0x9e3779b9; const s = String(id);
	for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x5bd1e995) >>> 0; b = (b ^ (b >>> 15)) >>> 0 }
	return 's' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}
/* a key written into a field that has not the keyboard: the text and where the caret is after it, or null for a key that writes nothing */
function typed(v, from, to, key) {
	if ([...String(key)].length == 1) return {v: v.slice(0, from) + key + v.slice(to), at: from + key.length};
	const back = i => i > 1 && /[\udc00-\udfff]/.test(v[i - 1]) ? 2 : 1, fore = /[\ud800-\udbff]/.test(v[to] || '') ? 2 : 1;
	if (key == 'Backspace') { const a = from < to ? from : Math.max(0, from - back(from)); return {v: v.slice(0, a) + v.slice(to), at: a} }
	if (key == 'Delete') return {v: v.slice(0, from) + v.slice(from < to ? to : to + fore), at: from};
	if (key == 'ArrowLeft') return {v, at: from < to ? from : Math.max(0, from - back(from))};
	if (key == 'ArrowRight') return {v, at: from < to ? to : Math.min(v.length, to + fore)};
	if (key == 'Home') return {v, at: 0};
	if (key == 'End') return {v, at: v.length};
	return null;
}

function create(el, env) {
	const doc = el.ownerDocument, T = env.T, U = {el, mark: null, extra: null, voiced: false, button: false}, mk = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
	const btn = (cls, fn) => { const b = mk('button', cls); b.type = 'button'; b.onclick = fn; return b };
	let R = null, B = null, open = false, sel = null, sig = '', note = null, psig = '', held = null, drop = null, pos = '';
	const log = mk('div', 'ch-log'), who = mk('div', 'ch-who'), menu = mk('div', 'ch-menu'), row = mk('div', 'ch-row'), hint = mk('p', 'ch-hint'), st = mk('p', 'ch-note'), slot = U.slot = mk('div', 'ch-voice');
	log.setAttribute('role', 'log'); st.setAttribute('role', 'status');
	const chan = btn('ch-chan', () => { B.next(); show(); input.focus() }), input = mk('input', 'ch-in'), go = btn('ch-send', () => submit()), shut = btn('ch-shut', () => U.close()), call = btn('ch-open', () => U.open());
	input.type = 'text'; input.id = 'chatIn'; input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('enterkeyhint', 'send');
	row.append(chan, input, go, shut); el.append(log, who, menu, slot, row, hint, st, call); el.hidden = true;

	/* ---------- the room ---------- */
	U.room = r => {
		if (open) U.close(false); R = r; B = null; sel = null; sig = ''; note = null; input.value = ''; log.textContent = '';
		if (!r) { el.hidden = true; return }
		const S = env.settings();
		B = Ch.book({kind: r.kind, lang: env.lang, filtering: () => env.settings().filter !== false, blocked: S.blocked, save: names => env.save(names), now: env.now});
		if (B.channels.length > 1) B.pick('team');   /* (friends flying together: the wing first) */
		r.N.on('chat', m => { if (R !== r || off()) return; seats(); const l = B.hear(m); if (l && !l.mine) env.cue('line'); show() });
		r.N.on('chatno', why => { if (R !== r || off()) return; U.note(why == 'silenced' ? 'The host has silenced you: you can read, not write.' : why == 'fast' ? 'One line a second: send it again.' : why == 'side' ? 'You have no side yet: write to the instance.' : 'Your last line was not sent.') });
	};
	/* who sits where, as the game knows it now: a seat with another name is another player, and no longer muted */
	const at = new Map();
	function seats() {
		B.me = R.me(); const now = R.names();
		for (const s of [...at.keys()]) if (!now.has(s)) { at.delete(s); B.left(s); if (sel === s) sel = null }
		for (const [s, n] of now) if (at.get(s) !== n) { if (at.has(s)) B.left(s); at.set(s, n); B.sit(s, n) }
	}
	const hid = () => !!(env.hide && env.hide() && env.nameless), called = s => s === B.me ? T('You') : (hid() ? '' : B.name(s)) || (env.nameless ? env.nameless(s) : '?');
	const off = () => !!(R && R.off && R.off());
	U.live = () => !!(R && !off() && R.N.chat && R.N.state == 'ready' && !R.N.ended);
	U.isOpen = () => open;
	/* the others in the room, for a screen of the game's own; what may be done about each */
	U.people = () => { if (!U.live()) return []; seats(); return [...at.keys()].filter(s => s !== B.me).map(s => Object.assign({seat: s, name: called(s), muted: B.isMuted(s), blocked: B.isBlocked(s), named: !!at.get(s)}, R.silence ? {silent: R.silent(s)} : null)) };
	/* for voice (voiceui.js), which has the same channels, names, mute and block */
	U.channels = () => B ? B.channels : ['room']; U.channel = () => B ? B.channel : 'room'; U.called = s => B ? called(s) : ''; U.muted = s => !!B && B.isMuted(s);
	U.pick = ch => { if (B) { B.pick(ch); show() } };
	U.mute = (s, on) => { if (B) { B.mute(s, on); show() } };
	U.block = (s, on) => { if (B) { B.block(s, on); show() } };
	U.unblock = name => { if (B) { B.unblock(name); show() } };
	U.note = (text, vars) => { note = {text, vars, at: Date.now()}; show() };

	/* ---------- the line ---------- */
	U.open = next => {
		if (open || !U.live() || !env.may()) return false;
		seats(); if (next) B.next(); open = true; pressed = false; sel = null; held = last; input.value = ''; note = null; el.hidden = false; show();
		env.opened(); env.want(true); input.focus(); log.scrollTop = log.scrollHeight; return true;
	};
	/* a finger that opened it by a button of the game's is let go over the panel, which now lies there: the click that makes is no press of
	   what is under it (the panel's own ✕, say). Only what was pressed in the panel since it opened counts */
	let pressed = false; el.addEventListener('pointerdown', () => { pressed = true }, true);
	el.addEventListener('click', e => { if (open && !pressed && e.isTrusted && e.detail) { e.preventDefault(); e.stopImmediatePropagation() } }, true);
	/* focus: false when something else has taken the keyboard already */
	U.close = focus => { if (!open) return; open = false; sel = null; drop = last; input.value = ''; input.blur(); env.want(false); show(); env.closed(focus !== false) };
	function submit() {
		const w = B.write(input.value); if (!w) return U.close();
		if (w.no) return U.note('One line a second: send it again.');
		if (!R.N.say(w.ch, w.s)) return U.note('Your last line was not sent.');
		U.close();
	}
	/* 200 characters, counted as the relay counts them; not in the middle of a character being composed */
	const trim = () => { const a = [...input.value]; if (a.length > Ch.CHAT.chars) input.value = a.slice(0, Ch.CHAT.chars).join('') };
	input.oninput = e => { if (!e.isComposing) trim() }; input.addEventListener('compositionend', trim);
	/* the keys of the line: true when the key was one of them */
	function lineKey(e) {
		if (e.isComposing || e.keyCode == 229) return false;
		if (e.repeat && held && e.code == held) return true; held = null;
		if (e.key == 'Enter') { if (!e.repeat) submit(); return true }
		if (e.key == 'Escape') { U.close(); return true }
		if (e.key == 'Tab' && !e.shiftKey && B.channels.length > 1) { B.next(); show(); return true }
		return false;
	}
	let last = null;   /* (the key last pressed: the one that opened or closed the line) */
	const inside = t => t && t.nodeType == 1 && el.contains(t);
	root.addEventListener('keydown', e => {
		if (!open) { if (drop && e.repeat && e.code == drop) { e.preventDefault(); e.stopImmediatePropagation(); return } if (!e.repeat) drop = null; last = e.code; return }
		last = e.code; if (inside(e.target) && e.isTrusted) return;   /* (its own handlers, below) */
		e.preventDefault(); e.stopImmediatePropagation();
		if (lineKey(e) || e.ctrlKey || e.metaKey) return;
		const t = typed(input.value, input.selectionStart, input.selectionEnd, e.key); if (!t) return;
		input.value = t.v; trim(); input.setSelectionRange(Math.min(t.at, input.value.length), Math.min(t.at, input.value.length));
	}, true);
	input.addEventListener('keydown', e => { if (lineKey(e)) e.preventDefault() });
	el.addEventListener('keydown', e => { if (e.target !== input && e.key == 'Escape' && open) { e.preventDefault(); U.close() } e.stopPropagation() });   /* (nor do the keys of its buttons fly the ship) */

	/* ---------- drawing ---------- */
	function people() {
		who.textContent = ''; menu.textContent = '';
		for (const p of U.people()) {
			const b = btn('ch-name' + (p.muted ? ' off' : ''), () => { sel = sel === p.seat ? null : p.seat; show(true); const x = (sel === null ? who : menu).querySelector('button'); if (x) x.focus() });
			b.append(mk('bdi', '', p.name)); if (p.muted) b.append(' · ' + T(p.blocked ? 'blocked' : 'muted')); b.dataset.seat = p.seat; b.setAttribute('aria-expanded', sel === p.seat); who.append(b);
			if (sel !== p.seat) continue;
			const act = (text, fn) => { const m = btn('ch-act', () => { fn(); sel = null; show(true); input.focus() }); m.textContent = T(text); menu.append(m) };
			if (!p.blocked) act(p.muted ? 'Unmute' : 'Mute', () => B.mute(p.seat, !p.muted));
			if (p.named) act(p.blocked ? 'Unblock' : 'Block', () => B.block(p.seat, !p.blocked));
			if (R.silence) act(p.silent ? 'Let them write' : 'Silence for everyone', () => R.silence(p.seat, !p.silent));
			if (U.extra) U.extra(p.seat, menu);
			menu.append(mk('p', 'ch-hint', T('Mute hides what they write until they leave; Block, always, by their name. Only on your screen: they are not told.')));
		}
	}
	function show(force) {
		if (!B) return;
		if (note && Date.now() - note.at > 6000) note = null;
		const live = U.live(), L = !live ? [] : open ? B.lines().slice(-40) : U.stay ? B.lines().slice(-(U.max || 6)) : B.recent(U.max || 6), P = open ? U.people() : [];
		const reads = env.who(R.kind, B.channel);   /* (who reads this channel: a text, or [text, {what stands in it}]: a wing's System channel names the system) */
		const s = JSON.stringify([open, live, hid(), env.lang(), B.channel, sel, reads, note && note.text, L.map(l => [l.n, l.who, l.s]), P, !!U.button]);
		if (!force && s === sig) return; sig = s;
		el.classList.toggle('open', open); el.hidden = !live;
		/* (a line already there and the same stays as it is: a screen reader says each once, and the place scrolled to is kept) */
		const end = log.scrollHeight - log.scrollTop - log.clientHeight < 24, had = new Map([...log.children].map(p => [p.dataset.k, p])), keep = new Set();
		for (const l of L) { const by = l.mine ? T('You') : (hid() ? '' : l.who) || called(l.f), tag = '[' + T(env.labels[l.ch] || l.ch) + '] ', k = l.n + tag + by + '\n' + l.s; let p = had.get(k); keep.add(k);
			if (!p) { p = mk('p', 'ch-l ch-' + l.ch); p.dataset.k = k; p.append(mk('span', 'ch-tag', tag), mk('bdi', 'ch-by', by), ': ', mk('bdi', 'ch-s', l.s)) }
			const i = keep.size - 1, now = log.children[i]; if (now !== p) log.insertBefore(p, now || null) }
		for (const p of [...log.children]) if (!keep.has(p.dataset.k)) p.remove();
		if (end || !open) log.scrollTop = log.scrollHeight;
		const ps = JSON.stringify([P, sel, env.lang()]); if (force || ps !== psig) { psig = ps; people() }
		who.hidden = !open || !P.length; menu.hidden = sel === null; row.hidden = hint.hidden = !open; slot.hidden = !open || !U.voiced; call.hidden = open || !U.button;
		st.hidden = !note; st.textContent = note ? T(note.text, note.vars) : '';
		const ch = T(env.labels[B.channel] || B.channel), more = B.channels.length > 1;
		chan.textContent = ch; chan.className = 'ch-chan ch-' + B.channel; chan.disabled = !more; chan.setAttribute('aria-label', T('Channel: {ch}', {ch}));
		input.setAttribute('aria-label', T('Your line')); input.placeholder = T('Your line'); go.textContent = T('Send'); shut.textContent = '✕'; shut.setAttribute('aria-label', T('Close')); call.textContent = T('Chat');
		hint.textContent = (Array.isArray(reads) ? T(reads[0], reads[1]) : T(reads)) + ' ' + T(more ? 'Enter sends, Tab changes the channel, Esc closes.' : 'Enter sends, Esc closes.');
	}
	/* where it stands: css values; button: whether it has a button of its own; max: how many lines while closed; stay: they stay, however old */
	U.place = (css, o) => { U.button = !!(o && o.button); U.max = o && o.max; U.stay = !!(o && o.stay); at0 = css; const k = JSON.stringify([css, o]); if (k === pos) return; pos = k; put() };
	/* voice's mark (U.mark), while the line is closed: at the foot of the lines' own place, which stand that much higher, so that it is as clear of
	   the rest of the screen as they are; over every card, since it says that the microphone is open. With the line open it is in the panel.
	   In a strip (.dock) it stands over the strip's buttons, or, where that is as low as they are (a phone), under them, the strip that much higher */
	const FOOT = 30; let at0 = null;
	function put() {
		if (!at0) return; const css = Object.assign({}, at0), m = U.mark, on = m && !m.hidden && !open, less = v => 'calc(' + v + ' - ' + FOOT + 'px)', strip = el.classList.contains('dock'), low = strip && parseFloat(css.height) < 60;
		if (on) {
			const c = {'font-size': css['font-size'] || ''}, right = css.right !== undefined || strip && !low; c[right ? 'right' : 'left'] = strip && !low ? css.left : right ? css.right : css.left;
			if (css.top !== undefined) { c.top = 'calc(' + css.top + ' + ' + css.height + ' - ' + (FOOT - 4) + 'px)'; css.height = less(css.height) }
			else { c.bottom = strip && !low ? 'calc(' + css.bottom + ' + 50px)' : css.bottom; if (!strip || low) { css.bottom = 'calc(' + css.bottom + ' + ' + FOOT + 'px)'; if (css['max-height']) css['max-height'] = less(css['max-height']) } }
			m.style.cssText = ''; for (const k in c) m.style.setProperty(k, c[k]);
		} else if (m) m.style.cssText = '';
		if (open && !css['max-height']) css['max-height'] = css.top !== undefined ? '100vh' : 'calc(100vh - (' + (css.bottom || '0px') + ') - 12px)';   /* (a room full of names, on a small screen: it scrolls) */
		el.classList.toggle('voiced', !!on); el.classList.toggle('low', low); doc.body.classList.toggle('ch-voiced', !!on); el.style.cssText = ''; for (const c in css) el.style.setProperty(c, css[c]);
	}
	U.replace = put;
	/* a few times a second: lines whose time is up go, a room that ended closes */
	U.step = () => { if (!R) return; if (open && (!U.live() || !env.may())) U.close(false); show() };
	return U;
}
if (!isNode && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftChatUI = {WORDS, placeOf, typed, create};
if (isNode) module.exports = RiftChatUI; else root.RiftChatUI = RiftChatUI;
})(typeof window != 'undefined' ? window : globalThis);
