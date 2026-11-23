import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
export async function publicRequestSlot() {
  const host = new URL(getRequest().url).hostname;
  const address =
    getRequestHeader("cf-connecting-ip") ??
    (host === "localhost" || host === "127.0.0.1" ? "local-preview" : null);
  if (!address) throw new Error("Public submissions are temporarily unavailable.");
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${new Date().toISOString().slice(0, 13)}:${address}`),
  );
  return new DataView(bytes).getUint16(0) % 8192;
}
