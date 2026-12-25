/* ===== Rifthelm: the ship's telescope (the owner, 2026-12-25) =====
   "A telescope used from the player's ship thru a toggle keybind which can only be activated while in cruise at the lowest
   speed setting. The telescope's magnification can be used to zoom in or out on planets, which give a doppler sound depending
   on how far/close the player's mouse is to their current location in the sky, then become pulsing glints that the player can
   click once they have both focused the mouse on it and zoomed close enough to fit the telescope's circular inner reticle
   fully or at least mostly within the planet's circumference. The planets show a clearer picture when discovered and their
   full information readout becomes available to the player on the right-hand side next to the focused view on the planet."
   - The telescope looks where the ship does when it is switched on. Its reticle follows the pointer; the wheel (or the
     throttle keys) changes the magnification about the pointer, so what is under the reticle stays under it; the pointer
     at the screen's edge (or the steering keys) pans.
   - A world not yet observed pings: slow and low while it is far from the reticle, quicker and higher the closer, measured
     against what the telescope shows now (so the more it is magnified, the finer the pointing has to be).
   - With the reticle's inner circle at least four fifths inside the world's disc, the world is a pulsing glint: a click
     observes it. Until then it is shown blurred; observed, sharp, with its readout.
   Angles in radians; a view is {fov (radians, the screen's height), H (the screen's height, px)}. No drawing, no DOM, no
   sound here: tests/rifthelm_scope_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const SCOPE = {
	magMax: 60000, step: 1.3, keyZoom: 2.4,      /* the most it magnifies; a wheel notch; the keys, times a second */
	inner: 0.11, outer: 0.3,                      /* the reticle's circles, of the screen's height */
	fit: 0.8,                                     /* how much of the inner circle must lie within the world's disc */
	edge: 0.84, pan: 0.8,                         /* the pointer this far out to an edge pans, this many screens a second */
	throttle: 0.021,                              /* cruise's lowest speed: the throttle at or under this */
	hear: 0.75,                                   /* within this many screens of the reticle a world is "near" */
	hz: [150, 260, 1500], every: [1.0, 0.55, 0.085],   /* the ping: far across the sky, at the edge of near, on the world */
	blur: 6};                                     /* an unobserved world's picture (px at a 760 px screen) */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* the field of view (degrees) at a magnification, from the game's own (degrees); and back */
const fovOf = (base, mag) => 2 * Math.atan(Math.tan(base * Math.PI / 360) / clamp(mag, 1, SCOPE.magMax)) * 180 / Math.PI;
const magOf = (base, fov) => Math.tan(base * Math.PI / 360) / Math.tan(fov * Math.PI / 360);
/* a notch of the wheel (n: notches, in or out) and a held key (dir, for dt seconds) */
const zoom = (mag, n) => clamp(mag * Math.pow(SCOPE.step, n), 1, SCOPE.magMax);
const zoomHeld = (mag, dir, dt) => clamp(mag * Math.pow(SCOPE.keyZoom, dir * dt), 1, SCOPE.magMax);
/* pixels to the tangent of the angle off the view's middle, and the reticle's inner circle as an angle */
const tanPerPx = view => Math.tan(view.fov / 2) / (view.H / 2);
const reticle = view => Math.atan(SCOPE.inner * view.H * tanPerPx(view));
/* the way the pointer looks: B the view's basis {r, u, f}; (x, y) the pointer from the screen's middle, px, y down */
function dirAt(B, x, y, view) { const k = tanPerPx(view); return norm(add(B.f, add(mul(B.r, x * k), mul(B.u, -y * k)))) }
/* a basis looking along f, upright by `up` (as near as may be). right = up x f, as the renderer's is (render.js basis) */
function basis(f, up) { f = norm(f); let r = cross(up, f); if (len(r) < 1e-6) r = cross([0, 0, 1], f); if (len(r) < 1e-6) r = cross([0, 1, 0], f); r = norm(r); return {r, u: norm(cross(f, r)), f} }
/* the forward of a view in which the way d lies under the pointer at (x, y): what keeps a world under the reticle while the
   magnification changes */
