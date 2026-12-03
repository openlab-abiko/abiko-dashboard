import { findSources, isTrustedSource } from './abiko-chat-search.mjs';

const copy = {
  ja: {
    title: '我孫子のことをAIに聞く',
    intro: '暮らしの手続きや市政について、我孫子市などの公開資料からご案内します。',
    language: '言語', home: 'トップへ戻る', question: '質問を入力',
    placeholder: '我孫子について知りたいことは？',
    send: '送信', examples: '質問の例', reset: '新しい質問から始める',
    suggestions: ['ごみの収集日はどこで確認できますか？', '我孫子市に引っ越すときの手続きは？', '市議会を傍聴するには？', 'ネパール語で生活の相談ができる場所は？'],
    privacy: '氏名・住所などの個人情報は入力しないでください。AI回答のため、質問をCloudflareに送信します。',
    sourcePrivacy: 'この環境では関連資料を検索できます。質問はAIに送信されません。',
    loading: '資料を確認しています…', reader: 'あなたの質問', assistant: '回答',
    answer: 'AIの回答', sources: '出典', related: '関連資料',
    sourceMode: '質問に関連する資料はこちらです。',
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
    language: 'Language', home: 'Back to home', question: 'Enter your question',
    placeholder: 'What would you like to know about Abiko?',
    send: 'Send', examples: 'Example questions', reset: 'Start a new conversation',
    suggestions: ['Where can I check the garbage collection schedule?', 'What do I need to do when moving to Abiko?', 'How can I attend a city council meeting?', 'Where can I get advice in Nepali?'],
    privacy: 'Please leave out names, addresses and other personal details. Questions are sent to Cloudflare to generate answers.',
    sourcePrivacy: 'You can search for related sources here. Questions are not sent to AI.',
    loading: 'Checking the sources…', reader: 'Your question', assistant: 'Reply',
    answer: 'AI answer', sources: 'Sources', related: 'Related sources',
    sourceMode: 'These sources are related to your question.',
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
    title: '向 AI 询问我孙子的事',
    intro: '根据我孙子市等可信机构的公开资料，为您介绍生活手续和市政信息。',
    language: '语言', home: '返回首页', question: '输入您的问题',
    placeholder: '您想了解我孙子市的什么？',
    send: '发送', examples: '问题示例', reset: '开始新对话',
    suggestions: ['在哪里可以查询垃圾收集日？', '搬到我孙子市需要办理什么手续？', '怎样旁听市议会会议？', '哪里可以用尼泊尔语咨询生活问题？'],
    privacy: '请勿输入姓名、地址等个人信息。您的问题将发送至 Cloudflare，以生成 AI 回答。',
    sourcePrivacy: '此处可以查找相关资料。您的问题不会发送给 AI。',
    loading: '正在核对资料…', reader: '您的问题', assistant: '回复',
    answer: 'AI 回答', sources: '信息来源', related: '相关资料',
    sourceMode: '以下是与您的问题相关的资料。',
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
    language: 'भाषा', home: 'गृहपृष्ठमा फर्कनुहोस्', question: 'प्रश्न लेख्नुहोस्',
    placeholder: 'अबिकोबारे के जान्न चाहनुहुन्छ?',
    send: 'पठाउनुहोस्', examples: 'उदाहरण प्रश्नहरू', reset: 'नयाँ कुराकानी सुरु गर्नुहोस्',
    suggestions: ['फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?', 'अबिकोमा बसाइँ सर्दा के गर्नुपर्छ?', 'नगर सभाको बैठक कसरी हेर्न सकिन्छ?', 'नेपाली भाषामा परामर्श कहाँ पाइन्छ?'],
    privacy: 'नाम, ठेगाना वा अरू व्यक्तिगत जानकारी नलेख्नुहोस्। AI को उत्तर तयार गर्न प्रश्न Cloudflare मा पठाइन्छ।',
    sourcePrivacy: 'यहाँ सम्बन्धित स्रोत खोज्न सकिन्छ। प्रश्न AI मा पठाइँदैन।',
    loading: 'स्रोतहरू जाँच्दै…', reader: 'तपाईंको प्रश्न', assistant: 'जवाफ',
    answer: 'AI को उत्तर', sources: 'स्रोतहरू', related: 'सम्बन्धित स्रोतहरू',
    sourceMode: 'यी स्रोतहरू तपाईंको प्रश्नसँग सम्बन्धित छन्।',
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
const send = document.getElementById('chat-send');
const history = document.getElementById('chat-history');
const examples = document.getElementById('chat-examples');
const suggestions = document.getElementById('chat-suggestions');
const reset = document.getElementById('chat-reset');
const progress = document.getElementById('chat-progress');
const officialSite = 'https://www.city.abiko.chiba.jp/';
const connection = document.querySelector('meta[name="abiko-chat-endpoint"]');
const endpoint = connection.content.trim();
const siteOrigin = connection.dataset.siteOrigin;
const api = endpoint && (
  !siteOrigin || location.origin === siteOrigin || new URL(endpoint, location.href).origin === location.origin
) ? endpoint : '';

let language = 'ja';
let catalogPromise;
let previousTopic;
let quotaUntil = 0;
let pending = false;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function translate() {
  const messages = copy[language];
  root.lang = language;
  document.title = messages.title + '｜あびこ、どうなってる？';
  root.querySelectorAll('[data-chat-copy]').forEach(node => {
    node.textContent = messages[node.dataset.chatCopy];
  });
  question.placeholder = messages.placeholder;
  document.getElementById('chat-privacy').textContent = api ? messages.privacy : messages.sourcePrivacy;
  suggestions.replaceChildren(...messages.suggestions.map(text => {
    const button = element('button', 'chat-suggestion', text);
    button.type = 'button';
    button.addEventListener('click', () => {
      question.value = text;
      form.requestSubmit();
    });
    return button;
  }));
}

function showPending(value) {
  pending = value;
  send.disabled = selector.disabled = value;
  question.readOnly = value;
  suggestions.querySelectorAll('button').forEach(button => { button.disabled = value; });
  progress.textContent = value ? copy[language].loading : '';
}

function addQuestion(text) {
  const turn = element('div', 'chat-question-turn');
  turn.lang = language;
  turn.append(element('p', 'chat-sr-only', copy[language].reader), element('p', 'chat-question-text', text));
  history.append(turn);
}

function externalLink(url, title, className) {
  const link = element('a', className, title);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function sourceList(sources, messages, isAnswer) {
  const section = element('section', 'chat-sources');
  section.append(element('h3', '', isAnswer ? messages.sources : messages.related));
  const list = element('ol', 'chat-source-list');
  for (const source of sources) {
    const row = element('li');
    const link = externalLink(source.url, source.title, 'chat-source-title');
    link.lang = 'ja';
    const publisher = messages.providers[source.publisher];
    const caption = source.checkedOn ? publisher + ' · ' + messages.checked + ' ' + source.checkedOn : publisher;
    row.append(link, element('small', '', caption));
    list.append(row);
  }
  section.append(list);
  return section;
}

function addReply(result) {
  const messages = copy[language];
  const reply = element('article', 'chat-reply');
  reply.lang = language;
  reply.append(element('h2', 'chat-reply-label', result.status === 'answer' ? messages.answer : messages.assistant));
  const sources = Array.isArray(result.sources) ? result.sources.filter(isTrustedSource) : [];
  const numbers = new Map(sources.map((source, index) => [source.id, index + 1]));

  if (result.status === 'answer') {
    for (const paragraph of result.paragraphs) {
      const text = element('p', 'chat-answer-text', paragraph.text);
      for (const id of new Set(paragraph.sourceIds)) {
        const source = sources.find(document => document.id === id);
        if (source) {
          const citation = externalLink(source.url, '[' + numbers.get(id) + ']', 'chat-citation');
          citation.setAttribute('aria-label', messages.sources + ' ' + numbers.get(id) + ' ' + source.title);
          text.append(' ', citation);
        }
      }
      reply.append(text);
    }
  } else {
    const key = result.status === 'sources' ? 'sourceMode' : result.status;
    reply.append(element('p', 'chat-answer-text', messages[key] || messages.unavailable));
  }

  if (sources.length) reply.append(sourceList(sources, messages, result.status === 'answer'));
  if (['insufficient', 'unavailable', 'quota'].includes(result.status)) {
    reply.append(externalLink(officialSite, messages.visit + ' ↗', 'chat-official-link'));
  }
  history.append(reply);
  const replyBelowView = reply.getBoundingClientRect().bottom > window.innerHeight - 96;
  const formNearMenu = form.getBoundingClientRect().bottom > window.innerHeight - 60;
  if (replyBelowView || formNearMenu) reply.scrollIntoView({ block: 'start', behavior: 'instant' });
}

async function searchLocally(text) {
  if (!catalogPromise) {
    catalogPromise = fetch('assets/data/abiko-chat-sources.json')
      .then(response => {
        if (!response.ok) throw new Error('Source catalog could not be loaded');
        return response.json();
      })
      .catch(error => { catalogPromise = undefined; throw error; });
  }
  const catalog = await catalogPromise;
  const match = findSources(catalog, text, previousTopic);
  return {
    ...match,
    sources: match.sources.map(source => ({ ...source, checkedOn: source.checkedOn ?? catalog.checkedOn })),
  };
}

async function ask(text) {
  if (!api) return searchLocally(text);
  if (Date.now() < quotaUntil) return { ...await searchLocally(text), status: 'quota' };

  try {
    const response = await fetch(api, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: text, language, previousTopic }),
      signal: AbortSignal.timeout(25000),
    });
    const result = await response.json();
    if (result.status === 'quota') {
      quotaUntil = Date.parse(result.resetAt) || 0;
    }
    if (result.status === 'answer' || Object.hasOwn(copy[language], result.status)) return result;
  } catch {
    // Related links still work if the Worker itself is unavailable.
  }
  return { ...await searchLocally(text), status: 'unavailable' };
}

selector.addEventListener('change', () => {
  language = Object.hasOwn(copy, selector.value) ? selector.value : 'ja';
  translate();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = question.value.trim();
  if (pending || !text) return;
  addQuestion(text);
  examples.hidden = true;
  reset.hidden = false;
  question.value = '';
  showPending(true);
  try {
    const result = await ask(text);
    if (result.topic) previousTopic = result.topic;
    addReply(result);
  } catch {
    addReply({ status: 'unavailable' });
  } finally {
    showPending(false);
  }
});

reset.addEventListener('click', () => {
  if (pending) return;
  history.replaceChildren();
  previousTopic = undefined;
  question.value = '';
  examples.hidden = false;
  reset.hidden = true;
  question.focus();
});

send.disabled = false;
translate();
