const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
export const fmtUsd = (v) => v == null ? 'unknown' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 1 ? 6 : 2 }).format(v);
export const fmtPct = (v) => v == null ? 'unknown' : `${v.toFixed(2)}%`;

export function extractFacts(address, cg = {}, sol = {}) {
  const info = cg.info?.data?.attributes || {};
  const token = cg.token?.data?.attributes || {};
  const pools = (cg.token?.included || []).filter(x => x.type === 'pool').map(x => x.attributes || {});
  const priceRow = cg.price?.data?.attributes?.token_prices
    ? Object.entries(cg.price.data.attributes.token_prices)[0]?.[1]
    : cg.price?.[address.toLowerCase()] || cg.price?.[address];
  const priceUsd = num(typeof priceRow === 'object' ? priceRow?.usd ?? priceRow?.price_usd : priceRow) ?? num(token.price_usd);
  const liquidity = pools.reduce((s, p) => s + (num(p.reserve_in_usd) || 0), 0) || num(token.total_reserve_in_usd);
  const volume24h = pools.reduce((s, p) => s + (num(p.volume_usd?.h24) || 0), 0) || num(token.volume_usd?.h24);
  const holdersRaw = cg.topHolders?.data?.attributes?.holders || cg.topHolders?.data || [];
  const holderPcts = (Array.isArray(holdersRaw) ? holdersRaw : [])
    .map(h => num(h?.attributes?.percentage ?? h?.percentage ?? h?.percent))
    .filter(v => v != null);
  const largest = sol.largestAccounts?.value || [];
  const supplyUi = num(sol.supply?.value?.uiAmount);
  const largestPcts = supplyUi > 0 ? largest.map(a => (num(a.uiAmount) / supplyUi) * 100).filter(Number.isFinite) : [];
  const concentration = holderPcts.length ? holderPcts.slice(0, 10).reduce((a, b) => a + b, 0)
    : largestPcts.length ? largestPcts.slice(0, 10).reduce((a, b) => a + b, 0) : null;
  const oldestPool = pools.map(p => p.pool_created_at).filter(Boolean).sort()[0] || null;
  return {
    address,
    name: info.name || token.name || 'Unknown token',
    symbol: info.symbol || token.symbol || '?',
    imageUrl: info.image_url || token.image_url || null,
    gtScore: num(info.gt_score),
    holdersCount: num(info.holders?.count ?? info.holders_count),
    mintAuthority: info.mint_authority ?? sol.mintAuthority ?? null,
    freezeAuthority: info.freeze_authority ?? sol.freezeAuthority ?? null,
    priceUsd,
    marketCapUsd: num(token.market_cap_usd ?? token.fdv_usd),
    liquidityUsd: liquidity || null,
    volume24hUsd: volume24h || null,
    priceChange24hPct: num(token.price_change_percentage?.h24),
    poolCount: pools.length || null,
    oldestPoolAt: oldestPool,
    top10ConcentrationPct: concentration,
    concentrationSource: holderPcts.length ? 'CoinGecko top holders' : largestPcts.length ? 'Solana RPC largest accounts' : null,
    decimals: sol.decimals ?? null,
    supplyUi,
  };
}

