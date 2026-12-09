import test from 'node:test';
import assert from 'node:assert/strict';
import { runDueDiligence, validateSolanaAddress } from '../src/agent.js';
import { scoreFacts } from '../src/analyze.js';

test('validates Solana mint addresses', () => {
  assert.equal(validateSolanaAddress('So11111111111111111111111111111111111111112'), 'So11111111111111111111111111111111111111112');
  assert.throws(() => validateSolanaAddress('not an address'));
});

test('sample mode produces grounded memo without a key', async () => {
  const r = await runDueDiligence('So11111111111111111111111111111111111111112', { sample: true, env: {} });
  assert.equal(r.mode, 'sample');
  assert.match(r.memo, /Data by CoinGecko API/);
  assert.match(r.memo, /SAMPLE fixture/);
  assert.ok(r.score >= 0 && r.score <= 100);
});

test('live mode refuses to run without CoinGecko key', async () => {
  await assert.rejects(() => runDueDiligence('So11111111111111111111111111111111111111112', { env: {} }), /COINGECKO_API_KEY/);
});

test('active authorities and thin liquidity score as high risk', () => {
  const r = scoreFacts({ mintAuthority: 'abc', freezeAuthority: 'def', liquidityUsd: 1000, volume24hUsd: 50000, top10ConcentrationPct: 80, concentrationSource: 'test', gtScore: 10, oldestPoolAt: new Date().toISOString() });
  assert.ok(r.score < 35);
  assert.match(r.verdict, /AVOID/);
});
