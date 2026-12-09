export async function solanaRpc(method, params, { env = process.env, fetchImpl = fetch } = {}) {
  const url = env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 'due-diligence-agent', method, params }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(`Solana RPC ${method} failed: ${body.error?.message || res.status}`);
  return body.result;
}

export async function fetchSolanaMint(address, opts = {}) {
  const [account, supply, largest] = await Promise.allSettled([
    solanaRpc('getAccountInfo', [address, { encoding: 'jsonParsed' }], opts),
    solanaRpc('getTokenSupply', [address], opts),
    solanaRpc('getTokenLargestAccounts', [address], opts),
  ]);
  const out = { sources: [{ provider: 'Solana JSON-RPC (read-only)', methods: ['getAccountInfo', 'getTokenSupply', 'getTokenLargestAccounts'] }], errors: [] };
  [['account', account], ['supply', supply], ['largestAccounts', largest]].forEach(([name, r]) => {
    if (r.status === 'fulfilled') out[name] = r.value;
    else out.errors.push({ section: name, message: r.reason.message });
  });
  const parsed = out.account?.value?.data?.parsed?.info;
  if (parsed) {
    out.mintAuthority = parsed.mintAuthority ?? null;
    out.freezeAuthority = parsed.freezeAuthority ?? null;
    out.decimals = parsed.decimals ?? null;
    out.isInitialized = parsed.isInitialized ?? null;
  }
  return out;
}
