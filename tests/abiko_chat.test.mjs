import { test } from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../assets/data/abiko-chat-sources.json' with { type: 'json' };
import { findSources, isTrustedSource, languages } from '../assets/scripts/features/abiko-chat-search.mjs';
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
  for (const [language, question, topic] of questions) {
    assert.ok(languages[language]);
    const result = findSources(catalog, question);
    assert.equal(result.status, 'sources', question);
    assert.equal(result.topic, topic, question);
    assert.ok(result.sources.some(source => source.publisher === 'city'));
  }
  assert.equal(findSources(catalog, 'いつまで？', 'moving').topic, 'moving');
  assert.equal(findSources(catalog, '京都市の粗大ごみ', 'moving').status, 'out_of_scope');
  assert.equal(findSources(catalog, '我孫子市の未登録の施設について').status, 'insufficient');
});

test('API permits configured origins and skips inference for outside scope and invalid requests', async () => {
  const preflight = await worker.fetch(new Request(endpoint, { method: 'OPTIONS', headers: { Origin: origin } }), { ALLOWED_ORIGINS: origin });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal((await worker.fetch(post('我孫子のごみ'), { ALLOWED_ORIGINS: 'https://example.com' })).status, 403);
  const env = { ALLOWED_ORIGINS: origin, AI: { run: () => assert.fail('Inference should not run') } };
  assert.equal((await worker.fetch(post('What is the trash schedule in Tokyo?', 'en'), env).then(r => r.json())).status, 'out_of_scope');
  assert.equal((await worker.fetch(post('市議会について', 'fr'), env)).status, 400);
  assert.equal((await worker.fetch(post('x'.repeat(501)), env)).status, 400);
  assert.equal((await worker.fetch(post('我孫子のごみ', 'ja', { padding: 'x'.repeat(4096) }), env)).status, 400);
  assert.equal((await worker.fetch(post('我孫子のごみ'), { ...env, CHAT_RATE_LIMIT: { limit: () => ({ success: false }) } })).status, 429);
});

test('Worker sends local sources, validates returned citations and separates quota errors', async context => {
  const network = context.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  const env = {
    ALLOWED_ORIGINS: origin,
    AI: {
      run: async (model, payload) => {
        assert.equal(model, '@cf/google/gemma-4-26b-a4b-it');
        const data = JSON.parse(payload.messages[1].content);
        assert.equal(data.language, 'English');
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
  const response = await worker.fetch(post('What do I do when moving to Abiko?', 'en'), env);
  const answer = await response.json();
  assert.equal(answer.status, 'answer');
  assert.deepEqual(answer.sources.map(source => source.id), ['moving-in']);
  assert.equal(answer.paragraphs[0].text, 'File a moving-in notice with Abiko City.');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.ok(network.mock.calls.length > 0 && network.mock.calls.length <= 2);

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
  const nepali = await worker.fetch(post('अबिकोमा फोहोर सङ्कलनको तालिका कहाँ हेर्न सकिन्छ?', 'ne'), env).then(r => r.json());
  assert.equal(nepali.status, 'answer');
  assert.equal(nepali.paragraphs[0].text, 'फोहोर सङ्कलनको तालिका हेर्नुहोस्।');

  env.AI.run = async () => ({ response: { status: 'answer', paragraphs: [{ text: 'Unsupported', sourceIds: ['invented'] }] } });
  assert.equal((await worker.fetch(post('市議会の傍聴'), env).then(r => r.json())).status, 'insufficient');
  env.AI.run = async () => ({ response: { status: 'answer', paragraphs: [null] } });
  assert.equal((await worker.fetch(post('市議会の傍聴'), env).then(r => r.json())).status, 'insufficient');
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
  assert.equal(minutes.pathname, '/tenant/abiko/SpMinuteView.html');
  assert.equal(minutes.searchParams.get('minute_id'), '137');
});
