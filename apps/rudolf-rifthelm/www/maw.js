/* ===== Rifthelm: the Maw drawn right (docs/plan-rifthelm-core.md, "Polish for the Core and the Maw"; M6.1) =====
   A black hole as a viewer would see one, in lengths of its horizon's radius (its Schwarzschild radius, 2.95 km a sun):
   - the shadow: the dark disc is bigger than the horizon. A viewer standing still at r sees it with
       sin a = (sqrt(27) / 2) (1 / r) sqrt(1 - 1 / r)
     which far off is 2.6 radii wide (2.598: sqrt(27) / 2), and from the safety's three radii fills 45 degrees each way;
   - the photon ring: a thin bright ring at the shadow's edge (light that went round at 1.5 radii);
   - the accretion disc: its inner edge at three radii (the innermost stable orbit), turning visibly (an orbit there
     takes about a second, slower further out: in rings, each turning whole, so the pattern never winds up), the side
     turning towards the viewer brighter and bluer, the side turning away dim and red;
   - the light bent round it (WebGL with a graphics card): each pixel's ray is followed back past the hole. Inside 200
     radii by steps along the true path (x'' = -1.5 h^2 x / r^5, h the ray's turning moment: it gives the shadow, the
     ring, and the far side of the disc seen arched over the top and under the bottom); outside, by the small bend
     2 / b of a ray that passes b radii off. The sky behind is the frame drawn so far (the stars and the glows), looked
     up where the bent ray points (a lens over the screen: what is off the screen is mirrored in).
   Three ways of drawing, one look:
   - lens (WebGL, F.hole.lens): all of the above;
   - plain (WebGL on a software renderer, low quality or low power): the shadow at its true size, the ring and the disc
     along straight rays: a few sums a pixel, no loop, no copy of the frame;
   - the Canvas fallback: the same three as circles and arcs.
   F.hole = {pos (the hole, in the frame's own coordinates), rs (its horizon's radius), axis (the disc's, a unit
   vector), t (seconds), lens (true or false), slow (Reduce motion: the disc turns an eighth as fast), out (the disc's
   outer edge, in radii)}.
   render.js calls webgl(gl, env).draw and canvas(...); play.js sets F.hole. The numbers and trace() (the same steps
   as the shader, for the tests) are pure. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
/* shadow: its radius seen from afar; photon: the photon sphere; isco: the disc's inner edge; out: its outer edge;
   zone: inside it the ray is followed by steps (each 0.03 + 0.2 r long, shorter inside three radii: a kick, a drift, a kick), steps: at most; period: seconds for a turn at the inner edge;
   ringW: the photon ring's width, as a share of the shadow's radius; minPx: a shadow smaller than this is left to
   the old far-off look (a dark point in its glow) */
const MAW = {shadow: Math.sqrt(27) / 2, photon: 1.5, isco: 3, out: 9, zone: 200, steps: 64, step: [0.03, 0.2], period: 1.1, slow: 8, ringW: 0.03, band: 0.42, minPx: 1.5, wrap: 4096};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
/* the sine of the shadow's half angle, for a viewer standing still r radii from the centre (1.5 and out; inside the
   photon sphere it covers more than half the sky: the safety keeps every ship at three) */
function shadowSin(r) { return r <= MAW.photon ? 1 : Math.min(1, MAW.shadow / r * Math.sqrt(1 - 1 / r)) }
/* the gas's speed in a circular orbit at rho, as a share of light's, to a viewer standing still there (a half at three radii) */
const orbitSpeed = rho => Math.min(0.99, Math.sqrt(0.5 / Math.max(rho - 1, 0.5)));
/* how much brighter (or dimmer) gas moving at beta looks, its motion at cosine c to the light that reaches the viewer */
const doppler = (beta, c) => Math.sqrt(1 - beta * beta) / (1 - beta * c);
/* a clock held still at r radii, against one far off (0.82 at three radii) */
const clockRate = r => Math.sqrt(Math.max(0, 1 - 1 / r));
/* the small bend (radians) of a ray passing b radii off, from a viewer who sees the hole at cosine c from the ray */
const bendFar = (b, c) => (1 + c) / b;
/* a ray followed back from the viewer at o (radii from the hole) along d (a unit vector), as the shader does it:
   {captured, dir (where it comes from, a unit vector), rmin, crossings: [{p, v}] of the disc's plane (normal n), steps} */
