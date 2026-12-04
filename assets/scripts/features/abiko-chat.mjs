import { findSources, isTrustedSource } from './abiko-chat-search.mjs?v=20261204-2';

import { writeWithRuby } from './abiko-chat-ruby.mjs';

const copy = {
  ja: {
    title: '我孫子のことをAIに聞く',
    intro: '暮らしの手続きや市政について、我孫子市などの公開資料からご案内します。',
    close: 'チャットを閉じる', size: '文字サイズ', normal: '標準', large: '大', largest: '特大', conversation: 'チャットの内容', question: '質問を入力',
    placeholder: '我孫子について知りたいことは？',
    send: '送信', examples: '質問の例', reset: '新しい相談',
    suggestions: ['ごみの収集日はどこで確認できますか？', '我孫子市に引っ越すときの手続きは？', '海津議員の議会発言', 'ネパール語で生活の相談ができる場所は？'],
    privacy: '氏名・住所などの個人情報は入力しないでください。AI回答のため、質問をCloudflareに送信します。',
    sourcePrivacy: 'この環境では関連資料を検索できます。質問はAIに送信されません。',
    loading: '資料を確認しています…', reader: 'あなた',
    sources: '出典', related: '関連資料',
    sourceMode: '質問に関連する資料はこちらです。',
    clarify: '我孫子で知りたいことを、もう少し具体的に教えてください。手続きや施設の名前などがわかると、関連する公的な資料を探せます。',
    out_of_scope: '我孫子市に関することをご案内します。市内での暮らしや市政についてお尋ねください。',
    insufficient: '確認できた資料だけでは答えがわかりませんでした。関連資料や公式サイトをご確認ください。',
    unavailable: 'AI回答に一時的に接続できません。関連資料や公式サイトをご確認ください。',
    quota: '無料利用枠に達しました。次の午前9時（日本時間）にAI回答を再開します。関連資料は引き続き探せます。',
    rate: '短時間の質問が上限に達しました。少し時間をおいてからお試しください。',
    invalid: '500文字以内で質問を入力してください。',
    visit: '我孫子市公式サイト',
    checked: '確認日',
    providers: { city: '我孫子市', prefecture: '千葉県', national: '国の機関', partner: '関連機関・事業者' },
  },
  en: {
    title: 'Ask AI about Abiko',
    intro: 'Get help with local services and city government using public information from Abiko and other trusted sources.',
    close: 'Close chat', size: 'Text size', normal: 'Standard', large: 'Large', largest: 'Extra large', conversation: 'Conversation', question: 'Enter your question',
    placeholder: 'What would you like to know about Abiko?',
    send: 'Send', examples: 'Example questions', reset: 'Start a new conversation',
    suggestions: ['Where can I check the garbage collection schedule?', 'What do I need to do when moving to Abiko?', 'How can I attend a city council meeting?', 'Where can I get advice in Nepali?'],
    privacy: 'Please leave out names, addresses and other personal details. Questions are sent to Cloudflare to generate answers.',
    sourcePrivacy: 'You can search for related sources here. Questions are not sent to AI.',
    loading: 'Checking the sources…', reader: 'You',
    sources: 'Sources', related: 'Related sources',
    sourceMode: 'These sources are related to your question.',
    clarify: 'What would you like to know about Abiko? A service name, place or a little more context can help me find the right public information.',
    out_of_scope: 'This guide is for Abiko City. Please ask about local services, life in the city or city government.',
    insufficient: 'The available sources did not confirm an answer. Please check the related sources or the city website.',
    unavailable: 'AI answers are temporarily unavailable. You can still check the related sources and city website.',
    quota: 'The free limit has been reached. AI answers resume at the next 9 a.m. Japan time. You can still search for sources.',
    rate: 'Too many questions in a short time. Please wait a moment and try again.',
    invalid: 'Please enter a question of up to 500 characters.',
    visit: 'Abiko City official website',
    checked: 'Checked',
    providers: { city: 'Abiko City', prefecture: 'Chiba Prefecture', national: 'National government', partner: 'Partner organization' },
  },
  'zh-CN': {
    title: '向 AI 了解我孙子市',
    intro: '根据我孙子市等可信机构的公开资料，为您介绍生活手续和市政信息。',
    close: '关闭聊天', size: '字号', normal: '标准', large: '大', largest: '特大', conversation: '聊天内容', question: '输入您的问题',
    placeholder: '您想了解我孙子市的什么？',
    send: '发送', examples: '问题示例', reset: '开始新对话',
    suggestions: ['在哪里可以查询垃圾收集日？', '搬到我孙子市需要办理什么手续？', '怎样旁听市议会会议？', '哪里可以用尼泊尔语咨询生活问题？'],
    privacy: '请勿输入姓名、地址等个人信息。您的问题将发送至 Cloudflare，以生成 AI 回答。',
    sourcePrivacy: '此处可以查找相关资料。您的问题不会发送给 AI。',
    loading: '正在核对资料…', reader: '您',
    sources: '信息来源', related: '相关资料',
    sourceMode: '以下是与您的问题相关的资料。',
    clarify: '您想了解我孙子市的什么？请提供手续、服务或地点等线索，我可以为您查找相关的公开资料。',
    out_of_scope: '这里只提供与我孙子市有关的信息。欢迎询问当地生活、服务或市政事务。',
    insufficient: '根据现有资料无法确认答案。请查看相关资料或市政府官网。',
    unavailable: 'AI 暂时无法回答。您仍可查看相关资料或市政府官网。',
    quota: '免费额度已用完。AI 将于下一次日本时间上午 9 点恢复回答。您仍可查找相关资料。',
    rate: '短时间内提问次数过多。请稍后再试。',
    invalid: '请输入不超过 500 个字符的问题。',
    visit: '我孙子市官方网站',
    checked: '核对日期',
    providers: { city: '我孙子市', prefecture: '千叶县', national: '日本政府机构', partner: '相关机构' },
  },
  ne: {
    title: 'अबिकोबारे AI लाई सोध्नुहोस्',
    intro: 'अबिको नगरका सेवा र नगर प्रशासनबारे सार्वजनिक तथा विश्वसनीय स्रोतबाट जानकारी पाउनुहोस्।',
    close: 'च्याट बन्द गर्नुहोस्', size: 'अक्षरको आकार', normal: 'सामान्य', large: 'ठूलो', largest: 'अति ठूलो', conversation: 'कुराकानी', question: 'प्रश्न लेख्नुहोस्',
    placeholder: 'अबिकोबारे के जान्न चाहनुहुन्छ?',
    send: 'पठाउनुहोस्', examples: 'उदाहरण प्रश्नहरू', reset: 'नयाँ कुराकानी सुरु गर्नुहोस्',
    suggestions: ['फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?', 'अबिकोमा बसाइँ सर्दा के गर्नुपर्छ?', 'नगर सभाको बैठक कसरी हेर्न सकिन्छ?', 'नेपाली भाषामा परामर्श कहाँ पाइन्छ?'],
    privacy: 'नाम, ठेगाना वा अरू व्यक्तिगत जानकारी नलेख्नुहोस्। AI को उत्तर तयार गर्न प्रश्न Cloudflare मा पठाइन्छ।',
    sourcePrivacy: 'यहाँ सम्बन्धित स्रोत खोज्न सकिन्छ। प्रश्न AI मा पठाइँदैन।',
    loading: 'स्रोतहरू जाँच्दै…', reader: 'तपाईं',
    sources: 'स्रोतहरू', related: 'सम्बन्धित स्रोतहरू',
    sourceMode: 'यी स्रोतहरू तपाईंको प्रश्नसँग सम्बन्धित छन्।',
    clarify: 'अबिकोबारे के जान्न चाहनुहुन्छ? सेवा, ठाउँ वा प्रक्रियाको नाम बताउनुभयो भने सम्बन्धित आधिकारिक जानकारी खोज्न सकिन्छ।',
    out_of_scope: 'यहाँ अबिको नगरसम्बन्धी जानकारी दिइन्छ। स्थानीय जीवन, सेवा वा नगर प्रशासनबारे सोध्नुहोस्।',
    insufficient: 'उपलब्ध स्रोतबाट उत्तर पुष्टि गर्न सकिएन। सम्बन्धित स्रोत वा नगरको आधिकारिक वेबसाइट हेर्नुहोस्।',
    unavailable: 'अहिले AI को उत्तर उपलब्ध छैन। सम्बन्धित स्रोत वा नगरको आधिकारिक वेबसाइट हेर्न सक्नुहुन्छ।',
    quota: 'निःशुल्क सीमा सकिएको छ। जापानको समयअनुसार अर्को बिहान ९ बजे AI को उत्तर फेरि उपलब्ध हुनेछ। स्रोत खोज्न भने सकिन्छ।',
    rate: 'छोटो समयमा धेरै प्रश्न सोधिएका छन्। केही बेर पर्खेर फेरि प्रयास गर्नुहोस्।',
    invalid: 'कृपया ५०० अक्षरसम्मको प्रश्न लेख्नुहोस्।',
    visit: 'अबिको नगरको आधिकारिक वेबसाइट',
    checked: 'जाँच गरिएको मिति',
    providers: { city: 'अबिको नगर', prefecture: 'चिबा प्रान्त', national: 'जापान सरकार', partner: 'सम्बन्धित संस्था' },
  },
};

