import { test } from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../assets/data/abiko-chat-sources.json' with { type: 'json' };
import cityIndex from '../assets/data/abiko-chat-official-index.json' with { type: 'json' };
import topicVectors from '../assets/data/abiko-chat-topic-vectors.json' with { type: 'json' };
import { directAnswerTopic } from '../assets/scripts/features/abiko-chat-direct.mjs';
import { findSources, isTrustedSource, languages } from '../assets/scripts/features/abiko-chat-search.mjs';
import { findIndexedSources } from '../assets/scripts/features/abiko-chat-index.mjs';
import { detectQuestionLanguage, withNumaEnding } from '../assets/scripts/features/abiko-chat-language.mjs';
import worker from '../workers/abiko-chat/worker.mjs';

const origin = 'https://openlab-abiko.github.io';
const endpoint = 'https://abiko-chat.example/ask';

const questions = [
  ['ja', '粗大ごみの出し方は？', 'bulky-waste'],
  ['en', 'What do I need to do when moving to Abiko?', 'moving'],
  ['zh-CN', '怎样旁听市议会会议？', 'council'],
  ['ne', 'फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?', 'waste'],
  ['en', 'Where can I get advice in Nepali?', 'foreign-residents'],
  ['zh-CN', '哪里可以用尼泊尔语咨询生活问题？', 'foreign-residents'],
  ['ja', '学校給食費はいくら？', 'school-meals'],
  ['en', 'Do I need to file a tax return?', 'income-tax'],
  ['zh-CN', '回收中心的建设费是多少？', 'recycling-center'],
  ['ne', 'आयकर विवरण बुझाउनुपर्छ?', 'income-tax'],
];

function post(question, language = 'ja', extra = {}) {
  return new Request(endpoint, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, language, ...extra }),
  });
}

test('catalog entries are unique, trusted, and cover all four languages', () => {
  const sources = catalog.topics.flatMap(topic => topic.sources);
  assert.equal(new Set(sources.map(source => source.id)).size, sources.length);
  assert.equal(new Set(catalog.topics.map(topic => topic.id)).size, catalog.topics.length);
  assert.ok(sources.every(isTrustedSource));
  assert.ok(!isTrustedSource({ publisher: 'city', url: 'https://www.city.abiko.chiba.jp.example/' }));
  assert.ok(!isTrustedSource({ publisher: 'city', url: 'https://ssp.kaigiroku.net/tenant/abiko/' }));
  assert.ok(!isTrustedSource({ publisher: 'partner', url: 'https://www.jreast.co.jp/' }));
  assert.ok(!isTrustedSource({ publisher: 'prefecture', url: 'https://www.mcic.or.jp/' }));
  assert.ok(!isTrustedSource({ publisher: 'national', url: 'http://www.nta.go.jp/' }));
  for (const [language, question, topic] of questions) {
    assert.ok(languages[language]);
    const result = findSources(catalog, question);
    assert.equal(result.status, 'sources', question);
    assert.equal(result.topic, topic, question);
    assert.ok(result.sources.some(source => source.publisher === 'city'));
  }
  assert.equal(findSources(catalog, 'いつまで？', 'moving').topic, 'moving');
  assert.equal(findSources(catalog, '京都市の粗大ごみ', 'moving').status, 'out_of_scope');
  assert.equal(findSources(catalog, '我孫子市の未登録の施設について').status, 'clarify');
});

