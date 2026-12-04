import { findSources, isTrustedSource } from './abiko-chat-search.mjs?v=20261205-1';
import { detectQuestionLanguage, withNumaEnding } from './abiko-chat-language.mjs?v=20261204-9';
import { directAnswer, directAnswerTopic } from './abiko-chat-direct.mjs?v=20261205-1';
import { continuationText, conversationReply, hasContinuation } from './abiko-chat-conversation.mjs?v=20261204-10';
import { findIndexedSources } from './abiko-chat-index.mjs?v=20261205-1';
import { writeWithRuby } from './abiko-chat-ruby.mjs';

const japaneseTitle = ['我孫子のことを', 'ぬまぴょんAIに聞く'];
const copy = {
  ja: {
    title: japaneseTitle.join(''),
    intro: '暮らしの手続きや市政について、政府と自治体の公開資料からご案内します。',
    close: 'チャットを閉じる', size: '文字サイズ', normal: '標準', large: '大', largest: '特大', conversation: 'チャットの内容', question: '質問を入力',
    placeholder: '我孫子について知りたいことは？',
    promptExamples: ['住民票はどこで取る？', '児童手当の申請は？', '市役所は何時まで？', 'あびバスの時刻表は？', '手賀沼の水質は？'],
    ask: '聞いてみる', send: '送信', examples: '質問の例', reset: '新しい相談',
    suggestions: ['ごみの収集日はどこで確認できますか？', '我孫子市に引っ越すときの手続きは？', '確定申告が必要なのはどんな人ですか？', 'ネパール語で生活の相談ができる場所は？'],
    notice: '24 時間いつでも、日本語以外の言語でもご相談いただけます。AI の回答には誤りが含まれる場合があります。個人情報は入力しないでください。',
    loading: '資料を探してるヌマ…', reader: 'あなた',
    sources: '出典', related: '関連資料',
    sourceMode: '質問に関連する資料はこちらだヌマ。',
    clarify: '我孫子で知りたいことを、もう少し具体的に教えてヌマ。手続きや施設の名前などがわかると、公的な資料を探せるヌマ。',
    out_of_scope: '我孫子市に関することを案内するヌマ。市内での暮らしや市政について聞いてヌマ。',
    insufficient: '資料を探したけど、この質問の答えまでは確認できなかったヌマ。確認に使える公式資料を案内するヌマ。',
    unavailable: '今はAIから返事を受け取れなかったヌマ。手元の公式資料なら案内できるヌマ。',
    quota: '今日のAIの無料利用枠を使い切ったヌマ。{reset}（日本時間）にAIの回答を再開するヌマ。人口などの確認済みの情報や関連資料は引き続き案内できるヌマ。',
    quotaReset: '次の午前9時',
    quotaSupport: 'いまは実験的に無料枠で運営しているヌマ。寄付で応援してもらえたら、有料枠も使えるようになるかもしれないヌマ。',
    rate: '短時間の質問が上限に達したヌマ。少し時間をおいてから試してヌマ。',
    invalid: '500文字以内で質問を入力してヌマ。',
    visit: '我孫子市公式サイト',
    providers: { city: '我孫子市', prefecture: '千葉県', national: '国の機関', kashiwa: '柏市', soma: '相馬市', bando: '坂東市' },
  },
  en: {
    title: 'Ask Numapyon AI about Abiko',
    intro: 'Ask about life and local services in Abiko using official government information.',
    close: 'Close chat', size: 'Text size', normal: 'Standard', large: 'Large', largest: 'Extra large', conversation: 'Conversation', question: 'Enter your question',
    placeholder: 'What would you like to know about Abiko?',
    promptExamples: ['Proof of residence?', 'Child allowance forms?', 'When is city hall open?', 'Bus timetable?'],
    ask: 'Ask', send: 'Send', examples: 'Example questions', reset: 'New chat',
    suggestions: ['Where can I check the garbage collection schedule?', 'What do I need to do when moving to Abiko?', 'How can I attend a city council meeting?', 'Where can I get advice in Nepali?'],
    notice: 'Ask at any time, in Japanese or another supported language. AI answers can contain errors. Please do not enter personal information.',
    loading: 'Checking the sources…', reader: 'You',
    sources: 'Sources', related: 'Related sources',
    sourceMode: 'These sources are related to your question.',
    clarify: 'What would you like to know about Abiko? A service name, place or a little more context can help me find the right public information.',
    out_of_scope: 'This guide is for Abiko City. Please ask about local services, life in the city or city government.',
    insufficient: 'The available sources did not confirm an answer. Please check the related sources or the city website.',
    unavailable: 'AI answers are temporarily unavailable. You can still check the related sources and city website.',
    quota: 'I’ve used today’s free AI allowance. The next reset is {reset} (Japan time). I can still share confirmed information and related sources.',
    quotaReset: 'the next 9 a.m.',
    quotaSupport: 'This service is an experiment running on the free tier. Support through donations might help make a paid allowance possible.',
    rate: 'Too many questions in a short time. Please wait a moment and try again.',
    invalid: 'Please enter a question of up to 500 characters.',
    visit: 'Abiko City official website',
    providers: { city: 'Abiko City', prefecture: 'Chiba Prefecture', national: 'National government', kashiwa: 'Kashiwa City', soma: 'Sōma City', bando: 'Bandō City' },
  },
  'zh-CN': {
    title: '向 Numapyon AI 咨询我孙子市',
    intro: '根据政府和地方政府的公开资料，为您介绍我孙子市的生活手续和市政信息。',
    close: '关闭聊天', size: '字号', normal: '标准', large: '大', largest: '特大', conversation: '聊天内容', question: '输入您的问题',
    placeholder: '您想了解我孙子市的什么？',
    promptExamples: ['在哪里开居民票？', '怎样申请儿童津贴？', '市政府窗口几点关闭？', '在哪里查看公交时刻表？'],
    ask: '提问', send: '发送', examples: '问题示例', reset: '新对话',
    suggestions: ['在哪里可以查询垃圾收集日？', '搬到我孙子市需要办理什么手续？', '怎样旁听市议会会议？', '哪里可以用尼泊尔语咨询生活问题？'],
    notice: '全天 24 小时可以使用日语或其他支持的语言咨询。AI 的回答可能有误，请勿输入个人信息。',
    loading: '正在核对资料…', reader: '您',
    sources: '信息来源', related: '相关资料',
    sourceMode: '以下是与您的问题相关的资料。',
    clarify: '您想了解我孙子市的什么？请提供手续、服务或地点等线索，我可以为您查找相关的公开资料。',
    out_of_scope: '这里只提供与我孙子市有关的信息。欢迎询问当地生活、服务或市政事务。',
    insufficient: '根据现有资料无法确认答案。请查看相关资料或市政府官网。',
    unavailable: 'AI 暂时无法回答。您仍可查看相关资料或市政府官网。',
    quota: '今天的 AI 免费额度已用完。AI 将于{reset}（日本时间）恢复回答。您仍可查看已核实的信息和相关资料。',
    quotaReset: '下一次上午9时',
    quotaSupport: '这项服务目前使用免费额度试运行。您的捐助或许能帮助我们使用付费额度。',
    rate: '短时间内提问次数过多。请稍后再试。',
    invalid: '请输入不超过 500 个字符的问题。',
    visit: '我孙子市官方网站',
    providers: { city: '我孙子市', prefecture: '千叶县', national: '日本政府机构', kashiwa: '柏市', soma: '相马市', bando: '坂东市' },
  },
  ne: {
    title: 'अबिकोबारे Numapyon AI लाई सोध्नुहोस्',
    intro: 'सरकार र स्थानीय निकायका सार्वजनिक स्रोतबाट अबिको नगरका सेवा र प्रशासनबारे जानकारी पाउनुहोस्।',
    close: 'च्याट बन्द गर्नुहोस्', size: 'अक्षरको आकार', normal: 'सामान्य', large: 'ठूलो', largest: 'अति ठूलो', conversation: 'कुराकानी', question: 'प्रश्न लेख्नुहोस्',
    placeholder: 'अबिकोबारे के जान्न चाहनुहुन्छ?',
    promptExamples: ['निवासी प्रमाणपत्र कहाँ?', 'बाल भत्ता कसरी माग्ने?', 'नगर कार्यालयको समय?', 'बसको समयतालिका कहाँ?'],
    ask: 'सोध्नुहोस्', send: 'पठाउनुहोस्', examples: 'उदाहरण प्रश्नहरू', reset: 'नयाँ कुराकानी',
    suggestions: ['फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?', 'अबिकोमा बसाइँ सर्दा के गर्नुपर्छ?', 'नगर सभाको बैठक कसरी हेर्न सकिन्छ?', 'नेपाली भाषामा परामर्श कहाँ पाइन्छ?'],
    notice: 'जापानी वा अन्य उपलब्ध भाषामा २४ सै घण्टा सोध्न सक्नुहुन्छ। AI का उत्तरमा गल्ती हुन सक्छ। कृपया व्यक्तिगत जानकारी नलेख्नुहोस्।',
    loading: 'स्रोतहरू जाँच्दै…', reader: 'तपाईं',
    sources: 'स्रोतहरू', related: 'सम्बन्धित स्रोतहरू',
    sourceMode: 'यी स्रोतहरू तपाईंको प्रश्नसँग सम्बन्धित छन्।',
    clarify: 'अबिकोबारे के जान्न चाहनुहुन्छ? सेवा, ठाउँ वा प्रक्रियाको नाम बताउनुभयो भने सम्बन्धित आधिकारिक जानकारी खोज्न सकिन्छ।',
    out_of_scope: 'यहाँ अबिको नगरसम्बन्धी जानकारी दिइन्छ। स्थानीय जीवन, सेवा वा नगर प्रशासनबारे सोध्नुहोस्।',
    insufficient: 'उपलब्ध स्रोतबाट उत्तर पुष्टि गर्न सकिएन। सम्बन्धित स्रोत वा नगरको आधिकारिक वेबसाइट हेर्नुहोस्।',
    unavailable: 'अहिले AI को उत्तर उपलब्ध छैन। सम्बन्धित स्रोत वा नगरको आधिकारिक वेबसाइट हेर्न सक्नुहुन्छ।',
    quota: 'आजको निःशुल्क AI कोटा सकिएको छ। {reset} (जापानको समय) मा AI का उत्तर फेरि उपलब्ध हुनेछन्। पुष्टि भएका जानकारी र सम्बन्धित स्रोत भने हेर्न सक्नुहुन्छ।',
    quotaReset: 'अर्को बिहान ९ बजे',
    quotaSupport: 'यो सेवा निःशुल्क कोटामा परीक्षणका रूपमा चलिरहेको छ। दानबाट सहयोग पाएमा सशुल्क कोटा पनि प्रयोग गर्न सकिने हुन सक्छ।',
    rate: 'छोटो समयमा धेरै प्रश्न सोधिएका छन्। केही बेर पर्खेर फेरि प्रयास गर्नुहोस्।',
    invalid: 'कृपया ५०० अक्षरसम्मको प्रश्न लेख्नुहोस्।',
    visit: 'अबिको नगरको आधिकारिक वेबसाइट',
    providers: { city: 'अबिको नगर', prefecture: 'चिबा प्रान्त', national: 'जापान सरकार', kashiwa: 'काशिवा नगर', soma: 'सोमा नगर', bando: 'बान्दो नगर' },
  },
};

