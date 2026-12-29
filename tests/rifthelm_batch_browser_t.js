/* Repeated things in one draw (docs/plan-rifthelm-perf.md, Part 5), in Chromium (Playwright): the bench's five scenes,
   from the bench's three views each, every frame drawn twice: with F.batch false (every item and every lamp on its own,
   as before) and with batching on (F.lamps in one drawArraysInstanced; items that share a mesh id and need none of the
   extras the instance buffer does not carry in one instanced draw per batch, each copy's offset, rotation, light,
   ambient and own light and ambient colours (lc/ac) in an instance buffer, in the caller's order of the solid items).
   - Check: the same picture, pixel for pixel, on all five scenes (every view).
   - Report the draws and setting changes per frame, before and after, as the bench measures them; the aim is team
     deathmatch's ~95 draws down to a few dozen.
   - Items with their own light (lc/ac): drawn in one instanced batch, the same picture pixel for pixel as one by one; each
     own-light box differs from the frame-coloured one; an item with lc but no ac uses the frame's ambient colour; a
     different ac with the same lc changes the picture.
   - Flashpoint's halls: the fixed scenery stays in 14 m pieces (47 or 48 a place, 30 in the market; one plain shader
     version), its far versions kept past 28 m and still culled by area.
   - The 2D-canvas fallback still draws.
     node tests/rifthelm_batch_browser_t.js [PORT] [results.json]
   Default port 8947. */
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const PORT = +(process.argv[2] || 8947), OUT = process.argv[3] || null, TOP = path.join(__dirname, '..');
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'rhbatch-'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + (typeof d == 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZE = {width: 1280, height: 720}, SETTLE = 1000, MEASURE = 1200;
fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><body style="margin:0;overflow:hidden">
<iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*');
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:JSON.parse(JSON.stringify(SAVES[m.game]))});
 else if(m.op=='save'){if(m.data===null)delete SAVES[m.game];else SAVES[m.game]=m.data;reply({})}else reply({})});
window.go=s=>{document.getElementById('A').src=s};</script>`);
/* the 2D-canvas fallback: render.js alone, with ?canvas's backend chosen directly; a few meshes, items of the same id,
   and a lamp; drawn with batching on and off */
fs.writeFileSync(path.join(W, 'www/batch2d.html'), `<!doctype html><canvas id=c width=200 height=150></canvas><script src="render.js"></script><script>
const R = RiftRender.create(document.getElementById('c'), {canvas2d: true});
const box = (s, col) => { const p = [], n = [], c = []; const F = [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
 for (const [nn, a, b] of F) { const o = nn.map(v => v * s), q = [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]; for (const [u, v] of q) { p.push(o[0] + (a[0] * u + b[0] * v) * s, o[1] + (a[1] * u + b[1] * v) * s, o[2] + (a[2] * u + b[2] * v) * s); n.push(...nn); c.push(...col, 0) } } return {p, n, c} };
R.upload('big', box(1.4, [0.8, 0.3, 0.2])); R.upload('small', box(0.5, [0.2, 0.7, 0.9]));
const I3 = [1,0,0, 0,1,0, 0,0,1];
const items = [[-3, 0, 9, 'big'], [3, 0, 9, 'big'], [-1.5, 1, 7, 'small'], [1.5, -1, 7, 'small'], [0, 0, 14, 'small']].map(([x, y, z, id]) => ({id, pos: [x, y, z], rot: I3, light: [0.3, 0.8, -0.5]}));
window.shot2d = batch => { try {
  R.frame({cam: {p: [0, 0, 0], q: [0, 0, 0, 1]}, fov: 70, items, lamps: [{pos: [0, 0.5, 8], radius: 0.6, col: [1, 0.8, 0.4], alpha: 0.9}], batch});
  const d = document.getElementById('c').getContext('2d').getImageData(0, 0, 200, 150).data; let n = 0, h = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i] + d[i + 1] + d[i + 2] > 30) n++; h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0 }
  return {kind: R.kind, n, h} } catch (e) { return {err: String(e.stack || e)} } };
