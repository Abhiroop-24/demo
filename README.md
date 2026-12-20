# Archana — a private screening

A one-page scrolling film for Archu, screening on 21.12.

## Development

You need Node.js 20+ and npm.

```sh
npm install
npm run dev      # http://localhost:8080
npm test         # unit tests (games, gate, polaroids, routing)
npm run lint
npm run build    # production build in .output/
```

## Hosting on GitHub Pages

Every push to `main` builds the site as static files and publishes it with
`.github/workflows/deploy.yml`. One-time setup: in the repo go to
**Settings → Pages → Build and deployment → Source** and pick **GitHub Actions**.

To try the static build locally: `npm run build:pages` (output in `dist/client`).

`npm run build` instead builds a server for Cloudflare Workers. To target another host, set
`NITRO_PRESET` (for example `node-server`, `vercel` or `netlify`) first.

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
- GSAP and Lenis
