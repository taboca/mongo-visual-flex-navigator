# DB Flow
[Author site: www.mgalli.com](http://www.mgalli.com)

UI + API project for managing Weplex database flows. Runs locally with Vite for the frontend and Express for the backend, both targeting Node 20+.

## Introduction (SCQA)
- **Situation:** Teams need a visual, low-friction way to browse and tweak Mongo data without diving into shell commands.
- **Complication:** Typical admin UIs are rigid, slow, or opinionated, making quick experiments or content tweaks painful.
- **Question:** How can we offer a flexible, developer-friendly experience for navigation and manipulation of Mongo collections?
- **Answer:** DB Flow delivers a lightweight React + Express tool focused on responsive browsing, simple edits, and adaptable flows for MongoDB.

## Getting your public IP for firewall allowlists

If a remote Mongo server or API needs your machine’s public IP (often added as `/32`), run either of these:

```bash
# Simple: prints your public IPv4
curl -4 ifconfig.me

# With extra detail (IPv4/IPv6, country, ISP)
curl https://ipinfo.io
```

`/32` is CIDR for a single IPv4 address. Example: `179.98.240.184/32` means only `179.98.240.184` is allowed—replace it with your IP from the command above when requesting firewall access.

## Running db-flows (UI + API)

Dev (hot reload + API):
- Terminal 1: `cd db-flows && node server.js` (starts Express API on 4173)
- Terminal 2: `cd db-flows && npm run dev -- --host` (Vite on 5173; proxies `/api` to 4173)
- App URL: `http://localhost:5173` (needs both terminals running)

Prod-style single process:
- `cd db-flows && npm install` (first time)
- `npm run build && npm run start`
- App + API served together on `http://localhost:4173`

### Updating the UI? Rebuild Vite
The express server serves the built assets from `dist/`. If you change the React code and are running `node server.js`, rebuild before reloading:

```bash
npm run build
node server.js
```

During development, prefer the dev/preview commands above, which hot-reload changes automatically.

## License

MIT License Copyright (c) 2025 Marcio S. Galli

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Educational Goal

This experiment helps authors, educators, and engineers see why some automated renderers produce blank thumbnails, and how loading strategy impacts perceived completeness.

Marcio’s Additional Terms

LIFE LIFE LIFE PROVIDED “AS IS” WITHOUT WARRANTIES OF ANY KIND. THE FOLLOWING TERMS AND CONDITIONS GOVERN YOUR USE OF THIS SERVICE AND ANY OTHER RELATED MATERIAL. IF YOU DO NOT AGREE TO THE TERMS AND CONDITIONS PROVIDED HERE, DO NOT USE THE SERVICE.

UNDER NO CIRCUMSTANCES, INCLUDING, BUT NOT LIMITED TO, ANY CIRCUMSTANCE, SHALL THIS SERVICE, ITS CREATOR AND/OR PARENT ENTITIES OR AFFILIATES BE LIABLE FOR ANY DIRECT OR INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES FROM THE DIRECT OR INDIRECT USE OF, OR THE INABILITY TO USE.

THIS SERVICE SHOULD NOT BE USED FOR MISSION CRITICAL APPLICATIONS, SUCH AS AIRCRAFT CONTROL, RADAR MONITORING, GLOBAL TERMONUCLEAR WAR CONTROL. LIFE, THOUGHT, CONTENT, OR ANY OTHER RELATED MATERIAL, IS SUBJECT TO FAILURE OR CHANGES WITHOUT PRIOR NOTICE. THIS AGREEMENT IS EFFECTIVE TIL TERMINATED BY THE SERVICE CREATOR, AT ANY TIME WITHOUT NOTICE. IN THE EVENT OF FINAL TERMINATION, YOU ARE NO LONGER AUTHORIZED TO LIVE IN, ENJOY, CREATE, MODIFY, AND EVOLVE. USE THIS AT YOUR OWN RISK AND, JUST ENJOY.

Say thanks if this helped you 💛, the bitcoin address:

bc1qd7y7d2875ujj5uzm2eufe5zjj42ps0ye6g9cq5

[Author site: www.mgalli.com](http://www.mgalli.com)
