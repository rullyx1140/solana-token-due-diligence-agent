import { fetchTokenBundle } from './coingecko.js';
import { fetchSolanaMint } from './solana.js';
import { extractFacts, scoreFacts, buildMemo } from './analyze.js';
import { sampleBundle } from './sample.js';

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export function validateSolanaAddress(address) {
  if (!BASE58.test(String(address || '').trim())) throw new Error('Enter a valid Solana mint address (base58, 32–44 chars).');
  return String(address).trim();
}

export async function runDueDiligence(address, { sample = false, env = process.env } = {}) {
  const mint = validateSolanaAddress(address);
  let cg, sol, mode;
  if (sample) {
    ({ cg, sol } = sampleBundle(mint));
    mode = 'sample';
  } else {
    if (!env.COINGECKO_API_KEY) throw new Error('COINGECKO_API_KEY is not set. Claim the hackathon Analyst key or use Sample mode for an offline UI demo.');
    [cg, sol] = await Promise.all([
      fetchTokenBundle(mint, { env }),
      fetchSolanaMint(mint, { env }).catch(e => ({ sources: [], errors: [{ section: 'solana', message: e.message }] })),
    ]);
    mode = 'live';
  }
  const facts = extractFacts(mint, cg, sol);
  const scored = scoreFacts(facts);
  const sources = [...(cg.sources || []), ...(sol.sources || [])];
  const errors = [...(cg.errors || []), ...(sol.errors || [])];
  return {
    mode,
    generatedAt: new Date().toISOString(),
    facts,
    ...scored,
    sources,
    errors,
    memo: buildMemo(facts, scored, sources, errors),
    attribution: 'Data by CoinGecko API',
    disclaimer: 'Research only. No trading. Score is computed by this agent, not by CoinGecko.',
  };
}