export function scoreFacts(f) {
  const checks = [];
  let score = 50;
  const add = (label, delta, detail, severity = delta < 0 ? 'risk' : 'positive') => {
    score += delta; checks.push({ label, delta, detail, severity });
  };
  if (f.mintAuthority) add('Mint authority still active', -18, 'New supply can still be minted by the authority.');
  else if (f.mintAuthority === null) add('Mint authority revoked / none found', 8, 'No mint authority reported by CoinGecko/Solana RPC.');
  if (f.freezeAuthority) add('Freeze authority still active', -14, 'Accounts can potentially be frozen by the authority.');
  else if (f.freezeAuthority === null) add('Freeze authority revoked / none found', 6, 'No freeze authority reported.');
  if (f.liquidityUsd == null) add('Liquidity unknown', -10, 'CoinGecko returned no pool reserve figure.', 'unknown');
  else if (f.liquidityUsd >= 500_000) add('Deep liquidity', 14, `${fmtUsd(f.liquidityUsd)} across reported pools.`);
  else if (f.liquidityUsd >= 100_000) add('Moderate liquidity', 7, `${fmtUsd(f.liquidityUsd)} across reported pools.`);
  else if (f.liquidityUsd >= 20_000) add('Thin liquidity', -8, `Only ${fmtUsd(f.liquidityUsd)} reported; exits can move price.`);
  else add('Very thin liquidity', -18, `Only ${fmtUsd(f.liquidityUsd)} reported.`);
  if (f.volume24hUsd != null && f.liquidityUsd) {
    const ratio = f.volume24hUsd / f.liquidityUsd;
    if (ratio > 5) add('Volume far above liquidity', -10, `24h volume is ${ratio.toFixed(1)}× liquidity — churn/manipulation risk.`);
    else if (ratio >= 0.05) add('Active trading vs liquidity', 6, `24h volume/liquidity = ${ratio.toFixed(2)}×.`);
    else add('Low trading activity', -6, `24h volume/liquidity = ${ratio.toFixed(3)}×.`);
  }
  if (f.top10ConcentrationPct == null) add('Holder concentration unknown', -8, 'Neither CoinGecko top holders nor Solana largest accounts produced a usable figure.', 'unknown');
  else if (f.top10ConcentrationPct >= 60) add('High top-10 concentration', -18, `Top 10 hold ${fmtPct(f.top10ConcentrationPct)} (${f.concentrationSource}).`);
  else if (f.top10ConcentrationPct >= 40) add('Elevated top-10 concentration', -9, `Top 10 hold ${fmtPct(f.top10ConcentrationPct)} (${f.concentrationSource}).`);
  else add('Top-10 concentration contained', 7, `Top 10 hold ${fmtPct(f.top10ConcentrationPct)} (${f.concentrationSource}).`);
  if (f.gtScore != null) {
    if (f.gtScore >= 70) add('Strong GT Score', 8, `CoinGecko GT Score ${f.gtScore}.`);
    else if (f.gtScore < 40) add('Weak GT Score', -8, `CoinGecko GT Score ${f.gtScore}.`);
  }
  if (f.oldestPoolAt) {
    const ageDays = (Date.now() - Date.parse(f.oldestPoolAt)) / 86400000;
    if (ageDays < 1) add('Pool younger than 24h', -10, `Oldest reported pool: ${f.oldestPoolAt}.`);
    else if (ageDays >= 30) add('Pool survived 30+ days', 5, `Oldest reported pool: ${f.oldestPoolAt}.`);
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const verdict = score >= 70 ? 'LOWER RISK — still verify' : score >= 50 ? 'WATCH — mixed signals' : score >= 35 ? 'HIGH RISK' : 'AVOID unless you can prove otherwise';
  return { score, verdict, checks };
}

export function buildMemo(facts, scored, sources = [], errors = []) {
  const lines = [
    `# ${facts.name} (${facts.symbol}) — Solana due-diligence memo`,
    '',
    `**Agent score (our computation, not a CoinGecko field): ${scored.score}/100 — ${scored.verdict}**`,
    '',
    `- Mint: \`${facts.address}\``,
    `- Price: ${fmtUsd(facts.priceUsd)} · Market cap/FDV: ${fmtUsd(facts.marketCapUsd)} · 24h change: ${fmtPct(facts.priceChange24hPct)}`,
    `- Liquidity: ${fmtUsd(facts.liquidityUsd)} · 24h volume: ${fmtUsd(facts.volume24hUsd)} · Pools reported: ${facts.poolCount ?? 'unknown'}`,
    `- Holders: ${facts.holdersCount ?? 'unknown'} · Top-10 concentration: ${fmtPct(facts.top10ConcentrationPct)}`,
    `- Mint authority: ${facts.mintAuthority || 'none reported'} · Freeze authority: ${facts.freezeAuthority || 'none reported'}`,
    '',
    '## Why the agent scored it this way',
    ...scored.checks.map(c => `- ${c.delta >= 0 ? '+' : ''}${c.delta} **${c.label}** — ${c.detail}`),
    '',
    '## Sources (every figure above traces to one of these)',
    ...sources.map(s => `- ${s.provider}${s.path ? `: \`${s.path}\`` : ''}${s.methods ? `: ${s.methods.join(', ')}` : ''}`),
  ];
  if (errors.length) lines.push('', '## Data gaps', ...errors.map(e => `- ${e.section}: ${e.message}`));
  lines.push('', '_Research only. No trading, no financial advice. Data by CoinGecko API._');
  return lines.join('\n');
}
