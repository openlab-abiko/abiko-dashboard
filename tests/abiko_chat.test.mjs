import { test } from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../assets/data/abiko-chat-sources.json' with { type: 'json' };
import { findSources, isTrustedSource, languages } from '../assets/scripts/features/abiko-chat-search.mjs';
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
    ['फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?', 'ja', 'ne'],
    ['交通', 'zh-CN', 'zh-CN'],
  ]) assert.equal(detectQuestionLanguage(text, fallback), expected, text);

  assert.equal(withNumaEnding('市の窓口の利用も可能です。'), '市の窓口の利用も可能だヌマ。');
  assert.equal(withNumaEnding('公式資料を確認してください。'), '公式資料を確認してヌマ。');
  assert.equal(withNumaEnding('どの手続きですか？'), 'どの手続きだヌマか？');
  assert.equal(withNumaEnding('利用も可能だヌマよ。'), '利用も可能だヌマよ。');
});

test('API permits configured origins and skips inference for outside scope and invalid requests', async () => {
  const preflight = await worker.fetch(new Request(endpoint, { method: 'OPTIONS', headers: { Origin: origin } }), { ALLOWED_ORIGINS: origin });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal((await worker.fetch(post('我孫子のごみ'), { ALLOWED_ORIGINS: 'https://example.com' })).status, 403);
  const env = { ALLOWED_ORIGINS: origin, AI: { run: () => assert.fail('Inference should not run') } };
  assert.equal((await worker.fetch(post('What is the trash schedule in Tokyo?', 'en'), env).then(r => r.json())).status, 'out_of_scope');
  const unclear = await worker.fetch(post('どうしたらいいかな'), env).then(r => r.json());
  assert.deepEqual(unclear, { status: 'insufficient', needsDetail: true });
  assert.equal((await worker.fetch(post('市議会について', 'fr'), env)).status, 400);
  assert.equal((await worker.fetch(post('x'.repeat(501)), env)).status, 400);
  assert.equal((await worker.fetch(post('我孫子のごみ', 'ja', { padding: 'x'.repeat(4096) }), env)).status, 400);
  assert.equal((await worker.fetch(post('我孫子のごみ'), { ...env, CHAT_RATE_LIMIT: { limit: () => ({ success: false }) } })).status, 429);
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

test('Worker sends local sources, validates returned citations and separates quota errors', async context => {
  const network = context.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  const env = {
    ALLOWED_ORIGINS: origin,
    AI: {
      run: async (model, payload) => {
        assert.equal(model, '@cf/qwen/qwen3.8-27b');
        const data = JSON.parse(payload.messages[1].content);
        assert.equal(data.language, 'English');
        assert.equal(payload.reasoning_effort, 'low');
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

  env.AI.run = async () => { throw new Error('AiError: 3036: Account limited'); };
  const exhausted = await worker.fetch(post('市議会の傍聴'), env);
  const quota = await exhausted.json();
  assert.equal(exhausted.status, 429);
  assert.equal(quota.status, 'quota');
  assert.ok(quota.sources.length > 0);
  assert.ok(Date.parse(quota.resetAt) > Date.now());
  assert.equal(new Date(quota.resetAt).getUTCHours(), 0);

  env.AI.run = async () => { throw new Error('AiError: 3040: Capacity temporarily exceeded'); };
  assert.equal((await worker.fetch(post('市議会の傍聴'), env).then(r => r.json())).status, 'unavailable');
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
