/* ===== Rifthelm: the words of the pilot's own fleet carrier on the map (the star map's and the orrery's "Move carrier
   here"; docs/plan-rifthelm-carriers.md, Part 4), in the languages the game offers. Keyed by their English (i18n.js add).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const CODES = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'];
/* English: Spanish, Portuguese, French, German, Russian, Chinese, Japanese, Korean */
const LIST = {
	'Move carrier here': ['Mover el portanaves aquí', 'Mover o porta-naves para cá', 'Déplacer le porte-vaisseaux ici', 'Flottenträger hierher verlegen', 'Переместить носитель сюда', '将舰队母舰移至此处', '艦隊母艦をここへ移動', '함대 모함을 여기로 이동'],
	'Withdraw the carrier\'s order': ['Retirar la orden del portanaves', 'Retirar a ordem do porta-naves', 'Annuler l’ordre du porte-vaisseaux', 'Befehl des Flottenträgers zurückziehen', 'Отозвать приказ носителю', '撤回舰队母舰的命令', '艦隊母艦への命令を取り消す', '함대 모함의 명령 철회'],
	'Your carrier {n} is parked here': ['Tu portanaves {n} está estacionado aquí', 'Seu porta-naves {n} está estacionado aqui', 'Votre porte-vaisseaux {n} est stationné ici', 'Dein Flottenträger {n} liegt hier', 'Ваш носитель {n} стоит здесь', '你的舰队母舰 {n} 停泊在此', 'あなたの艦隊母艦 {n} はここに停泊中', '내 함대 모함 {n}: 여기에 정박 중'],
	'Your carrier {n} is under orders to move here': ['Tu portanaves {n} tiene orden de venir aquí', 'Seu porta-naves {n} tem ordem de vir para cá', 'Votre porte-vaisseaux {n} a reçu l’ordre de venir ici', 'Dein Flottenträger {n} hat Befehl, hierher zu verlegen', 'Вашему носителю {n} приказано перейти сюда', '你的舰队母舰 {n} 已奉命移至此处', 'あなたの艦隊母艦 {n} はここへの移動命令を受けています', '내 함대 모함 {n}: 여기로 이동 명령을 받음'],
	/* (the star map's card, and a wing's guest's view of the host's carrier: Part 4's mark, Part 5, item 3) */
	'Your carrier {n} is parked here, under orders': ['Tu portanaves {n} está estacionado aquí, con órdenes', 'Seu porta-naves {n} está estacionado aqui, com ordens', 'Votre porte-vaisseaux {n} est stationné ici, sous ordres', 'Dein Flottenträger {n} liegt hier, unter Befehl', 'Ваш носитель {n} стоит здесь, получил приказ', '你的舰队母舰 {n} 停泊在此，已接到命令', 'あなたの艦隊母艦 {n} はここに停泊中（命令あり）', '내 함대 모함 {n}: 여기에 정박 중, 명령 대기'],
	'The wing\'s carrier {n} is parked here': ['El portanaves del ala {n} está estacionado aquí', 'O porta-naves da ala {n} está estacionado aqui', 'Le porte-vaisseaux de l’escadrille {n} est stationné ici', 'Der Flottenträger des Geschwaders {n} liegt hier', 'Носитель звена {n} стоит здесь', '编队的舰队母舰 {n} 停泊在此', '編隊の艦隊母艦 {n} はここに停泊中', '편대의 함대 모함 {n}: 여기에 정박 중'],
	'The wing\'s carrier {n} is parked here, under orders': ['El portanaves del ala {n} está estacionado aquí, con órdenes', 'O porta-naves da ala {n} está estacionado aqui, com ordens', 'Le porte-vaisseaux de l’escadrille {n} est stationné ici, sous ordres', 'Der Flottenträger des Geschwaders {n} liegt hier, unter Befehl', 'Носитель звена {n} стоит здесь, получил приказ', '编队的舰队母舰 {n} 停泊在此，已接到命令', '編隊の艦隊母艦 {n} はここに停泊中（命令あり）', '편대의 함대 모함 {n}: 여기에 정박 중, 명령 대기'],
	'The wing\'s carrier {n} is under orders to move here': ['El portanaves del ala {n} tiene orden de venir aquí', 'O porta-naves da ala {n} tem ordem de vir para cá', 'Le porte-vaisseaux de l’escadrille {n} a reçu l’ordre de venir ici', 'Der Flottenträger des Geschwaders {n} hat Befehl, hierher zu verlegen', 'Носителю звена {n} приказано перейти сюда', '编队的舰队母舰 {n} 已奉命移至此处', '編隊の艦隊母艦 {n} はここへの移動命令を受けています', '편대의 함대 모함 {n}: 여기로 이동 명령을 받음'],
	'The wing\'s carrier {n} is under orders to jump here': ['El portanaves del ala {n} tiene orden de saltar aquí', 'O porta-naves da ala {n} tem ordem de saltar para cá', 'Le porte-vaisseaux de l’escadrille {n} a reçu l’ordre de sauter ici', 'Der Flottenträger des Geschwaders {n} hat Befehl, hierher zu springen', 'Носителю звена {n} приказано прыгнуть сюда', '编队的舰队母舰 {n} 已奉命跃迁至此处', '編隊の艦隊母艦 {n} はここへのジャンプ命令を受けています', '편대의 함대 모함 {n}: 여기로 도약 명령을 받음'],
	'The wing\'s carrier: {n}, by {w}': ['El portanaves del ala: {n}, junto a {w}', 'O porta-naves da ala: {n}, junto a {w}', 'Le porte-vaisseaux de l’escadrille : {n}, près de {w}', 'Der Flottenträger des Geschwaders: {n}, bei {w}', 'Носитель звена: {n}, у {w}', '编队的舰队母舰：{n}，位于 {w} 附近', '編隊の艦隊母艦：{n}（{w} 付近）', '편대의 함대 모함: {n}, {w} 근처'],
	'Your carrier: {n}, by {w}': ['Tu portanaves: {n}, junto a {w}', 'Seu porta-naves: {n}, junto a {w}', 'Votre porte-vaisseaux : {n}, près de {w}', 'Dein Flottenträger: {n}, bei {w}', 'Ваш носитель: {n}, у {w}', '你的舰队母舰：{n}，位于 {w} 附近', 'あなたの艦隊母艦：{n}（{w} 付近）', '내 함대 모함: {n}, {w} 근처']
};
const WORDS = {}; for (const en in LIST) { const by = WORDS[en] = {}; CODES.forEach((c, i) => { by[c] = LIST[en][i] }) }
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftCarrierWords = {WORDS, CODES};
if (typeof module != 'undefined') module.exports = RiftCarrierWords; else root.RiftCarrierWords = RiftCarrierWords;
})(this);