test('question language and Japanese reply voice work independently of display preferences', () => {
  for (const [text, fallback, expected] of [
    ['手賀沼の水質は？', 'en', 'ja'],
    ['確定申告', 'en', 'ja'],
    ['Where can I find the あびこクリーンカレンダー?', 'ja', 'en'],
    ['Tax return?', 'ja', 'en'],
    ['我孙子市有哪些育儿补贴？', 'ja', 'zh-CN'],
    ['怎样旁听市议会会议？', 'ja', 'zh-CN'],
    ['請問哪裡可以查到垃圾收集日？', 'ja', 'zh-CN'],
    ['Numapyon是什么？', 'ja', 'zh-CN'],
    ['फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?', 'ja', 'ne'],
    ['交通', 'zh-CN', 'zh-CN'],
  ]) assert.equal(detectQuestionLanguage(text, fallback), expected, text);

  assert.equal(withNumaEnding('市の窓口の利用も可能です。'), '市の窓口の利用も可能だヌマ。');
  assert.equal(withNumaEnding('公式資料を確認してください。'), '公式資料を確認してヌマ。');
  assert.equal(withNumaEnding('どの手続きですか？'), 'どの手続きだヌマ？');
  assert.equal(withNumaEnding('利用も可能だヌマよ。'), '利用も可能だヌマ。');
  assert.equal(withNumaEnding('子育てを支援する制度ですヌマ。申請できますヌマ。'),
    '子育てを支援する制度だヌマ。申請できるヌマ。');
  assert.equal(withNumaEnding('「受付できます。」という案内ですヌマ。'), '「受付できます。」という案内だヌマ。');
});

test('Numapyon backstory and dated city-wide facts bypass live fetching and inference', async context => {
  const network = context.mock.method(globalThis, 'fetch', () => assert.fail('Direct answers do not fetch web pages'));
  const inference = context.mock.fn(() => assert.fail('Direct answers do not use inference'));
  const env = {
    ALLOWED_ORIGINS: origin,
    AI: { run: inference },
    CHAT_RATE_LIMIT: { limit: () => assert.fail('Direct answers do not count against inference limits') },
  };
  const checkedPopulation = catalog.topics.find(topic => topic.id === 'population').sources[0];
  const asOf = new Intl.DateTimeFormat('ja', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(checkedPopulation.residentRegister.asOf));
  for (const [question, language, replyLanguage] of [
    ['人口は？', 'ja', 'ja'],
    ['ぬまぴょん、人口は？', 'ja', 'ja'],
    ['我孫子市の人口は何人？', 'ja', 'ja'],
    ['What is the population?', 'ja', 'en'],
    ['我孙子市人口多少？', 'ja', 'zh-CN'],
    ['जनसंख्या कति छ?', 'ja', 'ne'],
  ]) {
    const response = await worker.fetch(post(question, language), env);
    const result = await response.json();
    assert.equal(result.status, 'answer', question);
    assert.equal(result.topic, 'population');
    assert.equal(result.direct, true);
    assert.equal(result.sources[0].url, checkedPopulation.url);
    assert.equal(result.sources[0].checkedOn, checkedPopulation.checkedOn);
    assert.deepEqual(result.paragraphs[0].sourceIds, [checkedPopulation.id]);
    const count = new Intl.NumberFormat(replyLanguage).format(checkedPopulation.residentRegister.population);
    assert.ok(result.paragraphs[0].text.includes(count), result.paragraphs[0].text);
    if (replyLanguage === 'ja') assert.ok(result.paragraphs[0].text.startsWith(`我孫子市の人口は、${asOf}現在`));
  }
  const simple = await worker.fetch(post('人口は？', 'ja', { simpleJapanese: true }), env).then(response => response.json());
  assert.match(simple.paragraphs[0].text, /市に住む人の記録/u);
  for (const question of ['ヌマぴょんって何？', 'おまえだれ？', 'おまえは？', 'あなたはだれ？', 'ぬまぴょんって誰？', 'Who is Numapyon?', 'Who are you?', 'Numapyon是什么？', '你是谁？', 'नुमाप्योन भनेको के हो?']) {
    const result = await worker.fetch(post(question), env).then(response => response.json());
    assert.equal(result.topic, 'numapyon', question);
    assert.deepEqual(result.sources, []);
    assert.deepEqual(result.paragraphs[0].sourceIds, []);
  }
  const profile = await worker.fetch(post('ぬまぴょんとは？'), env).then(response => response.json());
  assert.match(profile.paragraphs[0].text, /手賀沼.*なまず.*平将門.*市の資料/u);
  assert.doesNotMatch(profile.paragraphs[0].text, /創作|設定/u);
  for (const question of ['こどもの人口は？', '子供は何人？', '年少人口は？']) {
    const result = await worker.fetch(post(question), env).then(response => response.json());
    const evidence = catalog.topics.find(topic => topic.id === 'population').sources.find(source => source.ageCounts);
    assert.equal(result.direct, true, question);
    assert.equal(result.sources[0].url, evidence.url);
    const text = result.paragraphs[0].text;
    assert.match(text, /2026年12月1日分（2026年11月30日集計）/u);
    assert.ok(text.includes(evidence.ageCounts.under15.toLocaleString('ja')), text);
    if (question !== '年少人口は？') assert.ok(text.includes(evidence.ageCounts.under18.toLocaleString('ja')), text);
  }
  const certificate = await worker.fetch(post('住民票はどこで取れる？'), env).then(response => response.json());
  assert.equal(certificate.topic, 'certificates');
  assert.deepEqual(certificate.paragraphs[0].sourceIds, ['certificate-issue', 'certificate-convenience']);
  assert.match(certificate.paragraphs[0].text, /市民課.*行政サービスセンター.*コンビニ交付/u);
  assert.equal(network.mock.callCount(), 0);
  assert.equal(inference.mock.callCount(), 0);

  for (const other of ['我孫子市の2020年の人口は？', '柏市の人口は？', '外国人の人口は？', '人口の推移は？', '住民票の手数料は？']) {
    assert.equal(directAnswerTopic(other), undefined, other);
  }
  assert.equal(await worker.fetch(post('柏市の人口は？'), env).then(response => response.json()).then(result => result.status), 'out_of_scope');
});

