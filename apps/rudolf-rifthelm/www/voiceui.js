/* ===== Rifthelm and Flashpoint: voice on the screen =====
   docs/plan-flashpoint-stage-d.md Part D11, item 3. Made for both games, beside typed chat's screens (chatui.js): what is sent and
   played is voice.js's, who hears it the relay's, the microphone Rudolf OS's (the game kit's RG.mic).
   - Off until the player turns it on, in chat's open panel, where a sentence says who hears whom; off again when the room is left. On,
     the others are heard, and the microphone is asked for. Without one (refused, none there, a plain browser) one may still listen.
   - A key held talks, one for each channel; by choice the microphone stays open instead, and what is louder than the room's own noise
     goes to the team (never by itself to the other side). A touch button talks on the channel typed chat is on.
   - The mark: shown whenever the microphone is open, over every screen of the game, and lit with the channel while one is heard; the names
     of those who talk stand beside it. While the panel is open it is in the panel.
   - A name in the panel has a loudness of its own. Mute and Block (chatui.js) silence the voice too.
   - A key held as the keyboard goes elsewhere, or the page is hidden, lets go: nobody is heard without meaning it.
   Nothing said is kept. env: {T, RG, chat (chatui.js's), settings() ({mode: 'push' | 'open', vol, loud}), save(), codes(action) (the keys, mouse
     buttons ('mouse:3') and gamepad buttons ('pad:5') of 'talk' and 'talkRoom'), keyName(code), deaf() (a key is being bound: none
     talks), duck(k) (the game's own sound, 0..1), who: {kind: who hears}, labels: {channel: name}, coarse()}
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const V = isNode ? require('./voice.js') : root.RiftVoice;
const WORDS = {
	'Voice': {es: 'Voz', pt: 'Voz', fr: 'Voix', de: 'Sprache', ru: 'Голос', zh: '语音', ja: 'ボイス', ko: '음성'},
	'Turn voice on': {es: 'Activar la voz', pt: 'Ligar a voz', fr: 'Activer la voix', de: 'Sprache einschalten', ru: 'Включить голос', zh: '开启语音', ja: 'ボイスをオン', ko: '음성 켜기'},
	'Turn voice off': {es: 'Desactivar la voz', pt: 'Desligar a voz', fr: 'Désactiver la voix', de: 'Sprache ausschalten', ru: 'Выключить голос', zh: '关闭语音', ja: 'ボイスをオフ', ko: '음성 끄기'},
	'Use the microphone': {es: 'Usar el micrófono', pt: 'Usar o microfone', fr: 'Utiliser le micro', de: 'Mikrofon benutzen', ru: 'Включить микрофон', zh: '使用麦克风', ja: 'マイクを使う', ko: '마이크 사용'},
	'With voice on you hear the others who have it on. Team is heard by your whole wing, System by those of it in this star system.': {es: 'Con la voz activada oyes a quienes también la tienen. Equipo lo oye toda tu ala; Sistema, los que estén en este sistema estelar.', pt: 'Com a voz ligada você ouve quem também a ligou. Equipe é ouvida por toda a sua ala; Sistema, por quem dela está neste sistema estelar.', fr: 'Avec la voix, vous entendez ceux qui l’ont activée. Équipe : toute votre escadrille vous entend ; Système : ceux qui sont dans ce système stellaire.', de: 'Mit Sprache hörst du alle, die sie auch anhaben. Team hört deine ganze Staffel, System nur, wer von ihr in diesem Sternsystem ist.', ru: 'С голосом вы слышите тех, у кого он тоже включён. «Команду» слышит всё звено, «Систему» — те из него, кто в этой звёздной системе.', zh: '开启语音后，你能听到同样开启语音的人。“队伍”频道整个编队都能听到，“星系”频道只有本星系中的队友能听到。', ja: 'オンにすると、同じくオンにした人の声が聞こえます。「チーム」は編隊の全員に、「星系」はこの星系にいる編隊員に聞こえます。', ko: '음성을 켜면 음성을 켠 다른 사람의 말이 들립니다. 팀은 편대 전체가, 항성계는 이 항성계에 있는 편대원이 듣습니다.'},
	'With voice on you and the other pilot hear each other, once both have it on.': {es: 'Con la voz activada, tú y el otro piloto os oís cuando ambos la tenéis.', pt: 'Com a voz ligada, você e o outro piloto se ouvem quando ambos a ligaram.', fr: 'Avec la voix, vous et l’autre pilote vous entendez dès que vous l’avez activée tous les deux.', de: 'Mit Sprache hört ihr einander, du und der andere Pilot, sobald beide sie anhaben.', ru: 'Вы и другой пилот слышите друг друга, когда голос включён у обоих.', zh: '双方都开启语音后，你和对方飞行员可以互相听到。', ja: '両方がオンにすると、相手のパイロットと互いの声が聞こえます。', ko: '둘 다 음성을 켜면 상대 조종사와 서로의 말이 들립니다.'},
	'With voice on you hear the others who have it on. Team is heard by your own side only, Instance by everyone in the room, on both sides.': {es: 'Con la voz activada oyes a quienes también la tienen. Equipo lo oye solo tu bando; Instancia, toda la sala, de ambos bandos.', pt: 'Com a voz ligada você ouve quem também a ligou. Equipe é ouvida só pelo seu lado; Instância, por todos na sala, dos dois lados.', fr: 'Avec la voix, vous entendez ceux qui l’ont activée. Équipe : votre camp seulement vous entend ; Instance : toute la salle, dans les deux camps.', de: 'Mit Sprache hörst du alle, die sie auch anhaben. Team hört nur deine eigene Seite, Instanz alle im Raum, auf beiden Seiten.', ru: 'С голосом вы слышите тех, у кого он тоже включён. «Команду» слышит только ваша сторона, «Бой» — все в комнате, обе стороны.', zh: '开启语音后，你能听到同样开启语音的人。“队伍”频道只有己方能听到，“本局”频道房间内双方所有人都能听到。', ja: 'オンにすると、同じくオンにした人の声が聞こえます。「チーム」は自分の陣営だけに、「インスタンス」は部屋の全員、両陣営に聞こえます。', ko: '음성을 켜면 음성을 켠 다른 사람의 말이 들립니다. 팀은 우리 편만, 인스턴스는 방에 있는 양쪽 모두가 듣습니다.'},
	'Hold to talk: {k}': {es: 'Mantén pulsado para hablar: {k}', pt: 'Segure para falar: {k}', fr: 'Maintenir pour parler : {k}', de: 'Zum Sprechen halten: {k}', ru: 'Удерживайте, чтобы говорить: {k}', zh: '按住说话：{k}', ja: '押している間話せます：{k}', ko: '누르고 말하기: {k}'},
	'The microphone is open: your team hears you when you speak.': {es: 'El micrófono está abierto: tu equipo te oye cuando hablas.', pt: 'O microfone está aberto: sua equipe ouve você quando fala.', fr: 'Le micro est ouvert : votre équipe vous entend quand vous parlez.', de: 'Das Mikrofon ist offen: Dein Team hört dich, wenn du sprichst.', ru: 'Микрофон открыт: команда слышит вас, когда вы говорите.', zh: '麦克风已打开：你说话时队伍能听到。', ja: 'マイクがオンです。話すとチームに聞こえます。', ko: '마이크가 열려 있습니다. 말하면 팀이 듣습니다.'},
	'Without a microphone you can only listen.': {es: 'Sin micrófono solo puedes escuchar.', pt: 'Sem microfone você só pode ouvir.', fr: 'Sans micro, vous pouvez seulement écouter.', de: 'Ohne Mikrofon kannst du nur zuhören.', ru: 'Без микрофона можно только слушать.', zh: '没有麦克风时只能收听。', ja: 'マイクがないので、聞くことだけできます。', ko: '마이크가 없으면 들을 수만 있습니다.'},
	'MIC OPEN': {es: 'MICRO ABIERTO', pt: 'MICROFONE ABERTO', fr: 'MICRO OUVERT', de: 'MIKRO OFFEN', ru: 'МИКРОФОН ВКЛЮЧЁН', zh: '麦克风已打开', ja: 'マイク オン', ko: '마이크 켜짐'},
	'TALKING: {ch}': {es: 'HABLANDO: {ch}', pt: 'FALANDO: {ch}', fr: 'VOUS PARLEZ : {ch}', de: 'DU SPRICHST: {ch}', ru: 'ВЫ ГОВОРИТЕ: {ch}', zh: '正在说话：{ch}', ja: '発言中：{ch}', ko: '말하는 중: {ch}'},
	'TALK': {es: 'HABLAR', pt: 'FALAR', fr: 'PARLER', de: 'REDEN', ru: 'ГОВОРИТЬ', zh: '说话', ja: '話す', ko: '말하기'},
	'Talk to your team (hold)': {es: 'Hablar al equipo (mantener)', pt: 'Falar com a equipe (segurar)', fr: 'Parler à l’équipe (maintenir)', de: 'Mit dem Team sprechen (halten)', ru: 'Говорить с командой (удерживать)', zh: '对队伍说话（按住）', ja: 'チームに話す（長押し）', ko: '팀에게 말하기 (누르기)'},
	'Talk to the system (hold)': {es: 'Hablar al sistema (mantener)', pt: 'Falar com o sistema (segurar)', fr: 'Parler au système (maintenir)', de: 'Mit dem System sprechen (halten)', ru: 'Говорить с системой (удерживать)', zh: '对星系说话（按住）', ja: '星系に話す（長押し）', ko: '항성계에 말하기 (누르기)'},
	'Talk to the instance (hold)': {es: 'Hablar a la instancia (mantener)', pt: 'Falar com a instância (segurar)', fr: 'Parler à l’instance (maintenir)', de: 'Mit der Instanz sprechen (halten)', ru: 'Говорить со всем боем (удерживать)', zh: '对本局说话（按住）', ja: 'インスタンスに話す（長押し）', ko: '인스턴스에 말하기 (누르기)'},
	'How to talk': {es: 'Cómo hablar', pt: 'Como falar', fr: 'Façon de parler', de: 'So sprichst du', ru: 'Как говорить', zh: '说话方式', ja: '話し方', ko: '말하는 방법'},
	'Hold a key': {es: 'Mantener una tecla', pt: 'Segurar uma tecla', fr: 'Maintenir une touche', de: 'Taste halten', ru: 'Удерживать клавишу', zh: '按住按键', ja: 'キーを押している間', ko: '키를 누르는 동안'},
	'Open microphone': {es: 'Micrófono abierto', pt: 'Microfone aberto', fr: 'Micro ouvert', de: 'Offenes Mikrofon', ru: 'Открытый микрофон', zh: '麦克风常开', ja: 'マイク常時オン', ko: '마이크 항상 열기'},
	'Voice chat volume': {es: 'Volumen del chat de voz', pt: 'Volume do chat de voz', fr: 'Volume de la discussion vocale', de: 'Lautstärke des Sprachchats', ru: 'Громкость голосового чата', zh: '语音聊天音量', ja: 'ボイスチャットの音量', ko: '음성 채팅 음량'},
	'Voice is off until you turn it on in the open chat, and off again when you leave. With the microphone open, your team hears you whenever you speak.': {es: 'La voz está desactivada hasta que la actives en el chat abierto, y se desactiva al salir. Con el micrófono abierto, tu equipo te oye siempre que hablas.', pt: 'A voz fica desligada até você ligá-la no chat aberto, e desliga de novo ao sair. Com o microfone aberto, sua equipe ouve você sempre que fala.', fr: 'La voix reste coupée jusqu’à ce que vous l’activiez dans la discussion ouverte, et se coupe quand vous partez. Micro ouvert, votre équipe vous entend dès que vous parlez.', de: 'Sprache ist aus, bis du sie im offenen Chat einschaltest, und wieder aus, wenn du gehst. Bei offenem Mikrofon hört dein Team dich, wann immer du sprichst.', ru: 'Голос выключен, пока вы не включите его в открытом чате, и снова выключается при выходе. С открытым микрофоном команда слышит вас всегда, когда вы говорите.', zh: '语音默认关闭，需在打开的聊天中开启，离开后会再次关闭。麦克风常开时，你一说话队伍就能听到。', ja: 'ボイスは、開いたチャットでオンにするまでオフで、抜けるとまたオフになります。マイク常時オンでは、話すたびにチームに聞こえます。', ko: '음성은 열린 채팅에서 켤 때까지 꺼져 있고, 나가면 다시 꺼집니다. 마이크를 항상 열어 두면 말할 때마다 팀이 듣습니다.'},
	'Loudness': {es: 'Volumen', pt: 'Volume', fr: 'Volume', de: 'Lautstärke', ru: 'Громкость', zh: '音量', ja: '音量', ko: '음량'},
	'Mute and Block silence their voice too.': {es: 'Silenciar y Bloquear también callan su voz.', pt: 'Silenciar e Bloquear também calam a voz da pessoa.', fr: 'Masquer et Bloquer coupent aussi sa voix.', de: 'Ausblenden und Blockieren schalten auch die Stimme stumm.', ru: '«Скрыть» и «Заблокировать» отключают и голос.', zh: '静音和屏蔽也会让对方的语音静音。', ja: 'ミュートとブロックは声も消します。', ko: '숨기기와 차단은 음성도 끕니다.'},
	'Chat is on: {k} to write, or to turn voice on.': {es: 'El chat está activo: {k} para escribir o activar la voz.', pt: 'O chat está ativo: {k} para escrever ou ligar a voz.', fr: 'La discussion est ouverte : {k} pour écrire ou activer la voix.', de: 'Der Chat ist an: {k} zum Schreiben oder um Sprache einzuschalten.', ru: 'Чат включён: {k} — написать или включить голос.', zh: '聊天已开启：按 {k} 输入或开启语音。', ja: 'チャットが使えます：{k} で入力、またはボイスをオン。', ko: '채팅 사용 가능: {k} 키로 입력하거나 음성을 켭니다.'},
	'Voice is off: open the chat to turn it on.': {es: 'La voz está desactivada: abre el chat para activarla.', pt: 'A voz está desligada: abra o chat para ligá-la.', fr: 'La voix est coupée : ouvrez la discussion pour l’activer.', de: 'Sprache ist aus: Öffne den Chat, um sie einzuschalten.', ru: 'Голос выключен: откройте чат, чтобы включить его.', zh: '语音已关闭：打开聊天即可开启。', ja: 'ボイスはオフです。チャットを開いてオンにできます。', ko: '음성이 꺼져 있습니다. 채팅을 열어 켜세요.'},
	'Rudolf OS does not let this game use the microphone: you can only listen. Settings, App permissions, changes that.': {es: 'Rudolf OS no permite que este juego use el micrófono: solo puedes escuchar. Se cambia en Ajustes, permisos de aplicaciones.', pt: 'O Rudolf OS não deixa este jogo usar o microfone: você só pode ouvir. Isso muda em Configurações, permissões de aplicativos.', fr: 'Rudolf OS n’autorise pas ce jeu à utiliser le micro : vous pouvez seulement écouter. Cela se change dans Paramètres, autorisations des applications.', de: 'Rudolf OS lässt dieses Spiel das Mikrofon nicht benutzen: Du kannst nur zuhören. Ändern lässt sich das in den Einstellungen unter App-Berechtigungen.', ru: 'Rudolf OS не разрешает этой игре микрофон: можно только слушать. Это меняется в настройках, в разрешениях приложений.', zh: 'Rudolf OS 不允许此游戏使用麦克风：你只能收听。可在设置的应用权限中更改。', ja: 'Rudolf OS がこのゲームのマイク使用を許可していないため、聞くことだけできます。設定のアプリの権限で変更できます。', ko: 'Rudolf OS가 이 게임의 마이크 사용을 허용하지 않아 들을 수만 있습니다. 설정의 앱 권한에서 바꿀 수 있습니다.'},
	'No microphone was found: you can only listen.': {es: 'No se encontró ningún micrófono: solo puedes escuchar.', pt: 'Nenhum microfone encontrado: você só pode ouvir.', fr: 'Aucun micro trouvé : vous pouvez seulement écouter.', de: 'Kein Mikrofon gefunden: Du kannst nur zuhören.', ru: 'Микрофон не найден: можно только слушать.', zh: '未找到麦克风：你只能收听。', ja: 'マイクが見つかりません。聞くことだけできます。', ko: '마이크를 찾을 수 없어 들을 수만 있습니다.'},
	'The microphone could not be opened: you can only listen.': {es: 'No se pudo abrir el micrófono: solo puedes escuchar.', pt: 'Não foi possível abrir o microfone: você só pode ouvir.', fr: 'Le micro n’a pas pu être ouvert : vous pouvez seulement écouter.', de: 'Das Mikrofon ließ sich nicht öffnen: Du kannst nur zuhören.', ru: 'Не удалось открыть микрофон: можно только слушать.', zh: '无法打开麦克风：你只能收听。', ja: 'マイクを開けませんでした。聞くことだけできます。', ko: '마이크를 열 수 없어 들을 수만 있습니다.'},
	'Four are speaking already: wait a moment.': {es: 'Ya hablan cuatro: espera un momento.', pt: 'Quatro já estão falando: espere um momento.', fr: 'Quatre personnes parlent déjà : attendez un instant.', de: 'Es sprechen schon vier: Warte einen Moment.', ru: 'Уже говорят четверо: подождите немного.', zh: '已有四人在说话：请稍候。', ja: 'すでに4人が話しています。少し待ってください。', ko: '이미 네 명이 말하고 있습니다. 잠시 기다리세요.'},
	'The host has silenced you: you can hear, not speak.': {es: 'El anfitrión te ha silenciado: puedes oír, pero no hablar.', pt: 'O anfitrião silenciou você: pode ouvir, mas não falar.', fr: 'L’hôte vous a réduit au silence : vous pouvez entendre, pas parler.', de: 'Der Gastgeber hat dich stummgeschaltet: Du kannst hören, nicht sprechen.', ru: 'Ведущий лишил вас слова: можно слушать, но не говорить.', zh: '主机已将你禁言：可以收听，不能说话。', ja: 'ホストに発言を止められています。聞くことはできます。', ko: '호스트가 발언을 막았습니다. 들을 수만 있습니다.'},
	'You have no side yet: talk to the instance.': {es: 'Aún no tienes bando: habla a la instancia.', pt: 'Ainda não tem um lado: fale com a instância.', fr: 'Vous n’avez pas encore de camp : parlez à l’instance.', de: 'Du hast noch keine Seite: Sprich mit der Instanz.', ru: 'У вас ещё нет стороны: говорите со всем боем.', zh: '你还没有加入任何一方：请对本局说话。', ja: 'まだ陣営がありません。インスタンスに話してください。', ko: '아직 편이 없습니다. 인스턴스에 말하세요.'}
};

/* ---------- the open microphone: is somebody speaking? ----------
   heard(sound) -> true while they are. Louder than the quietest of the last few seconds (the room's own noise: a fan, a street) by
   far enough, and for a moment after, so that a word's end and the pause to the next are not cut off. */
