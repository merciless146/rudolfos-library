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
	'Your carrier: {n}, by {w}': ['Tu portanaves: {n}, junto a {w}', 'Seu porta-naves: {n}, junto a {w}', 'Votre porte-vaisseaux : {n}, près de {w}', 'Dein Flottenträger: {n}, bei {w}', 'Ваш носитель: {n}, у {w}', '你的舰队母舰：{n}，位于 {w} 附近', 'あなたの艦隊母艦：{n}（{w} 付近）', '내 함대 모함: {n}, {w} 근처']
};
const WORDS = {}; for (const en in LIST) { const by = WORDS[en] = {}; CODES.forEach((c, i) => { by[c] = LIST[en][i] }) }
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftCarrierWords = {WORDS, CODES};
if (typeof module != 'undefined') module.exports = RiftCarrierWords; else root.RiftCarrierWords = RiftCarrierWords;
})(this);
