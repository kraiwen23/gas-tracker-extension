const api = typeof browser !== 'undefined' ? browser : chrome;
const $ = (id) => document.getElementById(id);
const DEF = { badge: 'eth', alertOn: false, alertBelow: 0.1 };
let S = Object.assign({}, DEF);

function td(text) { const e = document.createElement('td'); e.textContent = text; return e; }

function render(d) {
  if (!d) return;
  const tb = $('rows');
  tb.textContent = '';
  for (const c of CHAINS) {
    const g = d.gas[c.id];
    const tr = document.createElement('tr');
    if (c.id === S.badge) tr.className = 'sel';
    tr.appendChild(td(c.name));
    if (!g || g.error) { tr.appendChild(td('error')); for (let i = 0; i < 4; i++) tr.appendChild(td('')); }
    else {
      tr.appendChild(td(gfmt(g.slow))); tr.appendChild(td(gfmt(g.std))); tr.appendChild(td(gfmt(g.fast)));
      tr.appendChild(td(usd(costUSD(c, g, d.px, 'transfer'))));
      tr.appendChild(td(c.id === 'btc' ? '' : usd(costUSD(c, g, d.px, 'swap'))));
    }
    tb.appendChild(tr);
  }
  const c = CHAINS.find((x) => x.id === S.badge), g = d.gas[S.badge];
  $('big').textContent = g && !g.error ? `${gfmt(g.std)} ${g.unit}` : '—';
  $('bigsub').textContent = c.name + (g && !g.error ? ` · transfer ≈ ${usd(costUSD(c, g, d.px, 'transfer'))}` : '');
  $('unit').textContent = c.id === 'btc' ? 'sat/vB' : 'gwei';
  $('upd').textContent = 'Updated ' + new Date(d.ts).toLocaleTimeString() + (d.px.ETH ? ` · ETH $${Math.round(d.px.ETH)} · BTC $${Math.round(d.px.BTC || 0)}` : '');
}

async function load() {
  S = Object.assign({}, DEF, await api.storage.local.get(Object.keys(DEF)));
  for (const c of CHAINS) { const o = document.createElement('option'); o.value = c.id; o.textContent = c.name; $('badge').appendChild(o); }
  $('badge').value = S.badge; $('alertOn').checked = S.alertOn; $('alertBelow').value = S.alertBelow;
  const { last } = await api.storage.local.get('last');
  render(last);
  fresh();
}
async function fresh() {
  try { const d = await getAll(); await api.storage.local.set({ last: d }); render(d); }
  catch (e) { $('upd').textContent = 'Network error'; }
}
async function save() {
  S = { badge: $('badge').value, alertOn: $('alertOn').checked, alertBelow: Math.max(0, +$('alertBelow').value || 0) };
  await api.storage.local.set(S);
  const { last } = await api.storage.local.get('last');
  render(last);
  api.runtime.sendMessage('refresh');
}
$('badge').addEventListener('change', save);
$('alertOn').addEventListener('change', save);
$('alertBelow').addEventListener('change', save);
$('ref').addEventListener('click', (e) => { e.preventDefault(); fresh(); });
load();