test('API permits configured origins and skips inference for outside scope and invalid requests', async () => {
  const preflight = await worker.fetch(new Request(endpoint, { method: 'OPTIONS', headers: { Origin: origin } }), { ALLOWED_ORIGINS: origin });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal((await worker.fetch(post('我孫子のごみ'), { ALLOWED_ORIGINS: 'https://example.com' })).status, 403);
  const env = { ALLOWED_ORIGINS: origin, AI: { run: () => assert.fail('Inference should not run') } };
  assert.equal((await worker.fetch(post('What is the trash schedule in Tokyo?', 'en'), env).then(r => r.json())).status, 'out_of_scope');
  const unclear = await worker.fetch(post('どうしたらいいかな'), {
    ...env, AI: { run: () => ({ response: { kind: 'clarify', topics: [] } }) },
  }).then(r => r.json());
  assert.deepEqual(unclear, { status: 'insufficient', needsDetail: true, sources: [] });
  assert.equal((await worker.fetch(post('市議会について', 'fr'), env)).status, 400);
  assert.equal((await worker.fetch(post('x'.repeat(501)), env)).status, 400);
  assert.equal((await worker.fetch(post('我孫子のごみ', 'ja', { padding: 'x'.repeat(4096) }), env)).status, 400);
  assert.equal((await worker.fetch(post('我孫子のごみ'), { ...env, CHAT_RATE_LIMIT: { limit: () => ({ success: false }) } })).status, 429);
});

test('unmatched wording uses embeddings and one answer generation', async context => {
  context.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  for (const [question, topic, source] of [
    ['近所で本をタダで借りたい', 'library', 'library-guide'],
    ['世帯ごとで、古いマットレスを手放すところは？', 'bulky-waste', 'waste-bulky'],
    ['小さい子がいるけど診察代が出ると助かる', 'child-allowance', 'child-medical-aid'],
  ]) {
    const run = context.mock.fn(async (model, payload) => {
      if (model === topicVectors.model) {
        assert.deepEqual(payload.text, [question]);
        return { data: [Array.from(Int8Array.from(atob(topicVectors.topics[topic][1]), character => character.charCodeAt(0)))] };
      }
      assert.equal(model, '@cf/qwen/qwen3.8-27b');
      const input = JSON.parse(payload.messages[1].content);
      assert.equal(input.question, question);
      assert.ok(input.sources.some(entry => entry.id === source), JSON.stringify(input.sources));
      assert.ok(!input.sources.some(entry => entry.id === 'population-2026'));
      return { response: { status: 'answer', paragraphs: [{ text: '市が案内する制度ですヌマ。', sourceIds: [source] }] } };
    });
    const response = await worker.fetch(post(question), { ALLOWED_ORIGINS: origin, AI: { run } });
    const result = await response.json();
    assert.equal(result.status, 'answer', question);
    assert.equal(result.topic, topic);
    assert.equal(result.paragraphs[0].text, '市が案内する制度だヌマ。');
    assert.deepEqual(result.sources.map(entry => entry.id), [source]);
    assert.equal(run.mock.callCount(), 2);
    assert.match(response.headers.get('Server-Timing'), /routing;dur=\d+/u);
  }
});

