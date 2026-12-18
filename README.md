# alanmarcero.com

Personal website for Alan Marcero, hosting free synthesizer patch banks, audio plugins, music releases, and a contact form.

Live site: [alanmarcero.com](https://alanmarcero.com)

![alanmarcero.com home page](docs/screenshots/preview.png)

## Pages

| Route | Description |
| --- | --- |
| `/` (and `/patches`) | Free synthesizer patch banks (Prophet 08/Rev2, Nord Lead 3, Virus TI, Roland SH-01A, Alesis A6 Andromeda, Roland JP-8000/8080, Moog Slim/Little Phatty, Nord Lead 2/2X, Roland JP-08, Waves CODEX, and Audio Demo MIDIs), searchable catalog, YouTube demos, direct `.zip` downloads, and the Compatible Instruments table. |
| `/plugins` | [OpenVST Manager](https://github.com/alanmarcero/alan-m-OpenVSTManager-releases/releases/latest) download and the full catalog of 35 audio plugins (13 drums and effects, 6 clean-room synths, 14 hardware-level synth ROM emulators, and 2 Winamp Classic ports), with live GitHub release tags and expandable release notes. |
| `/music` | Original tracks and remixes pulled from YouTube, with client-side search and embedded playback. |
| `/contact` | Contact form backed by AWS SES with browser proof-of-work spam filtering. |

## Screenshots

### Patch banks and Compatible Instruments (`/patches`)

![Compatible Instruments table on alanmarcero.com](docs/screenshots/patches.png)

### Plugins (`/plugins`)

![Plugins page on alanmarcero.com showing OpenVST Manager and all 35 plugins](docs/screenshots/plugins.png)

### Music (`/music`)

![Music and Remixes page on alanmarcero.com](docs/screenshots/music.png)

## Architecture

- Frontend: React 19 and Vite 7 multi-page build outputting static HTML, CSS, and JS bundles to `dist/`.
- Data modules: `src/data/patchBanks.js` defines the patch bank catalog and instrument compatibility links; `src/plugins/catalog.js` defines the 35 plugin entries and GitHub release endpoints.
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

ISC
