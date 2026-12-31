/* Rifthelm: a commanded big ship by controller and by touch (docs/plan-rifthelm-big-ships.md, Part 9).
     node tests/rifthelm_helmpad_browser_t.js [PORT] */
const {start, ok, done} = require('./cruise_harness.js');
(async () => {
	const g = await start(+(process.argv[2] || 8951), {width: 1200, height: 720}, '&big'), f = g.f;
	try {
		const a = await f.evaluate(() => { const D = RiftDebug, g = D.game; open0(); g.npcs.length = 0; D.useShip('warden'); D.s.p = D.s.p.map((v, i) => v + (i == 2 ? 4e7 : 0)); D.s.v = [0, 0, 0]; D.s.w = [0, 0, 0]; g.throttle = 0; D.step(2);
			D.pirates(1); const n = g.npcs[0]; window.N = n; n.s.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 1500)); n.s.v = [0, 0, 0]; n.pos = n.s.p; n.ai.mode = n.ai.base = 'hold'; D.step(2); g.frozen = false;
			window.HUD = document.querySelector('canvas#hud') || [...document.querySelectorAll('canvas')].pop();
			window.TP = (type, id, x, y) => HUD.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', isPrimary: id == 1, clientX: x, clientY: y, button: 0, buttons: type == 'pointerup' ? 0 : 1, bubbles: true, cancelable: true}));
			window.HOLDN = () => { N.s.p = V.add(D.s.p, V.mul(RiftFlight.forward(D.s), 1500)); N.s.v = [0, 0, 0]; N.pos = N.s.p };
			window.PAD = {id: 'test', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))}; navigator.getGamepads = () => [window.PAD];
			/* (gamekit reads the controller once a frame: a press is held over a few frames before the game is stepped) */
			window.WAIT = ms => new Promise(r => setTimeout(r, ms)); window.PADSTEP = k => { for (let i = 0; i < k; i++) { RG.lastInput = 'pad'; HOLDN(); D.step(1, false) } };
			/* (an action taken on the press itself is pressed until the game has seen it: frozen, it may miss a press between its own steps) */
			window.PRESS = async (i, seen) => { const fz = g.frozen; for (let n = 0; n < 15 && !seen(); n++) { HOLDN(); g.frozen = false; PAD.buttons[i] = {pressed: true, value: 1}; await WAIT(70); PAD.buttons[i] = {pressed: false, value: 0}; await WAIT(50); g.frozen = fz } return seen() };
			window.BTN = async (i, k) => { PAD.buttons[i] = {pressed: true, value: 1}; await WAIT(70); PADSTEP(k || 2); PAD.buttons[i] = {pressed: false, value: 0}; await WAIT(70); PADSTEP(2) };
			g.touchAuto = true; RG.lastInput = 'touch'; D.step(2); return {big: D.bigOn(), hud: !!HUD, touchUI: g.hudData.touchUI ? 1 : 0, bar: [...document.querySelectorAll('#helmTouch button')].map(b => b.textContent), sizes: [...document.querySelectorAll('#helmTouch button')].map(b => Math.round(Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height)))} });
		ok('1. by touch a commanded big ship has no flight stick or FIRE buttons, but a row of its own buttons, each 44 px or more', a.big && !a.touchUI && a.bar.includes('Orders') && a.bar.includes('Stop') && a.bar.includes('II') && a.sizes.every(z => z >= 44), a);
		/* a tap selects; two taps order */
		const b = await f.evaluate(async () => { const D = RiftDebug, g = D.game, at = D.helmAt(N); D.helm.sel = null; TP('pointerdown', 1, at.x, at.y); TP('pointerup', 1, at.x, at.y); const sel = D.helm.sel === N; await new Promise(r => setTimeout(r, 60)); TP('pointerdown', 1, at.x, at.y); TP('pointerup', 1, at.x, at.y); return {sel, order: D.helm.order && D.helm.order.k, about: D.helm.order && D.helm.order.about === N} });
		ok('2. a tap selects what is there; a second tap orders an approach', b.sel && b.order == 'approach' && b.about, b);
		/* the long press */
		const c = await f.evaluate(async () => { const D = RiftDebug, at = D.helmAt(N); D.helmOrder({k: 'stop'}); TP('pointerdown', 1, at.x, at.y); await new Promise(r => setTimeout(r, 650)); HOLDN(); D.step(2, false); const menu = [...document.querySelectorAll('#helmMenu button')].map(x => x.textContent); TP('pointerup', 1, at.x, at.y); const still = !!document.getElementById('helmMenu'); document.getElementById('helmMenu') && document.getElementById('helmMenu').remove(); return {menu: menu.slice(0, 8), still, order: D.helm.order.k} });
		ok('3. a long press opens the orders there, and lifting the finger is not a tap as well', c.menu.length > 3 && c.still && c.order == 'stop', c);
		/* a drag turns the view; a pinch zooms */
		const d = await f.evaluate(() => { const D = RiftDebug, C = D.helm.cam, az0 = C.az, d0 = C.dist; TP('pointerdown', 1, 300, 200); TP('pointermove', 1, 420, 230); TP('pointerup', 1, 420, 230); const az1 = C.az; TP('pointerdown', 1, 500, 300); TP('pointerdown', 2, 700, 300); TP('pointermove', 2, 600, 300); const d1 = C.dist; TP('pointermove', 2, 900, 300); const d2 = C.dist; TP('pointerup', 2, 900, 300); TP('pointerup', 1, 500, 300); return {turned: az1 != az0, d0, d1, d2, sel: D.helm.sel === N, pinch: D.helm.pinch} });
		ok('4. a drag turns the view; two fingers brought together move it farther, apart nearer', d.turned && d.d1 > d.d0 && d.d2 < d.d1 && d.pinch == null, d);
		/* slots and the speed bar */
		const e = await f.evaluate(() => { const D = RiftDebug, g = D.game, hr = HUD.getBoundingClientRect(), k = hr.width / 1200, R = RiftHUD.helmSlotRects(1200, 720, D.helmSlots().length), i = D.helmSlots().findIndex(x => x.held), r = R[i], on0 = D.helm.on.size; TP('pointerdown', 1, hr.left + (r.x + r.w / 2) * k, hr.top + (r.y + r.h + 3) * k); TP('pointerup', 1, hr.left + (r.x + r.w / 2) * k, hr.top + (r.y + r.h + 3) * k);
			const bar = D.helmAt('bar'); TP('pointerdown', 1, bar.x + bar.w * 0.2, bar.y + 18); TP('pointermove', 1, bar.x + bar.w * 0.7, bar.y + 18); TP('pointerup', 1, bar.x + bar.w * 0.7, bar.y + 18); return {on0, on: D.helm.on.size, thr: +g.throttle.toFixed(2)} });
		ok('5. a slot is pressed where it is (a finger\'s width counts), and the speed bar is dragged', e.on0 == 0 && e.on == 1 && Math.abs(e.thr - 0.7) < 0.05, e);
		const t = await f.evaluate(() => { const D = RiftDebug; D.helmOrder({k: 'approach'}, N); document.querySelector('#helmTouch button[data-act="Stop"]').click(); const o = D.helm.order.k; document.querySelector('#helmTouch button[data-act="Orders"]').click(); const m = !!document.getElementById('helmMenu'); document.getElementById('helmMenu').remove(); D.helm.on.clear(); return {o, m} });
		ok('6. the row\'s buttons give the orders', t.o == 'stop' && t.m, t);
		/* ---------- the controller ---------- */
		const p = await f.evaluate(async () => { const D = RiftDebug, g = D.game; g.touchAuto = false; D.helm.sel = null; D.helmUnlock && 0; PADSTEP(3); const bar0 = !!document.getElementById('helmTouch'), c0 = Object.assign({}, D.helm.pad); PAD.axes[0] = 1; PADSTEP(20); PAD.axes[0] = 0; const c1 = Object.assign({}, D.helm.pad); D.step(1); const cur = g.hudData.helm.cursor;
			/* put the pointer on the ship and press A */
			const hr = HUD.getBoundingClientRect(), k = 1200 / hr.width, at = D.helmAt(N); D.helm.pad.x = (at.x - hr.left) * k; D.helm.pad.y = (at.y - hr.top) * k; await BTN(0); const sel = D.helm.sel === N; const asked = await PRESS(2, () => D.helm.locks.list.some(l => l.id == N.id));
			const az0 = D.helm.cam.az; PAD.axes[2] = 1; PADSTEP(15); PAD.axes[2] = 0; const turned = D.helm.cam.az != az0; D.helm.cam.az = az0; const t0 = g.throttle; await BTN(7, 30); const t1 = g.throttle; await BTN(6, 12); const t2 = g.throttle;
			return {bar0, moved: c1.x - c0.x, cur: !!cur, sel, asked, turned, t0, t1: +t1.toFixed(2), t2: +t2.toFixed(2)} });
		ok('7. the left stick moves a pointer that is drawn, and the touch row goes when touch is not in use', p.moved > 100 && p.cur && !p.bar0, p);
		ok('8. A is the pointer\'s click, X locks, the right stick turns the view, the triggers are the speed', p.sel && p.asked && p.turned && p.t1 > p.t0 + 0.1 && p.t2 < p.t1, p);
		const q = await f.evaluate(async () => { const D = RiftDebug, g = D.game; D.helm.on.clear(); await BTN(5); const s1 = D.helm.pad.slot; await BTN(5); const s2 = D.helm.pad.slot; await BTN(4); const s3 = D.helm.pad.slot; const i = D.helmSlots().findIndex(x => x.held); D.helm.pad.slot = i; await BTN(12); const on = D.helm.on.size; D.step(1); const hi = g.hudData.helm.slotSel;
			/* A held: the orders, walked by the D-pad, pressed by A, closed by B */
			const hr = HUD.getBoundingClientRect(), k = 1200 / hr.width, at = D.helmAt(N); D.helm.pad.x = (at.x - hr.left) * k; D.helm.pad.y = (at.y - hr.top) * k; PAD.buttons[0] = {pressed: true, value: 1}; await WAIT(70); PADSTEP(2); await WAIT(600); PADSTEP(2); PAD.buttons[0] = {pressed: false, value: 0}; await WAIT(70); PADSTEP(2);
			const m = document.getElementById('helmMenu'), L = m ? [...m.querySelectorAll('button')] : [], f0 = L.indexOf(document.activeElement); await BTN(13); const f1 = L.indexOf(document.activeElement); await BTN(1); const closed = !document.getElementById('helmMenu');
			D.helmOrder({k: 'approach'}, N); await PRESS(1, () => D.helm.order.k == 'stop'); return {s1, s2, s3, on, hi, i, labels: L.map(x => x.textContent).slice(0, 5), menu: L.length, f0, f1, closed, stop: D.helm.order.k} });
		ok('9. LB and RB walk the slots, D-pad up works the one chosen, and it is marked', q.s1 == 0 && q.s2 == 1 && q.s3 == 0 && q.on == 1 && q.hi == q.i, q);
		ok('10. A held opens the orders at the pointer; the D-pad walks them, B closes; B with nothing open is Stop', q.menu > 3 && q.f0 == 0 && q.f1 == 1 && q.closed && q.stop == 'stop', q);
		ok('11. no errors', !g.errs.length, g.errs);
	} catch (e) { ok('threw', false, String(e.stack || e).slice(0, 900)) } finally { await g.close() }
	done();
})();