const root = document.getElementById('abiko-chat');
const form = document.getElementById('chat-form');
const question = document.getElementById('chat-question');
const selector = document.getElementById('chat-language');
const size = document.getElementById('chat-size');
const simple = document.getElementById('chat-simple');
const ruby = document.getElementById('chat-ruby');
const send = document.getElementById('chat-send');
const history = document.getElementById('chat-history');
const scroller = document.getElementById('chat-scroll');
const intro = document.getElementById('chat-intro');
const titleRotation = document.getElementById('chat-title-rotation');
const examples = document.getElementById('chat-examples');
const suggestions = document.getElementById('chat-suggestions');
const reset = document.getElementById('chat-reset');
const closer = document.getElementById('chat-close');
const progress = document.getElementById('chat-progress');
const privacy = document.getElementById('chat-privacy');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const officialSite = 'https://www.city.abiko.chiba.jp/';
const connection = document.querySelector('meta[name="abiko-chat-endpoint"]');
const endpoint = connection.content.trim();
const siteOrigin = connection.dataset.siteOrigin;
const api = endpoint && (
  !siteOrigin || location.origin === siteOrigin || new URL(endpoint, location.href).origin === location.origin
) ? endpoint : '';

let language = 'ja';
let searchData;
let previousTopic;
let previousQuestion;
let quotaUntil = 0;
let pending;
let titleTimer;
const registeredText = new WeakMap();
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
const avatar = new URL('../../images/chat/numapyon.webp', import.meta.url).href;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function write(node, text, lang, readings = []) {
  registeredText.set(node, { text, lang, readings });
  node.dataset.chatWritten = '';
  writeWithRuby(node, text, ruby.checked && lang === 'ja', readings);
}

