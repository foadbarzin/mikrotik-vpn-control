const json = (data, status = 200) => new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export default { async fetch(request, env) {
 const url = new URL(request.url);
 if (url.pathname.startsWith("/api/")) {
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers:{"access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"authorization,content-type","access-control-max-age":"86400"}});
  if (!env.APP_TOKEN || request.headers.get("authorization") !== `Bearer ${env.APP_TOKEN}`) return json({ok:false,error:"unauthorized"},401);
  if (url.pathname === "/api/health") return json({ok:true,bridgeConfigured:Boolean(env.BRIDGE_URL && env.BRIDGE_TOKEN)});
  if (!env.BRIDGE_URL || !env.BRIDGE_TOKEN) return json({ok:false,error:"bridge_not_configured",message:"پل امن محلی هنوز راه‌اندازی نشده است."},503);
  const target = new URL(url.pathname.replace(/^\/api/,""),env.BRIDGE_URL);
  const method = request.method === "GET" ? "GET" : "POST";
  const body = method === "POST" ? await request.text() : undefined;
  const upstream = await fetch(target,{method,headers:{"authorization":`Bearer ${env.BRIDGE_TOKEN}`,"content-type":"application/json"},body});
  return new Response(upstream.body,{status:upstream.status,headers:{"content-type":upstream.headers.get("content-type")||"application/json","cache-control":"no-store"}});
 }
 return env.ASSETS.fetch(request);
}};