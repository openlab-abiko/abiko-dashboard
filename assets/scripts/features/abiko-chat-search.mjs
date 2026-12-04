export const languages = {
  ja: 'Japanese',
  en: 'English',
  'zh-CN': 'Chinese',
  ne: 'Nepali',
};

export const maxQuestionLength = 500;

export const publishers = {
  city: { hosts: ['www.city.abiko.chiba.jp', 'www.library.city.abiko.chiba.jp'] },
  prefecture: { hosts: ['www.pref.chiba.lg.jp'] },
  national: { hosts: ['www.digital.go.jp', 'myna.go.jp', 'www.moj.go.jp', 'disaportal.gsi.go.jp', 'www.nta.go.jp'] },
  kashiwa: { hosts: ['www.city.kashiwa.lg.jp'] },
  soma: { hosts: ['www.city.soma.fukushima.jp'] },
  bando: { hosts: ['www.city.bando.lg.jp'] },
};

const abiko = /我孫子|我孙子|\babiko\b|अबिको|आबिको|अबीको|湖北台|天王台|東我孫子|新木駅|布佐駅|手[賀贺]沼|\bteganuma\b|柏税務署|\bkashiwa tax office\b/iu;
const elsewhere = /(?:柏|松戸|流山|取手|印西|船橋|千葉|成田|横浜|大阪|京都|海津|名古屋|福岡|札幌|仙台|川崎|神戸|相馬|坂東|常総)市|東京都|東京(?:の|で)|大阪(?:の|で)|(?:北京|上海|纽约|大阪|横滨|柏市|大阪市|加德满都)|\b(?:tokyo|osaka|kyoto|kashiwa|matsudo|toride|nagareyama|yokohama|kathmandu|beijing|shanghai|new york)\b|टोकियो|टोक्यो|ओसाका|काठमाडौँ|काठमाडौं|काशिवा/u;
const followUp = /^(?:それ|その|これって|では|じゃあ|いつ|どこ|いくら|必要な書類|持ち物|期限|料金|費用|工事費|建設費|内訳|値上がり|増額|進捗|市は|答弁|具体的|何と|what (?:about|else|did)|when|where|how (?:much|long)|and|then|哪些材料|需要什么|那|那么|什么时候|在哪里|多少钱|त्यस|त्यो|त्यही|कहिले|कहाँ|कति|के कागजात)/iu;
const councilFollowUp = /答弁|どう答え|何と答え|(?:市|市長|教育長|部長)は.{0,24}(?:答え|説明|対応)/u;
const normalize = value => value.normalize('NFKC').toLowerCase()
  .replace(/子供|こども/gu, '子ども').replace(/ゴミ/gu, 'ごみ').replace(/\s+/g, ' ').trim();
const latin = /^[a-z0-9 ]+$/;
const broadTerms = new Set(['人口', '世帯', '統計', '子ども', '子育て', '保育', '高齢者', '外国人', '学校', '病院', '公園', '観光', '証明書', 'statistics', 'population', 'households', 'school', 'children', 'park', 'tourism', '户数', '统计数据', 'जनसङ्ख्या', 'जनसंख्या']);
const compact = value => normalize(value).replace(/[\s\p{P}]/gu, '');
const councilTerms = /市議|議会|議員|議案|発言|採決|一般質問|定例会|請願|陳情|審議|council|assembly|议会|议员|议案|नगर\s*सभा/iu;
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