const root = document.getElementById('abiko-chat');
const form = document.getElementById('chat-form');
const question = document.getElementById('chat-question');
const selector = document.getElementById('chat-language');
const sizeButtons = root.querySelectorAll('[data-chat-size]');
const simple = document.getElementById('chat-simple');
const ruby = document.getElementById('chat-ruby');
const send = document.getElementById('chat-send');
const sendLabel = document.getElementById('chat-send-label');
const history = document.getElementById('chat-history');
const scroller = document.getElementById('chat-scroll');
const welcome = document.getElementById('chat-welcome');
const welcomeForm = document.getElementById('chat-welcome-form');
const thread = document.getElementById('chat-thread');
const followUp = document.getElementById('chat-follow-up');
const titleRotation = document.getElementById('chat-title-rotation');
const suggestions = document.getElementById('chat-suggestions');
const reset = document.getElementById('chat-reset');
const closer = document.getElementById('chat-close');
const progress = document.getElementById('chat-progress');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const officialSite = 'https://www.city.abiko.chiba.jp/';
const connection = document.querySelector('meta[name="abiko-chat-endpoint"]');
const endpoint = connection.content.trim();
const siteOrigin = connection.dataset.siteOrigin;
const api = endpoint && (
  !siteOrigin || location.origin === siteOrigin || new URL(endpoint, location.href).origin === location.origin
) ? endpoint : '';

