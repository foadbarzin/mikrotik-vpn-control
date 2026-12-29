# MikroTik VPN Control

Persian RTL PWA + Cloudflare Worker + private read-only bridge.

## Current implementation
- PWA frontend.
- Worker API gateway with APP_TOKEN and BRIDGE_TOKEN checks.
- Local bridge source under `bridge/`; it binds only to 127.0.0.1 and exposes read-only router status.
- No VPN switching is enabled yet. Router control remains read-only until status and route safety are verified.

## Router requirements
RouterOS 7.25.x supports the REST API. Enable `www-ssl` only for the bridge host/LAN, create a dedicated restricted RouterOS user, and do not expose 8728/8729 or www-ssl to the internet. Use a valid TLS certificate where possible. The bridge currently allows a self-signed certificate for the private LAN endpoint; restrict access to the Surface and replace this with certificate validation when a trusted cert is installed.

## Run bridge on Windows Surface
Install Node.js 20+. In PowerShell, from the bridge folder:
```powershell
$env:ROUTER_URL="https://192.168.100.85"
$env:ROUTER_USER="bridge-readonly"
$env:ROUTER_PASS="YOUR_ROUTEROS_PASSWORD"
$env:BRIDGE_TOKEN="A_LONG_RANDOM_SECRET"
npm install
npm start
```
Keep these values out of GitHub. The local process listens only on 127.0.0.1:8787.

## Cloudflare Tunnel
Create an authenticated Cloudflare Tunnel on the Surface and route a private hostname to `http://127.0.0.1:8787`. Protect it with Cloudflare Access. Configure Worker secrets APP_TOKEN, BRIDGE_URL (the Access-protected tunnel URL) and BRIDGE_TOKEN. Do not publish the RouterOS management service.

## API
- `GET /health`: local process health.
- `GET /status`: authenticated, read-only interface and default-route snapshot.

## Safety
This version does not modify routes, enable/disable VPN interfaces, or change firewall rules. Validate router status and failover design before adding write operations.
