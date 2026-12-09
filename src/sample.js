// Clearly-labeled offline fixture so judges can run the UI without a key.
// Live mode never uses this data.
export function sampleBundle(address) {
  return {
    cg: {
      sources: [{ provider: 'SAMPLE fixture (offline demo, not live CoinGecko data)', path: 'src/sample.js' }],
      errors: [],
      info: { data: { attributes: { name: 'Sample Solana Token', symbol: 'SAMPLE', gt_score: 62, holders: { count: 4210 }, mint_authority: null, freeze_authority: null } } },
      token: {
        data: { attributes: { name: 'Sample Solana Token', symbol: 'SAMPLE', price_usd: '0.042', market_cap_usd: 4200000, total_reserve_in_usd: 310000, volume_usd: { h24: 95000 }, price_change_percentage: { h24: 3.4 } } },
        included: [{ type: 'pool', attributes: { reserve_in_usd: '310000', volume_usd: { h24: '95000' }, pool_created_at: '2026-10-01T00:00:00Z' } }],
      },
      price: { [address]: { usd: 0.042 } },
      topHolders: { data: { attributes: { holders: Array.from({ length: 10 }, (_, i) => ({ percentage: 4.5 - i * 0.3 })) } } },
    },
    sol: {
      sources: [{ provider: 'SAMPLE fixture (offline demo, not live Solana RPC)', methods: ['getAccountInfo'] }],
      errors: [], mintAuthority: null, freezeAuthority: null, decimals: 6,
      supply: { value: { uiAmount: 100000000 } }, largestAccounts: { value: [] },
    },
  };
}
