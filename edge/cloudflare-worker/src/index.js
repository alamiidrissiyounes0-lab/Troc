export default {
  async fetch(request, env) {
    if (!env.NEON_ORIGIN_URL || !env.TROC_ORIGIN_SECRET) {
      return Response.json({ error: "EDGE_CONFIGURATION_MISSING" }, { status: 503 });
    }

    const incomingUrl = new URL(request.url);
    if (incomingUrl.pathname === "/internal/scheduled-tasks") {
      return new Response("Not found", { status: 404 });
    }

    const clientIp = request.headers.get("cf-connecting-ip");
    if (!clientIp) return Response.json({ error: "CLIENT_IP_UNAVAILABLE" }, { status: 400 });

    const origin = new URL(env.NEON_ORIGIN_URL);
    if (origin.protocol !== 'https:') return Response.json({ error: 'INVALID_NEON_ORIGIN' }, { status: 503 });
    let basePath = origin.pathname;
    while (basePath.endsWith('/')) basePath = basePath.slice(0, -1);
    const target = new URL(basePath + incomingUrl.pathname + incomingUrl.search, origin.origin);
    const headers = new Headers(request.headers);
    headers.delete("x-troc-edge-secret");
    headers.delete("x-troc-client-ip");
    headers.set("x-troc-edge-secret", env.TROC_ORIGIN_SECRET);
    headers.set("x-troc-client-ip", clientIp);

    const init = { method: request.method, headers, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") { init.body = request.body; init.duplex = "half"; }
    return fetch(new Request(target, init));
  }
};

// No runtime behavior change: this commit triggers the isolated test deployment workflow.
