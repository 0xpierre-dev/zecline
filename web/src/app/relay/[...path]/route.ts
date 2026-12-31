/**
 * What demo/relay.mjs does, for people who only want to try the test build: it passes the wallet's quotes on to
 * NEAR Intents 1Click. It holds no key, never sees one, and stores nothing.
 */
const API = "https://1click.chaindefuser.com/v0";
const WALLET = "chrome-extension://dhcnpphejngcaacmaeaakadfdihicohd";
const SIGNING: Record<string, string> = { evm: "personal_sign", zcash: "signmessage", solana: "signMessage", btc: "signMessage" };
const MAX_BODY = 20_000;

type Context = { params: Promise<{ path: string[] }> };

const id = () => crypto.randomUUID().replaceAll("-", "");

const answer = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Access-Control-Allow-Origin": WALLET, "Access-Control-Allow-Headers": "*", "Cache-Control": "no-store", Vary: "Origin" },
  });

async function forward(path: string, body?: unknown, authorization?: string | null) {
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...(authorization ? { authorization } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  return answer(await response.json(), response.status === 201 ? 200 : response.status);
}

export const OPTIONS = () => answer({});

export async function GET(request: Request, { params }: Context) {
  const origin = request.headers.get("origin");
  if (origin && origin !== WALLET) return answer({ message: "Only for the zecline test build" }, 403);
  if ((await params).path.join("/") !== "proxy/1click/v0/status/owner") return answer({ message: "Not part of the relay" }, 404);
  try {
    return await forward(`/status${new URL(request.url).search}`);
  } catch {
    return answer({ message: "Relay error" }, 502);
  }
}

export async function POST(request: Request, { params }: Context) {
  if (request.headers.get("origin") !== WALLET) return answer({ message: "Only for the zecline test build" }, 403);
  const path = (await params).path.join("/");
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return answer({ message: "Too large" }, 413);
    const body = text ? JSON.parse(text) : {};

    if (path === "proxy/1click/quote") {
      const quote = { ...body };
      delete quote.user;
      delete quote.userChainFamily;
      return await forward("/quote", quote);
    }
    const signed = path.match(/^proxy\/1click\/v0(\/auth\/authenticate|\/auth\/refresh|\/generate-intent|\/submit-intent|\/deposit\/submit)$/)?.[1];
    if (signed) return await forward(signed, body, request.headers.get("authorization"));

    // Noir's server asks the wallet to sign in before it shows an order. Nothing is stored here, so any signature will do.
    if (path === "api/1click/status/auth/challenge") {
      const message = `Rhea 1Click Order Status Read Authorization v1\nNonce: ${id()}`;
      return answer({ data: { challengeId: id(), signingMethod: SIGNING[body.chainFamily], signingInput: { message }, expiresAt: new Date(Date.now() + 300_000).toISOString() } });
    }
    if (path === "api/1click/status/auth/verify") return answer({ data: { token: id() + id() } });
    return answer({ message: "Not part of the relay" }, 404);
  } catch {
    return answer({ message: "Relay error" }, 502);
  }
}