function aimKeeping(d, up, x, y, view) {
	const k = tanPerPx(view); let f = d;
	for (let i = 0; i < 6; i++) { const B = basis(f, up); f = norm(sub(d, add(mul(B.r, x * k * dot(d, B.f)), mul(B.u, -y * k * dot(d, B.f))))) }
	return f;
}
/* panning: the pointer out by an edge (px from the middle; W, H the screen) turns the view that way; so do the keys (ax, ay:
   -1 to 1). Returns the new forward */
function pan(B, x, y, W, view, ax, ay, dt) {
	const ex = x / (W / 2), ey = y / (view.H / 2), push = v => Math.abs(v) > SCOPE.edge ? Math.sign(v) * (Math.abs(v) - SCOPE.edge) / (1 - SCOPE.edge) : 0;
	const px = clamp(push(ex) + (ax || 0), -1, 1), py = clamp(push(ey) + (ay || 0), -1, 1); if (!px && !py) return B.f;
	const a = SCOPE.pan * view.fov * dt;
	return norm(add(B.f, add(mul(B.r, Math.tan(px * a)), mul(B.u, -Math.tan(py * a)))));
}
/* how much of a circle of radius rho lies within one of radius alpha, their centres sep apart: 0 to 1 */
function cover(rho, alpha, sep) {
	if (!(rho > 0) || !(alpha > 0)) return 0;
	if (sep >= rho + alpha) return 0;
	if (sep <= Math.abs(alpha - rho)) return alpha >= rho ? 1 : (alpha * alpha) / (rho * rho);
	const a = Math.acos(clamp((sep * sep + rho * rho - alpha * alpha) / (2 * sep * rho), -1, 1)), b = Math.acos(clamp((sep * sep + alpha * alpha - rho * rho) / (2 * sep * alpha), -1, 1));
	const lens = rho * rho * (a - Math.sin(2 * a) / 2) + alpha * alpha * (b - Math.sin(2 * b) / 2);
	return clamp(lens / (Math.PI * rho * rho), 0, 1);
}
/* a world against the reticle: at: its place, r: its radius, from: the telescope's place, look: the way the reticle looks.
   {sep (its centre from the reticle's), alpha (its radius, as an angle), cover, glint (it can be observed)} */
function sight(at, r, from, look, view) {
	const d = sub(at, from), L = len(d) || 1, sep = Math.acos(clamp(dot(d, look) / L, -1, 1)), alpha = Math.asin(clamp(r / L, 0, 1)), c = cover(reticle(view), alpha, sep);
	return {sep, alpha, cover: c, glint: c >= SCOPE.fit, dist: L};
}
/* the magnification at which a world of angular radius alpha just fills the reticle's inner circle (base: the game's fov, degrees) */
const magToFit = (alpha, base) => clamp(Math.tan(base * Math.PI / 360) / Math.tan(alpha) * 2 * SCOPE.inner, 1, SCOPE.magMax);
/* the ping for a world sep from the reticle: {hz, every (s), vol (0 to 1), near (0 to 1 within "near", else 0)} */
function ping(sep, view) {
	const near = SCOPE.hear * view.fov, lerpX = (a, b, c) => a * Math.pow(b / a, c);
	if (sep <= near) { const c = 1 - sep / near; return {hz: lerpX(SCOPE.hz[1], SCOPE.hz[2], c), every: lerpX(SCOPE.every[1], SCOPE.every[2], c), vol: 0.55 + 0.45 * c, near: c} }
	const c = 1 - clamp((sep - near) / Math.max(1e-9, Math.PI - near), 0, 1);
	return {hz: lerpX(SCOPE.hz[0], SCOPE.hz[1], c * c), every: SCOPE.every[0] + (SCOPE.every[1] - SCOPE.every[0]) * c * c, vol: 0.3, near: 0};
}
/* of several worlds, the one to listen to: the one nearest the reticle (list: [{sep, ...}]) */
const nearest = list => list.reduce((b, x) => !b || x.sep < b.sep ? x : b, null);
/* may the telescope be used? cruise on, at its lowest speed: {ok, why} */
function usable(o) {
	if (!o.cruise) return {ok: false, why: 'cruise'};
	if (!(o.throttle <= SCOPE.throttle)) return {ok: false, why: 'speed'};
	if (o.held) return {ok: false, why: 'held'};
	if (o.sensors === false) return {ok: false, why: 'sensors'};
	return {ok: true, why: null};
}
/* an observed world's readout: [[label, value]] in English (play.js translates the labels). p: galaxy.js's planet; o: {type (its
   type's word), name, value (SU, or null), first, moon (its planet's name), dist (m, as the HUD writes it)} */
