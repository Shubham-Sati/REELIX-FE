// The one place that talks to the local API (server/reelixApi.js). GET reads; POST is only used to start / stop making a video.
async function request(path, options) {
  const res = await fetch(path, options);
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try { message = (await res.json()).error || message; } catch { /* keep the status text */ }
    throw new Error(message);
  }
  return res.json();
}

export const getJson = (path, { signal } = {}) => request(path, { signal, headers: { Accept: "application/json" } });

export const postJson = (path, body = {}, { signal } = {}) =>
  request(path, { method: "POST", signal, headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(body) });
