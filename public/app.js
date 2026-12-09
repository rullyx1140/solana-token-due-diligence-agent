const $ = (id) => document.getElementById(id);
const usd = (v) => v == null ? 'unknown' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 1 ? 6 : 2 }).format(v);
async function run(sample) {
  $('error').textContent = '';
  const q = new URLSearchParams({ address: $('address').value.trim(), sample: sample ? '1' : '0' });
  const res = await fetch(`/api/analyze?${q}`);
  const data = await res.json();
  if (!res.ok) { $('error').textContent = data.error || 'Agent failed'; $('out').hidden = true; return; }
  $('out').hidden = false;
  $('scoreNum').textContent = data.score;
  $('title').textContent = `${data.facts.name} (${data.facts.symbol})`;
  $('verdict').textContent = data.verdict;
  $('mode').textContent = data.mode === 'sample' ? 'OFFLINE SAMPLE — fixture data, not live market data' : `Live · ${data.generatedAt}`;
  const f = data.facts;
  $('facts').innerHTML = [
    ['Price', usd(f.priceUsd)], ['Liquidity', usd(f.liquidityUsd)], ['24h volume', usd(f.volume24hUsd)],
    ['Market cap / FDV', usd(f.marketCapUsd)], ['Holders', f.holdersCount ?? 'unknown'],
    ['Top-10 concentration', f.top10ConcentrationPct == null ? 'unknown' : f.top10ConcentrationPct.toFixed(2) + '%'],
    ['Mint authority', f.mintAuthority || 'none reported'], ['Freeze authority', f.freezeAuthority || 'none reported'],
  ].map(([k, v]) => `<div class="fact"><span>${k}</span><b>${v}</b></div>`).join('');
  $('checks').innerHTML = data.checks.map(c => `<li>${c.delta >= 0 ? '+' : ''}${c.delta} <b>${c.label}</b> — ${c.detail}</li>`).join('');
  $('memo').textContent = data.memo;
}
$('form').addEventListener('submit', (e) => { e.preventDefault(); run(false); });
$('sample').addEventListener('click', () => run(true));
$('copy').addEventListener('click', () => navigator.clipboard.writeText($('memo').textContent));