test('everyday questions retrieve the right local and national evidence', () => {
  const examples = [
    ['確定申告必要かなあ', 'income-tax', 'income-tax-city', 'income-tax-national'],
    ['手賀沼の水質大丈夫？', 'teganuma-water-quality', 'teganuma-cod-results', 'teganuma-cod-standard'],
    ['我孫子市のリサイクルセンターに関する問題について', 'recycling-center', 'recycling-project'],
    ['リサイクルセンターの建て替えで建築費がどんどん上がってるらしいのよ', 'recycling-center', 'recycling-cost-history', 'recycling-bid-price'],
    ['子供のことなんかお得なことある？', 'child-allowance', 'allowance-city', 'child-medical-aid'],
    ['我孫子市の子供関係の助成金補助金を教えて', 'child-allowance', 'allowance-city', 'child-family-aid'],
    ['水道水の水質は？', 'water', 'tap-water-tests'],
    ['子どもの保育園に入園したい', 'childcare', 'childcare-facilities'],
  ];
  for (const [question, topic, ...ids] of examples) {
    const answer = findSources(catalog, question);
    assert.equal(answer.topic, topic, question);
    assert.ok(ids.every(id => answer.sources.some(source => source.id === id)), question);
  }
  const backToProject = findSources(catalog, '工事費はいくらになったの？', 'recycling-center');
  assert.equal(backToProject.topic, 'recycling-center');
  assert.ok(backToProject.sources.some(source => source.id === 'recycling-cost-history'));
  assert.equal(findSources(catalog, '柏税務署で確定申告するの？').topic, 'income-tax');
  assert.equal(findSources(catalog, '大阪市の子ども医療費').status, 'out_of_scope');
});

