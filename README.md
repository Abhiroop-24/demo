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

The build targets Cloudflare Workers by default. To build for another host, set
`NITRO_PRESET` (for example `node-server`, `vercel` or `netlify`) before `npm run build`.

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
- GSAP and Lenis
