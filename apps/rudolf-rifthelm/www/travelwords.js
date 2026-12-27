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
	'Routes through the Rift (with a phaser)': ['Rutas a través de la Grieta (con un fásico)', 'Rotas através da Fenda (com um fásico)', 'Routes par la Faille (avec un phaseur)', 'Routen durch den Riss (mit einem Phaser)', 'Маршруты через Разлом (с фазером)', '穿越裂隙的航线(需相位器)', 'リフト経由のルート(フェイザー搭載時)', '리프트 경유 경로(페이저 장착 시)'],
	'through the Rift': ['a través de la Grieta', 'através da Fenda', 'par la Faille', 'durch den Riss', 'через Разлом', '穿越裂隙', 'リフト経由', '리프트 경유'],
	'Routes plotted by': ['Rutas trazadas por', 'Rotas traçadas por', 'Routes tracées selon', 'Routen geplant nach', 'Маршруты прокладывать по', '航线规划方式', 'ルートの計算方法', '경로 계산 기준'],
	'Route by': ['Ruta por', 'Rota por', 'Route selon', 'Route nach', 'Маршрут по', '航线方式', 'ルート', '경로 기준'],
	'Fewest jumps': ['Menos saltos', 'Menos saltos', 'Moins de sauts', 'Wenigste Sprünge', 'Меньше прыжков', '最少跳跃', '最少ジャンプ', '최소 도약'],
	'Least fuel': ['Menos combustible', 'Menos combustível', 'Moins de carburant', 'Wenigster Treibstoff', 'Меньше топлива', '最省燃料', '最少燃料', '최소 연료'],
	'Fuel for {n} of {m} jumps: dotted beyond': ['Combustible para {n} de {m} saltos: punteado después', 'Combustível para {n} de {m} saltos: pontilhado depois', 'Carburant pour {n} sauts sur {m} : en pointillé au-delà', 'Treibstoff für {n} von {m} Sprüngen: danach gepunktet', 'Топлива на {n} из {m} прыжков: дальше пунктир', '燃料可完成 {m} 次跳跃中的 {n} 次：其后为虚线', '燃料は {m} 回中 {n} 回分：その先は点線', '연료는 {m}회 중 {n}회분: 그 뒤는 점선'],
	/* ---- the telescope (scope.js) ---- */
	'Telescope': ['Telescopio', 'Telescópio', 'Télescope', 'Teleskop', 'Телескоп', '望远镜', '望遠鏡', '망원경'],
	'Telescope (in cruise, at the lowest speed)': ['Telescopio (en crucero, a la velocidad mínima)', 'Telescópio (em cruzeiro, na velocidade mínima)', 'Télescope (en croisière, à la vitesse minimale)', 'Teleskop (im Reiseflug, bei kleinster Fahrt)', 'Телескоп (в круизе, на самой малой скорости)', '望远镜（巡航中，最低速度）', '望遠鏡（巡航中、最低速度）', '망원경 (순항 중, 최저 속도)'],
	'Telescope: only in cruise': ['Telescopio: solo en crucero', 'Telescópio: só em cruzeiro', 'Télescope : seulement en croisière', 'Teleskop: nur im Reiseflug', 'Телескоп: только в круизе', '望远镜：仅限巡航中', '望遠鏡：巡航中のみ', '망원경: 순항 중에만'],
	'Telescope: only at cruise\'s lowest speed (throttle to zero)': ['Telescopio: solo a la velocidad mínima de crucero (acelerador a cero)', 'Telescópio: só na velocidade mínima de cruzeiro (acelerador a zero)', 'Télescope : seulement à la vitesse minimale de croisière (gaz à zéro)', 'Teleskop: nur bei kleinster Reisefahrt (Schub auf null)', 'Телескоп: только на самой малой круизной скорости (тяга на ноль)', '望远镜：仅限巡航最低速度（油门归零）', '望遠鏡：巡航の最低速度のみ（スロットルをゼロに）', '망원경: 순항 최저 속도에서만 (스로틀 0)'],
	'Telescope: not while a cruisebreaker holds you': ['Telescopio: no mientras un rompecruceros te retiene', 'Telescópio: não enquanto um quebra-cruzeiro o retém', 'Télescope : pas tant qu’un brise-croisière vous retient', 'Teleskop: nicht, solange ein Reisebrecher Sie hält', 'Телескоп: не пока вас держит круизолом', '望远镜：被巡航阻断器牵制时不可用', '望遠鏡：クルーズブレーカーに捕まっている間は使えません', '망원경: 크루즈브레이커에 붙잡힌 동안은 불가'],
	'Telescope: the sensors are down': ['Telescopio: los sensores no funcionan', 'Telescópio: os sensores estão inoperantes', 'Télescope : les capteurs sont en panne', 'Teleskop: Die Sensoren sind ausgefallen', 'Телескоп: сенсоры не работают', '望远镜：传感器失效', '望遠鏡：センサーが故障中', '망원경: 센서 고장'],
	'Telescope stowed': ['Telescopio guardado', 'Telescópio recolhido', 'Télescope rentré', 'Teleskop eingefahren', 'Телескоп убран', '望远镜已收起', '望遠鏡を格納', '망원경 수납'],
	'Telescope stowed: the ship is under way': ['Telescopio guardado: la nave está en marcha', 'Telescópio recolhido: a nave está em andamento', 'Télescope rentré : le vaisseau fait route', 'Teleskop eingefahren: Das Schiff nimmt Fahrt auf', 'Телескоп убран: корабль на ходу', '望远镜已收起：飞船正在航行', '望遠鏡を格納：船が航行中', '망원경 수납: 함선이 이동 중'],
	'{n} worlds here not yet observed. Follow the ping': ['{n} mundos aquí sin observar. Sigue el pitido', '{n} mundos aqui ainda não observados. Siga o sinal', '{n} mondes ici pas encore observés. Suivez le signal', '{n} Welten hier noch nicht beobachtet. Folgen Sie dem Ton', 'Не наблюдалось миров здесь: {n}. Следуйте за сигналом', '此处有 {n} 个世界尚未观测。跟随提示音', 'ここには未観測の天体が {n} 個。信号音をたどって', '이곳의 미관측 천체 {n}개. 신호음을 따라가세요'],
	'every world here is observed': ['todos los mundos de aquí están observados', 'todos os mundos daqui estão observados', 'tous les mondes d’ici sont observés', 'alle Welten hier sind beobachtet', 'все миры здесь уже наблюдались', '此处所有世界均已观测', 'ここの天体はすべて観測済み', '이곳의 모든 천체를 관측함'],
	'{k}: the telescope. {n} worlds here not yet observed': ['{k}: el telescopio. {n} mundos aquí sin observar', '{k}: o telescópio. {n} mundos aqui ainda não observados', '{k} : le télescope. {n} mondes ici pas encore observés', '{k}: das Teleskop. {n} Welten hier noch nicht beobachtet', '{k}: телескоп. Не наблюдалось миров здесь: {n}', '{k}：望远镜。此处有 {n} 个世界尚未观测', '{k}：望遠鏡。ここには未観測の天体が {n} 個', '{k}: 망원경. 이곳의 미관측 천체 {n}개'],
	'Telescope: closer in. The inner circle must lie mostly on the world': ['Telescopio: más aumento. El círculo interior debe quedar casi todo sobre el mundo', 'Telescópio: mais ampliação. O círculo interior deve ficar quase todo sobre o mundo', 'Télescope : grossissez. Le cercle intérieur doit tenir presque entièrement sur le monde', 'Teleskop: näher heran. Der innere Kreis muss größtenteils auf der Welt liegen', 'Телескоп: ближе. Внутренний круг должен почти весь лежать на мире', '望远镜：再放大。内圈须大部分落在天体上', '望遠鏡：さらに拡大を。内側の円の大部分が天体に重なる必要があります', '망원경: 더 확대하세요. 안쪽 원이 대부분 천체 위에 놓여야 합니다'],
	'Observed: {name}': ['Observado: {name}', 'Observado: {name}', 'Observé : {name}', 'Beobachtet: {name}', 'Наблюдён: {name}', '已观测：{name}', '観測：{name}', '관측: {name}'],
	'Ruins of an earlier people, seen from here: survey it from close by': ['Ruinas de un pueblo anterior, vistas desde aquí: explóralo de cerca', 'Ruínas de um povo anterior, vistas daqui: sonde-o de perto', 'Ruines d’un peuple ancien, vues d’ici : sondez-le de près', 'Ruinen eines früheren Volkes, von hier gesehen: aus der Nähe vermessen', 'Руины прежнего народа, видны отсюда: обследуйте вблизи', '从此处可见先民遗迹：请抵近勘测', '先住の民の遺跡がここから見える：近くで調査を', '옛 종족의 유적이 여기서 보임: 가까이에서 조사하세요'],
	'OBSERVED · SURVEYED': ['OBSERVADO · EXPLORADO', 'OBSERVADO · SONDADO', 'OBSERVÉ · SONDÉ', 'BEOBACHTET · VERMESSEN', 'НАБЛЮДЁН · ОБСЛЕДОВАН', '已观测 · 已勘测', '観測済み · 調査済み', '관측됨 · 조사됨'],
	'OBSERVED': ['OBSERVADO', 'OBSERVADO', 'OBSERVÉ', 'BEOBACHTET', 'НАБЛЮДЁН', '已观测', '観測済み', '관측됨'],
	'Wheel or {k}: magnify': ['Rueda o {k}: aumentar', 'Roda ou {k}: ampliar', 'Molette ou {k} : grossir', 'Mausrad oder {k}: vergrößern', 'Колесо или {k}: увеличение', '滚轮或 {k}：放大', 'ホイールまたは {k}：拡大', '휠 또는 {k}: 확대'],
	'Pointer to an edge: pan': ['Puntero a un borde: desplazar', 'Ponteiro numa borda: deslocar', 'Pointeur vers un bord : déplacer', 'Zeiger an den Rand: schwenken', 'Указатель к краю: поворот', '指针移到边缘：平移', 'ポインターを端へ：パン', '포인터를 가장자리로: 이동'],
	'{k}: stow': ['{k}: guardar', '{k}: recolher', '{k} : rentrer', '{k}: einfahren', '{k}: убрать', '{k}：收起', '{k}：格納', '{k}: 수납'],
	'System discovered': ['Sistema descubierto', 'Sistema descoberto', 'Système découvert', 'System entdeckt', 'Система открыта', '星系已发现', '星系の発見率', '항성계 발견'],
	'{n} of {m} worlds': ['{n} de {m} mundos', '{n} de {m} mundos', '{n} mondes sur {m}', '{n} von {m} Welten', 'миров: {n} из {m}', '{m} 个世界中的 {n} 个', '{m} 天体中 {n}', '천체 {m}개 중 {n}개'],
	'No worlds here': ['Aquí no hay mundos', 'Não há mundos aqui', 'Aucun monde ici', 'Keine Welten hier', 'Здесь нет миров', '此处没有世界', 'ここに天体はない', '이곳에는 천체가 없음'],
	'Click to observe': ['Clic para observar', 'Clique para observar', 'Cliquez pour observer', 'Klicken zum Beobachten', 'Щёлкните, чтобы наблюдать', '点击观测', 'クリックで観測', '클릭하여 관측'],
	'Magnify until the inner circle lies on the world': ['Aumenta hasta que el círculo interior quede sobre el mundo', 'Amplie até o círculo interior ficar sobre o mundo', 'Grossissez jusqu’à ce que le cercle intérieur tienne sur le monde', 'Vergrößern, bis der innere Kreis auf der Welt liegt', 'Увеличивайте, пока внутренний круг не ляжет на мир', '放大至内圈落在天体上', '内側の円が天体に重なるまで拡大', '안쪽 원이 천체 위에 놓일 때까지 확대'],
	'Telescope: a ping': ['Telescopio: un pitido', 'Telescópio: um sinal', 'Télescope : un signal', 'Teleskop: ein Ton', 'Телескоп: сигнал', '望远镜：提示音', '望遠鏡：信号音', '망원경: 신호음'],
	'Telescope: on a world': ['Telescopio: sobre un mundo', 'Telescópio: sobre um mundo', 'Télescope : sur un monde', 'Teleskop: auf einer Welt', 'Телескоп: на мире', '望远镜：对准天体', '望遠鏡：天体を捕捉', '망원경: 천체 포착'],
	'Sector': ['Sector', 'Setor', 'Secteur', 'Sektor', 'Сектор', '星区', 'セクター', '섹터'],
	'Grid': ['Cuadrícula', 'Grade', 'Grille', 'Raster', 'Сетка', '网格', 'グリッド', '격자'],
	'Type': ['Tipo', 'Tipo', 'Type', 'Typ', 'Тип', '类型', '種類', '유형'],
	'Moon of': ['Luna de', 'Lua de', 'Lune de', 'Mond von', 'Спутник', '所属行星', '母惑星', '모행성'],
	'Distance': ['Distancia', 'Distância', 'Distance', 'Entfernung', 'Расстояние', '距离', '距離', '거리'],
	'Radius': ['Radio', 'Raio', 'Rayon', 'Radius', 'Радиус', '半径', '半径', '반지름'],
	'Mass': ['Masa', 'Massa', 'Masse', 'Masse', 'Масса', '质量', '質量', '질량'],
	'Gravity': ['Gravedad', 'Gravidade', 'Gravité', 'Schwerkraft', 'Тяготение', '重力', '重力', '중력'],
	'Temperature': ['Temperatura', 'Temperatura', 'Température', 'Temperatur', 'Температура', '温度', '温度', '온도'],
	'Atmosphere': ['Atmósfera', 'Atmosfera', 'Atmosphère', 'Atmosphäre', 'Атмосфера', '大气', '大気', '대기'],
	'Orbit': ['Órbita', 'Órbita', 'Orbite', 'Umlaufbahn', 'Орбита', '轨道', '軌道', '궤도'],
	'Year': ['Año', 'Ano', 'Année', 'Jahr', 'Год', '公转周期', '公転周期', '공전 주기'],
	'Day': ['Día', 'Dia', 'Jour', 'Tag', 'Сутки', '自转周期', '自転周期', '자전 주기'],
	'Earth similarity': ['Similitud con la Tierra', 'Semelhança com a Terra', 'Similarité avec la Terre', 'Erdähnlichkeit', 'Сходство с Землёй', '地球相似度', '地球類似度', '지구 유사도'],
	'Water': ['Agua', 'Água', 'Eau', 'Wasser', 'Вода', '水', '水', '물'],
	'Life': ['Vida', 'Vida', 'Vie', 'Leben', 'Жизнь', '生命', '生命', '생명'],
	'Rings': ['Anillos', 'Anéis', 'Anneaux', 'Ringe', 'Кольца', '星环', '環', '고리'],
	'Moons': ['Lunas', 'Luas', 'Lunes', 'Monde', 'Спутники', '卫星', '衛星', '위성'],
	'Resources': ['Recursos', 'Recursos', 'Ressources', 'Rohstoffe', 'Ресурсы', '资源', '資源', '자원'],
	'Ruins': ['Ruinas', 'Ruínas', 'Ruines', 'Ruinen', 'Руины', '遗迹', '遺跡', '유적'],
	'Data': ['Datos', 'Dados', 'Données', 'Daten', 'Данные', '数据', 'データ', '데이터'],
	'Yes': ['Sí', 'Sim', 'Oui', 'Ja', 'Да', '有', 'あり', '있음'],
	'No': ['No', 'Não', 'Non', 'Nein', 'Нет', '无', 'なし', '없음'],
	'Tidally locked': ['Rotación sincrónica', 'Rotação sincronizada', 'Rotation synchrone', 'Gebundene Rotation', 'Приливный захват', '潮汐锁定', '潮汐固定', '조석 고정'],
	'Living world': ['Mundo vivo', 'Mundo vivo', 'Monde vivant', 'Lebende Welt', 'Живой мир', '有生命的世界', '生命のある世界', '생명이 있는 세계'],
	'Traces': ['Indicios', 'Vestígios', 'Traces', 'Spuren', 'Следы', '痕迹', '痕跡', '흔적'],
	'Laid waste': ['Arrasado', 'Devastado', 'Dévasté', 'Verwüstet', 'Опустошён', '已成废土', '荒廃', '황폐화됨'],
	'A wasteland: the Riftborn are said to have held this world and ruined it.': ['Un páramo: se dice que los Riftborn ocuparon este mundo y lo arruinaron.', 'Uma terra devastada: diz-se que os Riftborn ocuparam este mundo e o arruinaram.', 'Une terre dévastée : on dit que les Riftborn ont occupé ce monde et l’ont ruiné.', 'Ein Ödland: Die Riftborn sollen diese Welt besetzt und zugrunde gerichtet haben.', 'Пустошь: говорят, Riftborn владели этим миром и погубили его.', '一片废土：据说 Riftborn 曾占据这个世界并将其毁掉。', '荒廃した地：Riftborn がこの星を占領し、荒らし尽くしたと言われている。', '황무지: Riftborn이 이 세계를 차지하고 망가뜨렸다고 전해진다.'],
	'None found': ['No se halló', 'Nenhuma encontrada', 'Aucune trouvée', 'Keines gefunden', 'Не найдена', '未发现', '未発見', '발견되지 않음'],
	'Gas giant': ['Gigante gaseoso', 'Gigante gasoso', 'Géante gazeuse', 'Gasriese', 'Газовый гигант', '气态巨行星', 'ガス惑星', '가스 행성'],
	'Seen from here: survey from close by': ['Vistas desde aquí: explorar de cerca', 'Vistas daqui: sondar de perto', 'Vues d’ici : sonder de près', 'Von hier gesehen: aus der Nähe vermessen', 'Видны отсюда: обследовать вблизи', '此处可见：请抵近勘测', 'ここから見える：近くで調査', '여기서 보임: 가까이에서 조사']
};
const WORDS = {}; for (const en in LIST) { const by = WORDS[en] = {}; CODES.forEach((c, i) => { by[c] = LIST[en][i] }) }
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftTravelWords = {WORDS, CODES};
if (typeof module != 'undefined') module.exports = RiftTravelWords; else root.RiftTravelWords = RiftTravelWords;
})(this);
