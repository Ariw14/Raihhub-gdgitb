import axios from "axios";
import { lookup as dnsLookup } from "node:dns/promises";
import { assertPublicUrl, isPrivateIp } from "./url-guard.js";

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export { assertPublicUrl, isPrivateIp };

export async function safeAxiosGet(url, options = {}, { maxRedirects = 5, lookupFn = dnsLookup } = {}) {
  let current = url;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    options.signal?.throwIfAborted();
    const safeUrl = await assertPublicUrl(current, lookupFn);
    const res = await axios.get(safeUrl, {
      ...options,
      maxRedirects: 0,
      validateStatus: (status) => status >= 200 && status < 400,
    });
    if (REDIRECT_STATUSES.has(res.status) && res.headers?.location) {
      current = new URL(res.headers.location, safeUrl).href;
      continue;
    }
    if (res.status >= 300) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res;
  }
  throw new Error("Terlalu banyak redirect");
}
