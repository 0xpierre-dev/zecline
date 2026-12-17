import { isAddress } from "viem";

const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/**
 * A launch's picture, fetched from Four.meme by this server so that the
 * visitor's browser never talks to Four.meme. Only used for the list every
 * visitor sees, never for a token someone typed in.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  // Where it stopped, sent back on a failure: this route is hard to debug from outside.
  let step = "input";
  try {
    if (!isAddress(token)) throw new Error();
    step = "lookup";
    const lookup = await fetch(`https://four.meme/meme-api/v1/private/token/get?address=${token}`, {
      signal: AbortSignal.timeout(6000),
    });
    step = `lookup ${lookup.status}`;
    const info = await lookup.json();
    step = "address";
    const url = new URL(String(info?.data?.image));
    if (url.protocol !== "https:" || url.hostname !== "static.four.meme") throw new Error();

    step = "picture";
    const image = await fetch(url, { signal: AbortSignal.timeout(6000) });
    const type = image.headers.get("content-type")?.split(";")[0] ?? "";
    step = `picture ${image.status} ${type}`;
    const bytes = await image.arrayBuffer();
    if (!image.ok || !TYPES.includes(type) || bytes.byteLength > 2_000_000) throw new Error();

    return new Response(bytes, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=86400, s-maxage=604800",
        "content-security-policy": "default-src 'none'",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404, headers: { "cache-control": "public, max-age=300", "x-reason": step } });
  }
}
