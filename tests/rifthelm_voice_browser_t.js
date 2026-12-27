/* Voice in real pages (docs/plan-flashpoint-stage-d.md Part D11, step 3): four Chromium pages (Playwright), each a frame closed off as the
   Rudolf OS desktop closes off a game's (no origin), with net.js and voice.js, through the Node relay on loopback: a wing of four,
   one of them in another star system. Tones stand for speech (Rudolf OS is to record the microphone; the game's frame cannot): coded as
   Opus, sent, put in order and played, then measured where they come out. Then through a line of 50 to 300 ms with pieces lost, and to a page that draws slowly.
     node tests/rifthelm_voice_browser_t.js [PORT]   (uses PORT and PORT+1) */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const {notice} = require('./notices.js');
const PORT = +(process.argv[2] || 8870), ROOT = path.join(__dirname, '..'), WWW = path.join(ROOT, 'apps/rudolf-rifthelm/www');
let P = 0, F = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 1200) : '')) } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const GAME = `<!doctype html><meta charset=utf-8><button id=go>go</button><script src=net.js></script><script src=voice.js></script><script>
const V = window.V = {said: 0, heard: [], no: [], marks: []}, ctx = V.ctx = new AudioContext({sampleRate: 48000});
V.join = (want, code, lag) => new Promise(res => {
 const S = V.S = RiftNet.room(RiftNet.ws('ws://127.0.0.1:${PORT + 1}/'), {ver: '1.0', want, code, size: 4, pilot: {name: 'P'}, voice: true});
 const E = V.E = RiftVoice.ears({now: () => ctx.currentTime}), W = V.W = RiftVoice.player(ctx, E), an = V.an = ctx.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = 0; W.out.connect(an);
 let due = 0; S.on('voice', m => { V.heard.push(m.f + ':' + m.ch); if (!lag) return E.hear(m); if (!m.e && Math.random() < lag[2]) return; due = Math.max(due, performance.now() + lag[0] + Math.random() * (lag[1] - lag[0])); setTimeout(() => E.hear(m), due - performance.now()) });
 S.on('voiceno', w => V.no.push(w)); S.on('room', c => res(c)); S.on('ready', () => res(S.id)); S.on('end', e => res(e.text));
 V.M = RiftVoice.mouth({send: (ch, n, a, e) => { V.said++; return S.speak(ch, n, a, e) }, changed: o => V.marks.push(o)});
 setInterval(() => { S.tick(); W.tick() }, 20);
});
/* a tone in place of the microphone's sound, as it would come: 20 ms at a time */
let hz = 0, ph = 0, t0 = 0, sent = 0; setInterval(() => { if (!hz) return; const want = Math.floor((performance.now() - t0) / 20); while (sent < want) { const f = new Float32Array(960); for (let i = 0; i < 960; i++) f[i] = .4 * Math.sin(ph += 2 * Math.PI * hz / 48000); V.M.feed(f); sent++ } }, 10);
V.tone = h => { hz = h; t0 = performance.now(); sent = 0 };
/* what comes out: the strongest frequency and its strength */
V.peak = () => { const a = new Float32Array(V.an.frequencyBinCount); V.an.getFloatFrequencyData(a); let b = 0; a.forEach((x, i) => { if (x > a[b]) b = i }); return {hz: Math.round(b * 48000 / 8192), db: Math.round(a[b])} };
/* a page that draws for so many ms at a time, with no more than a moment between */
V.busy = ms => { V.hold = ms; const f = () => { if (!V.hold) return; const t = performance.now(); while (performance.now() - t < V.hold); setTimeout(f, 4) }; f() };
/* how much of s seconds is speech as it was handed to be played (a busy page cannot measure its own sound) */
V.played = async s => { const S = [], st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (w) { S.push([Math.max(w, ctx.currentTime), this.buffer.duration]); return st.apply(this, arguments) }; const a = ctx.currentTime + 1, b = a + s; await new Promise(r => { const q = () => ctx.currentTime > b ? r() : setTimeout(q, 20); q() }); AudioBufferSourceNode.prototype.start = st; let t = a, n = 0; for (const [w, d] of S.sort((x, y) => x[0] - y[0])) { const p = Math.max(w, t), q = Math.min(w + d, b); if (q > p) { n += q - p; t = q } } return n / s };
/* and how much of ms is sound, in steps of 10 ms */
V.share = async ms => { const b = new Float32Array(480), end = performance.now() + ms, an = ctx.createAnalyser(); an.fftSize = 512; V.W.out.connect(an); const c = new Float32Array(512); let n = 0, k = 0; while (performance.now() < end) { await new Promise(r => setTimeout(r, 10)); an.getFloatTimeDomainData(c); n++; if (Math.max(...c) > 0.1) k++ } return k / n };
</script>`;
(async () => {
	const {serve} = await import(path.join(ROOT, 'tools/duel-relay/relay.mjs')), R = await serve({port: PORT + 1, host: '127.0.0.1'});
	const web = http.createServer((q, r) => { const u = q.url.split('?')[0], js = /^\/www\/(net|voice)\.js$/.exec(u); r.writeHead(200, {'content-type': js ? 'text/javascript' : 'text/html', 'access-control-allow-origin': '*', ...(u == '/www/' ? {'content-security-policy': 'sandbox allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock'} : {})}); r.end(js ? fs.readFileSync(path.join(WWW, js[1] + '.js')) : u == '/www/' ? GAME : '<!doctype html><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" allow="fullscreen; gamepad" src="/www/"></iframe>') }).listen(PORT, '127.0.0.1');
	const b = await chromium.launch({args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']}), errs = [], open = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/favicon|404|microphone is not allowed in this document/.test(m.text())) errs.push(m.text()) }); await p.goto('http://127.0.0.1:' + PORT + '/'); const f = p.frames().find(f => /www/.test(f.url())); await f.waitForFunction(() => window.V && window.RiftVoice); await f.click('#go'); await f.evaluate(() => V.ctx.resume()); return f };
	try {
		const A = await open(), B = await open(), C = await open(), D = await open();
		ok('1. the game\'s closed-off frame has Opus both ways', await A.evaluate(async () => origin == 'null' && await RiftVoice.can()));
		const mic = await A.evaluate(() => navigator.mediaDevices.getUserMedia({audio: true}).then(() => 'opened', e => e.name)); ok('2. ...and no microphone of its own (' + mic + ')', mic != 'opened', mic);
		const code = await A.evaluate(() => V.join('host')), ids = []; for (const f of [B, C]) ids.push(await f.evaluate(c => V.join('join', c), code)); ids.push(await D.evaluate(c => V.join('join', c, [50, 300, 0.05]), code)); await wait(300);
		for (const [f, at] of [[A, 1], [B, 1], [C, 2], [D, 1]]) await f.evaluate(at => { V.S.place(at); V.S.voiceOn(true); V.M.turn(true) }, at); await wait(200);
		ok('3. a wing of four, voice carried', ids.join() == '1,2,3' && await C.evaluate(() => V.S.voice), ids);
		await A.evaluate(() => { V.M.press('team'); V.tone(440) }); await wait(1500);
		const [pb, pc, pa] = await Promise.all([B, C, A].map(f => f.evaluate(() => V.peak()))), tb = await B.evaluate(() => V.E.talking()), sb = await B.evaluate(() => V.share(1500)), low = await B.evaluate(() => { for (let i = 0; i < 30; i++) V.E.duck(.016); return V.E.ducked });
		ok('4. the host speaks to the wing: heard by all of it as it was said (440 Hz), without gaps, and not by the speaker; who speaks is known, the game\'s sound goes down', Math.abs(pb.hz - 440) < 12 && Math.abs(pc.hz - 440) < 12 && pb.db > -30 && !(pa.db > -90) && sb > 0.97 && JSON.stringify(tb) == '[{"f":0,"ch":"team"}]' && low < 0.61, {pb, pc, pa, sb, tb, low});
		const sd = await D.evaluate(() => V.share(1500)), pd = await D.evaluate(() => V.peak()); ok('5. through 50 to 300 ms, uneven, with 5 in 100 lost: understood, with little missing (' + Math.round(sd * 100) + ' of 100)', sd > 0.8 && Math.abs(pd.hz - 440) < 12, {sd, pd, st: await D.evaluate(() => V.E.stats())});
		await A.evaluate(() => V.M.release()); await wait(900); const after = await B.evaluate(() => V.E.talking().length), sil = await B.evaluate(() => V.share(300)), marks = await A.evaluate(() => V.marks.join()); ok('6. the key let go: silence, nobody speaking, the mark gone', after == 0 && sil == 0 && marks == 'true,false', [after, sil, marks]);
		const nC = await C.evaluate(() => V.heard.length); await B.evaluate(() => { V.M.press('room'); V.tone(880) }); await A.evaluate(() => { V.M.press('team'); V.tone(440) }); await wait(1500);
		const two = await A.evaluate(() => V.peak()), hC = await C.evaluate(n => V.heard.slice(n), nC), dp = await D.evaluate(() => { const a = new Float32Array(V.an.frequencyBinCount); V.an.getFloatFrequencyData(a); const at = h => Math.max(...a.slice(Math.round(h * 8192 / 48000) - 2, Math.round(h * 8192 / 48000) + 3)); return [at(440), at(880), at(1500)].map(Math.round) });
		ok('7. two at once: one to the system, one to the wing: both heard together there; in another system only the wing\'s', Math.abs(two.hz - 880) < 12 && hC.length > 10 && hC.every(x => x == '0:team') && dp[0] > dp[2] + 20 && dp[1] > dp[2] + 20, {two, hC: [...new Set(hC)], dp});
		await D.evaluate(() => { V.E.mute(0, true); V.E.setLoud(1, 0) }); await wait(700); const quiet = await D.evaluate(() => V.share(300)); await D.evaluate(() => { V.E.mute(0, false); V.E.setLoud(1, 1) }); ok('8. one muted, one turned down to nothing: silence here', quiet == 0, quiet);
		const n1 = await D.evaluate(() => { V.S.voiceOn(false); return 0 }); await wait(300); const n2 = await D.evaluate(() => V.heard.length); await wait(400); const n3 = await D.evaluate(() => V.heard.length); await A.evaluate(() => V.S.silence(1, true)); await wait(400); ok('9. voice turned off: the relay sends no more; the host silences one: told so', n2 == n3 && (await B.evaluate(() => V.no)).includes('silenced'), [n1, n2, n3]);
		await A.evaluate(() => { V.M.release(); V.S.silence(1, false) }); await wait(600); await C.evaluate(() => V.ctx.suspend()); await wait(100); await B.evaluate(() => { V.M.press('team'); V.tone(880) }); await wait(1500); await B.evaluate(() => V.M.release()); await wait(300); await C.evaluate(() => V.ctx.resume()); const old = await C.evaluate(() => V.share(800)); await B.evaluate(() => { V.M.press('team'); V.tone(880) }); await wait(600); const live = await C.evaluate(() => V.share(500));
		ok('10. said while a page could not play: not heard afterwards; what comes next is', old == 0 && live > 0.95, [old, live]);
		await C.evaluate(() => V.busy(200)); await wait(2500); const slow = await C.evaluate(() => V.played(4)), st = await C.evaluate(() => V.E.stats()); await C.evaluate(() => { V.hold = 0 });
		ok('10a. to a page that draws slowly (0.2 s a picture): heard with little missing (' + Math.round(slow * 100) + ' of 100)', slow > 0.85, [slow, st]);
		ok('11. no errors', !errs.length, errs);
	} catch (e) { ok('(error) ' + e.stack, false, errs) }
	await b.close(); web.close(); R.server.close(); R.server.closeAllConnections && R.server.closeAllConnections();
	console.log(P + '/' + (P + F) + ' passed'); process.exit(F ? 1 : 0);
})();
