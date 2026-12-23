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

    const target = new URL(incomingUrl.pathname + incomingUrl.search, env.NEON_ORIGIN_URL);
    const headers = new Headers(request.headers);
    headers.delete("x-troc-edge-secret");
    headers.delete("x-troc-client-ip");
    headers.set("x-troc-edge-secret", env.TROC_ORIGIN_SECRET);
    headers.set("x-troc-client-ip", clientIp);

    const upstreamRequest = new Request(target, request);
    const forwarded = new Request(upstreamRequest, { headers, redirect: "manual" });
    return fetch(forwarded);
  }
};
