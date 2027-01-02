// RudolfOS 1.6.5 (docs/plan-1.6.5.md Part 16, item 5): the PlayStation core of rudolf-emu passes a game's rumble on. A made-up PlayStation program (never a game;
// assembled below) speaks to the DualShock in the first port as games do: configuration mode, analog on, the two motors mapped (command 4D),
// then every frame the buttons read and the motors set: Cross held, the strong motor at 160 of 255; Circle held, the weak one on. The core is run
// with the calls Emu uses (RudolfOS desktop/emu26.js, iso/sys/emu/lr_api.c): lr_rumble(port), the strong motor in the high 16 bits, the weak one in
// the low. And everything Emu asks of a core is still there. Node only.   node tests/emurumble_t.js [PCSX.WASM]
const fs = require('fs'), path = require('path'); const WASM = process.argv[2] || path.join(__dirname, '../apps/rudolf-emu/www/pcsx.wasm');
const R = []; const ok = (n, c, d) => { R.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined && !c ? ' - ' + JSON.stringify(d).slice(0, 400) : '')) };
// ---- the program: a MIPS assembler of the few instructions it needs (a nop after each branch and load)
const exe = () => { const c = [], at = {}, fix = []; const A0 = 4, A1 = 5, V0 = 2, T0 = 8, T1 = 9, T2 = 10, S0 = 16, S1 = 17, S2 = 18, S3 = 19, S4 = 20, RA = 31;
  const i = (op, rs, rt, im) => c.push(((op << 26) | (rs << 21) | (rt << 16) | (im & 65535)) >>> 0), nop = () => c.push(0), L = n => { at[n] = c.length };
  const lui = (r, v) => i(15, 0, r, v), li = (r, v) => i(13, 0, r, v), addi = (r, s, v) => i(9, s, r, v), andi = (r, s, v) => i(12, s, r, v);
  const lbu = (r, o, b) => { i(36, b, r, o); nop() }, lhu = (r, o, b) => { i(37, b, r, o); nop() }, sb = (r, o, b) => i(40, b, r, o), sh = (r, o, b) => i(41, b, r, o);
  const br = (op, rs, rt, l) => { fix.push([c.length, l, 0]); i(op, rs, rt, 0); nop() }, beqz = (r, l) => br(4, r, 0, l), bnez = (r, l) => br(5, r, 0, l), jal = l => { fix.push([c.length, l, 1]); c.push(3 << 26 >>> 0); nop() }, jr = () => { c.push((RA << 21 | 8) >>> 0); nop() };
  const wait = (r, n) => { const l = 'w' + c.length; lui(r, n >> 16); i(13, r, r, n & 65535); L(l); addi(r, r, -1); bnez(r, l) };
  lui(S0, 0x1F80); i(13, S0, S0, 0x1040);              // the controller port's registers: +0 data, +4 status, +8 mode, +A control, +E speed
  li(T0, 0x0D); sh(T0, 8, S0); li(T0, 0x88); sh(T0, 14, S0); li(S2, 0); li(S3, 0);
  const send = bytes => { jal('open'); for (const b of bytes) { typeof b == 'number' ? li(A0, b) : c.push((b.r << 21 | A0 << 11 | 0x25) >>> 0); jal('byte') } jal('shut') };
  L('loop'); wait(T0, 60000);                          // (set up every time round: for a while after a controller is changed the core answers as if none were there)
  send([1, 0x43, 0, 1, 0, 0, 0, 0, 0]); send([1, 0x44, 0, 1, 3, 0, 0, 0, 0]); send([1, 0x4D, 0, 0, 1, 0xFF, 0xFF, 0xFF, 0xFF]); send([1, 0x43, 0, 0, 0, 0, 0, 0, 0]);
  jal('open'); for (const b of [1, 0x42, 0, {r: S2}]) { typeof b == 'number' ? li(A0, b) : c.push((b.r << 21 | A0 << 11 | 0x25) >>> 0); jal('byte') }
  c.push((S3 << 21 | A0 << 11 | 0x25) >>> 0); jal('byte'); c.push((V0 << 21 | S4 << 11 | 0x25) >>> 0);   // the fifth answer: the second byte of buttons, 0 where held
  for (let k = 0; k < 4; k++) { li(A0, 0); jal('byte') } jal('shut');
  li(S2, 0); li(S3, 0); andi(T1, S4, 0x20); bnez(T1, 'n1'); li(S2, 1); L('n1'); andi(T1, S4, 0x40); bnez(T1, 'n2'); li(S3, 160); L('n2'); beqz(0, 'loop');
  L('open'); li(T0, 0x1003); sh(T0, 10, S0); wait(T1, 200); jr();
  L('shut'); wait(T1, 200); sh(0, 10, S0); wait(T1, 600); jr();
  L('byte'); sb(A0, 0, S0); li(T2, 4000); L('b1'); addi(T2, T2, -1); beqz(T2, 'b2'); lhu(T1, 4, S0); andi(T1, T1, 2); beqz(T1, 'b1'); L('b2'); lbu(V0, 0, S0); wait(T1, 200); jr();
  for (const [p, l, j] of fix) c[p] = j ? (c[p] | ((0x80010000 + at[l] * 4) >>> 2 & 0x3FFFFFF)) >>> 0 : (c[p] | ((at[l] - p - 1) & 65535)) >>> 0;
  const n = Math.ceil(c.length * 4 / 2048) * 2048, body = Buffer.alloc(n); c.forEach((v, k) => body.writeUInt32LE(v, k * 4)); const h = Buffer.alloc(2048); h.write('PS-X EXE', 0, 'latin1');
  [0x80010000, 0, 0x80010000, n, 0, 0, 0, 0, 0x801FFFF0, 0].forEach((v, k) => h.writeUInt32LE(v >>> 0, 0x10 + 4 * k)); return Buffer.concat([h, body]) };
