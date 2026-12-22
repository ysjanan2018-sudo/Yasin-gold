const http = require('http');
const KEY = process.env.TWELVE_KEY;
const PORT = process.env.PORT || 3000;
const SYMBOL = 'XAU/USD';
const cache = {};

async function cached(key, ttlMs, loader) {
  const hit = cache[key];
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  const v = await loader();
  cache[key] = { t: Date.now(), v };
  return v;
}

async function td(path, params) {
  const q = new URLSearchParams({ symbol: SYMBOL, apikey: KEY, ...params });
  const r = await fetch(`https://api.twelvedata.com/${path}?${q}`);
  const j = await r.json();
  if (j.status === 'error') throw new Error(j.message);
  return j;
}

async function bidAsk(mid) {
  const spread = 0.63;
  return { bid: mid - spread / 2, ask: mid + spread / 2, spread };
}

const routes = {
  '/api/price': async () => cached('price', 5000, async () => {
    const j = await td('price', {});
    const mid = parseFloat(j.price);
    return { mid, ...(await bidAsk(mid)), time: new Date().toISOString() };
  }),
  '/api/candles': async (url) => {
    const interval = url.searchParams.get('interval') || '5min';
    const n = Math.min(+url.searchParams.get('n') || 300, 1000);
    return cached('c' + interval + n, 30000, async () => {
      const j = await td('time_series', { interval, outputsize: n });
      return j.values.reverse().map(v => ({
        t: v.datetime, o: +v.open, h: +v.high, l: +v.low, c: +v.close
      }));
    });
  }
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');
  const h = routes[url.pathname];
  if (!h) { res.statusCode = 404; return res.end('{"error":"not found"}'); }
  if (!KEY) { res.statusCode = 500; return res.end('{"error":"TWELVE_KEY missing"}'); }
  try { res.end(JSON.stringify(await h(url))); }
  catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
}).listen(PORT, () => console.log('http://localhost:' + PORT));