const GATE = {least: 0.012, over: 2.6, hold: 0.7, back: 5 /* blocks of a second the quietest is looked for in */};
function gate() {
	let t = 0, until = -1, cur = 1, at = 0; const past = [];
	return {heard(f) {
		let e = 0; for (let i = 0; i < f.length; i++) e += f[i] * f[i]; const l = Math.sqrt(e / (f.length || 1)), d = f.length / V.VOICE.rate;
		t += d; cur = Math.min(cur, l); if (t - at >= 1) { past.push(cur); if (past.length > GATE.back) past.shift(); cur = 1; at = t }
		const floor = Math.min(cur, ...past);
		if (l > Math.max(GATE.least, floor * GATE.over)) until = t + GATE.hold;
		return t < until;
	}};
}

/* a microphone, drawn here */
const MIC = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="5.5" y="1" width="5" height="8.5" rx="2.5" fill="currentColor"/><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5V15M5.5 15h5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

function create(env) {
	const T = env.T, RG = env.RG, Mic = RG.mic || {can: false}, chat = env.chat, doc = document, U = {on: false}, mk = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
	let R = null, can = false, ctx = null, E = null, W = null, M = null, G = null, timer = 0, asking = false, sig = '', drawn = 0, ducked = 1, hush = -1e9, said = {}, pre = [], late = -1e9, tried = -1e9, C = {talk: [], talkRoom: []};
	const seats = new Map(), held = new Map();   /* held: what is pressed (a key's code, 'touch') -> its channel */
	V.can().then(y => { can = y });
	const now = () => performance.now() / 1000, S = () => env.settings(), channels = () => chat.channels(), main = () => channels().includes('team') ? 'team' : 'room';
	/* a note once in a while: an open microphone would say it every second */
	const note = (text, vars) => { if (now() - (said[text] || -1e9) < (S().mode == 'open' ? 20 : 2)) return; said[text] = now(); chat.note(text, vars) };

	/* ---------- the mark, and the panel's part ---------- */
	const mark = mk('div', 'vo-mark'), mic = mk('span', 'vo-mic'), word = mk('span'), who = mk('span', 'vo-who'), row = mk('div', 'vo-row'), turn = mk('button', 'vo-turn'), more = mk('button', 'vo-more'), hint = mk('p', 'ch-hint'), tb = mk('button', 'ch-talk');
	mic.innerHTML = MIC; mic.append(word); mic.setAttribute('role', 'status'); mark.append(mic, who); mark.hidden = true; turn.type = more.type = tb.type = 'button';
	row.append(turn, more); chat.slot.append(row, hint); doc.body.append(mark); chat.mark = mark; chat.el.append(tb); tb.hidden = true;
	turn.onclick = () => U.on ? U.turn(false) : U.turn(true); more.onclick = () => openMic();
	/* a name's own loudness, in chat's menu for it */
	chat.extra = (seat, menu) => {
		if (!U.on) return; const l = mk('label', 'vo-loud', T('Loudness')), r = mk('input'), o = mk('output'); r.type = 'range'; r.min = 0; r.max = V.VOICE.loud * 100; r.step = 10; r.value = Math.round(E.loud(seat) * 100); o.textContent = r.value + '%';
		r.oninput = () => { E.setLoud(seat, r.value / 100); o.textContent = r.value + '%' }; r.onchange = () => env.save(); l.append(r, o); menu.append(l, mk('p', 'ch-hint', T('Mute and Block silence their voice too.')));
	};

	/* ---------- the room ---------- */
	/* r: {N (net.js's), kind, names() (seat -> name)}, or null */
	U.room = r => { U.turn(false); R = r; said = {}; if (r) { r.N.on('voice', m => { if (R === r && E) E.hear(m) }); r.N.on('voiceno', w => { if (R === r) refused(w) }) } draw(true) };
	U.can = () => !!(R && can && R.N.voice && !R.N.ended);
	U.mic = () => !!Mic.active;
	U.turn = on => {
		on = !!on; if (on === U.on || on && !U.can()) return;
		U.on = on; held.clear();
		if (!on) {
			if (M) M.turn(false); if (Mic.active || asking) Mic.off(); if (R) R.N.voiceOn(false);
			clearInterval(timer); timer = 0; if (W) W.close(); if (ctx) ctx.close().catch(() => {}); ctx = E = W = M = G = null; seats.clear(); pre = []; duck(1); draw(true); return;
		}
		const N = R.N;
		try { ctx = new (root.AudioContext || root.webkitAudioContext)({sampleRate: V.VOICE.rate}); ctx.resume().catch(() => {}) } catch (e) { U.on = false; return }
		const c = ctx; E = V.ears({now: () => c.currentTime, muted: s => chat.muted(s), loud: S().loud, save: l => { S().loud = l }}); W = V.player(ctx, E); G = gate(); hush = -1e9;
		M = V.mouth({channels: channels(), send: (ch, n, a, last) => N.speak(ch, n, a, last), changed: open => { if (!open) { quiet(); draw() } }});
		M.turn(true); N.voiceOn(true); late = now(); timer = setInterval(step, 20);
		openMic(); draw(true);
	};
	/* asked for from a click: Rudolf OS then asks the player, the first time */
	async function openMic() {
		if (!U.on || asking || Mic.active) return; if (!Mic.can) return draw(true);
		asking = true; draw(true); const m = M, r = await Mic.on(); asking = false;
		if (M !== m) { if (r.ok && !U.on) Mic.off(); return }   /* (turned off, or the room left, while the player was asked) */
		if (!r.ok) { said = {}; why(r.error) }   /* (asked for by a click: always answered) */ else quiet();
		draw(true);
	}
	const why = e => { if (e == 'refused' || e == 'not allowed') note('Rudolf OS does not let this game use the microphone: you can only listen. Settings, App permissions, changes that.'); else if (e == 'no microphone') note('No microphone was found: you can only listen.'); else if (e != 'off' && e != 'away' && e != 'idle') note('The microphone could not be opened: you can only listen.') };
	if (RG.on) RG.on('mic', m => { if (!U.on) return; if (!m.open && !m.talking && M) M.release(true); if (m.why && !asking && (!m.on || !m.open)) why(m.why); draw() });
	/* whether Rudolf OS is to hand over sound: while a key talks, or always with the microphone open */
	function quiet() { if (!U.on || !Mic.active) return; const want = !!M.channel || S().mode == 'open' && !doc.hidden; if (want === Mic.talking) return;
		if (want && !M.channel) { if (now() - tried < 2) return; tried = now() }   /* (an open microphone Rudolf OS has closed, the screen locked say, is not asked for again and again) */
		Mic.talk(want) }
	Mic.onsound = f => {
		if (!M || !U.on) return; if (held.size) { pre = []; return void M.feed(f) }
		if (S().mode != 'open') return void M.feed(f);
		const heard = G.heard(f);
		if (!heard || now() < hush) { pre.push(f); if (pre.length > 8) pre.shift(); if (M.open) M.release(); return }
		/* (the moment before a word is what tells that it was one: sent with it) */
		if (!M.open) { if (!M.press(main())) return; for (const p of pre) M.feed(p); pre = []; draw() }
		M.feed(f);
	};
	function refused(w) {
		if (!U.on || w != 'busy' && w != 'silenced' && w != 'side') return;
		hush = now() + (w == 'busy' ? 1 : 10); M.release(true);
		note(w == 'busy' ? 'Four are speaking already: wait a moment.' : w == 'side' ? 'You have no side yet: talk to the instance.' : 'The host has silenced you: you can hear, not speak.');
	}

	/* ---------- talking: a key, a mouse or gamepad button, or a finger, held ---------- */
	const talkOn = () => { const ch = [...held.values()].pop(); if (!ch) { if (M) M.release(); quiet(); draw(); return } M.press(ch); quiet(); draw() };
	/* id: what holds it; ch: 'team', 'room', or null: the channel typed chat is on */
	U.hold = (id, down, ch) => {
		if (!down) { if (held.delete(id)) talkOn(); return false }
		if (held.has(id)) return true; if (!U.can()) return false;
		if (!U.on) { note('Voice is off: open the chat to turn it on.'); return true }
		if (!Mic.active) { note('Without a microphone you can only listen.'); return true }
		if (ctx.state != 'running') ctx.resume().catch(() => {});
		ch = ch || chat.channel(); held.set(id, channels().includes(ch) ? ch : main()); talkOn(); return true;
	};
	const letGo = () => { if (!held.size) { quiet(); return } held.clear(); talkOn() };
	const codes = () => { C = {talk: env.codes('talk').filter(Boolean), talkRoom: env.codes('talkRoom').filter(Boolean)} };   /* (read when drawn, not at every key) */
	const which = c => C.talk.includes(c) ? 'team' : C.talkRoom.includes(c) ? 'room' : null;
	const writes = t => t && t.matches && t.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select');
	root.addEventListener('keydown', e => { if (!R || chat.isOpen() || env.deaf() || writes(e.target)) return; const ch = which(e.code); if (!ch) return; if (held.has(e.code)) return e.preventDefault(); if (!e.repeat && U.hold(e.code, true, ch)) e.preventDefault() }, true);
	root.addEventListener('keyup', e => U.hold(e.code, false), true);
	const ours = e => R && e.button > 0 && which('mouse:' + e.button);
	root.addEventListener('mousedown', e => { const ch = ours(e); if (ch && !env.deaf() && U.hold('mouse:' + e.button, true, ch)) e.preventDefault() }, true);
	root.addEventListener('mouseup', e => { if (held.has('mouse:' + e.button)) e.preventDefault(); U.hold('mouse:' + e.button, false) }, true);
	root.addEventListener('blur', letGo); doc.addEventListener('visibilitychange', () => { if (doc.hidden) letGo() });
	tb.onpointerdown = e => { e.preventDefault(); try { tb.setPointerCapture(e.pointerId) } catch (x) {} U.hold('touch', true) }; tb.onpointerup = tb.onpointercancel = tb.onlostpointercapture = () => U.hold('touch', false); tb.oncontextmenu = e => e.preventDefault();
	function pads() {
		let gp = null; try { gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) } catch (e) {}
		for (const [a, ch] of [['talk', 'team'], ['talkRoom', 'room']]) for (const c of C[a]) { if (!String(c).startsWith('pad:')) continue; const n = c.slice(4), ax = /^axis(\d+)([+-])$/.exec(n), b = gp && !ax && gp.buttons[+n], v = gp && ax ? gp.axes[+ax[1]] || 0 : 0, down = ax ? (ax[2] == '+' ? v > 0.5 : v < -0.5) : !!(b && (b.pressed || b.value > 0.5)); if (down !== held.has(c)) { if (!down || !env.deaf()) U.hold(c, down, ch) } }
		for (const c of [...held.keys()]) if (String(c).startsWith('pad:') && !which(c)) U.hold(c, false);
	}

	/* ---------- twenty times a second and more ---------- */
	const duck = k => { if (Math.abs(k - ducked) > 0.005 || k == 1 && ducked != 1) { ducked = k; env.duck(k) } };
	function step() {
		if (!R || R.N.ended) return U.turn(false);
		const t = now(), dt = Math.min(0.2, t - late); late = t;
		const N = R.names(); for (const s of [...seats.keys()]) if (!N.has(s)) { seats.delete(s); E.left(s); W.left(s) }
		for (const [s, n] of N) if (seats.get(s) !== n) { if (seats.has(s)) { E.left(s); W.left(s) } seats.set(s, n); E.sit(s, n) }
		pads(); W.tick(); W.out.gain.value = S().vol / 100; duck(S().vol ? E.duck(dt) : 1);
		if (t - drawn > 0.1) { quiet(); draw() }
	}
	/* what the mark says: 'talking', 'open' or null */
	U.state = () => !U.on || !Mic.open ? null : M.open ? 'talking' : 'open';
	U.talking = () => U.on ? E.talking() : [];
	const label = ch => T(env.labels[ch] || ch);
	function draw(force) {
		drawn = now(); codes(); const st = U.state(), L = U.talking().slice(0, 6).map(x => [chat.called(x.f), x.ch]), open = chat.isOpen(), on = U.can(), S0 = S(), ch = M && M.channel;
		const keys = a => C[a].filter(c => !/^wheel/.test(c)).map(c => env.keyName(c).replace(/^(🖱|🎮) /u, '')).join(' / ');
		const s = JSON.stringify([on, U.on, st, ch, L, open, asking, Mic.can, Mic.active, S0.mode, T('Voice'), C, chat.button, env.coarse(), chat.channel(), R && R.kind]);
		if (!force && s === sig) return; sig = s;
		mic.hidden = !st; mic.classList.toggle('on', st == 'talking'); word.textContent = st == 'talking' ? T('TALKING: {ch}', {ch: label(ch)}) : T('MIC OPEN');
		who.textContent = ''; for (const [n, c] of L) { const x = mk('span', 'vo-one vo-' + c); x.append(mk('bdi', '', n), ' · ' + label(c)); who.append(x) }
		const was = mark.hidden, at = mark.parentNode; mark.hidden = !st && !L.length;
		if (open) { if (mark.parentNode !== chat.slot) chat.slot.prepend(mark) } else if (mark.parentNode !== doc.body) doc.body.append(mark);
		chat.voiced = on; chat.slot.hidden = !open || !on; turn.textContent = T(U.on ? 'Turn voice off' : 'Turn voice on'); turn.setAttribute('aria-pressed', U.on);
		more.hidden = !(U.on && Mic.can && !Mic.active); more.disabled = asking; more.textContent = T('Use the microphone');
		const two = channels().length > 1, k = [['talk', main()], ...(two ? [['talkRoom', 'room']] : [])].map(([a, c]) => [keys(a) || (two ? '' : keys('talkRoom')), c]).filter(x => x[0]).map(([a, c]) => a + (two ? ' (' + label(c) + ')' : '')).join(', ');
		hint.textContent = !U.on ? T(env.who[R && R.kind] || '') : asking ? '…' : !Mic.active ? T('Without a microphone you can only listen.') : (S0.mode == 'open' ? T('The microphone is open: your team hears you when you speak.') + ' ' : '') + (k ? T('Hold to talk: {k}', {k}) : '');
		tb.hidden = !(U.on && Mic.active && chat.button && !open && env.coarse()); tb.textContent = T('TALK') + ' · ' + label(chat.channel()); tb.classList.toggle('on', held.has('touch'));
		if (force || was !== mark.hidden || at !== mark.parentNode) chat.replace();
	}
	U.draw = draw;
	return U;
}
/* the settings' group, from anything: how one talks, the volume, and each speaker's own loudness by name */
const DEFAULTS = () => ({mode: 'push', vol: 100, loud: []});
function sanitise(x) {
	x = x && typeof x == 'object' ? x : {}; const n = v => typeof v == 'number' && isFinite(v);
	return {mode: x.mode == 'open' ? 'open' : 'push', vol: n(x.vol) ? Math.max(0, Math.min(100, Math.round(x.vol))) : 100,
		loud: (Array.isArray(x.loud) ? x.loud : []).filter(p => Array.isArray(p) && typeof p[0] == 'string' && p[0] && p[0].length <= 40 && n(p[1]) && p[1] >= 0 && p[1] <= V.VOICE.loud).map(p => [p[0], Math.round(p[1] * 100) / 100]).slice(-V.VOICE.names)};
}
if (!isNode && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftVoiceUI = {WORDS, GATE, gate, create, DEFAULTS, sanitise};
if (isNode) module.exports = RiftVoiceUI; else root.RiftVoiceUI = RiftVoiceUI;
})(typeof window != 'undefined' ? window : globalThis);