let language = 'ja';
let catalogRequest;
let searchData;
const recentTurns = [];
let previousLanguage;
let quotaUntil = 0;
let pending;
let titleTimer;
let exampleTimer;
let exampleIndex = 0;
const registeredText = new WeakMap();
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
const avatar = new URL('../../images/chat/numapyon-3d.webp?v=20261204-10', import.meta.url).href;
let avatarModule;
let avatarRequest;
let avatarVersion = 0;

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
    const lines = lang === 'ja' ? japaneseTitle : [copy[lang].title];
    titleRotation.replaceChildren(...lines.map(text => {
      const line = element('span');
      writeWithRuby(line, text, ruby.checked && lang === 'ja');
      return line;
    }));
  };
  show();
  if (reduceMotion.matches || welcome.hidden || document.hidden) return;
  titleTimer = setInterval(() => {
    index = (index + 1) % langs.length;
    show();
    titleRotation.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], {
      duration: 300, easing: 'ease-out',
    });
  }, 3200);
}

function refreshQuestionExample() {
  clearInterval(exampleTimer);
  const messages = copy[language];
  if (welcome.hidden) {
    question.placeholder = messages.placeholder;
    return;
  }

  const examples = messages.promptExamples;
  question.placeholder = examples[exampleIndex];
  if (reduceMotion.matches || document.hidden || question.value || document.activeElement === question) return;
  exampleTimer = setInterval(() => {
    exampleIndex = (exampleIndex + 1) % examples.length;
    question.placeholder = examples[exampleIndex];
  }, 4200);
}