function updatePreferences() {
  root.dataset.textSize = size.value;
  root.querySelectorAll('[data-chat-written]').forEach(node => {
    const { text, lang, readings } = registeredText.get(node);
    writeWithRuby(node, text, ruby.checked && lang === 'ja', readings);
  });
  refreshTitle();
}

function refreshTitle() {
  clearInterval(titleTimer);
  const langs = Object.keys(copy);
  let index = langs.indexOf(language);
  const show = () => {
    const lang = langs[index];
    titleRotation.lang = lang;
    writeWithRuby(titleRotation, copy[lang].title, ruby.checked && lang === 'ja');
  };
  show();
  if (reduceMotion.matches || intro.hidden || document.hidden) return;
  titleTimer = setInterval(() => {
    index = (index + 1) % langs.length;
    show();
    titleRotation.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], {
      duration: 300, easing: 'ease-out',
    });
  }, 3200);
}

function translate() {
  const messages = copy[language];
  root.lang = language;
  document.title = messages.title + '｜あびこ、どうなってる？';
  root.querySelectorAll('[data-chat-copy]').forEach(node => {
    if (node.matches('option, .chat-sr-only')) node.textContent = messages[node.dataset.chatCopy];
    else write(node, messages[node.dataset.chatCopy], language);
  });
  closer.setAttribute('aria-label', messages.close);
  scroller.setAttribute('aria-label', messages.conversation);
  question.placeholder = messages.placeholder;
  write(privacy, api ? messages.privacy : messages.sourcePrivacy, language);
  suggestions.replaceChildren(...messages.suggestions.map(text => {
    const button = element('button', 'chat-suggestion');
    write(button, text, language);
    button.type = 'button';
    button.addEventListener('click', () => {
      question.value = text;
      form.requestSubmit();
    });
    return button;
  }));
  simple.disabled = language !== 'ja';
  refreshTitle();
}

