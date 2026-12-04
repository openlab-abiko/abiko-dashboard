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

// Keep the voice consistent even on replies assembled from checked records.
export function withNumaEnding(text) {
  const trimmed = text.trimEnd();
  const punctuation = trimmed.match(/[。！？!?]+$/u)?.[0] ?? '。';
  const sentence = trimmed.replace(/[。！？!?]+$/u, '');
  if (!sentence || /ヌマ(?:よ|ね|か)?$/u.test(sentence)) return trimmed;

  const question = sentence.endsWith('か') && /[？?]/u.test(punctuation);
  const base = (question ? sentence.slice(0, -1) : sentence)
    .replace(/してください$/u, 'して')
    .replace(/できます$/u, 'できる')
    .replace(/あります$/u, 'ある')
    .replace(/しています$/u, 'している')
    .replace(/します$/u, 'する')
    .replace(/です$/u, 'だ');
  return `${base}ヌマ${question ? 'か' : ''}${punctuation}`;
}
