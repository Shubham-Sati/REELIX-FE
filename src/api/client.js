// The one place that talks to the local API (server/reelixApi.js). Everything is read-only GET.
export async function getJson(path, { signal } = {}) {
  const res = await fetch(path, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try { message = (await res.json()).error || message; } catch { /* keep the status text */ }
    throw new Error(message);
  }
  return res.json();
}
