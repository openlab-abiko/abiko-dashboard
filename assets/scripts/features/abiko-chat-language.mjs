const englishWords = /\b(?:how|when|where|what|which|who|can|could|does|need|would|please|is|are|about|for)\b/iu;
const chineseWords = /我孙子|我孫子市的|哪[里裡兒些]|怎[么麼样樣]|什[么麼]|是[谁誰]|[吗嗎]|请问|請問|多少|是否|如何|帮我|幫我|申报|申報|缴|孩子|儿童|兒童|垃圾[收處处]|水质|医疗费|醫療費|办理|辦理|议[会员案]/u;
const japaneseWords = /確定申告|年末調整|住民票|転入届|転出届|傍聴|就学援助|児童手当|市民税|子育て/u;

export function detectQuestionLanguage(question, fallback = 'ja') {
  const text = question.normalize('NFKC');
  if (/\p{Script=Devanagari}/u.test(text)) return 'ne';

  const latinCount = (text.match(/\p{Script=Latin}/gu) ?? []).length;
  const eastAsianCount = (text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) ?? []).length;
  if (latinCount > eastAsianCount && (eastAsianCount === 0 || englishWords.test(text))) return 'en';
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return 'ja';
  if (chineseWords.test(text)) return 'zh-CN';
  if (japaneseWords.test(text)) return 'ja';
  if (eastAsianCount) return fallback === 'zh-CN' ? fallback : 'ja';
  return fallback;
}

function plainNumaSentence(sentence, punctuation) {
  if (!sentence.trim()) return sentence + punctuation;
  let base = sentence.trimEnd().replace(/ヌマ(?:よ|ね|か)?$/u, '');
  if (/[？?]/u.test(punctuation)) base = base.replace(/(?:です|ます)か$/u, ending => ending.slice(0, -1));

  const endings = [
    [/(て|で)ください$/u, '$1'],
    [/ではありません(?:でした)?$/u, ending => ending.endsWith('でした') ? 'ではなかった' : 'ではない'],
    [/できません(?:でした)?$/u, ending => ending.endsWith('でした') ? 'できなかった' : 'できない'],
    [/ありません(?:でした)?$/u, ending => ending.endsWith('でした') ? 'なかった' : 'ない'],
    [/(て|で)いません(?:でした)?$/u, (ending, stem) => stem + (ending.endsWith('でした') ? 'いなかった' : 'いない')],
    [/(て|で)います$/u, '$1いる'],
    [/(て|で)いました$/u, '$1いた'],
    [/です$/u, 'だ'],
    [/でした$/u, 'だった'],
    [/(貸|出|話|渡|戻|直|示)します$/u, '$1す'],
    [/します$/u, 'する'],
    [/(あ|な|取|受け取|使い切|始ま|終わ|決ま|かか)ります$/u, '$1る'],
    [/([待持])ちます$/u, '$1つ'],
    [/([行聞])きます$/u, '$1く'],
    [/(見|借り|起き|でき)ます$/u, '$1る'],
    [/([えけげせぜてでねへべめれ])ます$/u, '$1る'],
  ];
  const ending = endings.find(([pattern]) => pattern.test(base));
  if (ending) base = base.replace(...ending);
  return `${base}ヌマ${punctuation}`;
}

// Leave the wording inside quoted titles, quotations and parenthetical notes intact.
export function withNumaEnding(text) {
  const trimmed = text.trimEnd();
  let result = '';
  let start = 0;
  const boundaries = /「[^」]*」|『[^』]*』|（[^）]*）|\([^)]*\)|([。！？!?]+)/gu;
  for (const match of trimmed.matchAll(boundaries)) {
    if (!match[1]) continue;
    result += plainNumaSentence(trimmed.slice(start, match.index), match[1]);
    start = match.index + match[0].length;
  }
  return start < trimmed.length ? result + plainNumaSentence(trimmed.slice(start), '。') : result;
}