function refreshWelcomeMotion() {
  refreshTitle();
  refreshQuestionExample();
  refreshAvatarMotion();
}

function refreshAvatarMotion() {
  const version = ++avatarVersion;
  const active = !reduceMotion.matches && !document.hidden;
  const target = active && (!welcome.hidden ? welcome : progress.hidden ? null : progress)?.querySelector?.('[data-chat-avatar]');
  if (!target) {
    avatarModule?.showAvatar();
    return;
  }
  const stage = welcome.hidden ? 'thinking' : 'welcome';
  avatarRequest ??= import('./numapyon-3d.mjs?v=20261204-10').then(module => { avatarModule = module; }).catch(() => {});
  avatarRequest.then(() => {
    if (version === avatarVersion) avatarModule?.showAvatar(target, stage);
  });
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
  exampleIndex = 0;
  updateSendLabel();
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
  refreshWelcomeMotion();
}

function updateSendLabel() {
  const messages = copy[language];
  write(sendLabel, welcome.hidden ? messages.send : messages.ask, language);
}

function updateSend() {
  send.disabled = Boolean(pending) || !question.value.trim();
}

function setStage(stage) {
  const isWelcome = stage === 'welcome';
  root.dataset.stage = stage;
  (isWelcome ? welcomeForm : followUp).append(form);
  welcome.hidden = !isWelcome;
  thread.hidden = followUp.hidden = reset.hidden = isWelcome;
  question.rows = isWelcome ? 1 : 2;
  if (isWelcome) form.setAttribute('aria-describedby', 'chat-notice');
  else form.removeAttribute('aria-describedby');
  updateSendLabel();
  refreshQuestionExample();
}

