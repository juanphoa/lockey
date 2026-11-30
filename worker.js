const TYPES = {
  "index.html": "text/html; charset=utf-8",
  "assets/styles-D0NQglF3.css": "text/css; charset=utf-8",
  "assets/index-BojHBC8-.js": "text/javascript; charset=utf-8",
  "assets/routes-BVWMGQoA.js": "text/javascript; charset=utf-8",
  "favicon.svg": "image/svg+xml",
  "__grok/manifest.webmanifest": "application/manifest+json",
  "__grok/icon-180.png": "image/png",
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }
    let path = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.replace(/^\//, ""));
    let body = await env.FILES.get(path, "arrayBuffer");
    let served = path;
    if (!body && !path.includes(".")) {
      body = await env.FILES.get("index.html", "arrayBuffer");
      served = "index.html";
    }
    if (!body) return new Response("Not found", { status: 404 });
    const hashed = served.startsWith("assets/");
    return new Response(request.method === "HEAD" ? null : body, {
      headers: {
        "content-type": TYPES[served] || "application/octet-stream",
        "cache-control": hashed ? "public, max-age=31536000, immutable" : "public, max-age=60",
        "x-content-type-options": "nosniff",
      },
    });
  },
};
