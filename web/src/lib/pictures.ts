const seen = new Map<string, Promise<string | null>>();

/**
 * Where Four.meme keeps a launch's picture. Four.meme turns our server away
 * but answers browsers, so this is the one thing the visitor's browser asks
 * Four.meme. Only for the list every visitor sees, never for a token someone
 * typed in.
 */
export function picture(token: string): Promise<string | null> {
  const key = token.toLowerCase();
  let found = seen.get(key);
  if (!found) {
    found = fetch(`https://four.meme/meme-api/v1/private/token/get?address=${key}`, {
      referrerPolicy: "no-referrer",
      credentials: "omit",
    })
      .then((r) => r.json())
      .then((body) => {
        const url = new URL(String(body?.data?.image));
        return url.protocol === "https:" && url.hostname === "static.four.meme" ? url.href : null;
      })
      .catch(() => null);
    seen.set(key, found);
  }
  return found;
}