function showPending(value) {
  send.disabled = selector.disabled = value;
  suggestions.querySelectorAll('button').forEach(button => { button.disabled = value; });
  write(progress, value ? copy[language].loading : '', language);
}

function scrollAfter() {
  scroller.scrollTop = scroller.scrollHeight;
}

function isNearEnd() {
  return scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop < 70;
}

function addQuestion(text, lang) {
  const turn = element('div', 'chat-question-turn');
  turn.lang = lang;
  const speaker = element('p', 'chat-speaker');
  write(speaker, copy[lang].reader, lang);
  const bubble = element('p', 'chat-question-text');
  write(bubble, text, lang);
  turn.append(speaker, bubble);
  history.append(turn);
  scrollAfter();
}

function externalLink(url, title, className) {
  const link = element('a', className, title);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function sourceList(sources, messages, isAnswer, lang) {
  const section = element('div', 'chat-sources');
  const heading = element('span', 'chat-source-label');
  write(heading, isAnswer ? messages.sources : messages.related, lang);
  const list = element('ul', 'chat-source-list');
  list.setAttribute('aria-label', isAnswer ? messages.sources : messages.related);
  for (const source of sources) {
    const row = element('li');
    const link = externalLink(source.url, '', 'chat-source-title');
    link.title = messages.providers[source.publisher] + ' · ' + source.title;
    link.lang = 'ja';
    write(link, source.title, 'ja');
    row.append(link);
    list.append(row);
  }
  section.append(heading, list);
  return section;
}

async function reveal(node, text, signal) {
  if (reduceMotion.matches) return;
  const chars = segmenter ? [...segmenter.segment(text)].map(part => part.segment) : [...text];
  const preview = element('span');
  preview.setAttribute('aria-hidden', 'true');
  node.append(preview);
  const delay = Math.min(19, 3200 / Math.max(chars.length, 1));
  await new Promise(resolve => {
    let start;
    let count = 0;
    const step = now => {
      if (signal.aborted) return resolve();
      start ??= now;
      const next = Math.min(chars.length, 1 + Math.floor((now - start) / delay));
      if (next > count) {
        const follow = isNearEnd();
        preview.append(chars.slice(count, next).join(''));
        count = next;
        if (follow) scrollAfter();
      }
      if (count < chars.length) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

async function addReply(result, lang, signal) {
  const messages = copy[lang];
  const turn = element('article', 'chat-reply');
  turn.lang = lang;
  const speaker = element('h2', 'chat-speaker');
  const image = document.createElement('img');
  image.src = avatar;
  image.width = 26;
  image.height = 26;
  image.alt = '';
  const name = element('span', '', 'ぬまぴょん');
  name.lang = 'ja';
  speaker.append(image, name);
  const reply = element('div', 'chat-reply-body');
  turn.append(speaker, reply);
  history.append(turn);
  const sources = Array.isArray(result.sources) ? result.sources.filter(isTrustedSource) : [];
  const sourceNumbers = new Map(sources.map((item, index) => [item.id, index + 1]));
  if (result.status === 'answer') {
    turn.setAttribute('aria-busy', 'true');
    for (const paragraph of result.paragraphs) {
      const text = element('p', 'chat-answer-text');
      reply.append(text);
      await reveal(text, paragraph.text, signal);
      if (signal.aborted) return;
      const words = element('span');
      write(words, paragraph.text, lang, paragraph.readings ?? []);
      text.replaceChildren(words);
      for (const id of new Set(paragraph.sourceIds)) {
        const source = sources.find(document => document.id === id);
        if (!source) continue;
        const citation = externalLink(source.url, '[' + sourceNumbers.get(id) + ']', 'chat-citation');
        citation.setAttribute('aria-label', messages.sources + ' ' + sourceNumbers.get(id) + ' ' + source.title);
        text.append(' ', citation);
      }
    }
    turn.removeAttribute('aria-busy');
  } else {
    const key = result.status === 'sources' ? 'sourceMode' : result.needsDetail ? 'clarify' : result.status;
    const text = element('p', 'chat-answer-text');
    write(text, messages[key] || messages.unavailable, lang);
    reply.append(text);
  }

  const follow = isNearEnd();
  if (sources.length) reply.append(sourceList(sources, messages, result.status === 'answer', lang));
  if (['insufficient', 'unavailable', 'quota'].includes(result.status)) {
    reply.append(externalLink(officialSite, messages.visit + ' ↗', 'chat-official-link'));
  }
  if (follow) scrollAfter();
}

function loadJson(path) {
  return fetch(path).then(response => {
    if (!response.ok) throw new Error('Source data could not be loaded');
    return response.json();
  });
}

async function searchLocally(text) {
  if (!searchData) {
    searchData = Promise.all([
      loadJson('assets/data/abiko-chat-sources.json?v=20261204-2'),
      loadJson('assets/data/abiko-chat-council.json').catch(() => null),
    ]).catch(error => { searchData = undefined; throw error; });
  }
  const [catalog, council] = await searchData;
  const match = findSources(catalog, text, previousTopic, council);
  return { ...match, sources: match.sources.map(source => ({ ...source, checkedOn: source.checkedOn ?? catalog.checkedOn })) };
}

async function ask(text, lang, signal) {
  if (!api) return searchLocally(text);
  if (Date.now() < quotaUntil) return { ...await searchLocally(text), status: 'quota' };
  try {
    const response = await fetch(api, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: text, language: lang, previousTopic, previousQuestion,
        simpleJapanese: lang === 'ja' && simple.checked, furigana: lang === 'ja' && ruby.checked,
      }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(55000)]),
    });
    const result = await response.json();
    if (result.status === 'quota') quotaUntil = Date.parse(result.resetAt) || 0;
    if (result.status === 'answer' || Object.hasOwn(copy[lang], result.status)) return result;
  } catch {
    if (signal.aborted) return;
  }
  return { ...await searchLocally(text), status: 'unavailable' };
}

selector.addEventListener('change', () => {
  language = Object.hasOwn(copy, selector.value) ? selector.value : 'ja';
  translate();
});
size.addEventListener('change', updatePreferences);
ruby.addEventListener('change', updatePreferences);
reduceMotion.addEventListener('change', refreshTitle);
document.addEventListener('visibilitychange', refreshTitle);

question.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  if (question.value.trim() && !pending) form.requestSubmit();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = question.value.trim();
  if (pending || !text) return;
  const lang = language;
  const controller = new AbortController();
  pending = controller;
  intro.hidden = examples.hidden = true;
  clearInterval(titleTimer);
  addQuestion(text, lang);
  question.value = '';
  showPending(true);
  try {
    const result = await ask(text, lang, controller.signal);
    if (controller.signal.aborted) return;
    if (result.topic) {
      previousQuestion = text.slice(0, 160);
      previousTopic = result.topic;
    }
    progress.textContent = '';
    await addReply(result, lang, controller.signal);
  } catch {
    if (!controller.signal.aborted) await addReply({ status: 'unavailable' }, lang, controller.signal);
  } finally {
    if (pending === controller) {
      pending = undefined;
      showPending(false);
    }
  }
});

reset.addEventListener('click', () => {
  pending?.abort();
  pending = undefined;
  showPending(false);
  history.replaceChildren();
  previousTopic = previousQuestion = undefined;
  question.value = '';
  intro.hidden = examples.hidden = false;
  refreshTitle();
  question.focus();
});

function closeChat(event) {
  if (document.documentElement.classList.contains('chat-embedded')) {
    event.preventDefault();
    parent.postMessage('abiko-chat-close', location.origin);
    return;
  }
  if (document.referrer.startsWith(new URL('.', location.href).href) && window.history.length > 1) {
    event.preventDefault();
    window.history.back();
  }
}

closer.addEventListener('click', closeChat);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.documentElement.classList.contains('chat-embedded')) closeChat(event);
});
send.disabled = false;
translate();
