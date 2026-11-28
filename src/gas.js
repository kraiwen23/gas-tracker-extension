// Shared gas fetching (bg.js + popup.js). Public endpoints only, no keys.
const CHAINS = [
  { id: 'eth', name: 'Ethereum', rpc: 'https://ethereum-rpc.publicnode.com', coin: 'ETH', hist: true },
  { id: 'btc', name: 'Bitcoin', coin: 'BTC' },
  { id: 'base', name: 'Base', rpc: 'https://base-rpc.publicnode.com', coin: 'ETH' },
  { id: 'arb', name: 'Arbitrum', rpc: 'https://arbitrum-one-rpc.publicnode.com', coin: 'ETH' },
  { id: 'bsc', name: 'BNB Chain', rpc: 'https://bsc-rpc.publicnode.com', coin: 'BNB' },
  { id: 'pol', name: 'Polygon', rpc: 'https://polygon-bor-rpc.publicnode.com', coin: 'POL' },
];
const GAS = { transfer: 21000, swap: 150000 }; // typical gas units
const BTC_VB = 140; // typical 1-in 2-out segwit tx, vbytes

async function rpc(url, method, params) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store',
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  const j = await r.json();
  if (j.error) throw new Error(j.error.message);
  return j.result;
}
const hex = (h) => parseInt(h, 16);
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)] || 0; };

// Ethereum: next base fee + median priority tips over the last 10 blocks (25/50/90 percentiles).
async function ethGas(c) {
  const h = await rpc(c.rpc, 'eth_feeHistory', [10, 'latest', [25, 50, 90]]);
  const base = hex(h.baseFeePerGas[h.baseFeePerGas.length - 1]) / 1e9;
  const tip = [0, 1, 2].map((i) => median(h.reward.map((r) => hex(r[i]) / 1e9)));
  return { slow: base + tip[0], std: base + tip[1], fast: base + tip[2], unit: 'gwei' };
}
async function simpleGas(c) {
  const g = hex(await rpc(c.rpc, 'eth_gasPrice', [])) / 1e9;
  return { slow: g, std: g, fast: g * 1.1, unit: 'gwei' };
}
async function btcFees() {
  const r = await fetch('https://mempool.space/api/v1/fees/recommended', { cache: 'no-store' });
  if (!r.ok) throw new Error('mempool ' + r.status);
  const j = await r.json();
  return { slow: j.hourFee, std: j.halfHourFee, fast: j.fastestFee, unit: 'sat/vB' };
}
async function prices() {
  const q = encodeURIComponent(JSON.stringify(['ETHUSDT', 'BTCUSDT', 'BNBUSDT', 'POLUSDT']));
  const r = await fetch('https://data-api.binance.vision/api/v3/ticker/price?symbols=' + q, { cache: 'no-store' });
  const m = {};
  if (r.ok) for (const x of await r.json()) m[x.symbol.replace('USDT', '')] = +x.price;
  return m;
}
async function gasFor(c) { return c.id === 'btc' ? btcFees() : c.hist ? ethGas(c) : simpleGas(c); }

// Returns {chainId: {slow,std,fast,unit} | {error}}, plus prices.
async function getAll(ids) {
  const list = CHAINS.filter((c) => !ids || ids.includes(c.id));
  const res = await Promise.all(list.map((c) => gasFor(c).catch((e) => ({ error: String(e.message || e) }))));
  const out = {};
  list.forEach((c, i) => (out[c.id] = res[i]));
  let px = {};
  try { px = await prices(); } catch (e) {}
  return { gas: out, px, ts: Date.now() };
}

// USD cost of a transfer/swap at the "std" level.
function costUSD(c, g, px, kind) {
  const p = px[c.coin];
  if (!p || !g || g.error) return null;
  if (c.id === 'btc') return (g.std * BTC_VB / 1e8) * p;
  return (g.std * GAS[kind] / 1e9) * p;
}
function gfmt(v) {
  if (v == null || isNaN(v)) return '—';
  if (v >= 100) return v.toFixed(0);
  if (v >= 10) return v.toFixed(1);
  if (v >= 1) return v.toFixed(2);
  if (v >= 0.01) return v.toFixed(3);
  return v.toPrecision(2);
}
function usd(v) { return v == null ? '—' : v < 0.01 ? '<$0.01' : '$' + v.toFixed(v < 1 ? 3 : 2); }
function badgeText(v) { // max 4 chars
  if (v == null || isNaN(v)) return '?';
  if (v >= 1000) return Math.round(v / 1000) + 'k';
  if (v >= 100) return String(Math.round(v));
  if (v >= 10) return v.toFixed(0);
  if (v >= 1) return v.toFixed(1);
  return (v >= 0.01 ? v.toFixed(2) : v.toFixed(3)).replace(/^0/, '');
}
if (typeof module !== 'undefined') module.exports = { CHAINS, getAll, costUSD, gfmt, usd, badgeText, ethGas, btcFees };
