// ─────────────────────────────────────────────────────────────
//  Trace payload encode/decode.
//  The QR encodes the trace data INTO the URL (URL-safe base64),
//  so a buyer scanning from any phone sees the record without
//  needing shared storage. Self-contained & cross-device.
// ─────────────────────────────────────────────────────────────

function toB64Url(str) {
  const b64 = typeof window === "undefined"
    ? Buffer.from(str, "utf-8").toString("base64")
    : btoa(unescape(encodeURIComponent(str)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(b64url) {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const str = typeof window === "undefined"
    ? Buffer.from(b64, "base64").toString("utf-8")
    : decodeURIComponent(escape(atob(b64)));
  return str;
}

export function encodeTrace(payload) {
  return toB64Url(JSON.stringify(payload));
}

export function decodeTrace(code) {
  try {
    return JSON.parse(fromB64Url(code));
  } catch {
    return null;
  }
}

export function traceUrl(payload) {
  const code = encodeTrace(payload);
  const base = typeof window !== "undefined" ? window.location.origin : "";
  return `${base}/trace?d=${code}`;
}
