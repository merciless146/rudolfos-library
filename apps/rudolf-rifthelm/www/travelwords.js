/* ===== Rifthelm: the words of travel between stars and of the telescope, in the languages the game offers
   (the owner's requests of 2026-12-25): arriving in cruise, scoops, routes by jumps or by fuel. Keyed by their English
   (i18n.js add). GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const CODES = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'];
/* English: Spanish, Portuguese, French, German, Russian, Chinese, Japanese, Korean */
const LIST = {
	'In cruise at its lowest speed: throttle up to travel, {k} to drop out': ['En crucero a la velocidad mínima: acelera para viajar, {k} para salir', 'Em cruzeiro na velocidade mínima: acelere para viajar, {k} para sair', 'En croisière à la vitesse minimale : mettez les gaz pour voyager, {k} pour en sortir', 'Im Reiseflug auf kleinster Fahrt: Schub geben zum Reisen, {k} zum Verlassen', 'В круизе на самой малой скорости: прибавьте тягу, чтобы лететь, {k} — выйти', '以最低速度巡航中：加大油门航行，按 {k} 脱离', '最低速度で巡航中：スロットルを上げて航行、{k} で離脱', '최저 속도로 순항 중: 스로틀을 올려 이동, {k}로 이탈'],
	'Hydrogen scoop: it gathers only in cruise ({k})': ['Colector de hidrógeno: solo recoge en crucero ({k})', 'Coletor de hidrogênio: só recolhe em cruzeiro ({k})', 'Collecteur d’hydrogène : il ne collecte qu’en croisière ({k})', 'Wasserstoffsammler: Er sammelt nur im Reiseflug ({k})', 'Водородный сборщик: работает только в круизе ({k})', '氢气采集器：仅在巡航中采集（{k}）', '水素スクープ：巡航中のみ収集します（{k}）', '수소 스쿠프: 순항 중에만 수집합니다 ({k})'],
	'Routes plotted by': ['Rutas trazadas por', 'Rotas traçadas por', 'Routes tracées selon', 'Routen geplant nach', 'Маршруты прокладывать по', '航线规划方式', 'ルートの計算方法', '경로 계산 기준'],
	'Route by': ['Ruta por', 'Rota por', 'Route selon', 'Route nach', 'Маршрут по', '航线方式', 'ルート', '경로 기준'],
	'Fewest jumps': ['Menos saltos', 'Menos saltos', 'Moins de sauts', 'Wenigste Sprünge', 'Меньше прыжков', '最少跳跃', '最少ジャンプ', '최소 도약'],
	'Least fuel': ['Menos combustible', 'Menos combustível', 'Moins de carburant', 'Wenigster Treibstoff', 'Меньше топлива', '最省燃料', '最少燃料', '최소 연료'],
	'Fuel for {n} of {m} jumps: dotted beyond': ['Combustible para {n} de {m} saltos: punteado después', 'Combustível para {n} de {m} saltos: pontilhado depois', 'Carburant pour {n} sauts sur {m} : en pointillé au-delà', 'Treibstoff für {n} von {m} Sprüngen: danach gepunktet', 'Топлива на {n} из {m} прыжков: дальше пунктир', '燃料可完成 {m} 次跳跃中的 {n} 次：其后为虚线', '燃料は {m} 回中 {n} 回分：その先は点線', '연료는 {m}회 중 {n}회분: 그 뒤는 점선']
};
const WORDS = {}; for (const en in LIST) { const by = WORDS[en] = {}; CODES.forEach((c, i) => { by[c] = LIST[en][i] }) }
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftTravelWords = {WORDS, CODES};
if (typeof module != 'undefined') module.exports = RiftTravelWords; else root.RiftTravelWords = RiftTravelWords;
})(this);
