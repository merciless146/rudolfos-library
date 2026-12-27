/* ===== Rifthelm: the Ultra quality setting (docs/plan-rifthelm-ultra-worlds.md, Part 7).
   What is worked out without a graphics card, so that node can test it:
   - the effects over the finished frame, and the particles, and their switches (FX; settings.js keeps them in graphics.fx), and what the
     renderer is told for a frame (post): nothing unless the quality is Ultra, low-power mode is off and the renderer is
     WebGL; Reduce flashing and Reduce motion turn the flare's flicker and the film grain off;
   - the offer to go back to High (offer): the frame rate under 30 for OFFER.secs together while automatic resolution has
     nothing lower to go to (or is off). Declined, it is not made again until the game is next started;
   - the sky from the place in the galaxy (place, moreStars): a nebula band along the galaxy's flattened plane, brightest
     towards its centre, and a denser field of faint far stars. Both come from where the pilot is and from nothing else,
     and change slowly from one star to its neighbours: the same sky from the same place;
   - the words, in the nine languages (WORDS).
   render.js draws all of it. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
/* the frame's effects, in the order Settings lists them */
const FX = ['hdr', 'bloom', 'flare', 'shafts', 'grade', 'vignette', 'grain', 'particles', 'clouds'];   /* (particles: Part 7 item 4, particles.js; clouds: Part 6, clouds.js; not passes over the frame, but switched with them) */
const LABEL = {hdr: 'Wide range of light', bloom: 'Bloom', flare: 'Lens flare', shafts: 'Light shafts', grade: 'Colour grading', vignette: 'Vignette', grain: 'Film grain', particles: 'Particles', clouds: 'Clouds'};
const DEFAULTS = () => Object.fromEntries(FX.map(k => [k, true]));
const sanitise = x => Object.fromEntries(FX.map(k => [k, !x || typeof x[k] != 'boolean' ? true : x[k]]));
/* whether Ultra is in force: chosen, not in low-power mode, and drawn by WebGL */
const on = (graphics, env) => !!graphics && graphics.quality == 'ultra' && !(env && env.lowPower) && !(env && env.webgl === false);
/* what the renderer does over the frame (null: nothing). a11y: {flash (reduce flashing, already resolved), motion} */
function post(graphics, a11y, env) {
	if (!on(graphics, env)) return null;
	const fx = sanitise(graphics.fx), calm = !!(a11y && (a11y.flash || a11y.motion));
	/* (the particles: sparks dimmer with Reduce flashing, and the ice does not glint; with Reduce motion no dust or ice streams past) */
	return Object.assign(fx, {grain: fx.grain && !calm, flicker: fx.flare && !calm, motes: fx.particles && !(a11y && a11y.motion), dim: !!(a11y && a11y.flash)});
}
/* the offer to go back to High. st: {low (seconds under OFFER.fps together), declined, shown}; each call is one
   measurement: {fps, secs (what it was measured over), ultra (in force), floor (automatic resolution has nothing lower)}.
   Returns true when the offer is to be shown now. */
const OFFER = {fps: 30, secs: 6};
function offer(st, m) {
	if (!m.ultra || st.declined) { st.low = 0; return false }
	if (st.shown) return false;
	if (m.fps < OFFER.fps && m.floor) st.low = (st.low || 0) + m.secs; else st.low = 0;
	if (st.low >= OFFER.secs) { st.shown = true; return true }
	return false;
}

/* ---------- the sky ---------- */
const NEB = {stars: 9000, width: 0.34, cube: 512};
/* where the pilot is, as the sky needs it: the way to the galaxy's centre, how far out (0 at the centre, 1 at its edge),
   and which galaxy. rMax: the galaxy's reach in parsecs */
function place(star, rMax) {
	const x = star.x || 0, y = star.y || 0, z = star.z || 0, d = Math.hypot(x, y, z);
	return {core: d > 1e-9 ? [-x / d, -y / d, -z / d] : [1, 0, 0], far: Math.max(0, Math.min(1, d / (rMax || 239))), rift: !!star.rift};
}
/* the nebula's settings for the renderer: its strength (thinner far out, where there is less galaxy to look through),
   how strongly it gathers towards the centre, and its two colours (the Rift's are colder) */