function trace(o, d, n) {
	const Z = MAW.zone, ro = len(o), cosT = -dot(o, d) / ro, b0 = len(cross(o, d)), out = {captured: false, dir: d.slice(), rmin: Infinity, crossings: [], steps: 0};
	const eb = (x, v) => norm(mul(add(x, mul(v, -dot(x, v) / dot(v, v))), -1));   /* (towards the axis the ray would pass the hole on) */
	if (b0 >= Z || (ro > Z && cosT <= 0)) { if (b0 > 1e-9) out.dir = norm(add(d, mul(eb(o, d), bendFar(b0, cosT)))); out.rmin = b0; return out }
	let x = o.slice(), v = d.slice();
	if (ro > Z) {
		/* to the zone's edge along the straight ray, with the bend gathered on the way in */
		const q = b0 / Z, sq = Math.sqrt(1 - q * q), pre = b0 * (1 / (Z * Z) - 1 / (ro * ro)) / (cosT + sq), e = eb(o, d);
		const bb = dot(x, v), dd = bb * bb - (ro * ro - Z * Z); x = add(x, mul(v, -bb - Math.sqrt(Math.max(0, dd))));
		if (b0 > 1e-9) v = norm(add(v, mul(e, pre)));
	} else {
		/* a viewer inside the zone: the ray's own angle there is not the one the path is reckoned in (the lengths along
		   the way in are stretched by 1 / sqrt(1 - 1 / r)), and its pace is set by how far in the viewer stands */
		const rh = mul(x, 1 / ro), dr = dot(v, rh), c = norm(add(add(v, mul(rh, -dr)), mul(rh, dr * Math.sqrt(1 - 1 / ro)))), s2 = 1 - dot(c, rh) ** 2;
		v = mul(c, 1 / Math.sqrt(1 - s2 / ro));
	}
	const hv = cross(x, v), h2 = dot(hv, hv), acc = y => { const r2 = dot(y, y); return -1.5 * h2 / (r2 * r2 * Math.sqrt(r2)) }; let sP = n ? dot(x, n) : 0;
	for (let i = 0; i < MAW.steps; i++) {
		const r = len(x); out.rmin = Math.min(out.rmin, r); out.steps = i;
		if (r < 1) { out.captured = true; return out }
		if (r > Z * 1.02 && dot(x, v) > 0) break;
		const dt = MAW.step[0] + MAW.step[1] * r * Math.min(1, (r - 0.8) / 2.2); v = add(v, mul(x, acc(x) * dt / 2)); const xn = add(x, mul(v, dt)); v = add(v, mul(xn, acc(xn) * dt / 2));
		if (n) { const sN = dot(xn, n); if (sP * sN < 0) { const f = sP / (sP - sN); out.crossings.push({p: add(x, mul(add(xn, mul(x, -1)), f)), v: norm(v)}) } sP = sN }
		x = xn;
	}
	/* the rest of the bend, from where the steps stopped on out */
	const vv = norm(v), r1 = len(x), s1 = dot(x, vv), b1 = len(cross(x, vv));
	out.dir = b1 > 1e-9 && r1 >= Z && s1 > 0 ? norm(add(vv, mul(eb(x, vv), b1 / (r1 * (r1 + s1))))) : vv;
	/* towards the zone's edge the stepped ray gives way to the small bend's own sum, so no seam shows where they meet */
	if (b0 > 0.6 * Z) { const t = (b0 - 0.6 * Z) / (0.4 * Z), k = t * t * (3 - 2 * t), wk = norm(add(d, mul(eb(o, d), bendFar(b0, cosT)))); out.dir = norm(add(mul(out.dir, 1 - k), mul(wk, k))) }
	return out;
}
/* what of the hole a frame shows: its distance in radii, the shadow's half angle and its radius in pixels (h: the
   picture's height), and how much of the old far-off glow is left (all of it under 4 pixels, none over 20) */