test('Worker sends local sources, validates returned citations and handles temporary outages', async context => {
  const network = context.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  const env = {
    ALLOWED_ORIGINS: origin,
    AI: {
      run: async (model, payload) => {
        assert.equal(model, '@cf/qwen/qwen3.8-27b');
        const data = JSON.parse(payload.messages[1].content);
        assert.equal(data.language, 'English');
        assert.equal(payload.reasoning_effort, null);
        assert.equal(payload.chat_template_kwargs.enable_thinking, false);
        assert.ok(data.sources.some(source => source.id === 'moving-in' && source.reviewed.includes('転入届')));
        assert.ok(data.sources.some(source => source.id === 'moving-national'));
        return { choices: [{ message: { content: JSON.stringify({
          status: 'answer',
          paragraphs: [{ text: 'File a moving-in notice with Abiko City. [moving-in]', sourceIds: ['moving-in'] }],
        }) } }] };
      },
    },
  };
  const response = await worker.fetch(post('What do I do when moving to Abiko?'), env);
  const answer = await response.json();
  assert.equal(answer.status, 'answer');
  assert.deepEqual(answer.sources.map(source => source.id), ['moving-in']);
  assert.equal(answer.paragraphs[0].text, 'File a moving-in notice with Abiko City.');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.match(response.headers.get('Server-Timing'), /documents;dur=\d+, model;dur=\d+/u);
  assert.ok(network.mock.calls.length > 0 && network.mock.calls.length <= 2);
  assert.ok(network.mock.calls.every(call => call.arguments[1].redirect === 'error'));

  env.AI.run = async (_model, payload) => {
    assert.equal(JSON.parse(payload.messages[1].content).language, 'Nepali');
    assert.equal(payload.response_format, undefined);
    assert.match(payload.messages[0].content, /one line of compact JSON/);
    const content = JSON.stringify({
      status: 'answer',
      paragraphs: [{ text: 'फोहोर सङ्कलनको तालिका हेर्नुहोस्।', sourceIds: ['waste-calendar'] }],
    });
    return { choices: [{ message: { content } }] };
  };
  const nepali = await worker.fetch(post('अबिकोमा फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?'), env).then(r => r.json());
  assert.equal(nepali.status, 'answer');
  assert.equal(nepali.paragraphs[0].text, 'फोहोर सङ्कलनको तालिका हेर्नुहोस्।');

  env.AI.run = async () => ({ response: { status: 'answer', paragraphs: [{ text: 'Unsupported', sourceIds: ['invented'] }] } });
  assert.equal((await worker.fetch(post('市議会の傍聴'), env).then(r => r.json())).status, 'insufficient');
  env.AI.run = async () => ({ response: { status: 'answer', paragraphs: [null] } });
  assert.equal((await worker.fetch(post('市議会の傍聴'), env).then(r => r.json())).status, 'insufficient');
  env.AI.run = async () => ({ response: { status: 'answer', paragraphs: [
    { text: '図書は10冊まで2週間借りられるヌマ。', sourceIds: ['library-guide'] },
    { text: '一度に借りられるのは2冊だヌマ。', sourceIds: ['library-guide'] },
  ] } });
  const loans = await worker.fetch(post('図書館の利用方法は？'), env).then(r => r.json());
  assert.equal(loans.status, 'answer');
  assert.equal(loans.paragraphs.length, 1);
  assert.match(loans.paragraphs[0].text, /10冊まで2週間/u);
  env.AI.run = async () => ({ response: { status: 'answer', paragraphs: [
    { text: '児童手当は市が手続きを案内しています。', sourceIds: ['allowance-city'] },
    { text: '出典が確認できない文章。', sourceIds: ['invented'] },
  ] } });
  const supported = await worker.fetch(post('子供のことなんかお得なことある？'), env).then(r => r.json());
  assert.equal(supported.status, 'answer');
  assert.equal(supported.paragraphs.length, 1);
  assert.match(supported.paragraphs[0].text, /ヌマ(?:よ|ね|か)?。$/u);
  assert.deepEqual(supported.sources.map(source => source.id), ['allowance-city']);
  env.AI.run = async () => ({ response: { status: 'out_of_scope', paragraphs: [] } });
  const misclassified = await worker.fetch(post('確定申告必要かなあ'), env).then(r => r.json());
  assert.equal(misclassified.needsDetail, true);
  assert.ok(misclassified.sources.some(source => source.id === 'income-tax-city'));

  env.AI.run = async () => { throw new Error('AiError: 3040: Capacity temporarily exceeded'); };
  assert.equal((await worker.fetch(post('市議会の傍聴'), env).then(r => r.json())).status, 'unavailable');
});

test('successful excerpts are reused without caching generated replies', async context => {
  const originalRewriter = globalThis.HTMLRewriter;
  globalThis.HTMLRewriter = class {
    on(_selector, handler) {
      if (handler.text) this.handler = handler;
      return this;
    }
    transform(response) {
      this.handler.text({ text: 'あびバスのルートと時刻表', lastInTextNode: true });
      return response;
    }
  };
  context.after(() => {
    if (originalRewriter) globalThis.HTMLRewriter = originalRewriter;
    else delete globalThis.HTMLRewriter;
  });
  const network = context.mock.method(globalThis, 'fetch', async () =>
    new Response('<p>あびバスのルートと時刻表</p>', { headers: { 'Content-Type': 'text/html' } }));
  const run = context.mock.fn(async (_model, payload) => {
    const { sources } = JSON.parse(payload.messages[1].content);
    assert.equal(sources[0].currentPageExcerpt, 'あびバスのルートと時刻表');
    return { response: { status: 'answer', paragraphs: [{ text: '時刻表を確認してヌマ。', sourceIds: ['abibus'] }] } };
  });
  for (const question of ['あびバスの時刻表は？', 'あびバスを見たい']) {
    const response = await worker.fetch(post(question), { ALLOWED_ORIGINS: origin, AI: { run } });
    assert.equal((await response.json()).status, 'answer');
  }
  assert.equal(network.mock.callCount(), 2);
  assert.equal(new Set(network.mock.calls.map(call => call.arguments[0])).size, 2);
  assert.equal(run.mock.callCount(), 2);
});