function showPending(value, lang = language) {
  selector.disabled = value;
  updateSend();
  suggestions.querySelectorAll('button').forEach(button => { button.disabled = value; });
  progress.lang = lang;
  progress.hidden = !value;
  progress.replaceChildren();
  if (value) {
    const label = copy[lang].loading;
    const bubble = element('div', 'chat-reply-body');
    const accessible = element('span', 'chat-visually-hidden', label);
    const waving = element('span', 'chat-waiting-text');
    waving.setAttribute('aria-hidden', 'true');
    const letters = segmenter ? [...segmenter.segment(label)].map(part => part.segment) : [...label];
    waving.replaceChildren(...letters.map((letter, index) => {
      const span = element('span', 'chat-waiting-letter', letter);
      span.style.setProperty('--chat-wave-delay', `${index * 66}ms`);
      return span;
    }));
    bubble.append(accessible, waving);
    progress.append(numapyonSpeaker('p'), bubble);
    if (isNearEnd()) scrollAfter();
  }
  refreshAvatarMotion();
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

async function reveal(node, text, duration, signal) {
  if (reduceMotion.matches || document.hidden) return;
  const chars = segmenter ? [...segmenter.segment(text)].map(part => part.segment) : [...text];
  const preview = element('span');
  preview.setAttribute('aria-hidden', 'true');
  node.append(preview);
  const delay = Math.min(12, duration / Math.max(chars.length, 1));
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

function numapyonSpeaker(tag) {
  const speaker = element(tag, 'chat-speaker');
  const frame = element('span', 'chat-avatar chat-speaker-avatar');
  frame.dataset.chatAvatar = '';
  frame.setAttribute('aria-hidden', 'true');
  const image = document.createElement('img');
  image.src = avatar;
  image.width = image.height = 54;
  image.alt = '';
  const name = element('span', '', 'ぬまぴょん');
  name.lang = 'ja';
  frame.append(image);
  speaker.append(frame, name);
  return speaker;
}

async function addReply(result, lang, signal) {
  const messages = copy[lang];
  const followReply = isNearEnd();
  const animate = result.status === 'answer' && !result.direct && !reduceMotion.matches && !document.hidden;
  const turn = element('article', 'chat-reply');
  turn.lang = lang;
  const reply = element('div', 'chat-reply-body');
  turn.append(numapyonSpeaker('h2'), reply);
  history.append(turn);
  if (animate && followReply) scrollAfter();
  const sources = Array.isArray(result.sources) ? result.sources.filter(isTrustedSource) : [];
  const sourceNumbers = new Map(sources.map((item, index) => [item.id, index + 1]));
  if (result.status === 'answer') {
    turn.setAttribute('aria-busy', 'true');
    const paragraphDuration = 900 / result.paragraphs.length;
    for (const paragraph of result.paragraphs) {
      const content = lang === 'ja' ? withNumaEnding(paragraph.text) : paragraph.text;
      const text = element('p', 'chat-answer-text');
      reply.append(text);
      if (animate) await reveal(text, content, paragraphDuration, signal);
      if (signal.aborted) return;
      const followParagraph = animate && isNearEnd();
      const words = element('span');
      write(words, content, lang, paragraph.readings ?? []);
      text.replaceChildren(words);
      for (const id of new Set(paragraph.sourceIds)) {
        const source = sources.find(document => document.id === id);
        if (!source) continue;
        const citation = externalLink(source.url, '[' + sourceNumbers.get(id) + ']', 'chat-citation');
        citation.setAttribute('aria-label', messages.sources + ' ' + sourceNumbers.get(id) + ' ' + source.title);
        text.append(' ', citation);
      }
      if (followParagraph) scrollAfter();
    }
    turn.removeAttribute('aria-busy');
  } else {
    const key = result.status === 'sources' ? 'sourceMode' : result.needsDetail ? 'clarify' : result.status;
    const lines = [messages[key] || messages.unavailable];
    if (result.status === 'quota') {
      const resetAt = Date.parse(result.resetAt);
      const reset = Number.isFinite(resetAt)
        ? new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Tokyo' }).format(resetAt)
        : messages.quotaReset;
      lines[0] = messages.quota.replace('{reset}', reset);
      lines.push(messages.quotaSupport);
    }
    for (const line of lines) {
      const text = element('p', 'chat-answer-text');
      write(text, line, lang);
      reply.append(text);
    }
  }

  const follow = animate ? isNearEnd() : followReply;
  if (typeof result.followUp === 'string' && result.followUp.length <= 160) {
    const prompt = element('p', 'chat-answer-text');
    write(prompt, result.followUp, lang);
    reply.append(prompt);
  }
  if (sources.length) reply.append(sourceList(sources, messages, result.status === 'answer', lang));
  if (['insufficient', 'unavailable', 'quota'].includes(result.status)) {
    reply.append(externalLink(officialSite, messages.visit + ' ↗', 'chat-official-link'));
  }
  if (follow) scrollAfter();
}

function loadJson(path) {
  return fetch(path, { signal: AbortSignal.timeout(4000) }).then(response => {
    if (!response.ok) throw new Error('Source data could not be loaded');
    return response.json();
  });
}

function loadCatalog() {
  catalogRequest ??= loadJson('assets/data/abiko-chat-sources.json?v=20261205-1').catch(error => {
    catalogRequest = undefined;
    throw error;
  });
  return catalogRequest;
}

async function searchLocally(text) {
  if (!searchData) {
    searchData = Promise.all([
      loadCatalog(),
      loadJson('assets/data/abiko-chat-council.json?v=20261204-3').catch(() => null),
      loadJson('assets/data/abiko-chat-official-index.json?v=20261204-10').catch(() => null),
    ]).catch(error => { searchData = undefined; throw error; });
  }
  const [catalog, council, index] = await searchData;
  const previous = recentTurns.at(-1);
  const query = continuationText(text, previous);
  const match = findSources(catalog, query, previous?.topic, council);
  if (match.status === 'out_of_scope') return match;
  const indexed = match.status === 'clarify' || match.needsRouting ? findIndexedSources(index, query) : [];
  const sources = [...indexed, ...match.sources].filter(isTrustedSource).slice(0, 6);
  return { ...match, status: sources.length ? 'sources' : 'clarify', topic: match.topic ?? (indexed.length ? 'city-index' : undefined), sources };
}

async function ask(text, lang, signal) {
  const conversation = conversationReply(text, lang, recentTurns.at(-1));
  if (conversation) return conversation;
  const topic = directAnswerTopic(text, recentTurns.at(-1)?.topic);
  if (topic) {
    const catalog = topic === 'numapyon' ? undefined : await loadCatalog().catch(() => null);
    if (signal.aborted) return;
    const answer = directAnswer(topic, lang, catalog, simple.checked);
    if (answer) return answer;
  }
  if (!api) return searchLocally(text);
  if (Date.now() < quotaUntil) {
    const related = await searchLocally(text).catch(() => ({}));
    return { ...related, status: 'quota', resetAt: new Date(quotaUntil).toISOString() };
  }
  let reason;
  try {
    const response = await fetch(api, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: text, language: lang, turns: recentTurns,
        simpleJapanese: lang === 'ja' && simple.checked, furigana: lang === 'ja' && ruby.checked,
      }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(55000)]),
    });
    const result = await response.json();
    if (result.status === 'quota') quotaUntil = Date.parse(result.resetAt) || 0;
    if (result.status === 'answer' || Object.hasOwn(copy[lang], result.status)) return result;
  } catch (error) {
    if (signal.aborted) return;
    if (error.name === 'TimeoutError') reason = 'timeout';
  }
  return { ...await searchLocally(text).catch(() => ({})), status: 'unavailable', reason };
}