function nebula(P) {
	const k = 0.55 + 0.45 * (1 - P.far);
	return {core: P.core, strength: Math.round(k * 1000) / 1000, gather: Math.round((0.35 + 0.5 * P.far) * 1000) / 1000, width: NEB.width,
		a: P.rift ? [0.3, 0.2, 0.62] : [0.2, 0.3, 0.62], b: P.rift ? [0.1, 0.5, 0.48] : [0.62, 0.26, 0.34], seed: P.rift ? 977 : 311};
}
const mix32 = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0 };
/* the denser starfield: far stars too faint to be anyone's neighbours, [dx, dy, dz, r, g, b, size] each, as the
   renderer's sky takes them. The same candidates everywhere (so a star seen from one system is there from the next); how
   many of them show depends on the plane and on the way to the centre, which is all a place changes. */
function moreStars(P) {
	const out = [], c = P.core, base = P.rift ? 0x51f7 : 0x2b61;
	for (let i = 0; i < NEB.stars; i++) {
		const h1 = mix32(base + i * 4), h2 = mix32(base + i * 4 + 1), h3 = mix32(base + i * 4 + 2), h4 = mix32(base + i * 4 + 3);
		const z = h1 / 4294967296 * 2 - 1, a = h2 / 4294967296 * 2 * Math.PI, r = Math.sqrt(1 - z * z), d = [r * Math.cos(a), r * Math.sin(a), z];
		const band = Math.exp(-(z / NEB.width) * (z / NEB.width)), to = Math.max(0, d[0] * c[0] + d[1] * c[1] + d[2] * c[2]);
		const keep = (0.22 + 0.78 * band) * (0.55 + 0.45 * to * to);
		if ((h3 & 0xffff) / 65536 > keep) continue;
		const u = (h3 >>> 16) / 65536, big = (h4 & 255) < 10, b = (big ? 0.3 : 0.07) + 0.22 * u * u, t = ((h4 >>> 8) & 255) / 255;
		/* cool blue-white to warm, as the old stars of an elliptical galaxy are: mostly warm */
		const col = t < 0.25 ? [0.78, 0.86, 1] : t < 0.6 ? [1, 0.96, 0.88] : [1, 0.84, 0.66];
		out.push(d[0], d[1], d[2], col[0] * b, col[1] * b, col[2] * b, big ? 2 : 1);
	}
	return out;
}