test('council names and agenda numbers retrieve verified, dated records', async () => {
  const council = (await import('../assets/data/abiko-chat-council.json', { with: { type: 'json' } })).default;
  const who = findSources(catalog, '海津議員の議会発言', undefined, council);
  assert.equal(who.verifiedRecord?.recordId, 'question-11');
  assert.match(who.sources[0].note, /教育長/);
  assert.equal(findSources(catalog, '市は何と答えた？', who.topic, council).topic, who.topic);
  assert.equal(findSources(catalog, '火災対策について市は何と答えた？', who.topic, council).topic, who.topic);
  assert.equal(findSources(catalog, '海津市のごみ収集', undefined, council).status, 'out_of_scope');
  assert.equal(findSources(catalog, '豊島の施設について', undefined, council).status, 'clarify');
  assert.equal(findSources(catalog, '議案第１０号の議決結果', undefined, council).sources[0].recordId, 'bill-10');
  assert.ok(!isTrustedSource({ publisher: 'city', url: 'https://ssp.kaigiroku.net/tenant/another-city/' }));
  const reply = await worker.fetch(post('海津議員の議会発言'), {
    ALLOWED_ORIGINS: origin,
    AI: { run: () => assert.fail('Reviewed records already establish the answer') },
  }).then(response => response.json());
  assert.equal(reply.status, 'answer');
  assert.match(reply.paragraphs[0].text, /2026年9月11日.*海津にいな/);
  assert.match(reply.paragraphs[1].text, /教育長/);
  assert.match(reply.paragraphs[2].text, /リチウム電池/);
  const minutes = new URL(reply.sources[0].url);
  assert.equal(minutes.hostname, 'www.city.abiko.chiba.jp');
  assert.equal(minutes.pathname, '/shisei/shigikai/system.html');
  assert.ok([...council.records, ...council.references].every(isTrustedSource));
});

test('daily quota pauses generation until 09:00 Japan time and keeps direct answers available', async context => {
  context.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-04T23:58:00Z') });
  context.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  const limited = context.mock.fn(async () => { throw new Error('AiError: 3036: Account limited'); });
  const env = { ALLOWED_ORIGINS: origin, AI: { run: limited } };
  for (const question of ['市議会の傍聴', '手賀沼の水質は？']) {
    const response = await worker.fetch(post(question), env);
    const quota = await response.json();
    assert.equal(response.status, 429);
    assert.equal(quota.status, 'quota');
    assert.equal(quota.resetAt, '2026-12-05T00:00:00.000Z');
    assert.ok(quota.sources.length);
  }
  for (const question of ['人口は？', 'おまえだれ？', 'ぬまぴょんって誰？']) {
    const response = await worker.fetch(post(question), env);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).direct, true);
  }
  assert.equal(limited.mock.callCount(), 1);

  context.mock.timers.setTime(Date.parse('2026-12-05T00:00:00.000Z'));
  const available = context.mock.fn(async () => ({
    response: { status: 'answer', paragraphs: [{ text: '我孫子市議会の傍聴は市の案内を確認してヌマ。', sourceIds: ['council-observe'] }] },
  }));
  env.AI.run = available;
  const resumed = await worker.fetch(post('市議会の傍聴'), env);
  assert.equal(resumed.status, 200);
  assert.equal((await resumed.json()).status, 'answer');
  assert.equal(available.mock.callCount(), 1);
});

