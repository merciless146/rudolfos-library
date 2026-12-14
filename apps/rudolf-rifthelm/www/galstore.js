/* ===== Rifthelm and Flashpoint: the galaxy's records (shared by both games; docs/plan-flashpoint.md Part 0) =====
   (0.5.8) The galaxy is kept over ten records (save.js split): the head, 'galaxy', and nine parts by region,
   'galaxy-1' to 'galaxy-9'. A part is written only when it changed since it was last loaded or saved. An older single
   record is read as it is, and split at the next save.
   (0.9.15) Both games open at once: every save gives the galaxy the next revision (rev), kept in the head and, so it
   can be checked without reading the head, in a small record of its own, 'galaxy-rev'. Before saving, a game reads
   that revision (read afresh: the game kit's own copy is this page's); if it moved since this game loaded or last saved the galaxy, the other game saved in between: the
   galaxy is read again and merged (save.js mergeGalaxy) before it is written, and the game is told what came in.
   make({RG, Sv, me, onMerged, onFull, onWarn}) -> {load, save, reset, parts, rev}
     me()            whose saves these are: {pilot: id} or {merc: id} (save.js mergeGalaxy)
     onMerged(gv)    the merged galaxy (packed), for the game to take in what the other game did
     onFull(), onWarn(fullness)   a part refused for its size; the records nearly full
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
function make(o) {
	const RG = o.RG, Sv = o.Sv, LAST = new Map();
	const parts = () => Array.from({length: Sv.PARTS}, (_, k) => 'galaxy-' + (k + 1));
	const st = {rev: 0, merges: 0};
	const num = v => Number.isInteger(v) && v >= 0 ? v : 0;
	/* (game kit 1.6.0: what's on disk now, not what this page last read or wrote; an older kit ignores it) */
	const FRESH = {fresh: true};
	async function read() {
		const head = await RG.load('galaxy', FRESH); LAST.clear();
		if (!head || typeof head.parts != 'number') return head;
		const ps = await Promise.all(parts().map(n => RG.load(n, FRESH).catch(() => null)));
		ps.forEach((p, k) => { if (p) LAST.set(k, JSON.stringify(p)) });
		return Sv.merge(head, ps);
	}
	/* the galaxy as saved, its revision noted */
	async function load() { const g = await read(); st.rev = g && typeof g == 'object' ? num(g.rev) : 0; return g }
	/* the revision on disk now: the small record, or the head's own (a galaxy last saved before 0.9.15) */
	async function revNow() {
		let r = null; try { r = await RG.load('galaxy-rev', FRESH) } catch (e) { r = null }
		if (r && typeof r == 'object' && Number.isInteger(r.rev)) return r.rev;
		let h = null; try { h = await RG.load('galaxy', FRESH) } catch (e) { h = null }
		return h && typeof h == 'object' ? num(h.rev) : 0;
	}
	let chain = Promise.resolve();
	/* one save at a time, in order: a second waits for the first, so the revisions follow one another */
	function save(gv) { const p = chain.then(() => save1(gv)); chain = p.catch(() => {}); return p }
	async function save1(gv) {
		const now = await revNow();
		if (now != st.rev) {
			let theirs = null; try { theirs = Sv.unpackGalaxy(await read()) } catch (e) { theirs = null }
			if (theirs) { gv = Sv.mergeGalaxy(gv, theirs, o.me ? o.me() : {}); st.merges++; if (o.onMerged) o.onMerged(gv) }
		}
		gv = Object.assign({}, gv, {rev: Math.max(now, st.rev) + 1});
		const sp = Sv.split(gv), out = [RG.save(sp.head, 'galaxy')], full = Sv.fullness(sp);
		sp.parts.forEach((p, k) => {
			const t = JSON.stringify(p); if (LAST.get(k) === t) return;
			LAST.set(k, t);
			out.push(RG.save(p, 'galaxy-' + (k + 1)).catch(e => { LAST.delete(k); if (o.onFull) o.onFull(); throw e }));
		});
		if (full.warn && o.onWarn) o.onWarn(full);
		st.fullness = full;
		await Promise.all(out);
		/* (the revision last: a game that reads it finds the galaxy it names already written) */
		await RG.save({rev: gv.rev}, 'galaxy-rev'); st.rev = gv.rev;
		return gv;
	}
	/* the galaxy cleared (its revision moves on, so a game open beside this one reads the new one) */
	async function reset() {
		await RG.save(null, 'galaxy'); for (const n of parts()) await RG.save(null, n); LAST.clear();
		const r = Math.max(await revNow(), st.rev) + 1; await RG.save({rev: r}, 'galaxy-rev'); st.rev = r;
	}
	return {load, save, reset, parts, get rev() { return st.rev }, get merges() { return st.merges }, get fullness() { return st.fullness }};
}
const RiftGalStore = {make};
if (typeof module != 'undefined') module.exports = RiftGalStore; else root.RiftGalStore = RiftGalStore;
})(typeof window != 'undefined' ? window : globalThis);