const GAME = exe(), FILES = {'/game/red.exe': GAME};
// ---- the system calls: one read-only file
let mem; const u8 = () => new Uint8Array(mem.buffer), dv = () => new DataView(mem.buffer), F = {}; let nfd = 10;
const str = (p, l) => '/' + Buffer.from(u8().slice(p, p + l)).toString().replace(/^\/+/, '');
const stat = (b, size, dir) => { u8().fill(0, b, b + 64); dv().setUint8(b + 16, dir ? 3 : 4); dv().setBigUint64(b + 32, BigInt(size), true) };
const W = {proc_exit: c => { throw new Error('exit ' + c) }, clock_time_get: (i, pr, p) => { dv().setBigUint64(p, 0n, true); return 0 },
  fd_write: (fd, iov, n, nw) => { let t = 0; for (let i = 0; i < n; i++) t += dv().getUint32(iov + 8 * i + 4, true); dv().setUint32(nw, t, true); return 0 },
  fd_prestat_get: (fd, p) => { if (fd != 3) return 8; dv().setUint8(p, 0); dv().setUint32(p + 4, 1, true); return 0 }, fd_prestat_dir_name: (fd, p) => { if (fd != 3) return 8; u8()[p] = 47; return 0 },
  fd_fdstat_get: (fd, p) => { dv().setUint8(p, fd < 3 ? 2 : fd == 3 ? 3 : 4); dv().setUint16(p + 2, 0, true); dv().setBigUint64(p + 8, 0xffffffffn, true); dv().setBigUint64(p + 16, 0xffffffffn, true); return fd < 4 || F[fd] ? 0 : 8 },
  path_open: (d, df, p, l, of, rb, ri, ff, fdp) => { const f = FILES[str(p, l)]; if (!f) return 44; F[nfd] = {f, pos: 0}; dv().setUint32(fdp, nfd++, true); return 0 },
  path_filestat_get: (d, fl, p, l, b) => { const n = str(p, l), f = FILES[n]; if (!f && n != '/' && n != '/game') return 44; stat(b, f ? f.length : 0, !f); return 0 },
  fd_filestat_get: (fd, b) => { if (!F[fd]) return 8; stat(b, F[fd].f.length); return 0 }, fd_close: fd => { delete F[fd]; return 0 },
  fd_read: (fd, iov, n, nr) => { const f = F[fd]; if (!f) return 8; let t = 0; for (let i = 0; i < n; i++) { const p = dv().getUint32(iov + 8 * i, true), l = dv().getUint32(iov + 8 * i + 4, true), s = f.f.subarray(f.pos, f.pos + l); u8().set(s, p); f.pos += s.length; t += s.length } dv().setUint32(nr, t, true); return 0 },
  fd_seek: (fd, off, wh, np) => { const f = F[fd]; if (!f) return fd < 3 ? 70 : 8; f.pos = Number(off) + (wh == 1 ? f.pos : wh == 2 ? f.f.length : 0); dv().setBigUint64(np, BigInt(f.pos), true); return 0 }};