test('official city index retrieves a topic outside the curated catalog', async () => {
  assert.ok(cityIndex.pages.length > 1000);
  assert.equal(new Set(cityIndex.pages.map(([path]) => path)).size, cityIndex.pages.length);
  assert.equal(findIndexedSources(cityIndex, 'どうしたらいいかな').length, 0);
  const sources = findIndexedSources(cityIndex, '耐震改修の補助はある？');
  assert.match(sources[0].title, /木造住宅耐震改修工事助成制度/u);
  assert.ok(sources.every(isTrustedSource));
  const response = await worker.fetch(post('耐震改修の補助はある？'), { ALLOWED_ORIGINS: origin });
  const result = await response.json();
  assert.equal(result.status, 'unavailable');
  assert.equal(result.topic, 'city-index');
  assert.equal(result.sources[0].url, sources[0].url);
});

test('brief follow-ups resolve the lake topic and carry only recent conversation', async context => {
  context.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  const env = { ALLOWED_ORIGINS: origin, AI: { run: () => assert.fail('Local dialogue does not use inference') } };
  const broad = await worker.fetch(post('手賀沼って今どうなの？'), env).then(r => r.json());
  assert.equal(broad.topic, 'teganuma');
  assert.match(broad.paragraphs[0].text, /水の様子.*散歩や公園/u);
  const turns = [{ question: '手賀沼って今どうなの？', topic: 'parks', status: 'unavailable', reason: 'capacity' }];
  for (const [question, pattern] of [
    ['何で接続できないの？', /混み合って.*手賀沼/u],
    ['会話になってないよ。り', /手賀沼.*水質/u],
    ['ありがとう！', /うれしいヌマ/u],
  ]) {
    const answer = await worker.fetch(post(question, 'ja', { turns }), env).then(r => r.json());
    assert.match(answer.paragraphs[0].text, pattern);
    assert.equal(answer.keepContext, true);
  }
  turns[0] = { question: '手賀沼って今どうなの？', topic: 'teganuma', status: 'answer', reply: broad.paragraphs[0].text };
  const generate = context.mock.fn((model, payload) => {
    assert.equal(model, '@cf/qwen/qwen3.8-27b');
    const input = JSON.parse(payload.messages[1].content);
    assert.equal(input.recentConversation[0].question, turns[0].question);
    assert.equal(input.recentConversation[0].reply, turns[0].reply);
    assert.ok(input.sources.some(source => source.id === 'teganuma-cod-results'));
    return { response: { status: 'answer', paragraphs: [{ text: '2025年度のCOD年平均値は10 mg/Lだヌマ。', sourceIds: ['teganuma-cod-results'] }] } };
  });
  const water = await worker.fetch(post('水質のほう。最近どう？', 'ja', { turns }), { ...env, AI: { run: generate } }).then(r => r.json());
  assert.equal(water.topic, 'teganuma-water-quality');
  assert.equal(water.status, 'answer');
  assert.equal(generate.mock.callCount(), 1);
  assert.equal((await worker.fetch(post('本は何冊？', 'ja', { turns: [{ ...turns[0], reply: 'あ'.repeat(141) }] }), env)).status, 400);
});

test('verified household, child and library counts are served without AI in supported languages', async () => {
  const env = { ALLOWED_ORIGINS: origin, AI: { run: () => assert.fail('Use verified data') } };
  for (const [question, language, expected] of [
    ['世帯数は？', 'ja', 'population'],
    ['How many children live in Abiko?', 'en', 'population'],
    ['我孙子市有多少儿童？', 'zh-CN', 'population'],
    ['अबिकोमा कति बालबालिका छन्?', 'ne', 'population'],
    ['図書館の本は何冊まで借りられる？', 'ja', 'library'],
  ]) {
    const result = await worker.fetch(post(question, language), env).then(r => r.json());
    assert.equal(result.direct, true, question);
    assert.equal(result.topic, expected);
    assert.ok(result.sources.every(isTrustedSource));
  }
});

