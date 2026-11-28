// Background: refresh badge every minute, low-gas alert with a 1-hour cooldown.
if (typeof importScripts === 'function' && typeof getAll === 'undefined') importScripts('gas.js');
const DEF = { badge: 'eth', alertOn: false, alertBelow: 0.1, lastAlert: 0 };
const api = typeof browser !== 'undefined' ? browser : chrome;

async function settings() { return Object.assign({}, DEF, await api.storage.local.get(Object.keys(DEF))); }

async function refresh() {
  const s = await settings();
  let d;
  try { d = await getAll(); } catch (e) { api.action.setBadgeText({ text: '?' }); return; }
  await api.storage.local.set({ last: d });
  const g = d.gas[s.badge];
  const v = g && !g.error ? g.std : null;
  api.action.setBadgeText({ text: badgeText(v) });
  const lvl = s.alertOn && v != null && v <= s.alertBelow ? '#1a7f37' : '#57606a';
  api.action.setBadgeBackgroundColor({ color: lvl });
  const ch = CHAINS.find((c) => c.id === s.badge);
  api.action.setTitle({ title: `${ch.name}: ${gfmt(v)} ${g && g.unit ? g.unit : ''} — Gas Tracker` });
  if (s.alertOn && v != null && v <= s.alertBelow && Date.now() - s.lastAlert > 3600e3) {
    api.notifications.create('lowgas', { type: 'basic', iconUrl: 'icons/128.png', title: `Low gas on ${ch.name}`,
      message: `${gfmt(v)} ${g.unit} (your alert: ≤ ${s.alertBelow}). Good time to send transactions.` });
    await api.storage.local.set({ lastAlert: Date.now() });
  }
}
api.runtime.onInstalled.addListener(() => { api.alarms.create('r', { periodInMinutes: 1 }); refresh(); });
api.runtime.onStartup.addListener(() => { api.alarms.create('r', { periodInMinutes: 1 }); refresh(); });
api.alarms.onAlarm.addListener(refresh);
api.runtime.onMessage.addListener((m) => { if (m === 'refresh') return refresh(); });
