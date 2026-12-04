import { isTrustedSource } from './abiko-chat-search.mjs?v=20261205-1';

const numapyon = /[ぬヌ][まマ][ぴピ][ょョ][んン](?: *ai)?|\bnumapyon(?: ai)?\b|नुमाप्योन(?: ai)?/iu;
const identity = /^(?:(?:って|は|とは)?(?:何者|何|なに|誰|だれ)(?:なの|ですか)?|とは|の(?:自己紹介|プロフィール|設定|由来)(?:を?教えて(?:ください)?)?|と平?将門の関係(?:は)?|(?:what|who)(?: is|'s)|是谁|是什么|是誰|是什麼|(?:भनेको )?के हो|को हो|को परिचय)?$/u;
const asksWhoYouAre = /^(?:(?:おまえ|お前|きみ|君|あなた|あんた)(?:は|って)?[、, ]*(?:誰|だれ|何者|どなた)(?:だ|なの|ですか)?|自己紹介(?:して(?:ください)?)?|(?:who|what) are you|你是[谁誰]|你是什[么麼]|तिमी को हौ|तपाईं को हुनुहुन्छ)$/u;
const addressesYou = /^(?:おまえ|お前|あなた|あんた|きみ|君)は$/u;
const childCount = /^(?:(?:千葉県)?我孫子市?の?|市内の)?(?:子ども|こども|子供)(?:たち)?(?:の人口(?:は|って|を教えて)?|は(?:何人|何人いる|どのくらい|どれくらい|何人住んでる)|(?:が)?何人いる)(?:の|ですか)?$/u;
const ageBand = /^(?:(?:我孫子市?|市内)の)?(?:(年少人口|0[〜～~-]14歳|15歳未満|14歳以下)|(0[〜～~-]17歳|18歳未満|17歳以下))(?:の)?(?:人口|人数)?(?:は|を教えて|は何人(?:ですか)?)?$/u;
const populationQuestions = [
  /^(?:(?:千葉県)?我孫子市?の?|市の)?(?:(?:いま|今|現在|最新)の?)?(?:総)?人口(?:は|って|を)?(?:(?:何人|ど(?:れ|の)くらい)(?:ですか)?|教えて(?:ください)?|知りたい)?$/u,
  /^(?:what(?:'s| is) (?:the )?)?(?:abiko(?: city)?(?:'s)? )?(?:(?:current|latest) )?population(?: (?:of|in) abiko(?: city)?)?(?: now)?$/u,
  /^how many people live (?:here|in abiko(?: city)?)$/u,
  /^(?:我[孙孫]子市?(?:的)?)?(?:现在|現在|最新)?(?:的)?人口(?:有)?(?:多少(?:人)?|是多少(?:人)?|是幾人)?$/u,
  /^(?:(?:अबिको|आबिको|अबीको)(?: नगर)?(?:को|मा) )?(?:हालको )?जनस(?:ङ्|ं)ख्या(?: कति(?: छ| हो)?)?$/u,
];
const certificateQuestion = /^(?:(?:我孫子市?|市)(?:で|の))?住民票(?:の写し)?(?:は|って)?(?:どこ(?:で|に)?|どちらで)(?:取(?:れる|れますか|る)|もらえ(?:る|ますか)|請求できますか)?$/u;
const householdQuestion = /^(?:(?:我孫子市?の?|市内の|今の))?(?:世帯数(?:は|を教えて)?|何世帯(?:ある|いる|ですか)?)$|^(?:how many households(?: are there)?(?: in abiko)?|我[孙孫]子市有多少户|अबिकोमा कति घरधुरी छन्)$/iu;
const libraryLoanQuestion = /^(?:(?:我孫子(?:市)?(?:民)?の?)?図書館(?:では|の)?(?:本|図書)?(?:は|を)?何冊(?:まで)?借り(?:られる|られますか)|how many books can i borrow(?: at the library)?|图书馆可以借几本书|पुस्तकालयबाट कति किताब लिन सकिन्छ)$/iu;
const childPopulationQuestion = /^(?:how many children (?:live|are there)(?: in abiko)?|(?:what is the )?child population(?: of abiko)?|我[孙孫]子市(?:有)?多少(?:儿童|孩子)|अबिकोमा कति बालबालिका छन्)$/iu;

const profiles = {
  ja: 'ぼくは、手賀沼のヨシのかげにすむなまず、ぬまぴょんだヌマ。ある晩、岸辺で釣り人が語る平将門の物語を聞いて、我孫子の昔と今を調べるのが好きになったヌマ。かぶとに見える頭のひれが目印で、今は市の資料を集めて、みんなの「どうなってる？」に答えているヌマ。',
  en: 'I’m Numapyon, a catfish who lives among the reeds of Lake Teganuma. One evening I heard an angler tell the story of Taira no Masakado, and I grew curious about Abiko’s past and present. Look for my helmet-shaped fin. These days I look through public records to help you find out what’s happening in Abiko.',
  'zh-CN': '我是 Numapyon，一条住在手贺沼芦苇丛里的鲶鱼。一天晚上，我听岸边钓鱼的人讲起平将门的故事，从此对我孙子市的过去和现在产生了兴趣。像头盔一样的鱼鳍是我的标志。现在我查找市政府的公开资料，帮大家了解我孙子市。',
  ne: 'म नुमाप्योन हुँ, तेगानुमा तालको नर्कटबीच बस्ने क्याटफिस। एक साँझ किनारमा माछा मार्ने एक जनाबाट ताइरा नो मासाकादोको कथा सुनेपछि मलाई अबिकोको विगत र वर्तमान जान्न मन लाग्यो। टाउकोमा टोपजस्तो देखिने पखेटा मेरो चिनारी हो। अहिले म नगरका सार्वजनिक कागजात हेरेर तपाईंका प्रश्नको उत्तर खोज्छु।',
};
const simpleProfile = 'ぼくは手賀沼にすむなまず、ぬまぴょんだヌマ。平将門のお話を聞いて、我孫子の昔のことや今のことを調べるようになったヌマ。みんなが知りたいことを、市の資料から探すヌマ。';
const profileReadings = [{ word: '平将門', reading: 'たいらのまさかど' }];
const populationReadings = [{ word: '人口', reading: 'じんこう' }, { word: '住民基本台帳', reading: 'じゅうみんきほんだいちょう' }];

const masakadoName = /[将將][門门]|まさかど|マサカド|\bmasakado\b|मासाकादो/iu;
const abikoHistory = /我[孫孙]子|日秀|手[賀贺]沼|\b(?:abiko|hibiri)\b|अबिको/u;
const otherCity = /(?:千代田|大手町|東京|大阪|横浜|京都|名古屋|大阪市|柏市岩井)|\b(?:tokyo|chiyoda|o?temachi|osaka|kyoto)\b/u;
const historicalViews = [
  ['nedo', /根[戸户]城|nedo castle|नेदो (?:किल्ला|दुर्ग)/iu],
  ['excavation', /日秀西|相馬郡衙|正倉|発掘|遗址|考古|excavat|hibiri[ -]?nishi|उत्खनन/u],
  ['castle', /居[城館]|王城|築城|亭南|この城|その城|お城|城(?:は|って|が|の場所|があった|跡|を築)|都(?:を築|を作|があっ|はどこ)|\b(?:castle|fortress|royal seat|capital)\b|都城|宫城|城址|[那这這]座城|किल्ला|राजधानी/u],
  ['soma', /相[馬马]|\bs[oō]ma\b|सोमा/u],
  ['customs', /きゅうり|キュウリ|胡瓜|九曜|桔梗|成田山|cucumber|bellflower|黄瓜|काँक्रो/u],
  ['sites', /日秀(?:の(?:伝承|ゆかり)|(?:は|って)どこ)|神社|観音寺|井戸|史跡|ゆかりの地|首曲がり地蔵|柴崎|行き方|見に行|見学|\b(?:shrine|temple|well|kannonji|visit|sites?)\b|观音寺|古迹|मन्दिर|इनार/u],
];
const historicalReference = /^(?:その|あの|さっきの|じゃあ|では|それ|日秀(?:は|って)どこ|[那这這]座城|相[馬马](?:は|って|のこと|是不是)|(?:居[城館]|王城|根戸城|お城|城|井戸|神社|史跡|きゅうり|キュウリ|桔梗|見学|行き方)(?:は|って|の|を|に|が|$)|(?:where|is|what).{0,30}\b(?:s[oō]ma|that castle|the shrine|the well)\b|त्यो|त्यस)/iu;

function masakadoView(text, previousTopic) {
  const local = abikoHistory.test(text);
  const named = masakadoName.test(text);
  if (!local && otherCity.test(text)) return;
  const mode = historicalViews.find(([, pattern]) => pattern.test(text))?.[0];
  if (named) return mode ?? 'overview';
  if (/日秀西遺跡|相馬郡衙正倉跡|日秀観音|首曲がり地蔵|下総国相馬郡/u.test(text)) return mode;
  const continues = previousTopic === 'masakado' || previousTopic === 'numapyon';
  if (continues && text.length <= 95) {
    if (mode && historicalReference.test(text)) return mode;
    if (/^(?:さっきの|その|あの)?(?:武将|人)(?:って)?(?:誰|だれ)(?:なの|ですか)?$|^(?:さっきの(?:話|武将)|なんで我孫子と関係(?:あるの)?|我孫子と関係あるの|who was (?:that|he))$/u.test(text)) return 'overview';
  }
}

export function directAnswerTopic(question, previousTopic) {
  const text = question.normalize('NFKC').toLowerCase().trim().replace(/^[「『]+|[？?！!。．.」』]+$/gu, '').replace(/\s+/gu, ' ').trim();
  const name = text.match(numapyon);
  if (addressesYou.test(text) || asksWhoYouAre.test(text) || (name && identity.test(text.replace(numapyon, '').trim()))) return 'numapyon';
  const query = name?.index === 0 ? text.slice(name[0].length).replace(/^[\s、,:]+/u, '') : text;
  const history = masakadoView(query, previousTopic);
  if (history) return `masakado-${history}`;
  if (childCount.test(query) || childPopulationQuestion.test(query)) return 'child-population';
  const band = query.match(ageBand);
  if (band) return band[1] ? 'under-15-population' : 'under-18-population';
  if (householdQuestion.test(query)) return 'households';
  if (libraryLoanQuestion.test(query)) return 'library-loans';
  if (populationQuestions.some(pattern => pattern.test(query)) || /^(?:我孫子市(?:には|に))?何人(?:が)?住んで(?:る|いる)(?:の|んですか)?$/u.test(query)) return 'population';
  if (certificateQuestion.test(query)) return 'certificates';
}

function answer(topic, text, sources = [], readings) {
  return {
    status: 'answer', topic, direct: true,
    paragraphs: [{ text, sourceIds: sources.map(source => source.id), readings }],
    sources,
  };
}

const historyReadings = [
  ...profileReadings,
  { word: '將門神社', reading: 'まさかどじんじゃ' },
  { word: '將門の井戸', reading: 'まさかどのいど' },
  { word: '平安', reading: 'へいあん' },
  { word: '日秀', reading: 'ひびり' },
  { word: '観音寺', reading: 'かんのんじ' },
  { word: '下総国', reading: 'しもうさのくに' },
  { word: '相馬郡', reading: 'そうまぐん' },
  { word: '将門記', reading: 'しょうもんき' },
  { word: '亭南', reading: 'ていなん' },
  { word: '保元物語', reading: 'ほうげんものがたり' },
  { word: '正倉', reading: 'しょうそう' },
];

function masakadoAnswer(view, language, catalog, simpleJapanese) {
  const topic = catalog?.topics.find(entry => entry.id === 'masakado');
  const entries = topic?.verifiedAnswers?.[view];
  if (!entries?.length) return;
  const sources = new Map(topic.sources.filter(isTrustedSource).map(({ id, title, url, publisher, checkedOn }) =>
    [id, { id, title, url, publisher, checkedOn }]));
  const paragraphs = entries.map(entry => ({
    text: language === 'ja' && simpleJapanese ? entry.jaSimple : entry[language],
    sourceIds: entry.sourceIds,
    readings: language === 'ja' ? historyReadings : undefined,
  }));
  const cited = [...new Set(paragraphs.flatMap(paragraph => paragraph.sourceIds))];
  if (!cited.length || cited.some(id => !sources.has(id)) || paragraphs.some(paragraph => !paragraph.text)) return;
  return { status: 'answer', topic: 'masakado', direct: true, paragraphs, sources: cited.map(id => sources.get(id)) };
}

export function directAnswer(topic, language, catalog, simpleJapanese = false) {
  if (!topic) return;
  if (topic === 'numapyon') {
    return answer(topic, simpleJapanese && language === 'ja' ? simpleProfile : profiles[language], [], language === 'ja' ? profileReadings : undefined);
  }
  if (topic.startsWith('masakado-')) return masakadoAnswer(topic.slice('masakado-'.length), language, catalog, simpleJapanese);
  if (['child-population', 'under-15-population', 'under-18-population'].includes(topic)) {
    const source = catalog?.topics.find(entry => entry.id === 'population')?.sources.find(entry => entry.ageCounts);
    if (!isTrustedSource(source)) return;
    const { edition, asOf, under15, under18 } = source.ageCounts;
    const dates = [edition, asOf].map(value => new Date(value + 'T00:00:00Z'));
    if (dates.some(day => Number.isNaN(day.getTime())) ||
        !Number.isSafeInteger(under15) || !Number.isSafeInteger(under18) || under15 <= 0 || under18 < under15) return;
    const [published, counted] = dates.map(day =>
      new Intl.DateTimeFormat(language, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(day));
    const { id, title, url, publisher, checkedOn } = source;
    if (language !== 'ja') {
      const format = new Intl.NumberFormat(language);
      const first = format.format(under18);
      const second = format.format(under15);
      const localized = {
        en: `Abiko’s resident register counted ${first} residents under 18 and ${second} residents aged 0–14 on ${counted}. The figures are from the ${published} edition.`,
        'zh-CN': `我孙子市的住民基本台账显示，截至${counted}，未满18岁有${first}人，0至14岁有${second}人。数据为${published}期。`,
        ne: `${counted} को अबिको नगरको निवासी दर्तामा १८ वर्षमुनिका ${first} जना र ० देखि १४ वर्षसम्मका ${second} जना थिए। यी तथ्याङ्क ${published} को संस्करणका हुन्।`,
      };
      return answer('population', localized[language], [{ id, title, url, publisher, checkedOn }]);
    }
    const younger = `0〜14歳は${under15.toLocaleString('ja')}人だヌマ。`;
    const children = `18歳未満（0〜17歳）は${under18.toLocaleString('ja')}人だヌマ。`;
    const text = `我孫子市の${published}分（${counted}集計）では、${topic === 'under-15-population' ? younger : children}`;
    const comparison = topic === 'child-population' ? `統計でいう年少人口の${younger}` : '';
    return answer('population', text + comparison, [{ id, title, url, publisher, checkedOn }], [
      ...populationReadings, { word: '年少人口', reading: 'ねんしょうじんこう' }, { word: '集計', reading: 'しゅうけい' },
    ]);
  }

  const sources = catalog?.topics.find(entry => entry.id === (topic === 'households' ? 'population' : topic === 'library-loans' ? 'library' : topic))?.sources ?? [];
  if (topic === 'population' || topic === 'households') {
    const source = sources.find(entry => entry.residentRegister);
    if (!isTrustedSource(source)) return;
    const { asOf, population, households } = source.residentRegister;
    const value = topic === 'population' ? population : households;
    const day = new Date(asOf + 'T00:00:00Z');
    if (!Number.isSafeInteger(value) || value <= 0 || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== asOf) return;
    const date = new Intl.DateTimeFormat(language, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(day);
    const count = new Intl.NumberFormat(language).format(value);
    const phrasing = {
      ja: simpleJapanese
        ? `我孫子市の人口は、${date}の住民基本台帳（市に住む人の記録）で${count}人だヌマ。`
        : `我孫子市の人口は、${date}現在の住民基本台帳で${count}人だヌマ。`,
      en: `Abiko City had ${count} registered residents as of ${date}, according to its Basic Resident Register.`,
      'zh-CN': `截至${date}，我孙子市的住民基本台账登记人口为${count}人。`,
      ne: `${date} मा अबिको नगरको आधारभूत निवासी दर्तामा ${count} जना बासिन्दा दर्ता थिए।`,
    };
    const householdPhrasing = {
      ja: `我孫子市は、${date}現在の住民基本台帳で${count}世帯だヌマ。`,
      en: `Abiko City had ${count} registered households as of ${date}.`,
      'zh-CN': `截至${date}，我孙子市的住民基本台账登记户数为${count}户。`,
      ne: `${date} को निवासी दर्ताअनुसार अबिको नगरमा ${count} घरधुरी थिए।`,
    };
    const { id, title, url, publisher, checkedOn } = source;
    return answer('population', (topic === 'population' ? phrasing : householdPhrasing)[language], [{ id, title, url, publisher, checkedOn }], language === 'ja' ? populationReadings : undefined);
  }

  if (topic === 'library-loans') {
    const source = sources.find(entry => entry.id === 'library-guide');
    if (!isTrustedSource(source) || !source.note.includes('10冊まで') || !source.note.includes('2週間まで')) return;
    const localized = {
      ja: '我孫子市民図書館では、利用カードや利用者バーコード1つにつき、図書・雑誌を合わせて10冊まで、2週間まで借りられるヌマ。',
      en: 'At Abiko City Library, you can borrow up to 10 books and magazines in total for up to two weeks per library card or patron barcode.',
      'zh-CN': '我孙子市民图书馆每张借书证或每个读者条形码，图书和杂志合计最多可借10册，借期最长为两周。',
      ne: 'अबिको नगर पुस्तकालयमा एउटा पुस्तकालय कार्ड वा पाठक बारकोडबाट जम्मा १० वटासम्म पुस्तक र पत्रिका दुई हप्तासम्म लैजान सकिन्छ।',
    };
    const { id, title, url, publisher, checkedOn } = source;
    return answer('library', localized[language], [{ id, title, url, publisher, checkedOn }]);
  }

  if (topic === 'certificates' && language === 'ja') {
    const references = sources.filter(source => ['certificate-issue', 'certificate-convenience'].includes(source.id) && isTrustedSource(source));
    if (references.length !== 2) return;
    const text = simpleJapanese
      ? '我孫子市の住民票の写しは、市役所の市民課や行政サービスセンターで取れるヌマ。マイナンバーカードがあり、コンビニで取れる条件に合う人は、コンビニでも取れるヌマ。'
      : '我孫子市の住民票の写しは、市役所の市民課や行政サービスセンターの窓口で取れるヌマ。利用条件を満たせば、マイナンバーカードでコンビニ交付も使えるヌマ。';
    return answer(topic, text, references.map(({ id, title, url, publisher, checkedOn }) => ({ id, title, url, publisher, checkedOn })));
  }
}