function seen(hole, camP, fov, h) {
	const o = [(camP[0] - hole.pos[0]) / hole.rs, (camP[1] - hole.pos[1]) / hole.rs, (camP[2] - hole.pos[2]) / hole.rs], ro = Math.max(1.5001, len(o));
	const sinA = shadowSin(ro), a = Math.asin(sinA), fy = 1 / Math.tan((fov || 70) * Math.PI / 360), px = Math.tan(Math.min(a, 1.5)) * fy * h / 2;
	const t = Math.min(1, Math.max(0, (px - 4) / 16));
	return {o, ro, sinA, angle: a, px, far: 1 - t * t * (3 - 2 * t), draw: px >= MAW.minPx};
}
/* a frame for the disc: two unit vectors in its plane */
function discFrame(axis) { const e1 = norm(cross(axis, Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); return {e1, e2: cross(axis, e1)} }

/* ---------------- WebGL ---------------- */
const f1 = x => (+x).toFixed(6);
const GLSL_DISC = `
uniform vec3 uN, uE1; uniform vec4 uP;   /* uP: the time (s, wrapped), the turn at the inner edge (rad/s), the disc's outer edge, the ring's own brightness */
float ringOf(float k, float ang) { float rc = ${f1(MAW.isco)} + (k + 0.5) * ${f1(MAW.band)}; float a = ang - uP.y * pow(${f1(MAW.isco)} / rc, 1.5) * uP.x + k * 2.4;
 return (0.55 + 0.45 * sin(a * 3.0 + 1.7 * sin(a * 2.0 + k))) * (0.75 + 0.25 * sin(a * 11.0 + k * 5.1)); }
/* the disc where a ray (going along v, away from the viewer) meets its plane at p: its light, and how much it hides */
vec4 discAt(vec3 p, vec3 v) { float rho = length(p); if (rho < ${f1(MAW.isco)} || rho > uP.z) return vec4(0.0);
 float ang = atan(dot(p, cross(uN, uE1)), dot(p, uE1)), kf = (rho - ${f1(MAW.isco)}) / ${f1(MAW.band)} - 0.5, k0 = floor(kf);
 float streak = mix(ringOf(k0, ang), ringOf(k0 + 1.0, ang), smoothstep(0.2, 0.8, kf - k0));
 float I = pow(${f1(MAW.isco)} / rho, 2.2) * smoothstep(${f1(MAW.isco)}, ${f1(MAW.isco + 0.3)}, rho) * (1.0 - smoothstep(uP.z * 0.7, uP.z, rho));
 float beta = min(0.99, sqrt(0.5 / max(rho - 1.0, 0.5))), dl = sqrt(1.0 - beta * beta) / (1.0 - beta * dot(normalize(cross(uN, p)), -v));
 vec3 col = mix(vec3(1.0, 0.93, 0.8), vec3(1.0, 0.45, 0.12), smoothstep(${f1(MAW.isco)}, uP.z, rho));
 col = dl > 1.0 ? mix(col, vec3(0.85, 0.92, 1.0), clamp((dl - 1.0) * 0.9, 0.0, 0.6)) : col * vec3(1.0, dl, dl * dl);
 return vec4(col * (I * (0.35 + 0.65 * streak) * pow(dl, 2.5) * 0.62), clamp(I * 1.7, 0.0, 1.0) * 0.92); }
`;
const VS = `#version 300 es
precision highp float;
in vec2 aP; uniform vec4 uBox; out vec2 vQ; void main() { vQ = uBox.xy + aP * uBox.zw; gl_Position = vec4(vQ, 0.0, 1.0); }`;
const FS_HEAD = nv => `#version 300 es
precision highp float;
${nv}
in vec2 vQ; uniform vec3 uR, uU, uF, uO; uniform vec2 uK; uniform vec4 uS;   /* uS: the shadow's cosine, its half angle, the hole's depth, how far out the bend is drawn (its cosine) */
out vec4 o;
${GLSL_DISC}`;
/* the plain look: straight rays */
const FS_PLAIN = nv => FS_HEAD(nv) + `
void main() { vec3 d = normalize(uF + uR * (vQ.x / uK.x) + uU * (vQ.y / uK.y)); float ro = length(uO), cosT = dot(d, -uO) / ro;
 bool dark = cosT > uS.x; vec3 C = vec3(0.0); float A = 0.0;
 float dn = dot(d, uN), t = abs(dn) > 1e-5 ? -dot(uO, uN) / dn : -1.0;
 if (t > 0.0 && !(dark && t > ro * cosT)) { vec4 e = discAt(uO + d * t, d); C = e.rgb; A = e.a; }
 float ang = acos(clamp(cosT, -1.0, 1.0)), w = uS.y * ${f1(MAW.ringW)} + 0.0006, side = dot(normalize(cross(uN, -uO / ro)), d);
 float ring = exp(-pow((ang - uS.y - w) / w, 2.0)) * uP.w * (0.85 + 0.55 * clamp(side / max(sin(uS.y), 0.001), -1.0, 1.0));
 C += (1.0 - A) * vec3(1.0, 0.9, 0.74) * ring; if (dark) A = 1.0; else A = max(A, min(1.0, ring * 0.6));
 if (A < 0.004) discard;
 o = vec4(nightVision(C), A); gl_FragDepth = A > 0.5 ? uS.z : 0.999999; }`;
/* the lens: each ray followed back past the hole, the sky behind looked up where it ends */
const FS_LENS = nv => FS_HEAD(nv) + `
uniform sampler2D uSky;
vec3 towardsAxis(vec3 x, vec3 v) { vec3 q = x - v * (dot(x, v) / dot(v, v)); return -q / max(length(q), 1e-6); }
vec3 skyAt(vec3 v) { float w = dot(v, uF); vec3 q = w > 0.0 ? v : -v; vec2 uv = vec2(dot(q, uR) * uK.x, dot(q, uU) * uK.y) / max(abs(w), 0.02) * 0.5 + 0.5; return textureLod(uSky, uv, 0.0).rgb; }
void main() { vec3 d = normalize(uF + uR * (vQ.x / uK.x) + uU * (vQ.y / uK.y)); float ro = length(uO), cosT = dot(d, -uO) / ro, b0 = length(cross(uO, d));
 const float Z = ${f1(MAW.zone)};
 vec3 C = vec3(0.0), v = d; float A = 0.0; bool dark = false; float rmin = 1e9;
 /* (the bend eases to nothing at the edge of what is drawn, so no seam shows) */
 float ease = smoothstep(uS.w, mix(uS.w, 1.0, 0.35), cosT);
 if (b0 >= Z || (ro > Z && cosT <= 0.0)) { v = normalize(d + towardsAxis(uO, d) * ((1.0 + cosT) / max(b0, 1e-3) * ease)); }
 else { vec3 x = uO;
  if (ro > Z) { float q = b0 / Z, sq = sqrt(1.0 - q * q); vec3 e = towardsAxis(uO, d);
   float bb = dot(x, v); x += v * (-bb - sqrt(max(0.0, bb * bb - (ro * ro - Z * Z))));
   v = normalize(v + e * (b0 * (1.0 / (Z * Z) - 1.0 / (ro * ro)) / (cosT + sq))); }
  else { vec3 rh = x / ro; float dr = dot(v, rh); vec3 c = normalize(v - rh * dr + rh * (dr * sqrt(1.0 - 1.0 / ro))); float cr = dot(c, rh); v = c / sqrt(1.0 - (1.0 - cr * cr) / ro); }
  vec3 hv = cross(x, v); float h2 = dot(hv, hv), sP = dot(x, uN);
  for (int i = 0; i < ${MAW.steps}; i++) { float r2 = dot(x, x), r = sqrt(r2); rmin = min(rmin, r);
   if (r < 1.0) { dark = true; break; }
   if (r > Z * 1.02 && dot(x, v) > 0.0) break;
   float dt = ${f1(MAW.step[0])} + ${f1(MAW.step[1])} * r * min(1.0, (r - 0.8) / 2.2); v += x * (-0.75 * h2 / (r2 * r2 * r) * dt); vec3 xn = x + v * dt; float n2 = dot(xn, xn); v += xn * (-0.75 * h2 / (n2 * n2 * sqrt(n2)) * dt); float sN = dot(xn, uN);
   if (sP * sN < 0.0) { vec4 e = discAt(mix(x, xn, sP / (sP - sN)), normalize(v)); C += (1.0 - A) * e.rgb; A += (1.0 - A) * e.a; }
   x = xn; sP = sN; if (A > 0.995) break; }
  v = normalize(v); float r1 = length(x), s1 = dot(x, v);
  if (!dark && r1 >= Z && s1 > 0.0) v = normalize(v + towardsAxis(x, v) * (length(cross(x, v)) / (r1 * (r1 + s1))));
  if (!dark && b0 > 0.6 * Z) v = normalize(mix(v, normalize(d + towardsAxis(uO, d) * ((1.0 + cosT) / b0)), smoothstep(0.6 * Z, Z, b0)));
  if (!dark) { float g = (rmin - ${f1(MAW.photon)}) / 0.25; C += (1.0 - A) * vec3(1.0, 0.9, 0.74) * (exp(-g * g) * uP.w * 1.2); } }
 vec3 sky = dark ? vec3(0.0) : skyAt(v);
 o = vec4(nightVision(C) + (1.0 - A) * sky, 1.0); gl_FragDepth = dark || A > 0.5 ? uS.z : 0.999999; }`;
/* env: {prog(vs, fs, binds), NV (the night vision's GLSL), FAR} from render.js */
function webgl(gl, env) {
	const P = {}, U = {}; let vao = null, tex = null, fb = null, tw = 0, th = 0, tms = null, tfl = null;
	const make = k => { P[k] = env.prog(VS, (k == 'lens' ? FS_LENS : FS_PLAIN)(env.NV), [['aP', 0]]); U[k] = {}; const n = gl.getProgramParameter(P[k], gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(P[k], i); U[k][u.name] = gl.getUniformLocation(P[k], u.name) } };
	const quad = () => { vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null) };
	/* the frame so far (the sky and the glows), copied for the lens to look through: from a multisampled frame by a blit
	   (the copy then of the frame's own kind, RGBA; else RGB, which a canvas without alpha can be copied into); in half floats when
	   the frame is (Ultra), as WebGL copies between the two kinds neither way */
	function copy(w, h, target) {
		if (!tex || tw != w || th != h || tms != !!target.ms || tfl != !!target.float) { if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); tw = w; th = h; tms = !!target.ms; tfl = !!target.float; gl.bindTexture(gl.TEXTURE_2D, tex);
			if (tfl) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else if (tms) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
			if (!fb) fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb) }
		if (target.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb) }
		else { gl.bindTexture(gl.TEXTURE_2D, tex); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h) }
	}
	/* B: the camera's basis; K: [fy h / w, fy]; target: {fb: the frame being drawn into (null: the canvas), ms: it is
	   multisampled, and not the canvas; float: it is in half floats}. Leaves blending off and the depth test on, as the sprites after it want */
	function draw(F, B, K, w, h, target) {
		const H = F.hole, S = seen(H, F.cam.p, F.fov, h); if (!S.draw) return false;
		const lens = !!H.lens, k = lens ? 'lens' : 'plain'; if (!P[k]) make(k); if (!vao) quad();
		const out = H.out || MAW.out, toH = mul(S.o, -1 / len(S.o)), z = dot(toH, B.f) * len(S.o);
		/* how far out it is drawn: the disc's edge, and (the lens) to where the bend is under a pixel and a half */
		const pxAng = 2 / (K[1] * h), reach = lens ? Math.max(out * 1.15, 2 / (1.5 * pxAng)) : Math.max(out * 1.15, MAW.shadow * 1.3), half = S.ro <= reach * 1.02 ? Math.PI : Math.asin(Math.min(1, reach / S.ro));
		/* the part of the screen that covers: all of it when the hole is close, wide or behind the edge */
		let box = [0, 0, 1, 1];
		if (half < 1.0 && z > 0) { const cx = dot(toH, B.r) * K[0] / dot(toH, B.f), cy = dot(toH, B.u) * K[1] / dot(toH, B.f), ang = Math.acos(Math.min(1, dot(toH, B.f)));
			if (ang + half < 1.2) { const r = Math.tan(ang + half) - Math.tan(Math.max(0, ang - half)) + Math.tan(half); box = [cx, cy, r * K[0] * 1.05, r * K[1] * 1.05] } }
		else if (half < 1.0 && Math.acos(Math.max(-1, Math.min(1, dot(toH, B.f)))) - half > 1.45) return false;   /* (wholly behind) */
		if (lens) copy(w, h, target);
		gl.useProgram(P[k]); const u = U[k];
		gl.uniform4fv(u.uBox, box); gl.uniform3fv(u.uR, B.r); gl.uniform3fv(u.uU, B.u); gl.uniform3fv(u.uF, B.f); gl.uniform2fv(u.uK, K); gl.uniform3fv(u.uO, S.o);
		gl.uniform3fv(u.uN, H.axis); gl.uniform3fv(u.uE1, discFrame(H.axis).e1);
		gl.uniform4f(u.uP, (H.t || 0) % MAW.wrap, 2 * Math.PI / MAW.period / (H.slow ? MAW.slow : 1), out, 1);
		gl.uniform4f(u.uS, Math.cos(S.angle), S.angle, Math.log2(1 + Math.max(len(S.o) * H.rs, 0)) / Math.log2(1 + env.FAR), Math.cos(half));
		if (u.uNV) gl.uniform1f(u.uNV, F.nightVision || 0);
		if (lens) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uSky, 3); gl.activeTexture(gl.TEXTURE0); gl.disable(gl.BLEND) }
		else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }
		gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE);
		gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.bindVertexArray(null);
		if (lens) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0) }
		gl.disable(gl.BLEND);
		return k;
	}
	return {draw};
}

