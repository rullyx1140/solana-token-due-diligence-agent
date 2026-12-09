export function coinGeckoConfig(env = process.env) {
  const plan = (env.COINGECKO_PLAN || 'pro').toLowerCase();
  const key = env.COINGECKO_API_KEY || '';
  if (plan === 'demo') {
    return { base: 'https://api.coingecko.com/api/v3', headers: key ? { 'x-cg-demo-api-key': key } : {}, plan };
  }
  return { base: 'https://pro-api.coingecko.com/api/v3', headers: key ? { 'x-cg-pro-api-key': key } : {}, plan };
}

export async function cgFetch(path, { env = process.env, fetchImpl = fetch } = {}) {
  const { base, headers } = coinGeckoConfig(env);
  const url = `${base}${path}`;
  const res = await fetchImpl(url, { headers: { accept: 'application/json', ...headers } });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 500) }; }
  if (!res.ok) {
    const err = new Error(`CoinGecko ${res.status} on ${path}: ${body?.status?.error_message || body?.error || 'request failed'}`);
    err.status = res.status; err.path = path; err.body = body;
    throw err;
  }
  return { data: body, source: { provider: 'CoinGecko API', path, url } };
}

export async function fetchTokenBundle(address, opts = {}) {
  const enc = encodeURIComponent(address);
  const calls = [
    ['info', `/onchain/networks/solana/tokens/${enc}/info`],
    ['token', `/onchain/networks/solana/tokens/${enc}?include=top_pools`],
    ['price', `/onchain/simple/networks/solana/token_price/${enc}?include_market_cap=true&include_24hr_vol=true&include_24hr_change=true&include_last_updated_at=true`],
    ['topHolders', `/onchain/networks/solana/tokens/${enc}/top_holders`],
  ];
  const settled = await Promise.allSettled(calls.map(([, p]) => cgFetch(p, opts)));
  const bundle = { sources: [], errors: [] };
  settled.forEach((r, i) => {
    const name = calls[i][0];
    if (r.status === 'fulfilled') { bundle[name] = r.value.data; bundle.sources.push(r.value.source); }
    else bundle.errors.push({ section: name, message: r.reason.message, status: r.reason.status || null });
  });
  if (!bundle.info && !bundle.token && !bundle.price) {
    throw new Error(`No CoinGecko data returned for ${address}. ${bundle.errors.map(e => e.message).join(' | ')}`);
  }
  return bundle;
}
