// 假名練習的 iPhone 小工具：一格假名、點選拼音，馬上知道對錯。
//
// 筆畫資料取自 KanjiVG（https://kanjivg.tagaini.net），© Ulrich Apel，授權 CC BY-SA 3.0
// （https://creativecommons.org/licenses/by-sa/3.0/）。改過的地方：只取假名、座標換成 0–99 的整數、
// 濁點和小的ゃゅょ改用程式畫。筆畫資料（INK）同樣以 CC BY-SA 3.0 授權。
// 一筆一串數字：起點 xx yy，後面每 12 個數字是一段曲線（兩個控制點、終點）。
const INK = Object.fromEntries(`あ 2830293131323332413151306028612764276627 4516461747194621433641554269427544794582 6040604161446046565750673778318323822270226134495246634476487958837076826085
い 2027212922312234195121632971347734743567 6633754182508364
う 3814431647175017571757185022 3039324034413840423849335433603464386450646456774287
え 3712421446155015571557164920 3041314234433642394052345633593163335937485035652477218023802578376541604660536050755380558570847682
お 2132223324342634283444294529472849275127 3815401641194121383637633974398238843281277820742070206342486048764883568364837174815983 6620712274257628783076327532
か 2235243727373036532857325743575156595366468443823976 4416451745204522403628592762246721731877 7029773582438451
き 2827292832283328392753245723592260226221 3344354537453945454460416439663868386937 3813401441164217473056446654736274636058 3176408455836580
く 5514561555195420482941383743344734493753425948705277548055825785
け 2218241925212424223818502064228122692661 4935513653375536623569347433763278328032 6513671468166818682868366845686467735683
こ 3224332534263726442550235723712363285231 2762297541785577617766767174
さ 2535273729373236403558296327662666256924 3813391341154217473056426653736172626156 3273368451846780
し 3616371936223625343733493361338651887476
す 1434173620352634403158296828742779278428 5212541455155518552755495554556841694156414357435762577450814388
せ 1545184821472746444356416939763880388539 6316651766196621663166386643666661645560 3224342535273529353935553560357341785378627866787476
そ 3520372139214220481954175915631466176320523034422648215121532851434760437342824182427343594542564267427953867182
た 2232233326342833343243315029532855275727 4115421642194120353930532468237120781981 5148624668457346864772486950 4975538162828080
ち 2230243026312831343045275225552557245923 4114421542174219393338403454316529643758455255496349714977557663767561814984
つ 1341144217432041363447316131723282388249816659754178
て 1924202523262625462256217118831583177219562241364153417257807380
と 3217341736193622362440444147 7123712571276928633357364842375029592967297636805380598066807379
な 2126222724272627312736264125452449225121 3913401440153916372932402650255423572060 6621722377267930833779337633 6341624261456148615462606267628537853775377044685068576869717678
に 2221232224242326214115561770188721752466 4828492950295329592967267326852674296533 4862497359767075747578758373
ぬ 2326252726292631284230533463366738704074 5217531953215223503641593667258617681763174257237436814283498257808252835273526468667772807384768678
ね 3013321532163219312930473067307130752979 1634173519362135233528333231382938303535304223501859136815672062374555266926792681368156818253785370536270637969817084738675
の 4926502750305032484143554062318025751860094339166424933389735979
は 2216231824202422213817552072228621742566 4534473650365236613568337332763179318031 6315651766196621662367566764678540824074406561696671717477797880
ひ 1823192422252424272331223420401742193824145317773781538471666929691669167328763882478852
ふ 3914421746195020592153234925 4043414746515358627053863578 1567167017742076217620733268 7356775982638364897283687971
へ 1444164618462044234127383034352938304234534370567258756084688569
ほ 2217231824212423213917572074228821762568 4819502052215420601966187017731675167616 4940514253425542634170397538773780378137 6621672267256727672969596967698342834274426661676972747580798180
ま 2729293031313430443057286526682670267226 3147334935493848474754456244654368427042 5113521452175219522253595368538825872577256849686075667871807483
み 3024312533253625392443234722502152225127493145424054278313801371135832574359606170658372 7250735273547255706365785286
む 1829203022302430312938274525482550245124 3414351536173619352934383250296914661557155021462645314539473259207621813682468254826281757969796971 7133783682388542905084458146
め 2529273027322734284430553462356439704072 5418551955215524523743583766268221781667125340296535914387775881
も 4513461546184621433441453959377739865586738681747354 2431253227333033403348315530583060296329 2449235225553155395547545253545357525951
や 1645184621472446413857287028792885328539854775546355 4314471552185320552552235123 2722292430253127333641644475457646804783
ゆ 1923202421272129183917491960217820642259303946286228772882388246827154734361 5315551756185622573157395848587052774784
よ 5332603165307028722874277527 5013521552165219523452505367558822862278226746705474627765787183
ら 3214361640184717571747204621 3333313630403045295029552862257329663165415650546054685475587566757962864687
り 3523362437273729344031563367357934673862 6317651966216623662566476655667061795485
る 3119332035213920421948185316581460165720542440423250245920613353474572447265728634883477346751695777
れ 3112331334153418332131583166317331813183 1537173819382237263528353432383038323635324327501960126913722263355141455334592870236934684468546762668278798670
ろ 3420352238234122452149205418601660185722503241433254256323643556514677437763777863844886
わ 3513361537173719363034603467347534823485 1637183819382337283532343832413043324035344228502060136913722363434668318044935882775983
を 2625272629273126412547235422572259216121 4513461447164618422737373046225722563248404254375366 7536763875407341704328633276358548845983638368827182
ん 5115521752205123453326622072128513872173384650515067509068918262
ア 2124242525252925392363207318781880207524692863335438 4837493949404942455940713183
イ 6315631763196220533240472059 5140524152435244524652745275527752845286
ウ 4813491450165017501950275029 2428252925312533253725432647265026522653 2633443163297128792678287734724758733985
エ 2932313334333633443156306629682970297229 4835493650375039494349504959496149634965 1769206924692769436759657365766580668367
オ 1834213625362835443359317430773079318332 5515561656185620562856625674569251804879 5533553553365139444732592068
カ 2337253827393038463659346833753278337640744872566866588955805077 5116521752195122484337632475
キ 2537263729383137423459306528682871277327 1860206023612660435556527148744779478247 4415471748184821503354625575567756825785
ク 4518461946214522413038373044 4726492652265325592462236722722074217226624748662881
ケ 3716381838203722323228402050 3434363538354035523264307329762879288128 5935593759395841555450703681
コ 2732293330343333463160296728762776297435724570556867 2570277129723371437053686368676868687269
サ 1540184119422341393860367636803683378637 3321342334243426353435443552355535583560 6315651765186521652865296535655656744483
シ 3618411945234726 2439274033443546 3077337836783976566769548137
ス 2727292831293328452555236221682070226826574842681978 5552655974678178
セ 1545184620472346454152396936903175436652 3918402040214024404040534061407443765177587764776777717774767776
ソ 2123252728323139 7619772177237627714552723582
タ 4418452045224423403236402749 4528482850285227582662256623722274247228625152682683 3941464549495355
チ 6314631662186019532343282831 1747194821482448444657447544794382448545 5028512951305132513851435149516247763684
ツ 2029223124372441 4122452547304835 7725782777307633694957703480
テ 3320352137214021492055196218651767176917 1840214123412541453859367435793581358436 5339534054425443525743753181
ト 4015411642184220424442684272427642824284 4539554361496756
ナ 1740194121412541433859367335763581358336 4813501451165119512151385141515946753485
ニ 3032323334333633473253316130633067306930 1868216923692669456660657465776581668467
ヌ 3025332635263826472455236421702071216926634150632579 4142524861566968
ネ 4711501354175721 2433273429353234423251296027662667286431544344532066 4949515151525155515751805181518351855188 5949715477598266
ノ 6623662567276630595243702681
ハ 3634363536363637305024591566 5933714180548563
ヒ 3240344236423842484154406038633867376937 2816291730193022302429622964297333784278477856786178657870777376
フ 2227242925292829412754256822742177257431654855672979
ヘ 1445174619452044244029363134343138294233524265527560796482678569
ホ 2137233825382938453655357034733477348035 4916501750205022502550655069509044804178 2554256224691974 6648765781648270
マ 2031213223322532433056297226782680287633694160515062 3953475954685877
ミ 3818482157246128 3843484557496252 3368477261786785
ム 4920502250254927404334552668227423763075367472677567 6655726078688078
メ 6717671967216624594447672581 3636514365527164
モ 2524282529253225432452236221642168216921 1649185020512450434755457145744478458145 4427452946304633463945634565457248755576597666766976737675757875
ヤ 1642184322442643433956367032902771456750 3518361937203822382549704973507551815284
ユ 2732293431343534473252316030662967306636644662586067 1570187120722471446956687368766880688369
ヨ 2627292931293529482759266825732474257431734572587169 2748294931503549454856476347664668477047 2172247326733073417256706770707072707671
ラ 3519372139214221512055196218641866186818 2438264028403240453860356934753377347539695655743483
リ 3217331833193321332333443346334833513353 6414661567176719672167456749676758784785
ル 3129323033323333325425701778 5118531953215323532553665370537954796272716577598649
レ 3118331934213423342533683372338033804275546972558145
ロ 2330243125332535264427572867287028732975 2633343260306729742876297535734571556867 2971347060686268656869687368
ワ 2321242325242526263626342744274727502752 2524282430243324452357227021782079217827745159703882
ヲ 2723302432253624472356226421662169217120 2642284430443444414352416040624064406639 7121722371257127664850703182
ン 2423292536303836 2676287831773375516465537838`.split("\n").map(l => [l[0], l.slice(2).split(" ")]));
// 濁點的第一點、半濁點的圓圈從哪裡下筆
const MARK = Object.fromEntries("が7317ぎ7017ぐ6727げ7812ご7315ざ7313じ5825ず7012ぜ7716ぞ7424だ6920ぢ6820づ7416で6838ど7613ば7714び7912ぶ6715べ6124ぼ7924ぱ8322ぴ8520ぷ7324ぺ6733ぽ8631ガ7518ギ7414グ7612ゲ7613ゴ7714ザ7517ジ7117ズ7815ゼ7618ゾ7810ダ7613ヂ7323ヅ7913デ7615ド6124バ7419ビ7124ブ7814ベ6125ボ6616パ7827ピ7530プ8422ペ6633ポ7223".match(/.\d{4}/gu).map(m => [m[0], [+m.slice(1, 3), +m.slice(3)]]));