test('Numapyon answers the Masakado introduction and historical follow-ups with reviewed sources', async context => {
  const network = context.mock.method(globalThis, 'fetch', () => assert.fail('Reviewed history does not require a web fetch'));
  const inference = context.mock.fn(() => assert.fail('Reviewed history does not use inference'));
  const env = { ALLOWED_ORIGINS: origin, AI: { run: inference } };
  const turn = (question, topic) => [{ question, topic, status: 'answer' }];

  const profile = await worker.fetch(post('あなたはだれ？'), env).then(response => response.json());
  assert.equal(profile.topic, 'numapyon');
  assert.match(profile.paragraphs[0].text, /平将門/u);
  const samples = [
    ['将門って誰？我孫子と関係あるの？', 'ja', turn('あなたはだれ？', 'numapyon'), /940年.*下総国相馬郡.*將門神社.*將門の井戸.*保元物語.*確認できない/u, 'masakado-abiko'],
    ['そのお城はどこ？', 'ja', turn('将門って誰？我孫子と関係あるの？', 'masakado'), /亭南.*諸説.*相馬郡.*倉庫跡.*確定していない/u, 'masakado-royal-seat'],
    ['相馬は福島のこと？', 'ja', turn('将門って誰？', 'masakado'), /下総国相馬郡.*福島県相馬市.*鎌倉時代.*奥州/u, 'masakado-soma-city'],
    ['将門の史跡はどこ？', 'ja', [], /日秀131.*日秀90.*首曲がり地蔵.*井戸.*柴崎神社/u, 'masakado-cultural-plan'],
    ['日秀西遺跡って？', 'ja', [], /倉庫|正倉/u, 'masakado-hibiri-excavation'],
    ['根戸城が居城？', 'ja', turn('将門の居城は？', 'masakado'), /中世の山城跡.*確認できない/u, 'masakado-nedo'],
    ['きゅうりは輪切りにしないって？', 'ja', turn('日秀の将門の伝承は？', 'masakado'), /輪切り.*九曜紋.*伝承/u, 'masakado-abiko'],
    ['Who is Taira no Masakado?', 'en', [], /Heian-period.*Hibiri.*Hōgen Monogatari/u, 'masakado-ishii'],
    ['那座城在哪里？', 'zh-CN', turn('平将门是谁？', 'masakado'), /亭南.*相马郡.*仓库.*尚未确定/u, 'masakado-royal-seat'],
    ['ताइरा नो मासाकादो को हुन्?', 'ne', [], /हेइआन.*हिबिरी/u, 'masakado-abiko'],
  ];
  for (const [question, language, turns, match, required] of samples) {
    const result = await worker.fetch(post(question, language, { turns }), env).then(response => response.json());
    assert.equal(result.status, 'answer', question);
    assert.equal(result.topic, 'masakado', question);
    assert.equal(result.direct, true, question);
    assert.match(result.paragraphs.map(paragraph => paragraph.text).join(' '), match, question);
    assert.ok(result.sources.some(source => source.id === required), question);
    assert.ok(result.sources.every(isTrustedSource), question);
    assert.ok(result.paragraphs.every(paragraph => paragraph.sourceIds.length && paragraph.sourceIds.every(id => result.sources.some(source => source.id === id))), question);
  }

  const simple = await worker.fetch(post('将門の居城は？', 'ja', { simpleJapanese: true }), env).then(response => response.json());
  assert.match(simple.paragraphs[1].text, /昔の役所の倉庫/u);
  assert.ok(simple.paragraphs[1].readings.some(item => item.word === '日秀' && item.reading === 'ひびり'));
  for (const question of ['日秀地区のごみは？', '相馬市の人口は？', '東京の将門塚は？', '病院はどこにある？']) {
    assert.equal(directAnswerTopic(question, 'masakado'), undefined, question);
  }
  assert.deepEqual(findIndexedSources(cityIndex, '何か関係あるの？'), []);
  assert.equal(network.mock.callCount(), 0);
  assert.equal(inference.mock.callCount(), 0);
});