/* ---------------- the Canvas fallback: the far half of the disc, the shadow, the ring, the near half ---------------- */
function canvas(ctx, F, B, S0, w, h) {
	const H = F.hole, S = seen(H, F.cam.p, F.fov, h); if (!S.draw) return false;
	const toH = mul(S.o, -1 / len(S.o)), zc = dot(toH, B.f); if (zc <= 0.05) return false;
	const cx = w / 2 + dot(toH, B.r) * S0 / zc, cy = h / 2 - dot(toH, B.u) * S0 / zc, k = S0 / zc / S.ro, out = H.out || MAW.out;   /* (k: pixels a radius) */
	const rSh = Math.tan(Math.min(S.angle, 1.4)) * S0 / zc, tilt = Math.abs(dot(H.axis, toH)), ax = [dot(H.axis, B.r), -dot(H.axis, B.u)], rot = Math.atan2(ax[1], ax[0]) + Math.PI / 2;
	const turn = ((H.t || 0) % MAW.wrap) * 2 * Math.PI / MAW.period / (H.slow ? MAW.slow : 1), sense = dot(cross(H.axis, toH), B.r) * Math.cos(rot) - dot(cross(H.axis, toH), B.u) * Math.sin(rot) > 0 ? -1 : 1;
	ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
	/* (the far half lies on the side its axis leans to when the axis points at the viewer, the other side when it points away) */
	const farUp = dot(H.axis, toH) > 0, W = (out - MAW.isco) / 7;
	const halfDisc = far => { ctx.save(); ctx.beginPath(); ctx.rect(-out * k * 1.1, far == farUp ? -out * k * 1.1 : 0, out * k * 2.2, out * k * 1.1); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
		for (let i = 0; i < 7; i++) { const r0 = MAW.isco + i * W, r1 = r0 + W, rho = (r0 + r1) / 2, I = Math.pow(MAW.isco / rho, 1.6), g = ctx.createLinearGradient(-rho * k, 0, rho * k, 0), c = [255, 235 - 16 * i | 0, 205 - 26 * i | 0];
			/* the side turning towards the viewer brighter */
			g.addColorStop(sense > 0 ? 0 : 1, 'rgba(' + c + ',' + Math.min(1, I * 1.25).toFixed(3) + ')'); g.addColorStop(sense > 0 ? 1 : 0, 'rgba(' + c.map((v, j) => v * [0.8, 0.5, 0.3][j] | 0) + ',' + (I * 0.3).toFixed(3) + ')');
			ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r1 * k, Math.max(0.5, r1 * k * tilt), 0, 0, 2 * Math.PI); ctx.ellipse(0, 0, r0 * k, Math.max(0.3, r0 * k * tilt), 0, 0, 2 * Math.PI); ctx.fill('evenodd');
			/* its turning: a brighter stretch going round each ring in its own time */
			const a = sense * turn * Math.pow(MAW.isco / rho, 1.5) + i * 2.4; ctx.strokeStyle = 'rgba(255,250,235,' + (I * 0.45).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, W * k * Math.max(0.2, tilt) * 0.8); ctx.beginPath(); ctx.ellipse(0, 0, rho * k, Math.max(0.5, rho * k * tilt), 0, a, a + 0.9); ctx.stroke() }
		ctx.restore() };
	halfDisc(true);
	ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, rSh, 0, 7); ctx.fill();
	ctx.strokeStyle = 'rgba(255,230,190,0.9)'; ctx.lineWidth = Math.max(1, rSh * MAW.ringW * 1.6); ctx.beginPath(); ctx.arc(0, 0, rSh + ctx.lineWidth / 2, 0, 7); ctx.stroke();
	halfDisc(false);
	ctx.restore();
	return 'canvas';
}

const RiftMaw = {MAW, shadowSin, orbitSpeed, doppler, clockRate, bendFar, trace, seen, discFrame, webgl, canvas};
if (isNode) module.exports = RiftMaw; else root.RiftMaw = RiftMaw;
})(typeof window != 'undefined' ? window : this);