/* ---------- the words ---------- */
const CODES = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'];
const LIST = {
	'Ultra': ['Ultra', 'Ultra', 'Ultra', 'Ultra', 'Ультра', '极致', 'ウルトラ', '울트라'],
	'Ultra effects': ['Efectos de Ultra', 'Efeitos do Ultra', 'Effets Ultra', 'Ultra-Effekte', 'Эффекты «Ультра»', '极致效果', 'ウルトラの効果', '울트라 효과'],
	'Wide range of light': ['Amplio rango de luz', 'Ampla gama de luz', 'Large plage de lumière', 'Großer Helligkeitsumfang', 'Широкий диапазон яркости', '宽广的亮度范围', '広い明暗の幅', '넓은 밝기 범위'],
	'Bloom': ['Resplandor', 'Brilho difuso', 'Flou lumineux', 'Überstrahlen', 'Свечение', '泛光', 'ブルーム', '블룸'],
	'Lens flare': ['Destello de lente', 'Reflexo de lente', 'Reflets d’objectif', 'Linsenreflexe', 'Блики объектива', '镜头光晕', 'レンズフレア', '렌즈 플레어'],
	'Light shafts': ['Haces de luz', 'Feixes de luz', 'Rayons de lumière', 'Lichtstrahlen', 'Лучи света', '光束', '光の筋', '빛줄기'],
	'Colour grading': ['Gradación de color', 'Gradação de cor', 'Étalonnage des couleurs', 'Farbkorrektur', 'Цветокоррекция', '调色', 'カラーグレーディング', '색 보정'],
	'Vignette': ['Viñeta', 'Vinheta', 'Vignettage', 'Vignette', 'Виньетка', '暗角', 'ビネット', '비네트'],
	'Particles': ['Partículas', 'Partículas', 'Particules', 'Partikel', 'Частицы', '粒子', 'パーティクル', '입자'],
	'Clouds': ['Nubes', 'Nuvens', 'Nuages', 'Wolken', 'Облака', '云层', '雲', '구름'],
	'Film grain': ['Grano de película', 'Granulado de filme', 'Grain de pellicule', 'Filmkorn', 'Зернистость плёнки', '胶片颗粒', 'フィルムグレイン', '필름 그레인'],
	'Ultra adds effects over the finished frame, a nebula and a denser starfield. It needs a graphics chip, and low-power mode turns it off.': [
		'Ultra añade efectos sobre la imagen terminada, una nebulosa y un campo de estrellas más denso. Necesita un chip gráfico, y el modo de bajo consumo lo desactiva.',
		'O Ultra acrescenta efeitos sobre a imagem pronta, uma nebulosa e um campo de estrelas mais denso. Precisa de um chip gráfico, e o modo de baixo consumo desliga-o.',
		'Ultra ajoute des effets sur l’image terminée, une nébuleuse et un champ d’étoiles plus dense. Il lui faut une puce graphique, et le mode économie d’énergie le désactive.',
		'Ultra legt Effekte über das fertige Bild, dazu ein Nebel und ein dichteres Sternenfeld. Es braucht einen Grafikchip, und der Energiesparmodus schaltet es ab.',
		'«Ультра» добавляет эффекты поверх готового кадра, туманность и более густое звёздное поле. Нужен графический чип, а режим энергосбережения его отключает.',
		'极致画质会在完成的画面上添加效果，并带来星云和更密集的星空。它需要图形芯片，低功耗模式会将其关闭。',
		'ウルトラは仕上がった画面に効果を重ね、星雲とより密な星空を加えます。グラフィックチップが必要で、省電力モードでは無効になります。',
		'울트라는 완성된 화면 위에 효과를 더하고 성운과 더 촘촘한 별밭을 그립니다. 그래픽 칩이 필요하며, 저전력 모드에서는 꺼집니다.'],
	'Reduce flashing and Reduce motion turn off the flicker of the flare and the film grain.': [
		'Reducir destellos y Reducir movimiento desactivan el parpadeo del destello y el grano de película.',
		'Reduzir clarões e Reduzir movimento desligam a cintilação do reflexo e o granulado de filme.',
		'Réduire les flashs et Réduire les mouvements désactivent le scintillement des reflets et le grain de pellicule.',
		'„Blitze reduzieren“ und „Bewegung reduzieren“ schalten das Flackern der Linsenreflexe und das Filmkorn ab.',
		'«Уменьшить вспышки» и «Уменьшить движение» отключают мерцание бликов и зернистость плёнки.',
		'“减少闪烁”和“减少动态效果”会关闭光晕的闪动和胶片颗粒。',
		'「点滅を減らす」と「動きを減らす」は、フレアのちらつきとフィルムグレインを無効にします。',
		'‘깜박임 줄이기’와 ‘움직임 줄이기’는 플레어의 깜박임과 필름 그레인을 끕니다.'],
	'Ultra is drawing fewer than 30 frames a second on this computer.': [
		'Ultra está dibujando menos de 30 imágenes por segundo en este equipo.',
		'O Ultra está a desenhar menos de 30 imagens por segundo neste computador.',
		'Ultra affiche moins de 30 images par seconde sur cet ordinateur.',
		'Ultra zeichnet auf diesem Computer weniger als 30 Bilder pro Sekunde.',
		'«Ультра» рисует на этом компьютере меньше 30 кадров в секунду.',
		'在这台电脑上，极致画质每秒绘制不到 30 帧。',
		'このコンピューターでは、ウルトラの描画が毎秒30フレームを下回っています。',
		'이 컴퓨터에서 울트라는 초당 30프레임 미만으로 그려지고 있습니다.'],
	'Go back to High': ['Volver a Alta', 'Voltar a Alta', 'Revenir à Haute', 'Zurück zu Hoch', 'Вернуться к «Высокому»', '改回“高”', '「高」に戻す', '높음으로 돌아가기'],
	'Keep Ultra': ['Mantener Ultra', 'Manter o Ultra', 'Garder Ultra', 'Ultra behalten', 'Оставить «Ультра»', '保留极致', 'ウルトラのままにする', '울트라 유지']};
const WORDS = Object.fromEntries(Object.entries(LIST).map(([en, l]) => [en, Object.fromEntries(CODES.map((c, i) => [c, l[i]]))]));
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);

const RiftUltra = {FX, LABEL, DEFAULTS, sanitise, on, post, OFFER, offer, NEB, place, nebula, moreStars, WORDS};
if (typeof module != 'undefined') module.exports = RiftUltra; else root.RiftUltra = RiftUltra;
})(typeof window != 'undefined' ? window : globalThis);