// 五十音表：一行 5 個（拗音 3 個），・是空格
const SEION = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもや・ゆ・よらりるれろわ・・・をん・・・・", DAKUON = "がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ";
const YOON = "きしちにひみりぎじびぴ".split("").flatMap(c => ["ゃ", "ゅ", "ょ"].map(y => c + y));
const TABLES = [{ list: [...SEION], n: 5 }, { list: [...DAKUON], n: 5 }, { list: YOON, n: 3 }];
const ROMAJI = Object.fromEntries("a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po kya kyu kyo sha shu sho cha chu cho nya nyu nyo hya hyu hyo mya myu myo rya ryu ryo gya gyu gyo ja ju jo bya byu byo pya pyu pyo".split(" ").map((r, i) => [[...(SEION + DAKUON).replace(/・/g, ""), ...YOON][i], r]));
const LOOK = { hira: "あお あめぬの いりこ うつら きさち くへ しつも けはほま こに たな にた すむ ねれわ るろそ らち", kata: "シツ ソンノ シン ツソ クタケ クワウフ コユヨロ スヌ フラヲワ チテ ナメノ マムア ルレ セヤサ オホ エユ" };
const WORDS = "あい 愛|いえ 家|うし 牛|えき 車站|おかね 錢|かお 臉|きって 郵票|くさ 草|けさ 今天早上|こめ 米|さけ 酒|しお 鹽|すし 壽司|せき 座位|そこ 那裡|たこ 章魚|ちかい 近的|つき 月亮|てがみ 信|とり 鳥|なつ 夏天|にく 肉|いぬ 狗|ねこ 貓|のり 海苔|はな 花|ひと 人|ふね 船|へや 房間|ほん 書|まち 城鎮|みず 水|むし 蟲|あめ 雨|もり 森林|やま 山|ゆき 雪|よる 晚上|らいねん 明年|りんご 蘋果|はる 春天|かれ 他|しろ 白色|わたし 我|がっこう 學校|ぎんこう 銀行|およぐ 游泳|げんき 有精神|ごご 下午|ざっし 雜誌|じかん 時間|かぜ 風|ぞう 大象|だいがく 大學|はなぢ 鼻血|つづく 繼續|でんわ 電話|まど 窗戶|ばんごう 號碼|ゆび 手指|ぶた 豬|べんきょう 學習|ぼうし 帽子|いっぱい 很多|えんぴつ 鉛筆|てんぷら 天婦羅|さんぽ 散步|きゃく 客人|きゅう 九|きょう 今天|しゃしん 照片|しゅくだい 作業|じしょ 字典|おちゃ 茶|ちゅうい 注意|ちょっと 一下|こんにゃく 蒟蒻|ぎゅうにゅう 牛奶|ひゃく 一百|みゃく 脈搏|みょうじ 姓氏|りゅう 龍|りょこう 旅行|ぎゃく 相反|ぎゅうにく 牛肉|ぎょうざ 煎餃|じゃま 妨礙|じゅう 十|じょせい 女性|さんびゃく 三百|びょういん 醫院|はっぴゃく 八百|はっぴょう 發表|ドア 門|トイレ 廁所|ウイスキー 威士忌|エアコン 冷氣|タオル 毛巾|カメラ 相機|キス 親吻|ミルク 牛奶|ケーキ 蛋糕|コース 路線|サラダ 沙拉|タクシー 計程車|セーター 毛衣|ソース 醬汁|バター 奶油|チーズ 起司|ドイツ 德國|テレビ 電視|バナナ 香蕉|テニス 網球|ヌードル 麵|ネクタイ 領帶|ピアノ 鋼琴|ハンバーガー 漢堡|コーヒー 咖啡|ナイフ 刀子|ヘリコプター 直升機|ホテル 飯店|トマト 番茄|ゲーム 遊戲|レモン 檸檬|タイヤ 輪胎|ユーモア 幽默|ヨーグルト 優格|アメリカ 美國|ボール 球|メロン 哈密瓜|ワイン 葡萄酒|ペン 筆|マンガ 漫畫|ギター 吉他|グラス 玻璃杯|ゴルフ 高爾夫|ピザ 披薩|ページ 頁|プレゼント 禮物|リゾート 度假村|デパート 百貨公司|バス 公車|テーブル 餐桌|ベッド 床|パン 麵包|スープ 湯|スポーツ 運動|キャベツ 高麗菜|バーベキュー 烤肉|シャツ 襯衫|シュークリーム 泡芙|ショップ 商店|チャンス 機會|チューブ 軟管|チョコレート 巧克力|ニュース 新聞|ミュージック 音樂|リュック 背包|ギャラリー 畫廊|ジャム 果醬|ジュース 果汁|ジョギング 慢跑|インタビュー 訪談|コンピューター 電腦".split("|");

