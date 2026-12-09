import { runDueDiligence } from './agent.js';
const args = process.argv.slice(2);
const sample = args.includes('--sample');
const address = args.find(a => !a.startsWith('--')) || 'So11111111111111111111111111111111111111112';
try {
  const report = await runDueDiligence(address, { sample });
  console.log(report.memo);
} catch (e) {
  console.error(`Agent failed: ${e.message}`);
  process.exit(1);
}