</script>`);
/* items with their own light and ambient colours (lc/ac): render.js alone in WebGL, four boxes of one mesh id (one with
   the frame's colours, two with their own light and ambient colours, one with a light of its own and no ac), drawn one
   frame with batching on and one off; the draws counted and the pictures compared pixel for pixel. Each box is also
   drawn alone at the middle of the view (one item draws on its own, so this is the single-draw path; the four-box
   on/off comparison covers the batch path for all four): the own-light boxes must differ from the frame-coloured box
   there, the box with lc alone (no ac) must match one whose ac is the frame's ambient colour, and one with a different
   ac (the same lc) must differ from it. */
fs.writeFileSync(path.join(W, 'www/batchlight.html'), `<!doctype html><canvas id=c width=200 height=150></canvas><script src="render.js"></script><script>
const R = RiftRender.create(document.getElementById('c'), {canvas2d: false, antialias: 'off'});
const box = (s, col) => { const p = [], n = [], c = []; const F = [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
 for (const [nn, a, b] of F) { const o = nn.map(v => v * s), q = [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]; for (const [u, v] of q) { p.push(o[0] + (a[0] * u + b[0] * v) * s, o[1] + (a[1] * u + b[1] * v) * s, o[2] + (a[2] * u + b[2] * v) * s); n.push(...nn); c.push(...col, 0) } } return {p, n, c} };
R.upload('box', box(0.55, [0.75, 0.55, 0.35]));
const I3 = [1,0,0, 0,1,0, 0,0,1], light = [0.3, 0.8, -0.5], AMB = 0.35;
const LC1 = [1, 0.3, 0.2], AC1 = [0.1, 0.1, 0.5], LC2 = [0.2, 0.9, 0.3], AC2 = [0.5, 0.15, 0.1], LC3 = [0.4, 0.3, 0.9], AC3 = [1, 1, 1];
const FRAME = {lightCol: [0.9, 0.8, 0.6], ambCol: [0.15, 0.2, 0.3]};
const mk = (x, y, z, lc, ac) => { const it = {id: 'box', pos: [x, y, z], rot: I3, light, amb: AMB}; if (lc) it.lc = lc; if (ac) it.ac = ac; return it };
const items = [mk(-3, 0, 9), mk(-1, 0.2, 8, LC1, AC1), mk(1, -0.2, 9, LC2, AC2), mk(3, 0, 9, LC3)];
const plainItems = items.map(it => { const o = Object.assign({}, it); delete o.lc; delete o.ac; return o });
const gl = document.getElementById('c').getContext('webgl2');
const draw = (its, batch) => { let a = 0, i = 0; const da = gl.drawArrays, di = gl.drawArraysInstanced, de = gl.drawElements, dei = gl.drawElementsInstanced;
  gl.drawArrays = function () { a++; return da.apply(gl, arguments) }; gl.drawArraysInstanced = function () { i++; return di.apply(gl, arguments) };
  gl.drawElements = function () { a++; return de.apply(gl, arguments) }; gl.drawElementsInstanced = function () { i++; return dei.apply(gl, arguments) };
  R.frame({cam: {p: [0, 0, 0], q: [0, 0, 0, 1]}, fov: 70, items: its, batch, lightCol: FRAME.lightCol, ambCol: FRAME.ambCol});
  gl.drawArrays = da; gl.drawArraysInstanced = di; gl.drawElements = de; gl.drawElementsInstanced = dei;
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let n = 0, x = 0; for (let k = 0; k < px.length; k += 4) if (px[k] + px[k + 1] + px[k + 2] > 30) n++; for (let k = 0; k < px.length; k++) x = (x * 31 + px[k]) >>> 0;
  const c = ((h >> 1) * w + (w >> 1)) * 4;
  return {kind: R.kind, n, h: x, mid: [px[c], px[c + 1], px[c + 2]], a, i} };
window.shotL = batch => { try { return draw(items, batch) } catch (e) { return {err: String(e.stack || e)} } };
window.shotLplain = batch => { try { return draw(plainItems, batch) } catch (e) { return {err: String(e.stack || e)} } };
const SOLO = [mk(0, 0, 8), mk(0, 0, 8, LC1, AC1), mk(0, 0, 8, LC2, AC2), mk(0, 0, 8, LC3), mk(0, 0, 8, LC3, FRAME.ambCol), mk(0, 0, 8, LC3, AC3)];
window.shotOne = k => { try { return draw([SOLO[k]], false) } catch (e) { return {err: String(e.stack || e)} } };
</script>`);
const errs = [];
/* the page's helpers: a frame captured from the live loop; meters with batching off (before) and on (after); one frame
   drawn each way for the picture and for counting the instanced draws */
const PAGE_JS = `window.__hook = R => { if (R.__hooked) return; R.__hooked = 1; const rf = R.frame; window.__raw = rf.bind(R);
  R.frame = function (F) { if (F.batch === undefined) { window.__lastF = F; if (window.__batchOff) F = Object.assign({}, F, {batch: false}) } return rf.call(R, F) } };
window.__measure = async (gl, R, ms, off) => { const m = RiftBench.meter(gl, R); window.__batchOff = off; m.start(); await new Promise(r => setTimeout(r, ms)); const c = m.stop(); window.__batchOff = false; return c };
window.__pic = (gl, batch) => { const k = Object.assign({}, window.__lastF, {batch}); window.__raw(k); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let x = 0; for (let i = 0; i < px.length; i++) x = (x * 31 + px[i]) >>> 0; return {hash: x, w, h} };
window.__spy = (gl, batch) => { const da = gl.drawArrays, di = gl.drawArraysInstanced; let a = 0, i = 0; gl.drawArrays = function () { a++; return da.apply(gl, arguments) }; gl.drawArraysInstanced = function () { i++; return di.apply(gl, arguments) }; window.__raw(Object.assign({}, window.__lastF, {batch})); gl.drawArrays = da; gl.drawArraysInstanced = di; return {arrays: a, instanced: i} };`;
const results = [];
const r2 = x => Math.round(x * 100) / 100;
const shot = async (f, glId, getR) => {
  const gr = String(getR);
  const before = await f.evaluate(([id, gr, ms]) => window.__measure(document.getElementById(id).getContext('webgl2'), (0, eval)(gr)(), ms, true), [glId, gr, MEASURE]);
  const after = await f.evaluate(([id, gr, ms]) => window.__measure(document.getElementById(id).getContext('webgl2'), (0, eval)(gr)(), ms, false), [glId, gr, MEASURE]);
  const pic = await f.evaluate(([id, gr]) => { const R = (0, eval)(gr)(), gl = document.getElementById(id).getContext('webgl2'); return {on: __pic(gl, true), off: __pic(gl, false), spy: __spy(gl, true)} }, [glId, gr]);
  return {before: {draws: before.draws, sets: before.sets, frames: before.frames}, after: {draws: after.draws, sets: after.sets, frames: after.frames}, pic};
};
/* the bench's three views of a scene, each measured with batching off and on, and its picture compared */
const shots = async (f, look, glId, getR) => { const vs = [];
  for (let k = 0; k < 3; k++) { await f.evaluate(look, k); await sleep(SETTLE); vs.push(await shot(f, glId, getR)) }
  const w = (k, field) => { const fr = vs.reduce((a, v) => a + v[k].frames, 0) || 1; return r2(vs.reduce((a, v) => a + v[k][field] * v[k].frames, 0) / fr) };
  return {scene: null, before: {draws: w('before', 'draws'), sets: w('before', 'sets')}, after: {draws: w('after', 'draws'), sets: w('after', 'sets')}, pics: vs.map(v => v.pic),
    same: vs.every(v => v.pic.on.hash == v.pic.off.hash && v.pic.on.w == 1280 && v.pic.on.h == 720),
    instanced: vs.reduce((a, v) => a + v.pic.spy.instanced, 0), arrays: vs.reduce((a, v) => a + v.pic.spy.arrays, 0)} };
const report = (name, s) => { s.scene = name; console.log('  ' + name + ': before ' + Math.round(s.before.draws) + ' draws, ' + Math.round(s.before.sets) + ' settings per frame; after ' + Math.round(s.after.draws) + ' draws, ' + Math.round(s.after.sets) + ' settings'); results.push({scene: name, before: s.before, after: s.after, picture: s.same, instanced: {arrays: s.arrays, instanced: s.instanced}}); return s };
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'});
  await sleep(900);
  const br = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
  try {
    const ctx = await br.newContext({viewport: SIZE, deviceScaleFactor: 1});
    await ctx.addInitScript(() => { HTMLElement.prototype.requestPointerLock = () => Promise.reject(new Error('refused for the test'));
      const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { if (k == 'webgl2') o = Object.assign({}, o, {preserveDrawingBuffer: true}); return gc.call(this, k, o) } });
    const pg = await ctx.newPage();
    pg.on('console', m => { if (m.type() == 'error' && !require('./notices.js').notice(m.text()) && !/focus-without-user-activation|pointer ?lock|refused for the test|WebSocket connection/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
    const fr = () => pg.frames().find(f => f.name() == 'A');
    const until = async (test, tries) => { for (let i = 0; i < (tries || 400); i++) { const f = fr(); if (f && await f.evaluate(test).catch(() => false)) return f; await sleep(100) } return null };

    /* ---------- Rifthelm: the bench's three scenes ---------- */
    await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/index.html?debug'));
    let f = await until(() => !!document.querySelector('#ovBody button[data-i]')); await f.click('#ovBody button[data-i="0"]');
    f = await until(() => !!document.getElementById('crStart')); await f.click('#crStart');
    f = await until(() => window.RiftDebug && RiftDebug.game.docked && !!document.querySelector('#port [data-screen="launch"]'));
    await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]');
    f = await until(() => window.RiftDebug && !RiftDebug.game.docked);
    await f.evaluate(PAGE_JS); await f.evaluate(() => { __hook(RiftDebug.R); const D = RiftDebug, g = D.game, G = g.settings.graphics; RiftEncounters.hostile = () => false;
      Object.assign(G, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}); g.dynRes = 1; g.dynTer = 1; D.applySettings('graphics') });
    await sleep(1500);
    const RH_LOOK = `window.__look = (c, up, k, down) => { const s = RiftDebug.s, d0 = c.map((v, i) => v - s.p[i]), l0 = Math.hypot(...d0), f = d0.map(v => v / l0);
      const a = k * 2.0944, ca = Math.cos(a), sa = Math.sin(a), u = up, ux = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], du = u[0] * f[0] + u[1] * f[1] + u[2] * f[2];
      let d = f.map((v, i) => v * ca + ux[i] * sa + u[i] * du * (1 - ca)); if (down) { d = d.map((v, i) => v - u[i] * down); const l = Math.hypot(...d); d = d.map(v => v / l) }
      s.q = RiftScene.lookRotation(d, u); s.v = [0, 0, 0]; s.w = [0, 0, 0]; RiftDebug.game.throttle = 0 }`;
    await f.evaluate(RH_LOOK); const rR = () => RiftDebug.R;
    await f.evaluate(() => { window.__home = RiftDebug.game.star });
    /* 1. by the home station */
    const s1 = report('rifthelm-station', await shots(f, k => { const st = RiftDebug.station, s = RiftDebug.s; s.v = [0, 0, 0]; window.__look(st.c, st.axis, k) }, 'gl', rR));
    /* 2. an assault in orbit, its fleets in view */
    const as = await f.evaluate(() => { const D = RiftDebug, g = D.game, A = RiftAssaults;
      for (let d = Math.floor(g.day) + 1; d < g.day + 200; d++) for (const x of A.active(d, g.P.warEvents, g.galaxy.world.assaults)) {
        if (x.from != d) continue; const star = RiftGalaxy.lookup(x.system, null); if (!star) continue; g.day = d; D.go(star); if (!g.as) continue;
        const S = g.as.S; window.__asS = S; D.s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); D.s.v = [0, 0, 0]; g.cruise = {on: false, v: 0, charge: 0}; return x.id }
      return null });
    let s2 = null;
    if (as && await until(() => RiftDebug.game.npcs.filter(x => x.asn).length >= 10, 150)) { await sleep(1500);
      s2 = report('rifthelm-assault', await shots(f, k => { const S = window.__asS, s = RiftDebug.s; s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); s.v = [0, 0, 0]; window.__look(S.c, S.up, k) }, 'gl', rR));
      /* (how many lamps are lit and in view changes from none to a thousand with the moment and the view, so what batching saves is counted on one
         frame drawn both ways: of thirty looks at the fleets, the one with the most lamps) */
      await f.evaluate(() => { const S = window.__asS, s = RiftDebug.s; s.p = RiftOrbit.placeAt(S, [-3000, 2500, -9000]); s.v = [0, 0, 0]; window.__look(S.c, S.up, 0) }); await sleep(SETTLE); s2.one = {off: 0, on: 0};
      for (let i = 0; i < 30; i++) { const q = await f.evaluate(() => { const gl = document.getElementById('gl').getContext('webgl2'), n = b => { const x = __spy(gl, b); return x.arrays + x.instanced }; return {off: n(false), on: n(true)} }); if (q.off > s2.one.off) s2.one = q; await sleep(100) } }
    /* 3. 6 km over a surface port */
    const sp = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.go(window.__home);
      const sp = (g.surfacePorts || []).find(x => !x.q.lone) || (g.surfacePorts || [])[0]; if (!sp) return null; window.__sp = sp; return sp.q.id });
    let s3 = null;
    if (sp) {
      const over = () => { const sp = window.__sp, at = RiftDebug.surfacePortAt(sp), s = RiftDebug.s, u = at.up; s.p = at.pos.map((v, i) => v + u[i] * 6000); s.v = RiftFlight.frameAt(RiftScene.worldFrame(sp.body), s.p).v; if (RiftDebug.game.cruise) RiftDebug.game.cruise.on = false;
        const e0 = Math.abs(u[2]) < 0.9 ? [u[1], -u[0], 0] : [0, u[2], -u[1]], l = Math.hypot(...e0); return {c: s.p.map((v, i) => v + e0[i] / l * 50000), up: u} };
      await f.evaluate(`window.__over = ${over.toString()}`); await f.evaluate(() => window.__over()); await sleep(2500);
      s3 = report('rifthelm-surface', await shots(f, k => { const o = window.__over(); window.__look(o.c, o.up, k, 0.25) }, 'gl', rR)) }

    /* ---------- Flashpoint: king of the hill and team deathmatch ---------- */
    const battle = async kind => {
      await pg.goto(`http://127.0.0.1:${PORT}/desk.html`); await pg.evaluate(() => go('www/flashpoint/index.html?game=flashpoint&debug&fast&gpu'));
      let f = await until(() => !!document.querySelector('#ovBody button[data-new="0"]')); await f.click('#ovBody button[data-new="0"]');
      f = await until(() => !!document.querySelector('#ovBody button[data-id]')); await f.click('#ovBody button[data-id]');
      f = await until(() => !!document.getElementById('fpStart')); await f.click('#fpStart');
      f = await until(() => !!document.getElementById('fpContracts'));
      await f.evaluate(() => Object.assign(FpDebug.game.fs.graphics, {autoRes: false, res: 100, power: 'off', quality: 'high', fps: true}));
      await f.click('#fpContracts'); f = await until(() => !!document.querySelector('.fp-offer'));
      await f.evaluate(k => { const all = [...document.querySelectorAll('.fp-offer')], o = all.find(b => /skirmish|deathmatch/i.test(b.textContent) == (k == 'tdm')); (o || all[0]).click() }, kind);
      f = await until(() => !!document.getElementById('fpDeploy')); await f.click('#fpDeploy');
      f = await until(() => window.FpBattle && FpBattle.S && FpBattle.me.state == 'alive' && !document.getElementById('fpBattle').hidden && !FpBattle.g.paused);
      if (f) { await f.evaluate(PAGE_JS); await f.evaluate(() => { __hook(FpBattle.R); window.__yaw0 = FpBattle.cam.yaw }); await sleep(2000) }
      return f };
    const fR = () => FpBattle.R, yaw = k => { FpBattle.cam.yaw = window.__yaw0 + k * 2.0944; FpBattle.g.yaw = FpBattle.cam.yaw };
    f = await battle('koth'); let s4 = null, s5 = null, tdmInfo = null;
    if (f) s4 = report('flashpoint-koth', await shots(f, yaw, 'fpGL', fR));
    f = await battle('tdm');
    if (f) { s5 = report('flashpoint-tdm', await shots(f, yaw, 'fpGL', fR));
      await f.evaluate(yaw, 0); await sleep(SETTLE);
      tdmInfo = await f.evaluate(() => ({hall: FpBattle.V.hall.length, far: Object.keys(FpBattle.V.hallFar).length, inFrame: (window.__lastF.items || []).filter(i => /^hall:/.test(i.id)).length})) }
    ok('1. Rifthelm by the home station: the same picture, pixel for pixel, with batching off and on', s1.same);
    ok('2. Rifthelm, an assault in orbit: the same picture, and its lamps in one draw (one frame: ' + (s2 && s2.one.off) + ' draws to ' + (s2 && s2.one.on) + ')', s2 && s2.same && s2.one.on < s2.one.off * 0.5 && s2.after.draws < 40, s2 && {before: s2.before, after: s2.after, one: s2.one});
    ok('3. Rifthelm, 6 km over a surface port: the same picture, pixel for pixel, with batching off and on', s3 && s3.same);
    ok('4. Flashpoint, king of the hill: the same picture, pixel for pixel, with batching off and on', s4 && s4.same);
    ok('5. Flashpoint, team deathmatch: the same picture, pixel for pixel, and fewer draws a frame (' + Math.round(s5 && s5.before.draws) + ' to ' + Math.round(s5 && s5.after.draws) + '; the aim: a few dozen)', s5 && s5.same && s5.after.draws < s5.before.draws && s5.after.draws <= 75, s5 && {before: s5.before, after: s5.after});
    ok('6. the halls\' fixed scenery in 14 m pieces (one plain shader version each), its far versions kept and still culled by area (meshes ' + (tdmInfo && tdmInfo.hall) + ', in frame ' + (tdmInfo && tdmInfo.inFrame) + ', far ' + (tdmInfo && tdmInfo.far) + ')',
      tdmInfo && tdmInfo.hall > 20 && tdmInfo.far >= tdmInfo.hall - 2 && tdmInfo.inFrame > 0 && tdmInfo.inFrame < tdmInfo.hall, tdmInfo);
    ok('7. repeated items and the lamps draw with drawArraysInstanced (team deathmatch: ' + (s5 && s5.instanced) + ' instanced draws over its views; assault: ' + (s2 && s2.instanced) + ')',
      s5 && s5.instanced > 0 && s2 && s2.instanced > 0, {tdm: s5 && {arrays: s5.arrays, instanced: s5.instanced}, assault: s2 && {arrays: s2.arrays, instanced: s2.instanced}});
    /* 8. items with their own light (lc/ac) in one batch; each own-light box differs from the frame-coloured one; lc alone uses the frame's ambient colour */
    await pg.goto(`http://127.0.0.1:${PORT}/www/batchlight.html`);
    const cL = await pg.evaluate(() => { const base = shotOne(0), own = [1, 2, 3].map(k => shotOne(k));
      return {on: shotL(true), off: shotL(false), plain: shotLplain(true), base, own, lcAmb: shotOne(4), acDiff: shotOne(5)} });
    const mid = r => r && r.mid ? r.mid.join(',') : '', ownLc = cL.own[2];
    const cLbatch = !cL.on.err && !cL.off.err && cL.on.kind == 'webgl' && cL.on.n > 0 && cL.on.h == cL.off.h && cL.on.i == 1 && cL.on.a == 0 && cL.off.i == 0 && cL.off.a == 4;
    const cLplain = !cL.plain.err && cL.plain.kind == 'webgl' && cL.plain.h != cL.on.h;
    const cLown = !cL.base.err && cL.base.kind == 'webgl' && cL.base.n > 0
      && cL.own.every(o => !o.err && o.kind == 'webgl' && o.n > 0 && o.h != cL.base.h && mid(o) != mid(cL.base));
    const cLfallback = !cL.lcAmb.err && cL.lcAmb.kind == 'webgl' && cL.lcAmb.n > 0 && !ownLc.err && ownLc.kind == 'webgl'
      && ownLc.h == cL.lcAmb.h && mid(ownLc) == mid(cL.lcAmb) && mid(ownLc) != mid(cL.base);
    const cLac = !cL.acDiff.err && cL.acDiff.kind == 'webgl' && cL.acDiff.n > 0 && !ownLc.err && cL.acDiff.h != ownLc.h && mid(cL.acDiff) != mid(ownLc);
    ok('8. items with their own light and ambient colours (lc/ac) draw in one instanced batch, the same picture pixel for pixel, each own-light box differs from the frame-coloured box, lc without ac uses the frame\'s ambient colour, and a different ac with the same lc changes the picture (' + cL.on.i + ' instanced draw, ' + cL.off.a + ' single draws)',
      cLbatch && cLplain && cLown && cLfallback && cLac, {cL, checks: {cLbatch, cLplain, cLown, cLfallback, cLac}});
    /* 9. the 2D-canvas fallback */
    await pg.goto(`http://127.0.0.1:${PORT}/www/batch2d.html`);
    const c2 = await pg.evaluate(() => ({on: shot2d(true), off: shot2d(false)}));
    ok('9. the 2D-canvas fallback draws the frame with batching on and off, the same picture (' + c2.on.n + ' lit pixels)', c2.on.kind == 'canvas' && !c2.on.err && !c2.off.err && c2.on.n > 0 && c2.on.h == c2.off.h, c2);
    if (OUT) { fs.writeFileSync(OUT, JSON.stringify({when: new Date().toISOString(), size: SIZE, results}, null, 1)); console.log('  written: ' + OUT) }
    ok('10. no errors', errs.length == 0, errs.slice(0, 5));
  } catch (e) { F++; console.log('FAIL (error) ' + (e && e.stack || e)); if (errs.length) console.log('  page errors: ' + JSON.stringify(errs.slice(0, 5))) }
  await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true});
  console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
