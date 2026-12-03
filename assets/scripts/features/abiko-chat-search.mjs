export const languages = {
  ja: 'Japanese',
  en: 'English',
  'zh-CN': 'Simplified Chinese',
  ne: 'Nepali',
};

export const maxQuestionLength = 500;

export const publishers = {
  city: { hosts: ['www.city.abiko.chiba.jp', 'www.library.city.abiko.chiba.jp'] },
  prefecture: { hosts: ['www.pref.chiba.lg.jp'] },
  national: { hosts: ['www.digital.go.jp', 'myna.go.jp', 'www.moj.go.jp', 'disaportal.gsi.go.jp'] },
  partner: { hosts: ['www.mcic.or.jp', 'www.jreast.co.jp'] },
};

const abiko = /我孫子|我孙子|\babiko\b|अबिको|आबिको|अबीको|湖北台|天王台|東我孫子|新木駅|布佐駅/iu;
const elsewhere = /(?:柏|松戸|流山|取手|印西|船橋|千葉|成田|横浜|大阪|京都|名古屋|福岡|札幌|仙台|川崎|神戸)市|東京都|東京(?:の|で)|大阪(?:の|で)|(?:北京|上海|纽约|大阪|横滨|柏市|大阪市|加德满都)|\b(?:tokyo|osaka|kyoto|kashiwa|matsudo|toride|nagareyama|yokohama|kathmandu|beijing|shanghai|new york)\b|टोकियो|टोक्यो|ओसाका|काठमाडौँ|काठमाडौं|काशिवा/u;
const followUp = /^(?:それ|その|では|じゃあ|いつ|どこ|いくら|必要な書類|持ち物|期限|料金|what (?:about|else)|when|where|how (?:much|long)|and|then|哪些材料|需要什么|那|那么|什么时候|在哪里|多少钱|त्यस|त्यो|त्यही|कहिले|कहाँ|कति|के कागजात)/iu;
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const latin = /^[a-z0-9 ]+$/;
const words = value => ' ' + value.replace(/[^a-z\d]+/g, ' ').trim() + ' ';
const includes = (text, textWords, term) => latin.test(term)
  ? textWords.includes(' ' + term + ' ')
  : text.includes(term);

export function isTrustedSource(source) {
  try {
    const url = new URL(source.url);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password
      && publishers[source.publisher]?.hosts.includes(url.hostname) === true;
  } catch {
    return false;
  }
}

export function findSources(catalog, question, previousTopic) {
  const query = normalize(question);
  if (!abiko.test(query) && elsewhere.test(query)) return { status: 'out_of_scope', sources: [] };

  const queryWords = words(query);
  const matches = catalog.topics.map(topic => {
    const terms = topic.keywords.map(normalize).filter(term => includes(query, queryWords, term));
    const score = Math.max(0, ...terms.map(term => Math.min(term.length, 16))) + Math.min(terms.length, 3);
    return { topic, terms, score };
  }).filter(match => match.score > 0).sort((a, b) => b.score - a.score);
  const primary = matches[0];
  const continued = query.length <= 90 && followUp.test(query)
    ? catalog.topics.find(topic => topic.id === previousTopic)
    : null;
  if (!primary && !continued) {
    return { status: abiko.test(query) ? 'insufficient' : 'out_of_scope', sources: [] };
  }

  const selected = primary?.topic ?? continued;
  const secondary = matches.find(match => match !== primary && match.score >= Math.max(5, primary.score * 0.7));
  const terms = primary?.terms ?? [];
  const rank = source => {
    const title = normalize(source.title);
    const titleWords = words(title);
    return terms.reduce((score, term) => score + (includes(title, titleWords, term) ? term.length : 0), 0);
  };
  const local = selected.sources.filter(source => source.publisher === 'city').sort((a, b) => rank(b) - rank(a));
  const extras = selected.sources.filter(source => source.publisher !== 'city');
  const related = secondary?.topic.sources.find(source => source.publisher === 'city');
  const sources = [...local.slice(0, 4), ...extras.slice(0, 3), ...(related ? [related] : [])];
  return {
    status: 'sources',
    topic: selected.id,
    sources: sources.filter(isTrustedSource),
  };
}