const X = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(WASM)), {wasi_snapshot_preview1: new Proxy(W, {get: (o, k) => o[k] || (() => 52)})}).exports; mem = X.memory; X._initialize();
const give = s => { const b = Buffer.from(s); u8().set(b, X.lr_alloc(b.length)); return b.length };
X.lr_formats(7); for (const o of ['pcsx_rearmed_memcard2=none', 'pcsx_rearmed_show_bios_bootlogo=disabled']) X.lr_option(give(o)); X.lr_init();
const loaded = X.lr_load(give('/game/red.exe'), 1); X.lr_device(0, 0x205); X.lr_device(1, 0x205);
const want = ['lr_alloc', 'lr_aspect', 'lr_buf', 'lr_device', 'lr_formats', 'lr_fps', 'lr_frame', 'lr_h', 'lr_init', 'lr_input', 'lr_load', 'lr_option', 'lr_pixels', 'lr_rate', 'lr_reset', 'lr_samples', 'lr_save_ptr', 'lr_save_size', 'lr_sound', 'lr_state_load', 'lr_state_save', 'lr_w', 'lr_rumble'];
ok('1. the core starts the program, and has all that Emu asks of a core, lr_rumble too', loaded == 1 && want.every(k => typeof X[k] == 'function'), {loaded, missing: want.filter(k => typeof X[k] != 'function')});
if (!X.lr_rumble) { console.log(R.filter(Boolean).length + '/' + R.length + ' passed'); process.exit(1) }
const run = (n, k) => { for (let i = 0; i < n; i++) { X.lr_input(0, k || 0, 0, 0, 0, 0); X.lr_input(1, 0, 0, 0, 0, 0); X.lr_frame() } return [X.lr_rumble(0) >>> 16, X.lr_rumble(0) & 65535, X.lr_rumble(1)] };
const a = run(60); ok('2. nothing held: both motors still', String(a) == '0,0,0', a);
const b = run(20, 1); ok('3. Cross held: the strong motor at 160 of 255 (40960 of 65535), the first port alone', String(b) == '40960,0,0', b);
const c = run(20, 1 << 8); ok('4. Circle held: the weak motor on, the strong one still', String(c) == '0,65535,0', c);
const d = run(20, 1 | 1 << 8); ok('5. both held: both motors', String(d) == '40960,65535,0', d);
const e = run(20); ok('6. let go: still', String(e) == '0,0,0', e);
run(20, 1); const n = X.lr_state_save(), s1 = X.lr_rumble(0) >>> 0, l = X.lr_state_load(n), s2 = X.lr_rumble(0); ok('7. a state saved while it rumbles and loaded: both motors still until the game says otherwise', n > 1e6 && s1 && l && s2 === 0, {n, s1, l, s2});
run(5); const g = run(20, 1); ok('8. ...and the game goes on rumbling after it', String(g) == '40960,0,0', g);
X.lr_reset(); ok('9. a reset: still', X.lr_rumble(0) === 0);
console.log(R.filter(Boolean).length + '/' + R.length + ' passed'); process.exit(R.every(Boolean) ? 0 : 1);
