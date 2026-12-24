/* ===== Rifthelm and Flashpoint: the words "Filter profanity in chat" hides (0.9.110) =====
   Our own lists, one for each of the nine languages (docs/plan-flashpoint-stage-d.md Part D11, item 8). This file holds
   offensive words, because a filter has to know them. chat.js reads them and says how they are matched:
     word     the whole word, however it is dressed up (sh1t, s.h.i.t, s h i t, shiiit, sh*t)
     word*    any word that begins with it          *word*   any word with it inside
     ~word    also an ordinary word in another of the nine languages: hidden only for a player whose own language is this one
     =word    only with these very accents (coño, not cono)
   Chinese and Japanese are written without spaces: a word of Chinese characters is found anywhere, one in katakana only as
   the whole of a run of katakana (パチンコ is a game), one in hiragana only where a run of hiragana begins. In Korean a word
   is found where a word begins, whatever ending follows.
   Left out on purpose: mild words (damn, hell, crap and their like), words for the body as a doctor says them, and words a
   space game needs (cock a gun, a chink in the armour, a rag, a tail). ORDINARY: words the lists would catch and must not.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const WORDS = {
en: `*fuck* fuk fuks fukin fuking fuker fck fcking fcuk phuck* shit shits shitty shitter* shithead* shitshow* shitbag* shitface* shitting bullshit* dipshit* horseshit batshit bitch* biatch* ~ass ~asses
	asshole* arse arses arsehole* jackass* dumbass* bastard bastards cunt cunts cunty cunting twat twats ~wank wanks wanker* wanking wanked ~dick ~dicks dickhead* cocksuck* pussy pussies whore* slut sluts slutty tits titties bollocks
	piss pissed pissing ~retard ~retards retarded nigger* nigga* faggot* fag fags spic spics ~kike ~kikes gook gooks tranny trannies paki pakis wetback* towelhead* raghead* beaner beaners ~rape raped raping rapist rapists blowjob* handjob*
	cumshot* jizz* dildo* kys`,
es: `puta putas puto putos putada* putita* putilla* hijoputa* hijodeputa hijueputa* hideputa* jueputa mierda* joder jodido jodida jodidos jodidas jodete jodanse =coño =coños cabron cabrones cabrona cabronas gilipollas
	pendejo* pendeja* ~verga polla pollas chinga chingar chingada chingadas chingado chingados chingatumadre culero culeros culo culos maricon maricones marica maricas follar follando follate follarte cojones
	carajo sudaca sudacas malparido* malparida* pelotudo* pelotuda* ~mamada ~mamadas joto jotos`,
pt: `caralho* ~porra ~porras merda* foder fodase foda-se foda fodas fodido fodida fodidos fodidas fudido fudida fudidos ~fuder fodendo putaria* buceta* boceta bocetas cuzao cuzoes arrombado* arrombada* viado viados vadia vadias
	punheta* punheteiro* ~fdp filhodaputa filhadaputa ~boquete xoxota* piroca* bosta bostas pqp vsf vtnc`,
fr: `merde merdes merdique* merdeux emmerde* emmerdant* putain putains ~pute ~putes connard* connasse* ~con ~cons ~conne ~connes connerie* encule encules enculee enculer enculeur* salope salopes saloperie* salaud salauds salopard*
	~bite ~bites couille couilles couillon* nique niquer niquez niquee ~fdp ntm =pédé =pédés gouine* bougnoule* =négro =négros =nègre =nègres youpin* bicot bicots branleur* branler branlette* foutre chier`,
de: `*scheiss* scheisse fick ficke fickt ficken ficker fickst gefickt fickdich verfickt* arsch* fotze* votze* ~hure huren hurensohn* hurensoehne hurensohne wichser* wichsen wichse schlampe schlampen missgeburt* spast spasten spasti spastis
	kanake kanaken neger negern schwuchtel* =möse titten pisser pissen pisse kacke nutte nutten drecksau*`,
ru: `хуй* хуе* хуё* хуя* хую* хуи* нахуй нахуя нахую похуй похую похуист* нихуя дохуя охуе* охуи* ахуе* ахуи* бля бляд* блят* *пизд* ебать ебан* ебал* ебу ебет ебут еби ебло ебля еблан* ебнут* ебуч* еб заеб* наеб* уеб* выеб* доеб* отъеб*
	объеб* проеб* разъеб* съеб* поеб* ёб долбоеб* сука суки сучка сучки сучара мудак мудаки мудака мудаков мудач* мудил* мудозвон* залуп* пидор* пидар* педик педики шлюх* гандон* гондон* говно говна говню* говнист* говенн* говены*
	дерьм* жоп* жид жиды жидов ниггер* манда сран* срать насрать ссать трахать трахал трахнуть трахну дроч*`,
zh: `操你 操他 操她 我操 操蛋 肏 草泥马 草泥馬 草你妈 草你媽 他妈的 他媽的 她妈的 你妈的 你媽的 妈逼 媽逼 傻逼 傻屄 傻b 煞笔 屄 鸡巴 雞巴 婊子 贱人 賤人 贱货 賤貨 王八蛋 狗日的 杂种 雜種 狗娘养 狗娘養 干你娘 幹你娘 强奸 強姦 黑鬼 支那 cnm wcnm nmsl`,
ja: `死ね 氏ね クソ* くそ* 糞 チンコ チンポ* ちんこ* ちんぽ* マンコ まんこ* オマンコ おまんこ* ファック ファックユー ファッキン ファッキング ファッキュー ビッチ ヤリマン やりまん* 売女 淫売 キチガイ きちがい* 気違い レイプ* 強姦 くたばれ* 支那人`,
ko: `씨발* 씨팔* 시발* 씨바 씨발놈* ㅅㅂ ㅆㅂ ㅂㅅ 병신* 지랄* 개새끼* 이새끼* 저새끼* 씹새* 씹할* 씹년* 씹놈* *좆* 존나* 썅* 쌍놈* 쌍년* 미친놈* 미친년* 창녀* 창년* 느금마* 니애미* 엠창* 짱깨* 쪽바리* 쪽발이* 깜둥이* 후레자식* 엿먹* 뻐큐* 강간*`};
/* never hidden: whole words as they are written, or for Chinese and Japanese any stretch that overlaps what was found */
const ORDINARY = `shitake shitakes shittim putto fodder niggard niggards niggardly niggardliness rapé râpe râpé râpée aß aarschot maricá pique-nique pique-niques pique-niquer дрочёна дрочена cul-de-sac 시발점* 시발역* 병신년*
	操作 操控 操纵 操縱 操心 操练 操練 操场 操場 操持 操舵 体操 體操 早操 做操 军操 軍操 印度支那 杂种优势 雜種優勢 死ねば 死ねない 死ねなかった 死ねる 死ねます 死ねません 死ねた 死ねず 死ねて 糞尿 商売女 ちんこう ちんこつ ちんこん ちんぽう ちんぽん まんこう 支那海 支那そば 支那蕎麦 支那竹 支那語 支那料理 支那事変 支那事变 密支那 くそう くそれ`;
const RiftChatWords = {WORDS, ORDINARY};
if (typeof module != 'undefined') module.exports = RiftChatWords; else root.RiftChatWords = RiftChatWords;
})(typeof window != 'undefined' ? window : globalThis);
