# alanmarcero.com

Personal website for Alan Marcero, hosting free synthesizer patch banks, audio plugins, music releases, and a contact form.

Live site: [alanmarcero.com](https://alanmarcero.com)

![alanmarcero.com home page](docs/screenshots/preview.png)

## Pages

| Route | Description |
| --- | --- |
| `/` (and `/patches`) | Free synthesizer patch banks (Prophet 08/Rev2, Lead 3, Virus TI, SH-01A, A6 Andromeda, JP-8000/8080, Slim/Little Phatty, Lead 2/2X, JP-08, CODEX, and Audio Demo MIDIs), searchable catalog, YouTube demos, direct `.zip` downloads, and the Compatible Instruments table. |
| `/plugins` | [OpenVST Manager](https://github.com/alanmarcero/alan-m-OpenVSTManager/releases/latest) download and the full catalog of 42 audio plugins (13 drums and effects, 9 clean-room synths, 18 hardware-level synth emulators, and 2 classic desktop ports), with live GitHub release tags and expandable release notes. |
| `/music` | Original tracks and remixes pulled from YouTube, with client-side search and embedded playback. |
| `/contact` | Contact form backed by AWS SES with browser proof-of-work spam filtering. |

## Screenshots

### Patch banks and Compatible Instruments (`/patches`)

![Compatible Instruments table on alanmarcero.com](docs/screenshots/patches.png)

### Plugins (`/plugins`)

![Plugins page on alanmarcero.com showing OpenVST Manager and all 42 plugins](docs/screenshots/plugins.png)

### Music (`/music`)

![Music and Remixes page on alanmarcero.com](docs/screenshots/music.png)

## Architecture

- Frontend: React 19 and Vite 7 multi-page build outputting static HTML, CSS, and JS bundles to `dist/`.
- Data modules: `src/data/patchBanks.js` defines the patch bank catalog and instrument compatibility links; `src/plugins/catalog.js` defines the 42 plugin entries and GitHub release endpoints.
- Backend API: AWS Lambda handler in `index.ts` serves the YouTube music playlist at `/api` and routes `/api/contact` to `contact.ts` (SES delivery with origin, honeypot, fill-time, rate-limit, and 16-bit proof-of-work checks).

## Development

Requires Node.js and npm.

```bash
npm install
npm run dev
```

Common scripts from `package.json`:

| Command | Action |
| --- | --- |
| `npm run dev` | Start the Vite dev server (proxies `/api` to `https://alanmarcero.com`). |
| `npm run build` | Build production assets into `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm test` | Run the Jest and React Testing Library test suite. |
| `npm run lint` | Run ESLint across JS, JSX, and TypeScript sources. |
| `npm run build:ts` | Type-check and compile the TypeScript Lambda sources. |

## License

ISC — see [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md).
