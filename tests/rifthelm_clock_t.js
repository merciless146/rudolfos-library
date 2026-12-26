/* Rifthelm: the clock (travel.js CLOCK, clock, span; the owner, 2026-12-26).   node tests/rifthelm_clock_t.js */
const T = require('../apps/rudolf-rifthelm/www/travel.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' - ' + JSON.stringify(x))) };
const C = T.CLOCK, near = (a, b) => Math.abs(a - b) < 1e-9;
ok('1. a minute of play is an hour of the game: a day in 24 minutes', C.rate == 60 && near(86400 / C.rate / 60, 24));
ok('2. a jump takes two hours, a lane leg one, a wormhole\'s crossing or a phase two: hours now, where a jump was a day and a lane half of one', C.jumpHours == 2 && C.laneHours == 1 && C.phaseHours == 2 && near(T.TRAVEL.jumpDays, 2 / 24) && near(T.TRAVEL.laneDays, 1 / 24) && near(T.WORM.days, 2 / 24));
const c = T.clock(200 + (14 * 60 + 5) / 1440);
ok('3. the day with its hours and minutes: day 200 and 14 hours 5 minutes reads "Day 200 · 14:05"', c.day == 200 && c.h == 14 && c.m == 5 && c.time == '14:05' && c.text == 'Day 200 · 14:05', c);
ok('4. midnight is 00:00 of the new day, the minute before it 23:59 of the old; a whole day reads 00:00', T.clock(201).text == 'Day 201 · 00:00' && T.clock(201 - 1 / 1440).text == 'Day 200 · 23:59' && T.clock(201 - 1e-9).text == 'Day 200 · 23:59' && T.clock(0).text == 'Day 0 · 00:00');
ok('5. lengths of time in words: 2 hours, 1 hour, 1 day 6 hours, 45 minutes, 30 days', T.span(2 / 24) == '2 hours' && T.span(1 / 24) == '1 hour' && T.span(1.25) == '1 day 6 hours' && T.span(45 / 1440) == '45 minutes' && T.span(30) == '30 days' && T.span(0) == '0 minutes', [T.span(2 / 24), T.span(1.25), T.span(45 / 1440)]);
ok('6. twelve jumps make a day', near(12 * T.TRAVEL.jumpDays, 1));
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
