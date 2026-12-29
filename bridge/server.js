import http from "node:http";
import https from "node:https";

const PORT = Number(process.env.PORT || 8787);
const TOKEN = process.env.BRIDGE_TOKEN;
const ROUTER = process.env.ROUTER_URL || "https://192.168.100.85";
const USER = process.env.ROUTER_USER;
const PASS = process.env.ROUTER_PASS;

if (!TOKEN || !USER || !PASS) {
  console.error("Set BRIDGE_TOKEN, ROUTER_USER and ROUTER_PASS in the environment.");
  process.exit(1);
}

const routerAgent = new https.Agent({ rejectUnauthorized: false, keepAlive: true });
const auth = "Basic " + Buffer.from(USER + ":" + PASS).toString("base64");

async function routerGet(path) {
  return new Promise((resolve, reject) => {
    const url = new URL(ROUTER.replace(/\/$/, "") + "/rest/" + path);
    const request = https.request(url, {
      method: "GET",
      headers: { authorization: auth, accept: "application/json" },
      agent: routerAgent,
      timeout: 8000
    }, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => body += chunk);
      response.on("end", () => {
        if (response.statusCode < 200 || response.statusCode >= 300) return reject(new Error("RouterOS REST returned HTTP " + response.statusCode));
        try { resolve(JSON.parse(body)); } catch { reject(new Error("Invalid JSON from RouterOS REST")); }
      });
    });
    request.on("timeout", () => request.destroy(new Error("RouterOS request timed out")));
    request.on("error", reject);
    request.end();
  });
}

function send(res, status, data) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  if (req.url === "/health" && req.method === "GET") return send(res, 200, { ok: true, bridge: "ready" });
  if (req.headers.authorization !== "Bearer " + TOKEN) return send(res, 401, { ok: false, error: "unauthorized" });
  if (req.method !== "GET") return send(res, 405, { ok: false, error: "read_only_bridge" });

  try {
    if (req.url === "/status") {
      const [interfaces, routes] = await Promise.all([routerGet("interface"), routerGet("ip/route")]);
      const wireguard = interfaces.filter(x => x.type === "wireguard").map(x => ({ name: x.name, running: x.running === "true", disabled: x.disabled === "true", rx: x["rx-byte"], tx: x["tx-byte"] }));
      const openvpn = interfaces.filter(x => x.type === "ovpn-out").map(x => ({ name: x.name, running: x.running === "true", disabled: x.disabled === "true" }));
      const defaults = routes.filter(x => x["dst-address"] === "0.0.0.0/0").map(x => ({ gateway: x.gateway, active: x.active === "true", disabled: x.disabled === "true", routingTable: x["routing-table"] }));
      return send(res, 200, { ok: true, router: ROUTER, wireguard, openvpn, defaultRoutes: defaults, readOnly: true });
    }
    return send(res, 404, { ok: false, error: "not_found" });
  } catch (error) {
    return send(res, 502, { ok: false, error: "router_unreachable", message: error.message });
  }
});

server.listen(PORT, "127.0.0.1", () => console.log("MikroTik bridge listening on 127.0.0.1:" + PORT));
