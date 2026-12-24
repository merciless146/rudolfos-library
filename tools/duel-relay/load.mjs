#!/usr/bin/env node
/* ===== The relay under a full room (docs/plan-flashpoint-stage-d.md Part D2, item 5) =====
   One host and fifteen guests on real WebSockets to a relay in a process of its own, at a battle's rates: the host 15
   states a second of 1,500 bytes (every tenth 3,700, the largest measured), each guest 15 messages a second of 150 bytes.
     node load.mjs [SECONDS] [ROOMS]       (60 seconds and one room if not said)
   It prints how late messages came (sent to heard, on this computer), what was lost, the bytes, and the relay's
   processor time. GPL-2.0-or-later. ===== */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const secs = +process.argv[2] || 60, rooms = +process.argv[3] || 1, PORT = 8798, SIZE = 16, RATE = 15;
const relay = spawn(process.execPath, [fileURLToPath(new URL('./relay.mjs', import.meta.url)), '--port', PORT, '--host', '127.0.0.1', '--proxy'], {stdio: ['ignore', 'pipe', 'inherit']});
await new Promise(r => relay.stdout.once('data', r));
const cpu = () => { try { const f = fs.readFileSync('/proc/' + relay.pid + '/stat', 'utf8').split(') ')[1].split(' '); return (+f[11] + +f[12]) / 100 } catch (e) { return NaN } };
const mem = () => { try { return +/VmRSS:\s+(\d+)/.exec(fs.readFileSync('/proc/' + relay.pid + '/status', 'utf8'))[1] / 1024 } catch (e) { return NaN } };
const wait = ms => new Promise(r => setTimeout(r, ms)), late = {host: [], guest: []}, n = {sentHost: 0, gotGuest: 0, sentGuest: 0, gotHost: 0, bytes: 0, closed: 0};
const conn = (room, hello, on) => new Promise((res, rej) => { const w = new WebSocket('ws://127.0.0.1:' + PORT + '/', {headers: {'X-Forwarded-For': '10.0.0.' + room}}); w.onopen = () => w.send(JSON.stringify(hello)); w.onerror = () => rej(new Error('no connection'));
	w.onclose = () => { if (!ending) n.closed++ }; w.onmessage = e => { const m = JSON.parse(e.data); if (m.t == 'g') { n.bytes += e.data.length; on(m) } else if (m.t == 'error') rej(new Error(m.why)); else if (m.t == 'room' || m.t == 'paired') res({w, m}) } });
let ending = false; const players = [], base = {t: 'hello', proto: 3, game: 'flashpoint', ver: 'load'};
for (let r = 1; r <= rooms; r++) {
	const h = await conn(r, {...base, want: 'host', size: SIZE, mode: 'koth'}, m => { n.gotHost++; late.host.push(performance.now() - m.at) }); players.push([h.w, true]);
	for (let i = 1; i < SIZE; i++) players.push([(await conn(r, {...base, want: 'join', code: h.m.code}, m => { n.gotGuest++; late.guest.push(performance.now() - m.at) })).w, false]);
}
const c0 = cpu(), t0 = performance.now(); let k = 0;
const pad = (host, i) => 'x'.repeat(host ? (i % 10 ? 1440 : 3640) : 90);
/* each player on a clock of its own, spread over the 67 ms between messages, as real ones are */
await Promise.all(players.map(async ([w, host], j) => { await wait(j * 1000 / RATE / players.length); for (let i = 0; ; i++) { const due = t0 + j * 1000 / RATE / players.length + i * 1000 / RATE; if (due - t0 > secs * 1000) return; const d = due - performance.now(); if (d > 0) await wait(d);
	if (w.readyState != 1) return; w.send('{"t":"g","k":"' + (host ? 'st' : 'in') + '","at":' + performance.now() + ',"x":"' + pad(host, i) + '"}'); host ? n.sentHost++ : n.sentGuest++ } }));
const used = cpu() - c0, took = (performance.now() - t0) / 1000; await wait(500); const m = mem(); ending = true;
const q = (a, f) => { a.sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(1) : '-' };
const out = {seconds: Math.round(took), rooms, received_a_second: Math.round((n.sentHost + n.sentGuest) / took), sent_a_second: Math.round((n.gotHost + n.gotGuest) / took), out_Mbit_s: +(n.bytes * 8 / took / 1e6).toFixed(2),
	states_lost: n.sentHost * (SIZE - 1) - n.gotGuest, controls_lost: n.sentGuest - n.gotHost, let_go: n.closed, state_ms: {half: q(late.guest, .5), '99%': q(late.guest, .99), most: q(late.guest, 1)}, controls_ms: {half: q(late.host, .5), '99%': q(late.host, .99), most: q(late.host, 1)},
	relay_processor: (used / took * 100).toFixed(1) + '% of one core', relay_MB: Math.round(m)};
console.log(JSON.stringify(out, null, 1)); relay.kill(); process.exit(out.states_lost || out.controls_lost || out.let_go ? 1 : 0);