function councilMatches(council, query, queryWords, previousTopic) {
  if (!council) return {};
  const queryCompact = compact(query);
  const aboutCouncil = councilTerms.test(query);
  const member = council.members.find(item => queryCompact.includes(compact(item.name))
    || (aboutCouncil && item.aliases.some(alias => {
      const term = compact(alias);
      return latin.test(term) ? includes(query, queryWords, term) : queryCompact.includes(term);
    })));
  const continued = query.length <= 90 && (followUp.test(query) || councilFollowUp.test(query))
    ? council.members.find(item => item.id === previousTopic)
    : null;
  const speaker = member ?? continued;
  if (speaker) {
    const records = council.records.filter(record => record.member === speaker.id);
    const alias = member?.aliases.find(word => queryCompact.includes(compact(word)));
    const namedQuestion = alias && /^(?:さん|議員)?(?:の)?(?:議会発言|発言|一般質問|質問)(?:を?教えて(?:ください)?|について)?$/u
      .test(queryCompact.replace(compact(alias), ''));
    return {
      topic: speaker.id,
      sources: [...records.slice(-4).reverse(), ...council.references],
      verifiedRecord: namedQuestion ? records.at(-1) : undefined,
    };
  }

  if (!aboutCouncil) return {};
  const number = queryCompact.match(/(?:議案|請願|陳情|意見書)第?\d+号/u)?.[0];
  const keywords = query.replace(/(?:我孫子市?|市議会|議会|議員|何について|について|一般質問|議案|資料|結果|本会議|採決|定例会)/gu, ' ')
    .match(/[\p{Script=Han}\p{Script=Katakana}]{2,}|\b[a-z]{4,}\b/gu) || [];
  const scored = council.records.map(record => {
    const terms = compact(record.keywords);
    let score = number && terms.includes(number) ? 40 : 0;
    for (const keyword of keywords) {
      if (terms.includes(keyword)) score += Math.min(keyword.length, 10) + 1;
    }
    return { record, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || b.record.date.localeCompare(a.record.date));
  return scored.length ? { topic: 'council', sources: scored.slice(0, 4).map(item => item.record) } : {};
}

export function findSources(catalog, question, previousTopic, council, routedIds = []) {
  const query = normalize(question);
  if (!abiko.test(query) && elsewhere.test(query)) return { status: 'out_of_scope', sources: [] };

  const queryWords = words(query);
  const relevantCouncil = councilMatches(council, query, queryWords, previousTopic);
  if (relevantCouncil.topic?.startsWith('member-')) {
    return {
      status: 'sources', topic: relevantCouncil.topic,
      sources: relevantCouncil.sources.filter(isTrustedSource),
      verifiedRecord: isTrustedSource(relevantCouncil.verifiedRecord) ? relevantCouncil.verifiedRecord : undefined,
    };
  }

  const matches = catalog.topics.map(topic => {
    const terms = [...new Set(topic.keywords.map(normalize))].filter(term => includes(query, queryWords, term));
    const hints = topic.hints?.some(word => includes(query, queryWords, normalize(word)));
    const score = terms.length
      ? Math.max(...terms.map(term => Math.min(term.length, 16))) + Math.min(terms.length, 3)
      : Number(Boolean(hints));
    return { topic, terms, score };
  }).filter(match => match.score > 0).sort((a, b) => b.score - a.score);
  const primary = matches[0];
  const continued = query.length <= 90 && followUp.test(query)
    ? catalog.topics.find(topic => topic.id === previousTopic)
    : null;
  const routed = routedIds.map(id => catalog.topics.find(topic => topic.id === id)).filter(Boolean);
  if (!routed.length && !primary && !continued) {
    if (relevantCouncil.sources) {
      return { status: 'sources', topic: 'council', sources: relevantCouncil.sources.filter(isTrustedSource) };
    }
    return { status: 'clarify', sources: [] };
  }

  const selected = routed[0] ?? (continued && primary?.score === 1 ? continued : (primary?.topic ?? continued));
  const secondary = routed.length
    ? routed[1]
    : matches.find(match => match !== primary && match.score >= Math.max(5, primary.score * 0.7))?.topic;
  const terms = primary?.topic === selected ? primary.terms : [];
  const rank = source => {
    const title = normalize(source.title);
    const titleWords = words(title);
    return terms.reduce((score, term) => score + (includes(title, titleWords, term) ? term.length : 0), 0);
  };
  const local = selected.sources.filter(source => source.publisher === 'city').sort((a, b) => rank(b) - rank(a));
  const extras = selected.sources.filter(source => source.publisher !== 'city');
  const related = secondary?.sources.filter(source => source.publisher === 'city') ?? [];
  const secondarySources = routed.length ? [...related.slice(0, 2), ...extras.slice(0, 3)] : [...extras.slice(0, 3), ...related.slice(0, 1)];
  const sources = [...(relevantCouncil.sources ?? []), ...local.slice(0, 4), ...secondarySources];
  const weakMatch = primary && (
    primary.terms.every(term => broadTerms.has(term)) ||
    (primary.score <= 4 && matches[1]?.score >= primary.score - 1)
  );
  return {
    status: 'sources',
    topic: routed.length ? selected.id : relevantCouncil.topic ?? selected.id,
    needsRouting: Boolean(!routed.length && !relevantCouncil.sources && !continued && weakMatch),
    sources: sources.filter(isTrustedSource).slice(0, 8),
  };
}
