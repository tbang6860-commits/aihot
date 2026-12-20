import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';

process.env.TWITTER_PROVIDER = 'blipbird';
process.env.TWITTER_MIN_ENGAGEMENT = '100';
process.env.TWITTER_API_KEY = 'legacy';
process.env.TWITTER_BASE_URL = 'https://custom.invalid';
process.env.BLIPBIRD_API_KEY = 'selected';
const calls = [];
axios.defaults.adapter = async (request) => {
  calls.push(request);
  if (request.url === '/twitter/trends') {
    return { data: { trends: [{ trend: { name: 'AI', rank: 1 } }] } };
  }
  return { data: { tweets: [
    { id: '1', text: 'top', retweetCount: 50, likeCount: 60, replyCount: 4 },
    { id: '2', text: 'low', retweetCount: 1 },
  ] } };
};
const { getTrends, searchHotTweets } = await import('./twitter.js');

test('manual refresh does not spend the scheduled X budget', async () => {
  assert.deepEqual(await getTrends(), []);
  assert.deepEqual(await searchHotTweets(['AI']), []);
  assert.equal(calls.length, 0);
});

test('scheduled trends feed search and keep the engagement filter', async () => {
  const topics = await getTrends(1, true);
  const posts = await searchHotTweets(topics.map(t => t.title), 15, true);
  assert.deepEqual(posts.map(t => [t.title, t.volume]), [['top', 162]]);
  assert.deepEqual(calls.map(r => r.url), ['/twitter/trends', '/twitter/tweet/advanced_search']);
  assert.deepEqual(calls[1].params, { query: '"AI"', queryType: 'Latest' });
  for (const r of calls) {
    assert.equal(r.baseURL, 'https://api.blipbird.com');
    assert.equal(r.headers.get('X-API-Key'), 'selected');
    assert.equal(r.maxRedirects, 0);
  }
});
