/* Sequencer in Chromium (Playwright), as the Rudolf OS desktop opens it: a sandboxed frame (allow-scripts allow-forms
   allow-modals allow-downloads, no storage of its own) in a page that answers the kit's messages like the desktop does.
   Notes are drawn with the mouse, played, and saved as MIDI, WAV and MP3; the files are read back by the page and by ffprobe
   where there is one.
     node tests/sequencer_browser_t.js [PORT]      (needs: playwright; python3 for the file server) */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn, spawnSync} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8197), TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'sq-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = require(path.join(TOP, 'apps/rudolf-sequencer/www/song.js'));

fs.cpSync(path.join(TOP, 'apps/rudolf-sequencer/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.MSGS=[];
addEventListener('message',e=>{const f=document.getElementById('f');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;MSGS.push(m.op);
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:/theme=dark/.test(location.search),reduceFlash:false});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}});
window.send=o=>document.getElementById('f').contentWindow.postMessage(Object.assign({rudolfGame:1},o),'*');
document.getElementById('f').src='www/index.html'+location.search;</script>`);

(async () => {
	const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}); await sleep(700);
	const br = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']}), ctx = await br.newContext({viewport: {width: 1200, height: 760}, acceptDownloads: true}), pg = await ctx.newPage(), errs = [];
	pg.on('console', m => { if (m.type() == 'error' && !notice(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e)));
	try {
		await pg.goto(`http://127.0.0.1:${PORT}/desk.html?theme=dark`);
		const fr = () => pg.frames().find(f => f.url().includes('/www/index.html'));
		for (let i = 0; i < 80 && !(fr() && await fr().evaluate(() => !!window.__seq).catch(() => false)); i++) await sleep(100);
		const f = fr(), st = () => f.evaluate(() => __seq.state()), song = () => f.evaluate(() => __seq.song());
		const box = await (await f.$('#cv')).boundingBox(), geo = () => f.evaluate(() => Object.assign(__seq.geo(), {sl: document.getElementById('roll').scrollLeft, st: document.getElementById('roll').scrollTop}));
		/* the middle of a cell of the grid, on the screen */
		const at = async (t, n) => { const g = await geo(); return [box.x + g.KEYW + t * g.beatW - g.sl + 2, box.y + g.RULER + g.rows.indexOf(n) * g.rowH - g.st + g.rowH / 2] };

		/* ---------- it opens ---------- */
		const a = await f.evaluate(() => ({n: __seq.song().notes.length, title: __seq.song().title, insts: document.querySelectorAll('.inst').length, dark: document.documentElement.classList.contains('dark'), px: (() => { const c = document.getElementById('cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const seen = new Set(); for (let i = 0; i < d.length; i += 4 * 97) seen.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); return seen.size })()}));
		ok('1. it opens in the desktop\'s frame with a first song, all the instruments and the grid drawn', a.n > 50 && a.title == 'First steps' && a.insts == R.INSTRUMENTS.length && a.dark && a.px > 8, a);

		/* ---------- drawing with the mouse ---------- */
		await f.evaluate(() => { __seq.set(__seq.R.fresh()); __seq.pick('lead') }); await sleep(100);
		let [x, y] = await at(0, 67); await pg.mouse.click(x, y);
		[x, y] = await at(1, 69); await pg.mouse.move(x, y); await pg.mouse.down(); const [x2] = await at(2.75, 69); await pg.mouse.move(x2, y, {steps: 4}); await pg.mouse.up();
		let s = await song();
		ok('2. a press draws a note on the instrument picked; a drag gives it its length', s.notes.length == 2 && s.notes[0].i == 'lead' && s.notes[0].n == 67 && s.notes[0].t == 0 && s.notes[0].d == 0.25 && s.notes[1].n == 69 && s.notes[1].t == 1 && s.notes[1].d == 2, s.notes);
		[x, y] = await at(1.2, 69); await pg.mouse.move(x, y); await pg.mouse.down(); const [x3, y3] = await at(2.2, 72); await pg.mouse.move(x3, y3, {steps: 4}); await pg.mouse.up(); s = await song();
		ok('3. a note is dragged to another time and pitch', s.notes[1].n == 72 && s.notes[1].t == 2 && s.notes[1].d == 2, s.notes);
		[x, y] = await at(0.05, 67); await pg.mouse.click(x, y, {button: 'right'}); s = await song();
		ok('4. the right button rubs a note out', s.notes.length == 1, s.notes);
		await pg.keyboard.press('Control+z'); const u1 = (await song()).notes.length; await pg.keyboard.press('Control+y'); const u2 = (await song()).notes.length;
		ok('5. undo and redo', u1 == 2 && u2 == 1, [u1, u2]);
		/* the drums have rows of their own */
		await f.click('.inst[data-id=drums] .nm'); await sleep(100); [x, y] = await at(0, 36); await pg.mouse.click(x, y); [x, y] = await at(1, 38); await pg.mouse.click(x, y); s = await song();
		ok('6. the drum kit has a row for each drum', s.notes.filter(n => n.i == 'drums').map(n => n.n).join() == '36,38' && (await geo()).rows.length == R.DRUMS.length, s.notes);
		/* select all, copy, paste at the start line; the arrows move */
		await f.click('.inst[data-id=lead] .nm'); await f.focus('#roll'); await pg.keyboard.press('Control+a'); await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowRight'); s = await song();
		const lead = s.notes.find(n => n.i == 'lead');
		ok('7. Ctrl+A and the arrows move the notes shown (the drums stay)', lead.n == 73 && lead.t == 2.25 && s.notes.filter(n => n.i == 'drums')[0].t == 0, s.notes);

		/* ---------- playing ---------- */
		await f.evaluate(() => { const S = __seq.R.fresh(); S.bpm = 240; for (let i = 0; i < 8; i++) S.notes.push({i: i % 2 ? 'pluck' : 'bass', n: i % 2 ? 72 : 40, t: i * 0.5, d: 0.5, v: 0.9}); S.notes.push({i: 'drums', n: 36, t: 0, d: 0.25, v: 1}, {i: 'pad', n: 60, t: 0, d: 4, v: 0.7}, {i: 'pad', n: 64, t: 0, d: 4, v: 0.7}); __seq.set(S) });
		await f.click('#play'); await sleep(500); const p1 = await st(); await sleep(900); const p2 = await st();
		ok('8. Play plays: the audio clock runs and the line moves, then it stops at the end of the last bar', p1.playing && p1.pos > 0.5 && p1.ctx == 'running' && !p2.playing, [p1, p2]);
		await f.click('#loop'); await f.click('#play'); await sleep(1700); const p3 = await st(); await pg.keyboard.press('Space'); await sleep(100); const p4 = await st();
		ok('9. with Loop it goes round; Space stops it', p3.playing && p3.pos < 4.2 && !p4.playing, [p3, p4]);

		/* ---------- the files ---------- */
		const files = {};
		for (const kind of ['mid', 'wav', 'mp3']) { const [dl] = await Promise.all([pg.waitForEvent('download', {timeout: 60000}), f.evaluate(k => { document.querySelector('#fileBtn').click(); document.querySelector('[data-cmd=' + k + ']').click() }, kind)]); const p = path.join(W, 'out.' + kind); await dl.saveAs(p); files[kind] = {name: dl.suggestedFilename(), bytes: new Uint8Array(fs.readFileSync(p)), p} }
		const want = JSON.stringify((await song()).notes);
		const mid = R.fromMidi(files.mid.bytes);
		ok('10. Save as MIDI gives a MIDI file with the same notes on the same instruments', files.mid.name == 'Untitled.mid' && R.kindOf(files.mid.bytes) == 'mid' && mid.own && mid.notes.length == 11 && mid.bpm == 240 && mid.notes.filter(n => n.i == 'pad').length == 2, [files.mid.name, mid.notes.length]);
		const wv = files.wav.bytes, dv = new DataView(wv.buffer, wv.byteOffset), secs = (dv.getUint32(40, true)) / 4 / 44100; let peak = 0, sum = 0; for (let i = 44; i < 44 + dv.getUint32(40, true); i += 2) { const v = Math.abs(dv.getInt16(i, true)) / 32768; if (v > peak) peak = v; sum += v * v }
		ok('11. Save as WAV gives sound: stereo, 16 bits, 44.1 kHz, as long as the song and its ring, heard and not clipped', R.kindOf(wv) == 'wav' && dv.getUint16(22, true) == 2 && dv.getUint32(24, true) == 44100 && dv.getUint16(34, true) == 16 && Math.abs(secs - (1 + R.TAIL)) < 0.05 && peak > 0.1 && peak <= 0.99 && Math.sqrt(sum / (secs * 88200)) > 0.01, [secs, peak]);
		ok('12. and the song is inside it: the same notes come back', JSON.stringify(R.songInWav(wv).notes) == want);
		const m3 = files.mp3.bytes, tag = 10 + (m3[6] << 21 | m3[7] << 14 | m3[8] << 7 | m3[9]);
		ok('13. Save as MP3 gives an MP3 (its tag, then frames of MPEG-1 layer 3), far smaller than the WAV, with the song inside', R.kindOf(m3) == 'mp3' && m3[tag] == 255 && (m3[tag + 1] & 0xFE) == 0xFA && m3.length < wv.length / 4 && m3.length > 20000 && JSON.stringify(R.songInMp3(m3).notes) == want, [m3.length, wv.length, m3[tag], m3[tag + 1]]);
		const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,format_name:stream=codec_name,channels,sample_rate', '-of', 'json', files.mp3.p], {encoding: 'utf8'});
		if (probe.status === 0) { const j = JSON.parse(probe.stdout); ok('14. another program reads the MP3 as sound of the same length (ffprobe)', j.streams[0].codec_name == 'mp3' && j.streams[0].channels == 2 && Math.abs(+j.format.duration - secs) < 0.15, j) } else ok('14. (ffprobe is not here: skipped)', true);

		/* ---------- opening them again ---------- */
		for (const [k, kind] of [[15, 'mp3'], [16, 'wav'], [17, 'mid']]) { await f.evaluate(() => __seq.set(__seq.R.fresh())); await f.setInputFiles('#file', files[kind].p); await sleep(400); const o = await song(), msg = await f.evaluate(() => document.getElementById('msg').textContent);
			ok(k + '. Open reads the ' + kind.toUpperCase() + ' back as the song', kind == 'mid' ? o.notes.length == 11 && o.bpm == 240 : JSON.stringify(o.notes) == want && o.bpm == 240, [o.notes.length, msg]) }
		fs.writeFileSync(path.join(W, 'other.wav'), R.toWav(new Float32Array(100), new Float32Array(100), 44100)); await f.setInputFiles('#file', path.join(W, 'other.wav')); await sleep(300);
		const m2 = await f.evaluate(() => [document.getElementById('msg').textContent, __seq.song().notes.length]);
		ok('18. a WAV from elsewhere is refused in plain words, and the song stays', /no notes/.test(m2[0]) && m2[1] == 11, m2);

		/* ---------- kept by the desktop ---------- */
		await sleep(1000); const saved = await pg.evaluate(() => SAVES['rudolf-sequencer']);
		ok('19. the song being worked on is kept by the desktop, and is there when the app opens again', saved && saved.notes.length == 11, saved && saved.notes.length);
		await pg.evaluate(() => { document.getElementById('f').src = 'www/index.html' }); await sleep(300); for (let i = 0; i < 80 && !(fr() && await fr().evaluate(() => !!window.__seq).catch(() => false)); i++) await sleep(100);
		ok('20. opened again', (await fr().evaluate(() => __seq.song().notes.length)) == 11);
		ok('21. no errors', !errs.length, errs);
	} catch (e) { ok('threw', false, String(e.stack || e)) }
	await br.close(); srv.kill();
	console.log(`${P} passed, ${F} failed`); process.exit(F ? 1 : 0);
})();
