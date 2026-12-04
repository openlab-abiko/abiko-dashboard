const cityOrigin = 'https://www.city.abiko.chiba.jp';
const paths = /^\/(?:kurashi|anshin|kosodate|kenko|event|shisei)\/[a-z0-9_./-]+\.html$/iu;
const ignored = new Set([
  '我孫子', '我孫子市', '手続き', '案内', '情報', '教え', 'ください', '方法', '一覧', '対象', '関連', '関係', '関係性',
  'について', 'もの', 'どこ', '何か', 'いつ', 'べき', '最新', 'できる', 'なっ', 'なに', '知り', 'ある', 'です',
  'ます', 'てる', 'たい', 'ながら', 'ところ', '知る', 'いい', 'したら', 'どう', 'した', 'いる', '助かる', '出る',
  '使い', '手放す', '世帯', '小さい', '古い', '近所', 'タダ', '使いたい', 'what', 'when', 'where', 'how', 'can', 'abiko', 'city',
  'this', 'that', 'about', 'the', 'and', 'for', 'there', 'here', 'would', 'like',
]);
const clean = value => value.normalize('NFKC').toLowerCase().replace(/子供|こども/gu, '子ども').replace(/ゴミ/gu, 'ごみ');
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
const titles = new WeakMap();
const significant = /[\p{Script=Han}\p{Script=Katakana}\p{Script=Latin}\p{Script=Devanagari}]|^(?:ごみ|ふるさと|あびバス)$/u;

function termsFor(value) {
  const normalized = clean(value);
  const terms = segmenter ? [...segmenter.segment(normalized)].filter(part => part.isWordLike).map(part => part.segment)
    : normalized.match(/[\p{Script=Han}\p{Script=Katakana}]{2,}|[a-z]{3,}/gu) ?? [];
  const meaningful = terms.filter(term => term.length >= 2 && !ignored.has(term) && significant.test(term));
  // Compound names such as 障害者福祉 and 耐震改修 often appear as adjacent words.
  const joined = meaningful.slice(0, -1).map((term, index) => term + meaningful[index + 1])
    .filter(term => term.length >= 4 && normalized.includes(term));
  return [...new Set([...joined, ...meaningful])].slice(0, 16);
}

function validPath(path) {
  return typeof path === 'string' && paths.test(path) && !path.split('/').some(part => part === '.' || part === '..');
}

function sourceId(path) {
  let hash = 2166136261;
  for (const character of path) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return `city-index-${(hash >>> 0).toString(36)}`;
}

export function findIndexedSources(index, query, limit = 3) {
  const terms = termsFor(query);
  if (!index?.pages?.length || !terms.length) return [];
  const frequency = new Map(terms.map(term => [term, 0]));
  const candidates = [];
  if (!titles.has(index)) {
    titles.set(index, index.pages.filter(([path, title]) => validPath(path) && typeof title === 'string')
      .map(([path, title]) => [path, title, clean(title)]));
  }
  for (const [path, title, normalized] of titles.get(index)) {
    const matches = terms.filter(term => normalized.includes(term));
    if (!matches.length) continue;
    for (const term of matches) frequency.set(term, frequency.get(term) + 1);
    candidates.push({ path, title, matches });
  }
  const results = candidates.map(({ path, title, matches }) => {
    const specific = matches.some(term => term.length >= 4 && frequency.get(term) <= 25);
    const rare = matches.some(term => term.length >= 2 && frequency.get(term) <= 6);
    const enough = specific || rare || matches.length >= 2;
    const score = matches.reduce((sum, term) => sum + Math.min(term.length, 13) / Math.log2(2 + frequency.get(term)), 0);
    return { path, title, enough, score: score + (path.endsWith('/index.html') ? .18 : 0)
      - (/事例|利用者の声|ふるさと納税の使い道/u.test(title) ? .9 : 0) };
  }).filter(hit => hit.enough && hit.score >= .6).sort((left, right) => right.score - left.score);

  const seen = new Set();
  return results.filter(({ title }) => {
    if (seen.has(title)) return false;
    seen.add(title);
    return true;
  }).slice(0, limit).map(({ path, title }) => ({
    id: sourceId(path), publisher: 'city', url: cityOrigin + path, title,
    checkedOn: index.checkedOn, fromIndex: true,
  }));
}
