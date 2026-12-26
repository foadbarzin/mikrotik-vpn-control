# MikroTik VPN Control

Persian RTL installable PWA for monitoring and switching MikroTik VPN profiles.

## Current status
Initial PWA and Cloudflare Worker API scaffold. It does **not** yet control the router. A secure bridge reachable from the Worker must be installed/configured first. Never expose RouterOS API (8728/8729) directly to the public internet.

## Architecture
- PWA: Persian RTL interface, installable on iOS/Android/desktop.
- Cloudflare Worker: authenticated API gateway.
- Private bridge: outbound-only connection from a trusted LAN device to the Worker; talks to RouterOS locally.
- RouterOS: dedicated least-privilege account and firewall rules.

## Development
Requires Node.js 20+ and Wrangler.
```bash
npm install
npm run dev
```

## Deploy
```bash
npx wrangler deploy
```

Configure Worker secrets before enabling API operations: APP_TOKEN, BRIDGE_URL, BRIDGE_TOKEN. Do not put secrets in Git or frontend code.

## Safety
The UI shows that the bridge is not configured until a real bridge responds. VPN switching, kill switch, and live traffic must not be represented as operational until the bridge and router-side commands have been tested.