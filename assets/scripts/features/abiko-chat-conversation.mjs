const normalize = text => text.normalize('NFKC').toLowerCase().trim().replace(/[？！!?.。]+$/gu, '').trim();
const lake = /手[賀贺]沼|\bteganuma\b|तेगानुमा/iu;
const water = /水質|水の(?:汚れ|様子)|水のほう|水が(?:きれい|汚)|water(?: quality| condition)?|水质|水質|पानी/u;
const outing = /散歩|遊歩道|公園|遊びに|出かけ|子どもと行|こどもと行|子供と行|行きたい|walk|visit|park|散步|公园|घुम्न|पार्क/u;
const lakeTopics = new Set(['teganuma', 'teganuma-water-quality', 'parks']);
const greeting = /^(?:こんにちは|こんにちわ|おはよう(?:ございます)?|こんばんは|やっほー|はじめまして|hello|hi|hey|good (?:morning|evening)|你好|您好|嗨|नमस्ते|नमस्कार)$/u;
const thanks = /^(?:ありがと(?:う(?:ございます)?ね?)?|助かった(?:よ)?|どうもありがとう|thank(?:s| you)(?: a lot)?|谢谢(?:你|您)?|謝謝|धन्यवाद)$/u;
const serviceQuestion = /接続(?:できな|しない|エラー)|つながら|繋がら|答え(?:ない|られな)|返事が(?:ない|来な)|無料枠|いつ戻る|復旧|why (?:can'?t|didn'?t|isn'?t)|connect|free (?:limit|allowance)|连不上|连接失败|不能回答|为什么没回答|免费额度|जडान|कोटा|उत्तर किन/u;
const why = /^(?:(?:なんで|何で|なぜ|どうして)(?:そうなったの|なの)?|why|为什么|為什麼|किन)$/u;
const repair = /会話(?:に|が)なって(?:ない|いない)|話(?:が|を) (?:通じ|聞い)|話が(?:通じ|かみ合)|話を聞いて|前の(?:話|質問)|you (?:missed|ignored)|not a conversation|没听懂|没理解|कुरा बुझेन/u;
const reference = /^(?:じゃあ|では|それ|その|これ|あれ|で[、, ]|続き|詳しく|もう少し|具体的|いつ|どこ|いくら|どのくらい|どうしたら|必要なの|how (?:about|much|long)|what about|and |then|when|where|那|那么|这个|这个的|多长|什么时候|त्यस|त्यो|त्यही|कहिले|कहाँ|कति)/iu;

const copy = {
  ja: {
    greeting: 'こんにちは、ぬまぴょんだヌマ。今日は我孫子のどんなことが気になってるヌマ？',
    thanks: '役に立ててうれしいヌマ。また気になったら、続きから聞いてヌマ。',
    lake: '手賀沼のことだヌマね。水の様子が気になるヌマ？ それとも、散歩や公園のことだヌマ？',
    repair: '話がかみ合わなかったヌマね。さっき聞いてくれた話に戻るヌマ。気になってるところを、短く言ってヌマ。',
    lakeRepair: 'うまく話をつなげられなかったヌマ。手賀沼の話に戻るヌマ。水質と、散歩や公園の様子なら、どっちが気になるヌマ？',
    timeout: 'さっきはAIから時間内に返事が来なかったヌマ。',
    capacity: 'さっきはAIが混み合って、返事を受け取れなかったヌマ。',
    connection: 'さっきは通信が途切れて、返事を受け取れなかったヌマ。',
    unavailable: 'さっきはAIから返事を受け取れなかったヌマ。細かい原因までは確認できていないヌマ。',
    quota: 'AIの今日の無料枠を使い切ったヌマ。日本時間の次の朝9時に枠が戻るヌマ。確認済みの情報と公式資料は、今も案内できるヌマ。',
    reset: '無料枠が戻る朝9時（日本時間）を過ぎたヌマ。さっきの質問をもう一度聞いてヌマ。',
    rate: '短い間に質問が続いて、少し待つ必要があるヌマ。少しおいてから続けてヌマ。',
    turnToLake: '手賀沼のこと、水質と散歩・公園の様子ならどっちが気になるヌマ？',
  },
  en: {
    greeting: 'Hi, I’m Numapyon. What are you curious about in Abiko today?',
    thanks: 'I’m glad that helped. We can pick up here if you have another question.',
    lake: 'What would you like to know about Lake Teganuma: the water quality, or what it’s like to visit the parks and paths?',
    repair: 'I lost the thread there. Let’s get back to your last question. Which part are you curious about?',
    lakeRepair: 'I lost the thread there. Back to Lake Teganuma: are you asking about the water quality or about visiting?',
    timeout: 'I didn’t get a reply from the AI in time.',
    capacity: 'The AI was busy when I tried to get a reply.',
    connection: 'The connection dropped while I was waiting for a reply.',
    unavailable: 'I couldn’t get an AI reply just now. I couldn’t verify the exact cause.',
    quota: 'I’ve used today’s free AI allowance. It resets at the next 9 a.m. in Japan. I can still share verified information and official sources.',
    reset: 'The 9 a.m. reset time in Japan has passed. Try your last question again.',
    rate: 'I hit the short-term request limit. Give me a moment, then we can continue.',
    turnToLake: 'Back to Lake Teganuma: were you asking about the water quality or about visiting?',
  },
  'zh-CN': {
    greeting: '你好，我是 Numapyon。今天想了解我孙子市的什么？',
    thanks: '能帮上忙我很高兴。有别的问题，我们可以接着聊。',
    lake: '你想知道手贺沼的水质，还是想了解附近的步道和公园？',
    repair: '刚才没跟上你的话。我们回到上一个问题，你最想了解哪一点？',
    lakeRepair: '刚才没跟上。我们回到手贺沼的话题，你想了解水质还是游玩？',
    timeout: '刚才没能及时收到 AI 的回复。',
    capacity: '刚才 AI 正忙，没能收到回复。',
    connection: '刚才等待回复时连接中断了。',
    unavailable: '刚才没有收到 AI 的回复，具体原因还没确认。',
    quota: '今天的 AI 免费额度用完了，下次日本时间上午 9 点恢复。我现在还能提供已核实的信息和官方资料。',
    reset: '日本时间上午 9 点的额度重置时间已经过去，可以再问一次刚才的问题。',
    rate: '刚才的提问太频繁了。稍等一下，我们可以继续聊。',
    turnToLake: '我们接着聊手贺沼。你想了解水质还是附近的公园和步道？',
  },
  ne: {
    greeting: 'नमस्ते, म नुमाप्योन हुँ। आज अबिकोबारे के जान्न चाहनुहुन्छ?',
    thanks: 'मद्दत गर्न पाउँदा खुसी लाग्यो। अर्को प्रश्न भए यहीँबाट कुरा अघि बढाऔँ।',
    lake: 'तेगानुमा तालको पानीको गुणस्तर जान्न चाहनुहुन्छ कि त्यहाँको पार्क र हिँड्ने बाटोबारे?',
    repair: 'अघिल्लो कुरा राम्ररी बुझिनँ। त्यही प्रश्नमा फर्कौँ। कुन कुरा जान्न चाहनुहुन्छ?',
    lakeRepair: 'अघिल्लो कुरा राम्ररी बुझिनँ। तेगानुमा तालको पानीबारे सोध्नुभएको हो कि घुम्न जाने बारे?',
    timeout: 'AI बाट समयमै जवाफ आएन।',
    capacity: 'जवाफ खोज्दा AI सेवा व्यस्त थियो।',
    connection: 'जवाफ कुर्दा जडान टुट्यो।',
    unavailable: 'भर्खरै AI को जवाफ आएन। त्यसको ठ्याक्कै कारण पुष्टि भएन।',
    quota: 'आजको निःशुल्क AI कोटा सकियो। जापानको समयअनुसार अर्को बिहान ९ बजे फेरि उपलब्ध हुन्छ। पुष्टि भएका जानकारी र आधिकारिक स्रोत अहिले पनि दिन सक्छु।',
    reset: 'जापानको समयअनुसार बिहान ९ बजेको कोटा खुल्ने समय बितिसक्यो। अघिल्लो प्रश्न फेरि सोध्नुहोस्।',
    rate: 'छोटो समयमा धेरै प्रश्न आए। केही बेरपछि कुरा जारी राखौँ।',
    turnToLake: 'तेगानुमा तालको कुरा जारी राखौँ। पानीको गुणस्तर कि घुम्ने ठाउँबारे सोध्नुभएको हो?',
  },
};

function reply(text, topic, keepContext = true) {
  return { status: 'answer', direct: true, topic, keepContext, paragraphs: [{ text, sourceIds: [] }], sources: [] };
}

export function conversationReply(question, language, previous) {
  const text = normalize(question);
  const messages = copy[language] ?? copy.ja;
  if (greeting.test(text)) return reply(messages.greeting);
  if (thanks.test(text)) return reply(messages.thanks, previous?.topic);

  const wasLake = lakeTopics.has(previous?.topic);
  const service = ['quota', 'rate', 'unavailable'].includes(previous?.status);
  if (service && (serviceQuestion.test(text) || why.test(text))) {
    const key = previous.status === 'quota' && Date.now() >= Date.parse(previous.resetAt) ? 'reset'
      : previous.status === 'unavailable' && ['timeout', 'capacity', 'connection'].includes(previous.reason)
        ? previous.reason : previous.status;
    const detail = previous.status === 'unavailable' && wasLake ? ` ${messages.turnToLake}` : '';
    return reply(messages[key] + detail, previous.topic);
  }
  if (previous && repair.test(text)) return reply(wasLake ? messages.lakeRepair : messages.repair, previous.topic);

  const broadLake = /^(?:(?:我孫子(?:市)?の)?手[賀贺]沼(?:って|は|のこと(?:を教えて)?|について(?:教えて)?|の(?:今|こと))?(?:今(?:は|どう(?:なの|なってる|ですか)?)?|最近どう(?:なの)?|どう(?:なの|なってる|ですか)?)?|(?:(?:how(?:'s| is)|what about) )?(?:lake )?teganuma(?: (?:now|recently|doing))?|手[賀贺]沼(?:最近)?怎么样|तेगानुमा(?: ताल)?(?: कस्तो छ)?)$/iu;
  if (broadLake.test(text)) return reply(messages.lake, 'teganuma', false);
}

export function continuationText(question, previous) {
  const text = normalize(question);
  // Explicit new subjects should outrank a prior conversation.
  if (lake.test(text) || !previous || text.length > 90) return question;
  if (lakeTopics.has(previous.topic) && (water.test(text) || outing.test(text))) {
    return `${water.test(text) ? '手賀沼の水質' : '手賀沼公園 遊歩道'} ${question}`;
  }
  if (reference.test(text) && previous.question && (!previous.topic || previous.topic === 'city-index' || why.test(text))) {
    return `${previous.question.slice(0, 110)} ${question}`;
  }
  return question;
}

export function hasContinuation(question, previous) {
  const text = normalize(question);
  return Boolean(previous && (reference.test(text) || why.test(text)
    || lakeTopics.has(previous.topic) && (water.test(text) || outing.test(text))));
}
