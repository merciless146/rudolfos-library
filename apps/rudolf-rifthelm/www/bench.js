/* ===== Rifthelm and Flashpoint: measuring the frame =====
   (Rifthelm 0.9.64, Flashpoint 0.23.1; docs/plan-rifthelm-perf.md, Part 1) Shared by both games and by the bench
   (tests/rifthelm_bench_browser_t.js):
   - ring(n): the last n frame times, and their median and slowest 1% (the time 1% of frames take longer than);
   - stats(ms): the same for a list;
   - meter(gl, R): counts, while on, what each frame asks of the graphics chip (draws, setting changes, points drawn)
     and how long the renderer takes to build it (R.frame), then puts everything back as it was;
   - renderer(): the renderer's name and whether it draws in software (render.js's probe).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
function stats(ms) {
	const n = ms.length; if (!n) return null;
	const s = ms.slice().sort((a, b) => a - b), sum = ms.reduce((a, b) => a + b, 0);
	return {n, median: s[n >> 1], slow: s[Math.min(n - 1, Math.floor(n * 0.99))], fps: 1000 * n / sum};
}
function ring(size) {
	const a = new Float64Array(size); let i = 0, n = 0, last = null;
	return {
		/* a frame drawn now (performance.now()), its time from the one before (over a second apart: a pause or a hidden page,
		   not counted) */
		tick(now) { if (last != null && now - last < 1000) { a[i] = now - last; i = (i + 1) % size; n = Math.min(size, n + 1) } last = now },
		add(ms) { a[i] = ms; i = (i + 1) % size; n = Math.min(size, n + 1) },
		/* a pause, a hidden tab: the next frame's time not counted */
		gap() { last = null },
		stats() { return stats(Array.from(a.subarray(0, n))) },
		clear() { i = n = 0; last = null }
	};
}
const DRAWS = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'];
const SETS = ['uniform1f', 'uniform1i', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv', 'uniformMatrix3fv', 'uniformMatrix4fv'];
function meter(gl, R) {
	let c = null, kept = null, frames = 0, build = 0;
	const zero = () => ({draws: 0, sets: 0, points: 0, programs: 0});
	return {
		start() {
			if (kept) return; c = zero(); frames = 0; build = 0; kept = {};
			for (const k of DRAWS) if (gl[k]) { const f = gl[k]; kept[k] = f; const inst = /Instanced/.test(k), el = /Elements/.test(k);
				gl[k] = function () { c.draws++; c.points += (el ? arguments[1] : arguments[2]) * (inst ? arguments[el ? 4 : 3] : 1); return f.apply(gl, arguments) } }
			for (const k of SETS) if (gl[k]) { const f = gl[k]; kept[k] = f; gl[k] = function () { c.sets++; return f.apply(gl, arguments) } }
			{ const f = gl.useProgram; kept.useProgram = f; gl.useProgram = function () { c.programs++; return f.apply(gl, arguments) } }
			if (R && R.frame) { const f = R.frame; kept.frame = f; R.frame = function () { const t = performance.now(); try { return f.apply(R, arguments) } finally { build += performance.now() - t; frames++ } } }
		},
		/* per frame: the counts, and the renderer's time building it (ms) */
		stop() {
			if (!kept) return null;
			for (const k in kept) if (k == 'frame') R.frame = kept.frame; else gl[k] = kept[k];
			kept = null; const k = Math.max(1, frames);
			return {frames, draws: c.draws / k, sets: c.sets / k, points: c.points / k, programs: c.programs / k, build: build / k};
		}
	};
}
function renderer() { const R = root.RiftRender; return R && R.probe ? R.probe() : {software: false, renderer: ''} }
/* a renderer's name, shorter: ANGLE's wrapping taken off ("ANGLE (Intel, Mesa Intel(R) UHD Graphics 620 (WHL GT2), OpenGL 4.6)" →
   "Mesa Intel(R) UHD Graphics 620 (WHL GT2)") */
function shortName(r) { const m = /^ANGLE \(([^,]*), (.*?)(?:, [^,]*)?\)$/.exec(String(r || '')); return m ? m[2] : String(r || '') }
const RiftBench = {stats, ring, meter, renderer, shortName};
if (typeof module != 'undefined') module.exports = RiftBench; else root.RiftBench = RiftBench;
})(typeof window != 'undefined' ? window : globalThis);
