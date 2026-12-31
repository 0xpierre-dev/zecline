// node demo/relay.mjs
// Stands in for Noir Wallet's swap server, which needs a token of its own. It passes quotes on to NEAR Intents
// 1Click and serves the demo shop. It never sees a wallet key. It listens on this computer only.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';

const API = 'https://1click.chaindefuser.com/v0', PORT = 8787;
const HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
// Optional, for Instant payments: a partner key from partners.near-intents.org. It is only sent to NEAR Intents.
const KEY = process.env.NEAR_INTENTS_KEY?.trim();
const partner = KEY ? { 'x-api-key': KEY } : {};
const say = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// Only the shop and browser extensions: another site must not be able to use the key.
const allowed = ({ headers }) => HOSTS.includes(headers.host) && (!headers.origin || headers.origin.startsWith('chrome-extension://') || HOSTS.some((host) => headers.origin === `http://${host}`));

const post = async (path, body, authorization) => {
  const r = await fetch(`${API}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...partner, ...(authorization ? { authorization } : {}) }, body: JSON.stringify(body) });
  return [r.status === 201 ? 200 : r.status, await r.json()];
};

createServer(async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json', ...(req.headers.origin ? { 'access-control-allow-origin': req.headers.origin, 'access-control-allow-headers': '*', vary: 'origin' } : {}) });
    res.end(JSON.stringify(body));
  };
  if (!allowed(req)) return res.writeHead(403).end();
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (req.method === 'OPTIONS') return send(200, {});
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(readFileSync(new URL('../web/public/shop.html', import.meta.url)));
    }
    let text = '';
    for await (const chunk of req) if ((text += chunk).length > 1e6) return send(413, {});
    const body = text ? JSON.parse(text) : {};
    if (req.method === 'POST' && url.pathname === '/proxy/1click/quote') {
      const { user, userChainFamily, ...quote } = body;
      const [status, data] = await post('/quote', quote);
      say('quote', status, data.quote ? `${data.quote.amountInFormatted} -> ${data.quote.amountOutFormatted}` : data.message);
      return send(status, data);
    }
    const signed = url.pathname.match(/^\/proxy\/1click\/v0(\/auth\/authenticate|\/auth\/refresh|\/generate-intent|\/submit-intent|\/deposit\/submit)$/)?.[1];
    if (req.method === 'POST' && signed) {
      // NEAR Intents takes either the partner key or a session here, never both.
      const [status, data] = await post(signed, body, KEY ? undefined : req.headers.authorization);
      say(signed.slice(1), status, status === 200 ? '' : data.message);
      return send(status, data);
    }
    // Noir's server asks the wallet to sign in before it shows an order. Nothing is stored here, so any signature will do.
    if (url.pathname === '/api/1click/status/auth/challenge') {
      const signingMethod = { evm: 'personal_sign', zcash: 'signmessage', solana: 'signMessage', btc: 'signMessage' }[body.chainFamily];
      const message = `Rhea 1Click Order Status Read Authorization v1\nNonce: ${randomBytes(18).toString('hex')}`;
      return send(200, { data: { challengeId: randomBytes(12).toString('hex'), signingMethod, signingInput: { message }, expiresAt: new Date(Date.now() + 300_000).toISOString() } });
    }
    if (url.pathname === '/api/1click/status/auth/verify') return send(200, { data: { token: randomBytes(24).toString('hex') } });
    if (url.pathname === '/proxy/1click/v0/status/owner') {
      const r = await fetch(`${API}/status?${url.searchParams}`, { headers: partner });
      const data = await r.json();
      say('status', r.status, data.status ?? data.message);
      return send(r.status, data);
    }
    send(404, { message: 'Not part of the demo relay' });
  } catch (error) {
    say('error', url.pathname, error.message);
    send(502, { message: 'Relay error' });
  }
}).listen(PORT, '127.0.0.1', () => {
  say(`Demo shop: http://localhost:${PORT}`);
  say(KEY ? 'Instant payments: on' : 'Instant payments: off (no NEAR_INTENTS_KEY). Shield and Transparent work without a key.');
});
