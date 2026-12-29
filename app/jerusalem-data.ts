/** Local metres around the traditional sanctuary site: east = +x, south = +z,
 * and y is metres above sea level minus 600 — so the Temple Mount esplanade at
 * 740 m ASL is y = 140 here, and every height in this model can be checked
 * against a published elevation.
 *
 * Locations mix identifiable remains, approximate alignments and traditions.
 * Modern elevation data is adjusted locally for the reconstructed terrain.
 *
 * The model assumes one cubit is 0.50 m throughout; the literary
 * dimensions (Josephus, Mishnah Middot) are converted at that rate. */
export const JERUSALEM_ORIGIN = { lat: 31.778, lon: 35.2354 };
export const JERUSALEM_BOUNDS = { west: -1250, east: 1500, north: -1050, south: 1500 };

/** The Herodian retaining walls, traced from the outline of the Haram
 * esplanade, whose corners still stand: 280 m south, 315 m north, 485 m west,
 * 470 m east — a trapezoid turned about 9° from grid north. Everything inside
 * is laid out in that turned frame. */
export const PLATFORM = {
  corners: [[-161, -225], [157, -255], [204, 213], [-74, 259]] as Point[],
  centre: [31.5, -2] as Point,
  angle: 0.164,
  top: 140,
};

export const SOURCES = {
  josephus: { title: 'Josephus · Jewish War V.4–5', url: 'https://greekdoc.com/DOCUMENTS/josephus/war-5.html' },
  josephusAntiquities: { title: 'Josephus · Antiquities XV.11.5', url: 'https://biblical.ie/page.php?fl=josephus%2FAntiquities%2FAJGk15' },
  museum: { title: 'Israel Museum · Second Temple model (AD 66)', url: 'https://www.imj.org.il/en/wings/shrine-book/model-jerusalem-second-temple-period' },
  temple: { title: 'Ritmeyer · Reconstructing Herod’s Temple Mount (1989)', url: 'https://cojs.org/kathleen-ritmeyer-and-leen-ritmeyer-reconstructing-herods-temple-mount-in-jerusalem-biblical-archaeology-review-15-6-1989/' },
  herodian: { title: 'Biblical Archaeology Society · The Temple Mount in the Herodian period', url: 'https://www.biblicalarchaeology.org/daily/biblical-sites-places/temple-at-jerusalem/the-temple-mount-in-the-herodian-period/' },
  southernGates: { title: 'IAA · Excavations near the Triple Gate', url: 'https://publications.iaa.org.il/atiqot/vol85/iss1/9/' },
  iaaRobinson: { title: 'IAA · Robinson’s Arch excavation report', url: 'https://hadashot.iaa.org.il/Report_Detail_Eng.aspx?id=1884' },
  iaaWilson: { title: 'IAA · Wilson’s Arch and the Great Causeway', url: 'https://hadashot.iaa.org.il/report_detail_eng.aspx?id=1738' },
  wilsonDating: { title: 'Regev et al. · Dating Wilson’s Arch (2020)', url: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0233307' },
  mazar: { title: 'Benjamin Mazar · Temple Mount excavations, Jerusalem Revealed', url: 'https://vilnay.kinneret.ac.il/wp-content/uploads/2024/02/Jerusalem-revealed-archaeology-in-the-Holy-City.pdf' },
  kotelRobinson: { title: 'Western Wall Heritage Foundation · Robinson’s Arch', url: 'https://thekotel.org/en/wailing-wall-western-wall/' },
  middot: { title: 'Mishnah Middot 2–5 (Sefaria)', url: 'https://www.sefaria.org/Mishnah_Middot.2.1' },
  antonia: { title: 'Antonia Fortress · Wikipedia', url: 'https://en.wikipedia.org/wiki/Antonia_Fortress' },
  siloam: { title: 'City of David · Siloam excavations', url: 'https://cityofdavid.org.il/en/siloam-pool-opened-eng/' },
  road: { title: 'City of David · The Pilgrimage Road and stepped street', url: 'https://cityofdavid.org.il/en/the-pilgrims-road-to-the-temple-mount-and-the-stepped-street-eng/' },
  golgotha: { title: 'Biblical Archaeology Society · Where is Golgotha?', url: 'https://www.biblicalarchaeology.org/daily/biblical-sites-places/jerusalem/where-is-golgotha-where-jesus-was-crucified/' },
  gethsemane: { title: 'Encyclopedia of the Bible · Gethsemane', url: 'https://www.biblegateway.com/resources/encyclopedia-of-the-bible/Gethsemane' },
  bethesda: { title: 'J. Vardaman · The Pool of Bethesda (1963)', url: 'https://translation.bible/wp-content/uploads/2024/06/vardaman-1963-the-pool-of-bethesda.pdf' },
  palace: { title: 'O. Peleg-Barkat · Herod’s Western Palace (2019)', url: 'https://doi.org/10.4467/20800909EL.19.003.11206' },
  upper: { title: 'Jerusalem · The Upper City during the Second Temple period', url: 'https://www.gov.il/en/pages/jerusalem-the-upper-city-during-the-second-temple-period' },
  street: { title: 'IAA · Stepped street and podium, L1000–1001 (2016)', url: 'https://hadashot.iaa.org.il/report_detail_eng.aspx?id=25046&mag_id=124' },
  podium: { title: 'N. Szanton · The Stepped Podium, ‘Atiqot 120', url: 'https://publications.iaa.org.il/atiqot/vol120/iss1/7/' },
  pools: { title: 'N. Szanton · Siloam and Solomon’s pools (2023)', url: 'https://publications.iaa.org.il/atiqot/vol113/iss1/3/' },
  tombs: { title: 'Zissu & Abadi · Kidron Valley monuments (2024)', url: 'https://cercetari-arheologice.ro/wp-content/uploads/2024/11/ca31_2_05_Zissu.pdf#page=22' },
};
export type SourceKey = keyof typeof SOURCES;
export type Point = readonly [number, number] | number[];
export type JerusalemSite = {
  id: string; name: string; en: string; x: number; z: number; onPlatform?: boolean;
  description: string; enDescription: string; certainty: string; enCertainty: string;
  reference: string; sources: SourceKey[];
};

export const jerusalemSites: JerusalemSite[] = [
  { id: 'temple', name: '圣殿与内院', en: 'Sanctuary and inner courts', x: 0, z: 0, onPlatform: true,
    description: '圣殿朝东，正面的金饰参考约瑟夫斯的描述。门廊宽、高各 100 肘，后部宽 70 肘；本图以一肘约 0.50 米换算。内院 187 × 135 肘，妇女院 135 肘见方，四角各有 40 肘的露天院落。十五级半圆阶梯通往尼迦挪门；祭司院依《中门》2:6 的一种记载高出以色列院 2.5 肘。祭坛与门廊之间保留 22 肘，十二级台阶通往开放的门廊。祭坛南侧是连续坡道，不是阶梯。殿侧三层厢房、院墙与房间的细部为示意。梭雷格位于赫勒外缘，高度采用《中门》所记十掌；约瑟夫斯另记三肘，两种记载并不一致。',
    enDescription: 'The gold facing follows Josephus. The east-facing sanctuary has a porch 100 cubits wide and high and a narrower 70-cubit body; this model assumes a cubit of 0.50 m. The inner court measures 187 × 135 cubits; the 135-cubit-square Court of the Women has four open 40-cubit corner chambers. Fifteen semicircular steps lead to the Nicanor Gate. The priestly court is raised 2.5 cubits following one account in Middot 2:6. Twelve porch steps fit within the 22-cubit interval before the altar. A continuous ramp, not steps, approaches the altar from the south. Three storeys of side chambers and the court buildings are schematic. The soreg outside the chel follows Middot’s ten-handbreadth height; Josephus gives three cubits instead.',
    certainty: '文献尺寸 · 立面示意', enCertainty: 'Literary dimensions · schematic elevations', reference: 'Mark 11:15–19 · John 2:13–22 · Luke 1:9 · Acts 21:28', sources: ['middot', 'josephus', 'temple'] },
  { id: 'royal-stoa', name: '皇家柱廊与南门阶', en: 'Royal Stoa and southern steps', x: 60, z: 236, onPlatform: true,
    description: '南墙上是三通廊的皇家柱廊。约瑟夫斯记四排共 162 根柱，南排嵌入墙内，中殿宽为侧廊的 1.5 倍，高约为两倍；柱顶上方的墙体托起高屋顶。南面的双门与三门位于平台以下，通道在内部上升。双门前宽约 64 米的阶梯采用宽窄相间的低台阶，抵达门前平台；三门前另设较窄的示意阶道。屋顶、门面及精确标高属于复原，不是现存遗迹的逐石测绘。',
    enDescription: 'Josephus describes a three-aisled Royal Stoa with 162 columns in four rows, the southern row engaged in the wall. The central aisle is 1.5 times the width and roughly twice the height of a side aisle; masonry above the columns supports its raised roof. The Double and Triple Gates lie below the esplanade, with passages rising inside. The approximately 64 m-wide Double Gate approach has low, alternating shallow and deep treads reaching a gate landing; a separate, narrower Triple Gate approach is schematic. Roofs, gate facades and precise elevations are reconstructed, not a stone-by-stone survey.',
    certainty: '考古遗存与文献 · 上层复原', enCertainty: 'Excavated below, reconstructed above', reference: 'Luke 2:46 · Acts 2:41 · Mark 13:1', sources: ['herodian', 'josephusAntiquities', 'southernGates', 'museum'] },
  { id: 'robinson', name: '罗宾逊拱门与提罗泊谷大街', en: 'Robinson’s Arch and the Tyropoeon street', x: -84, z: 248,
    description: '西南角附近的罗宾逊拱门跨越提罗泊谷街道，东西跨度约 13 米，南北宽约 15 米。依据马扎尔发掘复原，阶梯在街道西侧由南向北上升，沿较小拱券到达西侧台基，再向东转过主拱，进入皇家柱廊。约 8 米宽的街道从拱下穿过，旁有店铺，地下设排水道。阶梯细部和街面标高为示意；街道铺设年代跨越彼拉多时期，公元 30 年附近的完工状态不能确定。',
    enDescription: 'Near the south-west corner, Robinson’s Arch spans roughly 13 m east–west and is about 15 m wide north–south. Following Mazar’s excavation reconstruction, stairs rise northward on smaller vaults west of the street, reach the western pier, then turn east over the main arch into the Royal Stoa. The approximately 8 m-wide street remains open beneath the arch, with shops beside it and drainage below. Stair details and street elevations are schematic. Street paving dates into Pilate’s administration, so its completion around AD 30 is uncertain.',
    certainty: '考古遗存 · 阶梯复原', enCertainty: 'Excavated remains · reconstructed stair', reference: 'Josephus · Antiquities XV.11.5', sources: ['mazar', 'iaaRobinson', 'kotelRobinson', 'road'] },
  { id: 'wilson', name: '威尔逊拱门与西斯图斯', en: 'Wilson’s Arch and the Xystus', x: -112, z: 104,
    description: '威尔逊拱门东西跨度约 12.8 米，桥面通向圣殿山。2020 年碳十四研究将北侧初期工程定于公元前 20 年至公元 20 年，南侧扩建定于公元 30—60 年，桥宽由 7.4 米增至 14.8 米。本图采用较早的窄桥方案。西侧桥跨为示意，不把后来罗马时期的双列拱券直接当作公元 30 年原貌。西斯图斯广场具体位置、边界及议事建筑轮廓未定，仅以低矮铺地区域表示。',
    enDescription: 'Wilson’s Arch spans about 12.8 m east–west and carries access to the Temple Mount. A 2020 radiocarbon study dates its northern phase to 20 BC–AD 20 and the southern widening to AD 30–60, increasing the bridge from 7.4 to 14.8 m wide. This map chooses the earlier, narrower phase. Western bridge bays are schematic; the later Roman double-row causeway is not copied into AD 30. The Xystus’s precise location, boundaries and civic buildings remain uncertain and are indicated only by a low paved area.',
    certainty: '早期桥宽 · 西段与广场示意', enCertainty: 'Early bridge width · schematic western approach', reference: 'Josephus · Jewish War V.4.2', sources: ['wilsonDating', 'iaaWilson', 'josephus'] },
  { id: 'antonia', name: '安东尼堡', en: 'Antonia Fortress', x: -104, z: -256,
    description: '建在圣殿山西北角外的岩台上，岩台约 120 × 45 米，南面是削出的峭壁。约瑟夫斯记四角有塔，三座 50 肘，东南角一座 70 肘，可俯瞰整个圣殿院落。罗马驻军由此看守节期的人群；堡内两座庭院为示意。',
    enDescription: 'Built on a rock platform about 120 × 45 m outside the north-west corner of the Temple Mount, with a cut scarp on its southern side. Josephus gives it four corner towers, three of 50 cubits and the south-eastern one of 70, from which the whole temple court could be watched. The Roman garrison policed the festival crowds from here; the two internal courts are illustrative.',
    certainty: '岩台近似 · 建筑推定', enCertainty: 'Approximate rock platform · inferred building', reference: 'Acts 21:31–40 · Josephus · Jewish War V.5.8', sources: ['antonia', 'josephus'] },
  { id: 'palace', name: '希律王宫与三塔', en: 'Herod’s Palace and the three towers', x: -715, z: 330,
    description: '约瑟夫斯记载，王宫有高 30 肘的围墙，庭院之间有柱廊、林荫道与水渠。北端三座塔的边长分别为 25、40、20 肘。按惠斯顿译本，希匹库、法撒勒、米利暗三塔约高 40、45、25 米。发掘揭示部分台基，王宫范围、三塔排列与花园布局仍属推测。福音书没有指明彼拉多审判的地点。',
    enDescription: 'Josephus describes a 30-cubit enclosure, porticoes, planted walks and water channels. The square towers of Hippicus, Phasael and Mariamne measure 25, 40 and 20 cubits across. Using Whiston’s reading, they rise 40, 45 and 25 m here. Excavations reveal parts of the podium. The extent of the palace, order of the towers and garden plan remain conjectural. The Gospels leave the site of Pilate’s hearing open.',
    certainty: '台基考古 · 宫殿复原', enCertainty: 'Excavated podium · reconstructed palace', reference: 'Mark 15:1–20 · Josephus · Jewish War V.4.3–4', sources: ['palace', 'josephus', 'museum'] },
  { id: 'bethesda', name: '毕士大池', en: 'Pool of Bethesda', x: 73, z: -383,
    description: '圣殿北面的一对大池：北池作蓄水，南池有阶梯可下水，中间隔着一道厚坝。约翰说这里有五个廊子——四面各一，坝上再一道，是此处采用的一种复原方案。池深处达十余米。',
    enDescription: 'A pair of large pools north of the Temple Mount: a northern reservoir and a southern pool with steps, divided by a thick dam. One interpretation of John’s five porticoes places one on each side and a fifth across the dam. The pools are over ten metres deep in places.',
    certainty: '考古遗址 · 柱廊复原', enCertainty: 'Excavated site · reconstructed porticoes', reference: 'John 5:1–9', sources: ['bethesda', 'museum'] },
  { id: 'siloam', name: '西罗亚池与朝圣阶道', en: 'Pool of Siloam and the Pilgrimage Road', x: -26, z: 843,
    description: '城南出土的梯级水池常被认作西罗亚池。古代池名与遗址的对应仍有争议。图中台阶、池岸和水位为一种复原。向北的朝圣阶道长约 600 米，路下有排水道。部分路面下发现公元 30—31 年的钱币，因此图中的完整铺装可能晚于公元 30 年。',
    enDescription: 'This stepped basin near the southern tip of the city is often identified with Siloam. The identification is debated. The banks, steps and water level show one possible reconstruction. A street with a drain beneath it climbed roughly 600 m north to the Temple Mount. Coins dated AD 30–31 under part of the pavement suggest the finished route shown here may postdate AD 30.',
    certainty: '考古遗存 · 轮廓近似', enCertainty: 'Excavated remains · approximate outline', reference: 'John 9:1–11 · Luke 13:4', sources: ['pools', 'siloam', 'street', 'road'] },
  { id: 'podium', name: '朝圣街道的阶台', en: 'Street podium', x: -69, z: 623,
    description: '在西罗亚池以北约 220 米处，考古队发掘出一段宽 8.1 米的石铺道路。东侧的粉红石灰岩阶台伸入街道约 1.9 米。顶石向北、西、南分别有二、三、四级台阶，附近是排水道检修口。有学者提出可能供公开审判或失物招领之用，尚无定论。此段铺装可能晚于公元 30 年。',
    enDescription: 'About 220 m north of Siloam, excavators exposed an 8.1 m wide street. A pink limestone podium projects about 1.9 m from its eastern curb. Two steps descend north, three west and four south from the top slab, beside a drain access cover. Szanton suggests public hearings or announcements about lost property. Its purpose remains debated. This section of paving may postdate AD 30.',
    certainty: '发掘尺寸 · 年代与用途未定', enCertainty: 'Excavated dimensions · date and function uncertain', reference: 'IAA · L1000–1001, W2', sources: ['street', 'podium'] },
  { id: 'gihon', name: '基训泉与希西家水道', en: 'Gihon Spring and Hezekiah’s tunnel', x: 135, z: 528,
    description: '大卫城东坡下的间歇泉，是老城唯一的活水。公元前八世纪凿的水道长约 533 米，把泉水引到西罗亚池；住棚节从西罗亚取水上殿的仪式，正是约翰福音七章的背景。',
    enDescription: 'The intermittent spring below the eastern slope of the City of David, the old city’s only living water. A tunnel of about 533 m, cut in the eighth century BC, carries it to the Pool of Siloam. The water drawn from Siloam at the Feast of Tabernacles is the setting of John 7.',
    certainty: '考古遗址 · 位置确定', enCertainty: 'Excavated site · location certain', reference: '2 Kings 20:20 · John 7:37–38', sources: ['siloam', 'road'] },
  { id: 'golgotha', name: '各各他与园中的新墓', en: 'Golgotha and the garden tomb', x: -528, z: -30,
    description: '主流候选地在今圣墓教堂下：那里原是一座废弃的采石场，一块石质太差而未被采走的岩坡突出于场中，四周填土成园，崖壁上凿有一世纪的坑墓。位置在推定的第二道城墙之外，符合「城门外」的记载；确切地点仍有争议。',
    enDescription: 'The widely held candidate lies under today’s Holy Sepulchre: an abandoned quarry where a spur of poor limestone was left standing, the floor filled with soil for a garden, and first-century shaft tombs cut into the surrounding rock face. It falls outside the inferred second wall, matching the note that Jesus suffered outside the gate; the exact spot remains debated.',
    certainty: '主流候选地 · 有争议', enCertainty: 'Widely accepted candidate · debated', reference: 'John 19:17–20, 41–42 · Hebrews 13:12', sources: ['golgotha'] },
  { id: 'gethsemane', name: '客西马尼', en: 'Gethsemane', x: 413, z: -145,
    description: '汲沦谷以东、橄榄山西麓的橄榄园。名字出于亚兰文「榨油处」。传统位置在今万国教堂一带，但一世纪园子的边界与祷告的确切地点都无法确认。',
    enDescription: 'An olive grove east of the Kidron at the western foot of the Mount of Olives; the name is Aramaic for an oil press. The traditional site lies around today’s Church of All Nations, but the first-century boundary of the garden and the exact place of prayer are unknown.',
    certainty: '传统定位 · 范围不明', enCertainty: 'Traditional location · unknown boundary', reference: 'Mark 14:32–42 · John 18:1', sources: ['gethsemane'] },
  { id: 'kidron-tombs', name: '汲沦谷石墓', en: 'Kidron valley tombs', x: 334, z: 106,
    description: '希悉子孙墓的西面有两根多立克柱。南面约 12 米处，传统称为撒迦利亚墓的方锥顶纪念碑没有墓室。北面的押沙龙柱上部由石块砌成，圆鼓上是曲线形顶。名称沿用传统，不能确定所有建筑在公元 30 年已全部落成。',
    enDescription: 'Two Doric columns frame the west-facing entrance to the Benei Hezir tomb. About 12 m south stands the pyramid-topped monument called Zechariah’s Tomb, which has no burial chamber. To the north, Absalom’s Pillar has a masonry drum and a concave roof. The names reflect tradition. It is uncertain whether all three monuments were complete by AD 30.',
    certainty: '遗迹尚存 · 具体年代不定', enCertainty: 'Surviving monuments · uncertain chronology', reference: 'Matthew 23:27 · Luke 21:37', sources: ['tombs'] },
  { id: 'olives', name: '橄榄山', en: 'Mount of Olives', x: 956, z: -67,
    description: '城东的石灰岩山脊，主峰约 810 米，比圣殿平台高出约 70 米，隔汲沦谷与圣殿相望。往耶利哥与伯大尼的路翻过山脊；本图只表现地形关系，不标定某次教导或升天的位置。',
    enDescription: 'The limestone ridge east of the city, its summit about 810 m — some 70 m above the esplanade — looking across the Kidron at the Temple. The roads to Bethany and Jericho cross it. The model shows the terrain relationship only, without fixing the site of a particular teaching or of the Ascension.',
    certainty: '地理位置 · 高程实测', enCertainty: 'Geographic location · measured elevations', reference: 'Mark 13:3 · Luke 19:37 · Acts 1:12', sources: ['josephus', 'gethsemane'] },
  { id: 'upper', name: '上城 · 祭司住宅区', en: 'Upper City · priestly quarter', x: -290, z: 292,
    description: '上城东坡出土的宫殿式住宅约 600 平方米。石铺中庭西侧是有壁画与灰泥装饰的起居及接待空间。楼梯从中庭通往北、东两侧下层的储藏室与洁净池。模型省略部分屋顶以显示阶梯。邻近街区的院宅依此类遗存示意，不能指认为该亚法的家。',
    enDescription: 'On the eastern slope of the Upper City, excavators found a mansion of about 600 m². Decorated reception and living rooms stood west of a paved court. Stairs led down to storage rooms and ritual baths on the north and east. Part of the roof is omitted here to show the stair. Surrounding courtyard houses illustrate a type, and no excavated house can be assigned to Caiaphas.',
    certainty: '考古发掘 · 住宅示意', enCertainty: 'Excavated quarter · illustrative housing', reference: 'Mark 14:53–54 · Josephus · Jewish War V.4.1', sources: ['upper', 'josephus', 'museum'] },
  { id: 'zion', name: '马可楼与该亚法宅第（传统）', en: 'Upper Room and Caiaphas’ house (traditional)', x: -585, z: 700,
    description: '上城南端，传统把最后晚餐的楼房与大祭司的宅第都放在这一带。两处都是拜占庭以后形成的记忆，没有一世纪的直接证据；此处只标出传统位置的大致范围。',
    enDescription: 'At the southern end of the Upper City, tradition places both the room of the Last Supper and the high priest’s house. Both memories took shape in the Byzantine period and neither has first-century evidence; only the approximate traditional area is marked.',
    certainty: '传统记忆 · 无一世纪实证', enCertainty: 'Later tradition · no first-century evidence', reference: 'Mark 14:15 · Mark 14:66–72 · Acts 1:13', sources: ['museum', 'josephus'] },
  { id: 'lower', name: '下城 · 大卫城', en: 'Lower City · City of David', x: 30, z: 600,
    description: '圣殿以南的东南山脊，夹在中央谷与汲沦谷之间，从平台高度一路降到西罗亚池边，落差近百米。这是最古老的居住区，街道走向依发掘资料，住宅为示意。',
    enDescription: 'The south-eastern ridge below the Temple, between the central and Kidron valleys, falling almost a hundred metres from the esplanade to the Pool of Siloam. The main street follows the excavated corridor. The individual house plots are illustrative.',
    certainty: '地理与考古 · 住宅示意', enCertainty: 'Geography and archaeology · illustrative housing', reference: 'John 9:7 · Josephus · Jewish War V.4.1', sources: ['road', 'josephus'] },
  { id: 'bezetha', name: '比西大新区', en: 'Bezetha · the New City', x: -250, z: -470,
    description: '第二道城墙以北的新城区，约瑟夫斯称之为「比西大」，即新城。公元 30 年时这里只有零散房舍、作坊、采石场与墓地；亚基帕一世的第三道城墙要到公元 41 年以后才开始把它圈进城内，本图不画那道墙。',
    enDescription: 'The quarter north of the second wall, which Josephus calls Bezetha, the New City. In AD 30 it held only scattered houses, workshops, quarries and tombs; the third wall that would enclose it was begun by Agrippa I after AD 41 and is deliberately left out of this model.',
    certainty: '文献分区 · 建筑稀疏示意', enCertainty: 'Textual quarter · sparse illustrative building', reference: 'Josephus · Jewish War V.4.2', sources: ['josephus', 'museum'] },
  { id: 'hinnom', name: '欣嫩谷与亚革大马', en: 'Hinnom Valley and Akeldama', x: -330, z: 1120,
    description: '绕城西、南两面的深谷，希伯来文 Ge-Hinnom 经希腊文成为「地狱」一词的来源。谷南坡的岩崖上密布一世纪墓室；使徒行传把「血田」放在这一带，传统称亚革大马。',
    enDescription: 'The deep valley wrapping the city on the west and south. Its Hebrew name, Ge-Hinnom, passed through Greek into the word Gehenna. The rock face on its southern slope is riddled with first-century burial chambers; Acts places the Field of Blood here, known by tradition as Akeldama.',
    certainty: '地形确定 · 地点为传统', enCertainty: 'Terrain certain · site traditional', reference: 'Matthew 27:3–10 · Acts 1:18–19 · Mark 9:43', sources: ['josephus', 'golgotha'] },
];

export const landformLabels = [
  { id: 'kidron-valley', name: '汲沦谷', en: 'Kidron Valley', x: 255, z: 330 },
  { id: 'central-valley', name: '中央谷（提罗泊谷）', en: 'Central (Tyropoeon) Valley', x: -120, z: 470 },
  { id: 'hinnom-valley', name: '欣嫩谷', en: 'Hinnom Valley', x: -870, z: 760 },
];

/** The first wall, from the Citadel round Mount Zion to the Temple Mount's own
 * retaining walls, which served as the city wall on the east. Josephus traces
 * the northern arm from the Hippicus tower past the Xystus to the temple.
 * Deliberately excludes Agrippa I's third wall (AD 41–44 onward). */
export const FIRST_WALL: Point[] = [[-767, 180], [-654, 180], [-430, 150], [-369, 142], [-250, 130], [-102, 104],
  [-74, 259], [204, 213], [190, 330], [178, 470], [163, 600], [128, 720], [72, 830], [10, 880],
  [-150, 905], [-330, 930], [-500, 930], [-620, 905], [-745, 835], [-790, 700],
  [-800, 500], [-790, 330], [-767, 180]];
/** The second wall ran from the Gennath Gate — its location debated — round the northern quarter to the Antonia.
 * Its course is inferred, and it is what puts Golgotha outside the city. */
export const SECOND_WALL: Point[] = [[-369, 142], [-400, -60], [-420, -230], [-390, -390],
  [-300, -440], [-170, -400], [-90, -320], [-60, -280]];
/** Gates, by the wall they open through. Widths are nominal. */
export const GATES = [
  { id: 'gennath', x: -369, z: 142, w: 12 },
  { id: 'essene', x: -745, z: 835, w: 10 },
  { id: 'water', x: 10, z: 880, w: 10 },
  { id: 'kidron', x: 178, z: 470, w: 8 },
];
/** The stepped street from the Pool of Siloam up the Tyropoeon to the temple —
 * about 600 m of paving over a drainage channel, possibly finished after AD 30 — and on
 * north along the western wall past Robinson's Arch. */
export const PILGRIM_ROAD: Point[] = [[-40, 816], [-62, 700], [-80, 560], [-92, 420],
  [-96, 365], [-87, 320], ...[270, 228, 160, 76.3, -30].map((z) => platformToWorld(templeWestX(z) - 6.4, z))];

// A plausible graded roadbed between the pool landing and the arch terrace.
// Shallow slope over L1000, steeper flights on either side. Intermediate
// elevations are interpolated design levels, not excavation benchmarks.
export function streetLevel(z: number) {
  if (z >= 633) return 46 + (816 - z) * 24 / 183;
  if (z >= 613) return 70 + (633 - z) * 0.05;
  return 71 + (613 - z) * 50.45 / (613 - PILGRIM_ROAD[6][1]);
}

/** West retaining face in the mount's rotated coordinate frame. */
export function templeWestX(z: number): number {
  const c = Math.cos(PLATFORM.angle), s = Math.sin(PLATFORM.angle);
  const toLocal = ([x, z]: Point) => [(x - PLATFORM.centre[0]) * c - (z - PLATFORM.centre[1]) * s, (x - PLATFORM.centre[0]) * s + (z - PLATFORM.centre[1]) * c];
  const [a, b] = [toLocal(PLATFORM.corners[0]), toLocal(PLATFORM.corners[3])];
  return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
}

/** Modern surface, SRTM 30 m on a 50 m grid; see scripts/build-city-dem.mjs. */
export const CITY_DEM_NX = 56;
export const CITY_DEM_NY = 52;
const CITY_DEM_STEP = 50;
const CITY_DEM_B64 = 'EQMRAxEDDgMNAwYDBwMFAwEDBwMKAwYDBQMGAwMDAwMCAwAD/QL8Av8C/gL9AvwC9gL0Au8C7gLpAuAC2wLVAtECzwLQAtEC0wLXAt0C6ALyAv0CEQMaAx0DJwMoAysDNAMzAzIDMgMvAysDKwMnAxUDFQMUAxIDEQMPAw4DDAMJAwkDCwMIAwUDBgMEAwIDAQMCAwMDAQMBAwED/gIBAwEDAAP5AvUC7gLnAtwC1ALPAs4CzwLQAtIC1ALbAucC8AIBAw8DFQMYAx4DIwMpAywDKwMuAzEDMQMuAysDIQMYAxcDFQMUAxMDEgMQAw0DDQMMAwwDCgMGAwUDBAMBAwIDAwMDAwEDAQMDAwMDBAMFAwUDAAP3AvIC6ALaAtICzQLLAs4C0ALTAtcC2wLiAusC/QIIAxADEwMXAxsDIwMnAycDLAMyAzADLQMoAx4DGgMaAxsDFwMWAxQDEQMPAw8DCwMLAwoDBwMFAwIDBAMGAwUDAwP/Av8CAgMEAwMDBAMFA/8C9wLsAuUC2QLQAsgCyALLAtEC1gLaAt4C5gLrAvYC/QIGAwsDEwMZAxwDIAMjAygDLgMsAykDIwMdAx8DIAMdAxoDFgMTAxIDEgMQAwwDCgMIAwcDBgMGAwsDCAMDAwMD/gL9Av8CAgMDAwIDAQP+AvkC7ALgAtkCzgLGAsoC0ALVAt0C4ALjAuoC7QLzAvgC/QIFAwwDFQMWAxcDHwMjAyMDIQMeAxgDFgMnAyIDHgMbAxcDEgMQAw8DDwMNAwgDBwMFAwUDCAMIAwQDAQMBAwAD/gL+AgADAAMAA/0C/QL3AusC3QLWAskCxQLNAtUC3ALhAuYC7ALvAu8C9QL5Av4CBQMMAxQDGAMWAxoDGQMYAxYDEAMNAwsDJQMiAx4DGwMYAxIDEQMOAw0DCQMGAwcDBAMFAwUDBwMHAwMDAgMBA/4C/QL8AvwC/gL8Av0C9gLrAt4C1QLFAsICxwLUAt8C5gLrAvAC+AL8Av4C/wIFAwwDEwMWAxsDGgMYAxEDDgMIAwcDAQP7AiYDIgMfAxsDGAMSAw8DCwMLAwYDBAMFAwQDAwMBAwQDCAMEAwIDAQP/Av0C+wL6AvoC/QL+AvcC7ALhAtYCyALEAskC1gLjAuoC8AL3AgEDBAMGAwgDDQMSAxgDHQMfAxoDFAMLAwMDAAP8AvUC7wInAyMDHwMWAxEDDwMNAwgDBQMCAwIDBAMCAwAD/wIDAwQDAQMBAwED/wL+AvwC9wL4AvsC+gL1Au0C5wLaAs4CxALHAtIC4wLpAvIC/wIKAwsDDAMSAxcDGgMdAyEDHgMYAw8DAwP5AvgC8QLmAuECJQMhAx8DGQMRAw4DDAMJAwUDAgMDAwQDAwP/Av4CAAMAA/4C/gIAA/8C/gL7AvUC9QL1AvQC9ALwAukC3wLRAsICwgLPAt0C6QL1AgIDDQMWAxUDGAMgAyIDIwMiAxwDFwMMA/8C9ALuAuYC3QLZAiYDIQMgAxwDEwMPAwoDBgMFAwADAQMBA/4C/gL+Av4C/QL8Av8CAAP+Av4C+wL2AvIC8gLzAvQC8ALrAuAC0wLFAsICywLVAuEC8gL/AgsDFwMcAx4DIwMjAyMDIQMbAxUDCAP9AvEC5wLfAtECzQIkAyEDHgMbAxQDDQMIAwQDAwP/Av0C/QL8AvsC+wL8Av0C/gIEAwUDAgMAA/4C+ALuAu0C7wLyAvEC7ALiAtcCywLDAsQCzALcAu4C/wIPAxsDIAMmAygDJAMkAyIDHQMVAwgD+wLvAuIC2ALNAsgCJAMhAyADGwMUAxADDAMIAwQDAAP7AvsC/AL6AvoC+AL5Av0CBQMHAwgDBQMAA/oC7gLrAu0C7gLvAuoC4QLXAtACxQLBAsgC1wLqAv0CDwMYAx8DJAMmAyUDJAMiAx4DEwMJA/sC7gLgAtoCzgLGAiADIgMgAxsDFQMSAw4DCQMEAwED+wL6AvsC+QL3AvQC9QL6AgADBAMFAwQDAAP6AvEC6gLpAukC6wLoAt4C0wLOAsUCvALGAtYC6AL7AgsDEgMZAyADIQMgAyEDIgMeAxUDDAP+AvEC5gLeAtICyAIeAyEDIQMeAxsDGAMTAw0DCQMGA/8C+wL6AvoC+gL4AvQC9AL5Av0CAAP+AvsC9gLwAuoC5wLkAucC5ALXAswCxgK/ArsCxwLXAuYC8QIAAwoDEAMXAx4DIAMjAyMDIAMdAxEDAQP5AvEC6gLhAtgCHgMfAyADIgMfAxkDFgMUAxEDCgMBAwAD/QL+Av8C/QL1AvAC8QL2AvkC+gL5AvQC7gLrAuYC4wLhAtsC0ALHAr8CvALAAswC1wLjAuwC9QL+AggDEQMZAyEDJgMmAyQDIAMbAw0DAgP8AvYC7wLpAh0DHwMeAx8DHwMdAxsDGgMTAw0DBgMFAwIDAgMCA/8C9wLwAuwC8AL0AvYC9ALuAuoC6ALkAuEC3gLXAssCwwK6ArsCwgLMAtYC3gLmAvEC/AIEAw8DGgMkAycDJwMoAyUDIQMXAwsDBAMCA/sC9AIXAxsDHAMbAx4DHwMaAxoDFQMQAw0DCgMIAwUDAwMAA/sC9gLuAuoC7QLvAu8C6wLnAuQC4gLfAt4C1gLGAr4CuQK/AsgC0QLcAuQC7QL2AgQDEQMcAyMDJgMnAygDKgMoAyQDHwMVAw4DBgP4AvICEQMTAxcDGQMcAx0DGgMYAxcDFAMSAw8DCgMIAwQDAQP+AvsC8wLrAukC6wLsAugC5QLjAuEC3gLeAtQCwgK6AroCwQLJAtUC3wLsAvgCBwMTAxoDJAMpAyoDKQMpAykDKQMnAyMDGwMRAwAD8gLrAgwDDAMPAxEDGAMZAxkDFgMXAxcDFgMSAwwDCAMEAwAD/gL7AvYC7gLqAukC6gLoAucC5wLmAuIC4ALVAsECsAK0Ar4CxwLWAuMC8wL/Ag8DGwMfAyYDKgMoAygDJgMoAygDKwMjAxsDDwMBA/QC6AIKAwoDCwMLAxADFQMSAxMDFgMXAxQDEAMMAwkDBQP/AvsC+wL4AvEC7ALoAukC6QLqAugC5wLkAuAC2QLBArECsQK5AsYC1QLlAvUCBQMQAxcDHwMiAyQDIQMgAxsDHQMdAxwDGAMRAwgDAAP4Au0CCAMHAwQDBAMIAwwDCQMLAxEDFAMUAw8DCwMKAwID+wL6AvkC9gLyAusC5QLoAugC6wLsAuoC5ALgAtkCxAK1Aq8CuQLHAtYC4gLxAv4CCwMTAxoDGwMcAxkDEgMMAxADEgMOAwgDAAP9AvkC9gLyAgcDCAMFAwMDAwMCAwMDBQMLAw8DEgMQAwkDBQP+AvgC+QL4AvUC8gLsAucC6ALoAukC6wLqAucC5QLYAsACsQKyArwCxwLSAt0C6gL4AgMDDwMUAxgDFwMQAwUDAQMDAwQD+QL2AvAC7QLtAu4C6wILAw0DCgMDA/4C+wL8Av0CAwMJAwwDDgMKAwID/gL8AvsC+AL3AvYC8wLrAucC5wLnAuQC5ALjAuIC1wLCArACtAK/AsgC0QLcAucC8wIAAwgDEQMWAxUDCgP+AvIC6gLoAuQC5QLhAuAC4QLpAusCDgMQAw4DAwP9AvsC+QL4AvoCBAMIAwoDCgMIAwUDAgP+AvoC+QL8AvQC6gLjAuEC4wLiAt8C3ALfAtcCwAKvArMCwgLJAtQC3gLoAvICAAMJAxcDGAMUAwYD/ALrAtwC1gLRAtEC0QLVAt4C6wLyAg8DEAMNAwcDAwP+AvkC9wL2AvwCAwMIAwgDCgMJAwUDAQP9AvsC/QL3Au8C4QLaAt0C3gLdAtkC1ALKArwCqgKuAr8CyALYAuMC7gL7AgYDEQMXAxUDEQMEA/cC5wLYAs4CxALEAsoC0QLiAvMC+QISAxMDEQMMAwsDAgP9AvoC8wL2Av4CCAMLAw0DCwMHAwMD/wL7AvwC+gLuAuIC2ALUAtkC2QLTAskCwAKxAqYCrAK6AskC2QLlAvEC/gILAxUDFAMQAwkD/wLxAuUC1gLKAr4CvgLHAtMC5QLzAvoCEwMTAxIDEQMNAwUDAAP4AvIC9AL5AgUDCwMNAw0DCQMEAwAD/gL9AvgC7ALhAtYC0ALQAssCxAK+ArMCpgKeAqgCugLKAtgC4wLuAvoCBgMMAw4DCwMEA/gC6wLeAtMCwgK0ArUCwALUAt8C6QL0AhIDEAMOAw4DDQMHA/wC8gLsAvAC+AIFAwwDDwMOAwsDBAP/Av0C/QL0AuoC2wLQAswCyALDAr4CtAKkApsCoQKpArsCygLYAuMC6QLwAvgC/gIBAwMDAQP2AusC3ALQAr8CsgKuArgCygLXAt8C7AISAw4DCwMIAwED/wL3Au0C6QLuAv0CBQMKAw4DDQMIAwIDAAP9AvcC7QLgAtICygLGAsECvQK2AqUCnAKfAqkCtQLDAs0C1QLfAuIC5gLqAvAC8gL3AvgC8wLqAtwCzwLCArICpgKvArkCygLaAuUCEQMPAwoDBAP+AvoC8gLqAuYC7gL7AgQDCwMNAwkDBgMAA/0C+gLxAuMC2ALNAsUCwQK9ArkCpgKWApwCtQK9AsQCywLRAtIC1QLaAt0C4ALfAuQC6QLrAuoC4wLVAs0CwQKwAqICpAKvAsQC1ALhAg4DDgMKAwUD/wL2AuwC6QLmAusC+gIEAwoDDAMGAwQD/wL4AvAC5gLZAs4CwwK8AroCugKwApcCkgKpAr4CyQLNAs8C1QLUAtEC0gLSAtMC0gLWAtwC3wLgAtoC0QLHArwCrQKiAqECqwK/As4C3QINAw4DCwMFA/8C9ALsAuQC5QLtAvoCAgMGAwcDBQMEA/8C8gLmAtwC0QLDAroCsgKzArQCqwKSAo4CpgK8AswC0QLRAtQC1ALQAs0CygLHAsYCyQLMAtAC0gLSAs0CwgKzAqkCngKcAqYCuQLJAtcCDwMNAwgDAgP+AvkC7wLfAtoC5wL5AgQDBQMEAwUDAgP5AvAC5ALYAscCuQKwAqoCrwKvAqQCkAKJAqMCvALKAtIC0wLTAtECzALJAsUCxALCAsACvQLDAsgCywLKAr0CrgKiApECkQKfAqsCuALFAg0DDwMKAwQDAAP4AuwC3gLZAuUC+wIFAwgDCQMHAwAD9gLsAuIC0QLAArECpgKkAqsCqAKcAokChgKfArYCyALSAtQC1ALQAssCxwLBAr4CugK4ArYCtwK6ArwCvgKzAqYCmAKIAooClAKgAqsCuAIKAwoDBAMAA/0C9ALnAuAC3wLlAvoCBQMIAwkDAgP7AvUC6gLgAtICvwKuAqACnwKjAp8CkgKDAogCnwK0AsUCzwLZAtoC1wLPAsQCvQK2ArMCsgKwAq0CrwKvAq4CqAKdAo0CggKEAowCmwKpArQCBgP+Av0C/AL6AvMC5QLbAt0C5QL0Av8CAQMBA/0C9ALxAuwC4QLVAsICsQKfApQClQKTAocCgAKJAp0CsgLGAtQC4QLjAt8C1QLIAsACuAKvAqgCpgKlAqQCpQKkAp0CkAKEAn8CfgKJApoCqQK3Av4C9wL3AvkC9wLwAuQC1wLWAt8C6wL0AvkC+gL3Au8C6gLlAuEC1wLFArQCoQKLAogChwKBAn4CigKfArECywLbAucC5gLhAtkCzQLDArwCsQKkAp0CmAKYAp0CoQKeAo0CgwJ8AnsChQKWAqYCtQL9AvYC9wL4AvQC8QLlAtYCzwLSAtsC6QLzAvIC7QLqAuIC2wLaAtMCxAKxAqACkAKFAn4CeQJ7Ao0CoAK2As8C3gLjAuAC3ALYAtACxwK+ArECoQKYApACkAKVAp0CnQKRAoICdwJ3AoUClAKgArEC9wLzAvQC9wLzAvEC6gLfAs8CyQLPAtsC4wLkAuEC2wLQAs4CygLEArcCqgKeApECggJ3AnMCeQKMAqACugLOAtkC3QLeAtkC0QLJAsECuAKqAp4ClQKGAoAChwKRApgCkwKCAnMCdQKEApMCnQKrAvQC8QLyAvMC8gLxAu0C6ALcAskCxgLLAs0C0ALPAscCwQK7ArMCrwKsAp4ClAKHAnsCdAJzAn0CjQKjAr0C0wLdAt8C3ALUAswCwgK3ArECpAKZAo8ChAJ2AncCgQKLAooCfwJvAm0CgwKTAp4CpQL2AvQC8gLzAvQC9gL1AuwC5wLbAsYCwAK8ArsCuQK1Aq8CqAKhAp0CnAKMAoQCfAJxAmwCcQKCApYCpgLAAtMC3gLeAt0C1QLMAsECswKrAp0CkAKKAnwCbwJuAncCgwKEAnkCaAJrAoICkwKcAqMC9QLzAvMC8gL0AvcC+ALyAuwC5ALTAsUCuAK0Aq8CrQKmAp8CmQKUApMChwJ8AnMCbAJnAm8ChAKaAq0CxQLPAtgC3QLeAtcCzgLFArgCrgKbAo4ChwJ3AmoCZwJrAncCewJwAmMCawJ8AowClQKcAvcC8gLxAvEC9AL1AvcC9ALtAukC4ALQAsICvAKzArMCqwKmAqgCqAKmApUCiAJ3Am0CZQJqAnsCjwKmAr4CygLSAtgC2QLVAs0CxALAArcCpgKYApECgQJ1AmsCZQJsAm4CZQJeAmQCcgKCAowCkQL2AvIC7wLwAvEC8wL0AvMC8ALpAuMC2gLQAsoCxwLDAr0CuAK5ArMCqwKhApQCgQJuAmcCZAJxAogCogKzAsACxwLPAs8CzgLIAsMCwAK4Aq4CpgKgApQChQJyAmACXAJeAlsCXAJmAnECfQKIAo8C8gLwAu8C7wLwAvIC9QL1AvQC7ALnAuMC3ALXAtYCzwLIAsICvQK0AqwCpgKdAo4CegJtAmMCawJ/ApgCrAK4Ar8CxQLAArwCuAK4AroCtAKyAqwCpQKbAowCeAJjAlcCVAJYAl8CbQJ6AoUCjQKVAvIC7wLuAvAC8QLyAvYC+QL4AvcC8gLvAuoC6ALeAtUCzQLFArwCtQKtAqUCngKVAoUCcwJiAmQCcgKJApwCrQK1ArQCrQKtAqoCpwKrAqsCrAKoAqMCmQKMAn0CaQJaAlECVgJhAnUChQKRApoCoQLuAu4C7gLuAu8C8gL4AvwC/AL/Av4C/AL3AvQC5wLcAtICxgK7ArMCqgKkApwClAKJAngCZwJeAmcCewKKApoCogKfApwCngKeApsCnAKeAp8CngKeApYCiwJ+Am0CWgJPAlQCZwJ4AowCnAKjAqcC7ALtAu8C7wLwAvQC+QL+AgMDCAMHAwIDAQP6Au4C4ALSAsYCvgKwAqYCoAKZApECiQJ+Am0CWQJaAm0CegKIAo4CjwKRApQClQKTAo0CiQKKApQClgKNAoUCfgJxAlkCTgJVAmsCewKOAp8CqgKsAuwC7QLvAvEC8gLzAvgC/wIHAwoDCAMFAwQD+QLvAuEC0wLIAsECswKkAp0ClwKOAoYCfwJwAlwCWAJeAmoCeAKBAoMCgAKJAooCgQJ7AnUCfwKHAosChQKAAnsCcAJXAkwCUwJpAnkCigKUAp4CpwLsAu0C7wLxAvIC8wL6AgEDBQMHAwcDBgMCA/UC6gLeAtECyAK/ArMCowKZApMCjQKIAoQCegJvAmMCVwJbAmgCdQJ3AnQCeQJ4AnMCbQJlAnICfAJ/AnwCeAJyAmYCUgJHAk4CXQJuAnwChwKOApsC7ALsAu4C8QLyAvMC+QIAAwIDBAMHAwUD/ALvAuIC1wLKAsACuAKrAqECmgKWApQCkwKUAokCfQJuAlICTwJbAmcCbgJmAmMCZAJjAl0CWAJhAm0CcAJwAm4CZAJaAk4CRAJIAlMCYAJuAncCgwKRAg==';
function decode(b64: string): Int16Array {
  const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Int16Array(bytes.buffer);
}
const CITY_DEM = decode(CITY_DEM_B64);

/** Valley floors in metres ASL − 600, and the gradient of the slopes rising out
 * of them. Two thousand years of debris have filled these valleys — the street
 * beside the western wall lies some 15 m under the modern plaza — so the
 * measured surface is cut back down to the ancient floors here. */
const KIDRON: number[][] = [[395, -700, 112], [338, -300, 96], [300, -40, 88], [235, 300, 72], [150, 560, 50], [95, 830, 40], [55, 950, 29], [10, 1060, 16], [45, 1200, 11], [100, 1330, 5], [190, 1450, 0]];
const TYROPOEON: number[][] = [[-320, -560, 150], [-235, -300, 140], [-165, -60, 124], [-124, 180, 112], [-95, 400, 94], [-62, 650, 66], [-30, 860, 40], [-10, 960, 28], [5, 1050, 17]];
const HINNOM: number[][] = [[-790, -80, 176], [-858, 300, 150], [-880, 620, 126], [-836, 880, 100], [-700, 1000, 100], [-600, 1045, 90], [-500, 1050, 83], [-400, 1052, 69], [-300, 1055, 58], [-210, 1055, 46], [-120, 1058, 28], [-40, 1060, 17], [20, 1080, 14]];

function valleyFloor(x: number, z: number, axis: number[][], slope: number): number {
  let best = Infinity;
  for (let i = 1; i < axis.length; i++) {
    const [ax, az, ay] = axis[i - 1], [bx, bz, by] = axis[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    best = Math.min(best, ay + (by - ay) * t + slope * d);
  }
  return best;
}

/** Ground height in metres ASL − 600. */
export function cityGround(x: number, z: number): number {
  const fx = Math.min(CITY_DEM_NX - 1.001, Math.max(0, (x - JERUSALEM_BOUNDS.west) / CITY_DEM_STEP));
  const fz = Math.min(CITY_DEM_NY - 1.001, Math.max(0, (z - JERUSALEM_BOUNDS.north) / CITY_DEM_STEP));
  const ix = Math.floor(fx), iz = Math.floor(fz);
  // Smoothstep rather than a straight bilinear blend: at a 50 m grid the creases
  // of linear interpolation catch the light and read as terraces.
  const tx = (fx - ix) * (fx - ix) * (3 - 2 * (fx - ix));
  const tz = (fz - iz) * (fz - iz) * (3 - 2 * (fz - iz));
  const i = iz * CITY_DEM_NX + ix;
  const top = CITY_DEM[i] * (1 - tx) + CITY_DEM[i + 1] * tx;
  const bottom = CITY_DEM[i + CITY_DEM_NX] * (1 - tx) + CITY_DEM[i + CITY_DEM_NX + 1] * tx;
  let h = top * (1 - tz) + bottom * tz - 600;
  // Herod's builders cut the rock down on the north and west and filled behind
  // the walls on the south and east to level the esplanade; without that, the
  // hill still stands through the courts.
  if (insidePolygon(x, z, PLATFORM.corners)) h = Math.min(h, PLATFORM.top - 2);
  h = Math.min(h, valleyFloor(x, z, KIDRON, 0.30));
  h = Math.min(h, valleyFloor(x, z, TYROPOEON, 0.26));
  h = Math.min(h, valleyFloor(x, z, HINNOM, 0.34));
  // Smooth modern DEM cannot resolve the excavated street beside the wall.
  // An explicitly approximate 722–724 m ASL terrace keeps its 8 m corridor
  // consistent under both arches. Blend back into the DEM outside that strip.
  const c = Math.cos(PLATFORM.angle), s = Math.sin(PLATFORM.angle);
  const lx = (x - PLATFORM.centre[0]) * c - (z - PLATFORM.centre[1]) * s;
  const lz = (x - PLATFORM.centre[0]) * s + (z - PLATFORM.centre[1]) * c;
  const fromWall = templeWestX(lz) - lx;
  if (fromWall > 0 && fromWall < 28 && lz > -65 && lz < 310) {
    const across = Math.min(1, fromWall / 1.5, (28 - fromWall) / 14);
    const along = Math.min(1, (lz + 65) / 35, (310 - lz) / 40);
    const blend = Math.max(0, across * along);
    h += (124 - (lz - 76.3) * 2 / 151.7 - h) * blend;
  }
  // Reconstructed bedrock/filled terraces beneath the southern approaches.
  // These local levels are illustrative: the coarse modern DEM cannot give
  // the ancient gate thresholds or the cross-slope of individual stairs.
  if (lz > 240 && lz < 276) {
    for (const [gateX, halfWidth, foot] of [[-67, 32, 126.7], [38, 14, 116]]) {
      const across = Math.max(0, Math.min(1, (halfWidth + 6 - Math.abs(lx - gateX)) / 6));
      const along = Math.min(1, (276 - lz) / 12);
      const terrace = foot + 6.6 * Math.max(0, Math.min(1, (263.25 - lz) / 20.25));
      h += (terrace - h) * across * along;
    }
  }
  if (z >= PILGRIM_ROAD[6][1] && z <= 816 && x > -130 && x < -15) {
    const i = PILGRIM_ROAD.findIndex((p) => p[1] <= z);
    if (i > 0) {
      const [ax, az] = PILGRIM_ROAD[i - 1], [bx, bz] = PILGRIM_ROAD[i];
      const dx = Math.abs(x - ax - (bx - ax) * (z - az) / (bz - az));
      h += (streetLevel(z) - 0.6 - h) * Math.min(1, Math.max(0, (22 - dx) / 15));
    }
  }
  // Leave space for water below the coping of the two stepped basins.
  if (z > 810 && z < 881) {
    const edge = Math.max(Math.abs(x + 26) - 32, Math.abs(z - 843) - 25);
    h -= Math.max(0, h - 41) * Math.min(1, Math.max(0, (7 - edge) / 7));
  }
  if (z < -329 && z > -453) {
    const edge = Math.max(Math.abs(x - 73) - 30, Math.abs(z + 390) - 51);
    h -= Math.max(0, h - 141) * Math.min(1, Math.max(0, (9 - edge) / 9));
  }
  return h;
}

/** Distance from a point to a polyline, for keeping houses off the streets. */
export function distanceToPath(x: number, z: number, path: Point[]): number {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

export function insidePolygon(x: number, z: number, points: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, az] = points[i], [bx, bz] = points[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

/** World metres for a point in the Temple Mount's own turned frame. */
export function platformToWorld(lx: number, lz: number): readonly [number, number] {
  const c = Math.cos(PLATFORM.angle), s = Math.sin(PLATFORM.angle);
  return [PLATFORM.centre[0] + lx * c + lz * s, PLATFORM.centre[1] - lx * s + lz * c];
}