function rememberTurn(text, result) {
  if (result.keepContext) return;
  const previous = recentTurns.at(-1);
  recentTurns.push({
    question: text.slice(0, 140),
    topic: result.topic ?? (hasContinuation(text, previous) ? previous?.topic : undefined),
    status: result.status, reason: result.reason, resetAt: result.resetAt,
    reply: result.followUp?.slice(0, 140) ?? result.paragraphs?.[0]?.text?.slice(0, 140),
  });
  if (recentTurns.length > 2) recentTurns.shift();
}

selector.addEventListener('change', () => {
  language = Object.hasOwn(copy, selector.value) ? selector.value : 'ja';
  previousLanguage = undefined;
  translate();
});
sizeButtons.forEach(button => {
  button.addEventListener('click', () => {
    root.dataset.textSize = button.dataset.chatSize;
    sizeButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  });
});
ruby.addEventListener('change', updatePreferences);
reduceMotion.addEventListener('change', refreshWelcomeMotion);
document.addEventListener('visibilitychange', refreshWelcomeMotion);
question.addEventListener('input', updateSend);
question.addEventListener('focus', refreshQuestionExample);
question.addEventListener('blur', refreshQuestionExample);
addEventListener('resize', () => {
  if (!welcome.hidden && document.activeElement === question) {
    question.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
});

question.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  if (question.value.trim() && !pending) form.requestSubmit();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = question.value.trim();
  if (pending || !text) return;
  const lang = detectQuestionLanguage(text, previousLanguage ?? language);
  previousLanguage = lang;
  const controller = new AbortController();
  pending = controller;
  if (!welcome.hidden) {
    const wasEditing = document.activeElement === question;
    setStage('conversation');
    (wasEditing ? question : scroller).focus({ preventScroll: true });
  }
  clearInterval(titleTimer);
  addQuestion(text, lang);
  question.value = '';
  showPending(true, lang);
  try {
    const result = await ask(text, lang, controller.signal);
    if (controller.signal.aborted) return;
    rememberTurn(text, result);
    showPending(false);
    await addReply(result, lang, controller.signal);
  } catch {
    if (!controller.signal.aborted) {
      const unavailable = { status: 'unavailable' };
      rememberTurn(text, unavailable);
      showPending(false);
      await addReply(unavailable, lang, controller.signal);
    }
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
  history.replaceChildren();
  recentTurns.length = 0;
  previousLanguage = undefined;
  question.value = '';
  exampleIndex = 0;
  setStage('welcome');
  showPending(false);
  refreshTitle();
  question.focus({ preventScroll: true });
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
updateSend();
translate();