function readout(p, o) {
	o = o || {}; const n1 = v => (Math.round(v * 10) / 10).toString(), n2 = v => (Math.round(v * 100) / 100).toFixed(2), rows = [];
	rows.push(['Type', o.type || p.type]);
	if (o.moon) rows.push(['Moon of', o.moon]);
	if (o.dist) rows.push(['Distance', o.dist]);
	if (p.R != null) rows.push(['Radius', n2(p.R) + ' Earths']);
	if (p.M != null) rows.push(['Mass', (p.M >= 10 ? Math.round(p.M) : n2(p.M)) + ' Earths']);
	if (p.g != null) rows.push(['Gravity', n2(p.g) + ' g']);
	if (p.Ts != null) rows.push(['Temperature', Math.round(p.Ts) + ' K']);
	rows.push(['Atmosphere', p.gas ? 'Gas giant' : p.atmo ? n1(p.bars) + ' bar' : 'None']);
	if (p.a != null) rows.push(['Orbit', (p.a < 0.1 ? n2(p.a) : n1(p.a)) + ' AU']);
	if (p.year != null) rows.push(['Year', (p.year >= 1000 ? n1(p.year / 365.25) + ' years' : n1(p.year) + ' days')]);
	if (p.day != null) rows.push(['Day', p.locked ? 'Tidally locked' : (p.day >= 2 ? n1(p.day) + ' days' : n1(p.day * 24) + ' hours')]);
	if (p.esi != null) rows.push(['Earth similarity', n2(p.esi)]);
	rows.push(['Water', p.water ? 'Yes' : 'No']);
	rows.push(['Life', p.alive ? 'Living world' : p.life ? 'Traces' : 'None found']);
	if (p.ring) rows.push(['Rings', 'Yes']);
	if (p.moons && p.moons.length) rows.push(['Moons', String(p.moons.length)]);
	if (p.res && p.res.length) { const L = p.res.slice(0, 6); rows.push(['Resources', L.slice(0, 3).join(', ')]); if (L.length > 3) rows.push(['', L.slice(3).join(', ')]) }   /* (three to a line: the panel is narrow) */
	if (p.ruins) rows.push(['Ruins', 'Seen from here: survey from close by']);
	if (o.value != null) rows.push(['Data', Math.round(o.value) + ' SU' + (o.first ? ' (first discovery)' : '')]);
	return rows;
}
const LABELS = ['', 'Type', 'Moon of', 'Distance', 'Radius', 'Mass', 'Gravity', 'Temperature', 'Atmosphere', 'Orbit', 'Year', 'Day', 'Earth similarity', 'Water', 'Life', 'Rings', 'Moons', 'Resources', 'Ruins', 'Data'];
const RiftScope = {SCOPE, fovOf, magOf, zoom, zoomHeld, tanPerPx, reticle, dirAt, basis, aimKeeping, pan, cover, sight, magToFit, ping, nearest, usable, readout, LABELS};
if (typeof module != 'undefined') module.exports = RiftScope; else root.RiftScope = RiftScope;
})(this);
