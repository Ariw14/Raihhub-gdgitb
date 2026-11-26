import { lookup as dnsLookup } from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOST_RE = /(^|\.)(localhost|local|internal|home\.arpa)$/i;

function isPrivateIpv4(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  return false;
}

function ipv4FromMappedIpv6(ip) {
  const dotted = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (dotted) return dotted[1];
  const hex = ip.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (!hex) return null;
  const hi = Number.parseInt(hex[1], 16);
  const lo = Number.parseInt(hex[2], 16);
  return `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
}

export function isPrivateIp(rawIp) {
  if (typeof rawIp !== "string" || !rawIp.trim()) return true;
  const ip = rawIp.trim().replace(/^\[|\]$/g, "").split("%")[0].toLowerCase();
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version !== 6) return true;

  const mapped = ipv4FromMappedIpv6(ip);
  if (mapped) return isPrivateIpv4(mapped);

  if (ip === "::" || ip === "::1" || /^0(:0){7}$/.test(ip) || /^0(:0){6}:1$/.test(ip)) return true;
  if (/^(fc|fd|ff)/.test(ip)) return true;
  if (/^fe[89ab]/.test(ip)) return true;
  if (ip.startsWith("2001:db8:") || ip.startsWith("100::")) return true;
  return false;
}

export async function assertPublicUrl(rawUrl, lookupFn = dnsLookup) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("URL tidak valid");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Protokol URL tidak diizinkan");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Kredensial dalam URL tidak diizinkan");
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "").replace(/\.+$/, "").toLowerCase();
  if (!host || BLOCKED_HOST_RE.test(host)) {
    throw new Error("Host privat atau lokal tidak diizinkan");
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Alamat IP privat tidak diizinkan");
    return parsed.href;
  }

  const records = await lookupFn(host, { all: true, verbatim: true });
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("DNS host tidak ditemukan");
  }
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error("Host mengarah ke alamat IP privat");
    }
  }
  return parsed.href;
}
