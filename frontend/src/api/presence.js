import http from "./http";

export function startHeartbeat() {
  // a cada 20s manda um ping (online por ~35s no backend)
  const id = setInterval(() => {
    http.post("/api/presence/heartbeat/").catch(() => {});
  }, 20000);

  return () => clearInterval(id);
}