// 日期（照 start.js）
const DAY = 86400000, dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const partsOf = day => ({ weekday: new Date(day * DAY).getUTCDay() });

// 顏色照網站：白紙墨字，臙脂紅只給答錯，朱色只給印章
const P = (light, dark) => ({ light, dark });
const GROUND = P("#FBFAF6", "#12151C"), SHEET = P("#FFFFFF", "#232836"), INKED = P("#15171C", "#EEF0F4"), GRAY = P("#3F4450", "#C3C8D2"), MUTED = P("#5D6370", "#A3A9B6"), GUIDE = P("#C9CACE", "#4A5163"), WELL = P("#E8E7E1", "#2C3242"), RED = P("#9C1747", "#FF8FB0"), SEAL = "#CC3A1E";
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INKED, lineLimit: 1, ...o });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, FULL = { maxWidth: "infinity", maxHeight: "infinity" };

// ---------- 出題 ----------
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const kanaOf = k => k.slice(5), show = k => (k[0] === "k" ? kata(kanaOf(k)) : kanaOf(k)), romaji = k => ROMAJI[kanaOf(k)];   // k 和網站一樣："hira:あ"、"kata:あ"
const kata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)), hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
const poolOf = ctx => { const o = settingsOf(ctx).option, list = Object.keys(ROMAJI).slice(0, o.includes("清音") ? 46 : 104), of = s => list.map(k => s + ":" + k); return o[0] === "平" ? of("hira") : o[0] === "片" ? of("kata") : [...of("hira"), ...of("kata")]; };
const chance = (a, b = 0) => { let x = Math.imul(a + 1, 2654435761) ^ Math.imul(b + 7, 1597334677); x = Math.imul(x ^ (x >>> 15), 2246822519); x = Math.imul(x ^ (x >>> 13), 3266489917); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };   // 同一題每次重畫都一樣
const shuffle = (list, turn, salt) => list.map((v, i) => [chance(turn, salt + i), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
// 熟練度照網站的標準，只看最近 5 次（"1" 答對、"0" 答錯）
const level = log => { if (!log) return "new"; const right = log.split("1").length - 1, rate = right / log.length; return rate < 0.6 && log.length - right >= 2 ? "weak" : right >= 3 && rate >= 0.8 ? "good" : "learning"; };
const WEIGHT = { weak: 4, new: 3, learning: 2, good: 1 };
// 還沒出過的照五十音的順序，一次只放 5 個進來；越不熟的越常出
const nearOf = ctx => { const pool = poolOf(ctx), seen = ctx.state.seen; return [...pool.filter(k => seen[k]), ...pool.filter(k => !seen[k]).slice(0, 5)]; };
const question = ctx => {
  const s = ctx.state; if (s.last) return s.last.k;
  const list = nearOf(ctx).filter(k => k !== s.before).map(k => [k, WEIGHT[level(s.seen[k])]]);
  let r = chance(s.turn) * list.reduce((n, [, w]) => n + w, 0);
  return (list.find(([, w]) => (r -= w) < 0) ?? list[0])[0];
};
// 選項：先放長得像的（ぬ／め），再放同一行、同一段的；拼音不重複
const choices = (k, turn, n) => {
  const kana = kanaOf(k), [base, ...rest] = show(k)[0].normalize("NFD"), table = TABLES.find(q => q.list.includes(kana)), at = table.list.indexOf(kana);
  const like = LOOK[k.slice(0, 4)].split(" ").filter(g => g.includes(base)).flatMap(g => [...g]).map(c => hira((c + rest.join("")).normalize("NFC")) + kana.slice(1));
  const near = table.list.filter((c, i) => Math.floor(i / table.n) === Math.floor(at / table.n) || i % table.n === at % table.n);
  const picks = [ROMAJI[kana]];
  for (const c of [...shuffle(like, turn, 20).slice(0, 2), ...shuffle(near, turn, 60), ...shuffle(table.list, turn, 120)]) if (ROMAJI[c] && picks.length < n && !picks.includes(ROMAJI[c])) picks.push(ROMAJI[c]);
  return shuffle(picks, turn, 300);
};
const wordOf = k => { const s = show(k), has = (w, i) => i >= 0 && (s.length > 1 || !/[ゃゅょャュョ]/.test(w[i + 1])); return kanaOf(k) === "を" ? "當助詞用，念 o" : WORDS.find(w => w.startsWith(s) && has(w, 0)) ?? WORDS.find(w => has(w, w.indexOf(s))) ?? ""; };

// ---------- 習字格 ----------
const strokes = (ch, x0, y0, k) => {
  const small = "ゃゅょャュョ".indexOf(ch), [base, mark] = small < 0 ? ch.normalize("NFD") : "やゆよヤユヨ"[small], d = [], at = (x, y) => [(x0 + x * k) / 99, (y0 + y * k) / 99];
  for (const s of INK[base]) { const n = s.match(/../g).map(Number); d.push(["M", ...at(n[0], n[1])]); for (let i = 2; i < n.length; i += 6) d.push(["C", ...at(n[i], n[i + 1]), ...at(n[i + 2], n[i + 3]), ...at(n[i + 4], n[i + 5])]); }
  if (mark) { const [x, y] = MARK[ch]; if (mark === "\u309A") d.push(["M", ...at(x + 7, y - 7)], ["A", ...at(x, y - 7), 7 * k / 99, 0, 360], ["Z"]); else for (const [a, b] of [[x, y], [x + 6, y - 5]]) d.push(["M", ...at(a, b)], ["Q", ...at(a + 6, b + 3), ...at(a + 8, b + 8)]); }
  return d;
};
const cell = (k, S) => {
  const [a, b] = show(k), d = b ? [...strokes(a, 0, 18, 0.64), ...strokes(b, 54, 40, 0.42)] : strokes(a, 0, 0, 1), dash = { stroke: GUIDE, lineWidth: 1, dash: [3, 4], width: S, height: S };
  return ZStack({ width: S, height: S },
    RoundedRectangle({ radius: "concentric", fill: SHEET, width: S, height: S }), Path({ d: [["M", 0.5, 0.03], ["L", 0.5, 0.97], ["M", 0.03, 0.5], ["L", 0.97, 0.5]], ...dash }),
    RoundedRectangle({ radius: "concentric", stroke: INKED, lineWidth: 1.5, width: S, height: S }),
    Path({ d, stroke: INKED, lineWidth: S * (b ? 0.045 : 0.06), lineCap: "round", width: S, height: S, label: show(k), accentable: true }));
};

// ---------- 答題區 ----------
const today = ctx => ctx.state.days[dayOf(ctx.now, ctx.timeZone)] ?? 0, left = ctx => settingsOf(ctx).dailyGoal - today(ctx);
const keys = (ctx, k, n, cols, w, h) => { const list = choices(k, ctx.state.turn, n), rows = []; while (list.length) rows.push(list.splice(0, cols)); return VStack({ spacing: 8 }, rows.map(r => HStack({ spacing: 8 }, r.map(p => Button({ action: "answer", args: { k, p } }, t(p, 17, "semibold", { width: w, height: h, background: WELL, cornerRadius: 8 })))))); };
// 連回成品：claude.ai 上的かな練習帳（那一版的紀錄會存到帳號）
const APP = "https://claude.ai/artifact/4UucBvCiPHMEQynrCNmoaR", quiet = { border: { color: { color: INKED, opacity: 0.25 }, width: 1 }, cornerRadius: 8 };
const book = (size = 32) => Link(APP, Icon("book-open", { font: 17, color: INKED, width: size, height: size, label: "打開かな練習帳", ...quiet }));
// 提醒：晚上 8 點以後還沒達標，或是隔了 2 天以上沒練
const late = ctx => left(ctx) > 0 && new Date(ctx.now).getHours() >= 20;
const nudge = ctx => { const days = Object.keys(ctx.state.days).map(Number), gap = days.length ? dayOf(ctx.now, ctx.timeZone) - Math.max(...days) : 0; return left(ctx) <= 0 ? null : gap >= 2 ? gap + " 天沒練了" : !late(ctx) ? null : today(ctx) ? "還剩 " + left(ctx) + " 題" : "今天還沒練"; };
const bell = () => Icon("bell", { font: 17, style: "fill", color: INKED, label: "該練習了" });
const next = (w, h = 40) => Button({ action: "next" }, t("下一題", 15, "semibold", { color: GROUND, width: w, height: h, background: INKED, cornerRadius: 8 }));
const verdict = ok => (ok ? t("正", 17, "bold", { color: "#FFFFFF", width: 28, height: 28, background: SEAL, cornerRadius: 4, label: "答對了" }) : Icon("x", { font: 17, style: "bold", color: RED, width: 28, height: 28, border: { color: RED, width: 2 }, cornerRadius: 4, label: "答錯了" }));
const said = ctx => (left(ctx) > 0 ? "今天還剩 " + left(ctx) + " 題" : "今天達標 " + today(ctx) + " 題");
// 中、大、特大：左邊習字格，右邊選項
const side = (ctx, k, W, S) => {
  const { last } = ctx.state, w = W - S - 16, done = left(ctx) <= 0, call = nudge(ctx), tone = { color: done ? P(SEAL, "#FF7F50") : GRAY, ...LEFT, contentTransition: "numericText" };
  return HStack({ spacing: 16, height: S }, cell(k, S), VStack({ align: "leading", spacing: 8, width: w, height: S },
    HStack({ spacing: 8, height: 32, width: w }, last ? [verdict(last.ok), t(romaji(k), 28, "bold", LEFT)] : call ? HStack({ spacing: 6, ...LEFT }, bell(), t(call, 15, "bold")) : t(said(ctx), 15, "regular", tone), book()),
    last ? [VStack({ align: "leading", spacing: 6, height: S - 88, width: w }, t(wordOf(k), 15, "regular", { color: GRAY, height: 18, ...LEFT }),
      HStack({ spacing: 8, height: 18, width: w }, t((done ? "達標 " + today(ctx) : "還剩 " + left(ctx)) + " 題", 15, "regular", tone), last.ok ? null : t("不是 " + last.p, 15, "semibold", { color: RED, fixedSize: true, padding: { trailing: 4 } }))), next(w)] : keys(ctx, k, 4, 2, (w - 8) / 2, (S - 48) / 2)));
};

// ---------- 五十音表和紀錄 ----------
const LOOKS = { new: { color: MUTED, background: { color: INKED, opacity: 0.05 } }, learning: { weight: "semibold", background: { color: INKED, opacity: 0.05 }, border: { color: { color: INKED, opacity: 0.35 }, width: 1.5 } }, good: { weight: "semibold", color: GROUND, background: INKED }, weak: { weight: "bold", color: RED, background: SHEET, border: { color: RED, width: 2 } } };
const count = (ctx, keys, kind) => keys.filter(k => level(ctx.state.seen[k]) === kind).length;
const chart = (ctx, list, script, w, h) => ZStack({ label: `${script === "kata" ? "片假名" : "平假名"}表，記熟 ${count(ctx, [...list].map(c => script + ":" + c), "good")} 個，常錯 ${count(ctx, [...list].map(c => script + ":" + c), "weak")} 個` }, VStack({ spacing: 3 }, [0, 1, 2, 3, 4].map(row => HStack({ spacing: 3 }, Array.from({ length: list.length / 5 }, (_, c) => { const ch = list[c * 5 + row], k = script + ":" + ch; const { color, weight, ...plate } = LOOKS[level(ctx.state.seen[k])]; return ZStack({ width: w, height: h, cornerRadius: 3, ...plate, hidden: ch === "・" }, t(show(k), 13, weight, { color: color ?? INKED })); })))));
const swatch = (kind, word) => HStack({ spacing: 5 }, RoundedRectangle({ radius: 2, width: 11, height: 11, ...(kind === "good" ? { fill: INKED } : { stroke: RED, lineWidth: 1.5 }) }), t(word, 13, "regular", { color: GRAY }));
const heading = (title, ...right) => HStack({ spacing: 12, height: 20, padding: { horizontal: 4 } }, t(title, 15, "semibold", LEFT), right);
const fifty = (ctx, k, W, h) => VStack({ align: "leading", spacing: 10 }, heading("五十音", swatch("good", "記熟 " + count(ctx, poolOf(ctx), "good")), swatch("weak", "常錯 " + count(ctx, poolOf(ctx), "weak"))), chart(ctx, SEION, k.slice(0, 4), (W - 30) / 11, h));
const week = (ctx, W, h) => {
  const now = dayOf(ctx.now, ctx.timeZone), days = Array.from({ length: 7 }, (_, i) => now - 6 + i), n = d => ctx.state.days[d] ?? 0, top = Math.max(settingsOf(ctx).dailyGoal, ...days.map(n)), w = W / 7;
  return VStack({ align: "leading", spacing: 10 }, heading("最近 7 天"), HStack({ spacing: 0 }, days.map(d => VStack({ spacing: 6, width: w }, VStack({ spacing: 4, height: h - 22, frameAlign: "bottom" },
    RoundedRectangle({ radius: 3, width: 12, height: Math.max(12, (h - 22) * n(d) / top), fill: n(d) || d === now ? INKED : { color: INKED, opacity: 0.18 }, label: n(d) + " 題" })), t("日一二三四五六"[partsOf(d).weekday], 13, d === now ? "bold" : "regular", { color: d === now ? INKED : MUTED })))));
};

// 鎖定畫面：每 4 小時換一個還不熟的假名，連同念法一起看（不會是主畫面正在考的那個）
const peek = ctx => { const asked = question(ctx), all = nearOf(ctx).filter(k => k !== asked), list = all.filter(k => level(ctx.state.seen[k]) !== "good"), from = list.length ? list : all; return from[(dayOf(ctx.now, ctx.timeZone) * 6 + Math.floor(new Date(ctx.now).getHours() / 4)) % from.length]; };

widget = {
  layout: 2,
  settings: {
    dailyGoal: { title: "每日目標", type: "number", min: 5, max: 100, step: 5, default: 10 },
    option: { title: "練習範圍", type: "list", choices: ["平假名清音", "平假名全部", "片假名清音", "片假名全部", "兩種一起練"], default: "平假名清音" },
  },
  // seen：每個假名最近 5 次的對錯；days：每天答了幾題；last：剛答完的這一題
  initialState: { turn: 0, seen: {}, days: {}, last: null, before: "" },
  refreshMinutes: 360,
  timeline(ctx) { const d = new Date(ctx.now), first = Math.floor(d.getHours() / 4) + 1; return Array.from({ length: 8 }, (_, i) => ({ at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), (first + i) * 4).getTime() + 1000, state: {} })); },
  actions: {
    answer(ctx, { k, p }) {
      const s = ctx.state, day = dayOf(ctx.now, ctx.timeZone); if (s.last) return;
      const ok = p === romaji(k);
      s.seen[k] = ((s.seen[k] ?? "") + (ok ? 1 : 0)).slice(-5);
      s.days = Object.fromEntries([...Object.entries(s.days).filter(([d]) => +d > day - 30 && +d !== day), [day, (s.days[day] ?? 0) + 1]]);
      s.last = { k, p, ok };
    },
    next(ctx) { const s = ctx.state; if (!s.last) return; s.before = s.last.k; s.last = null; s.turn++; },
  },
  relevantNow: ctx => late(ctx),   // 晚上還沒達標時，請 iOS 把小工具排到智慧型疊放的最上面
  render(ctx) {
    const f = ctx.family, k = question(ctx), { last } = ctx.state, W = ctx.width - 32, H = ctx.height - 32, root = { containerBackground: { linear: [GROUND, GROUND] }, tint: INKED, color: INKED, ...FULL };
    if (f === "small") {
      const S = H - 48, w = W - S - 12, mid = { width: w, textAlign: "center" };
      return VStack({ ...root, spacing: 8 }, HStack({ spacing: 8, height: S, ...LEFT }, cell(k, S), VStack({ spacing: 6, width: w },
        last ? verdict(last.ok) : nudge(ctx) ? bell() : t(left(ctx) > 0 ? "還剩" : "今天", 15, "regular", { color: GRAY }), last ? t(romaji(k), 15, "bold", { ...mid, minScale: 0.8 }) : t(left(ctx) > 0 ? left(ctx) : today(ctx), 20, "bold", { ...mid, minScale: 0.6, contentTransition: "numericText" }), last ? null : t("題", 15, "regular", { color: GRAY }))),
        last ? HStack({ spacing: 8 }, next(W - 48), book(40)) : keys(ctx, k, 3, 3, (W - 16) / 3, 40));
    }
    if (f === "extraWide") {
      const C = (W - 32) / 2, S = H - 120, w = C - S - 16;
      return HStack({ ...root, spacing: 32 }, VStack({ spacing: 16, width: C }, HStack({ spacing: 16, height: S }, cell(k, S), VStack({ align: "leading", spacing: 8, width: w, height: S }, VStack({ align: "leading", spacing: 6, width: w, height: S - 40, frameAlign: "leading" },
        last ? [verdict(last.ok), t(romaji(k), 34, "bold"), t("不是 " + last.p, 15, "semibold", { color: RED, hidden: last.ok })] : [nudge(ctx) ? HStack({ spacing: 6 }, bell(), t("該練習了", 15, "bold")) : t(left(ctx) > 0 ? "今天還剩" : "今天達標", 15, "regular", { color: GRAY }), t((left(ctx) > 0 ? left(ctx) : today(ctx)) + " 題", 28, "bold", { minScale: 0.7, contentTransition: "numericText" })]), book())),
        last ? VStack({ align: "leading", spacing: 8, height: 104, width: C }, t(wordOf(k), 20, "regular", { color: GRAY, height: 56, ...LEFT, padding: { leading: 4 } }), next(C)) : keys(ctx, k, 4, 2, (C - 8) / 2, 48)),
        VStack({ align: "leading", spacing: 16, width: C }, fifty(ctx, k, C, 27.6), week(ctx, C, H - 230)));
    }
    if (f === "medium") return VStack(root, side(ctx, k, W, H));
    const h = 27.6, top = [side(ctx, k, W, 130), fifty(ctx, k, W, f === "large" ? (H - 188) / 5 : h)];
    if (f === "large") return VStack({ ...root, align: "leading", spacing: 16 }, top);
    const w = (W - 30) / 11, D = w * 5 + 12;
    return VStack({ ...root, align: "leading", spacing: 16 }, top, HStack({ spacing: 20, align: "top" }, VStack({ align: "leading", spacing: 10, width: D }, heading("濁音"), chart(ctx, DAKUON, k.slice(0, 4), w, h)), week(ctx, W - D - 20, 5 * h + 8)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: Math.min(today(ctx), settingsOf(ctx).dailyGoal), max: settingsOf(ctx).dailyGoal, valueLabel: String(today(ctx)), label: "假名", style: "circularCapacity" }),
    rectangular: ctx => { const k = peek(ctx), call = nudge(ctx); return call ? VStack({ align: "leading", spacing: 2, ...LEFT }, Text("該練假名了", { font: 15, weight: "semibold", lineLimit: 1 }), Text(call, { font: 15, lineLimit: 1 }), Progress({ value: today(ctx), total: settingsOf(ctx).dailyGoal })) : VStack({ align: "leading", spacing: 0, ...LEFT }, Text(show(k) + "  " + romaji(k), { font: 15, weight: "semibold", lineLimit: 1 }), Text(wordOf(k) || "假名", { font: 15, lineLimit: 1 }), Text(said(ctx), { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const k = peek(ctx), call = nudge(ctx); return Text(call ? "假名 " + call : "假名 " + show(k) + " 念 " + romaji(k)); },
  },
};
