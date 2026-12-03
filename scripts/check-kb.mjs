// Knowledge base self-check: node scripts/check-kb.mjs
import assert from 'node:assert/strict';
import { SAMPLE_USERS } from '../src/data/planMock.js';
import * as kb from '../src/data/recommendations.js';

const ids = new Set(kb.RECOMMENDATIONS.map((r) => r.id));
for (const f of kb.MODEL_FEATURES) assert(kb.FEATURE_RULES[f] || kb.NO_ADVICE.includes(f), `no rule for ${f}`);
for (const r of kb.RECOMMENDATIONS) for (const s of r.sources) assert(kb.SOURCES[s], `${r.id}: unknown source ${s}`);
for (const id of Object.keys(kb.HOW_TO)) assert(ids.has(id), `link for unknown id ${id}`);

// every id a rule can return exists
const yes = Object.fromEntries(kb.MODEL_FEATURES.map((f) => [f, 1]));
for (const [f, rule] of Object.entries(kb.FEATURE_RULES))
  for (const v of [0, 1, 10, 17, 22, 27, 32, 'poor', 'fair'])
    for (const id of rule(v, { ...yes, bmi: 27 })) assert(ids.has(id), `${f}: unknown id ${id}`);

for (const u of SAMPLE_USERS) {
  const p = kb.getRecommendations(u.data);
  for (const c of ['nutrition', 'exercise', 'lifestyle']) assert(p[c].length, `${u.label}: empty ${c}`);
  console.log(u.label, p.band, 'safety:', p.safety.map((r) => r.title).join(', ') || '-');
}
assert(kb.getRecommendations({ score: 10, input: { period_days: 10 } }).safety.some((r) => r.id === 'S-07'));
assert(!kb.getRecommendations({ score: 10, input: { period_days: 8 } }).safety.some((r) => r.id === 'S-07'));

if (process.argv.includes('--links'))
  for (const url of new Set(Object.values(kb.HOW_TO).map((l) => l.url))) {
    const yt = url.includes('youtube.com');
    const res = await fetch(yt ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}` : url);
    assert(res.ok, `${res.status} ${url}`);
  }
console.log('knowledge base OK');
