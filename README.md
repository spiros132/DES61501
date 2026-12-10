# DES61501

A frontend-only, public, read-only visual research map built with React, TypeScript, Vite and React Flow.

## Requirements

- Node.js 22.6 or newer (the included GitHub Actions workflow uses Node.js 22)
- npm 10 or newer

`npm run build` (data validation + TypeScript build + Vite) verifies the app, and `npm test` runs the layout tests plus the same data validation. Both need Node 22.6+ because they execute the TypeScript validation/tests directly.

## Dependencies and installation

Dependencies use caret ranges, so `npm install` picks up current compatible releases. React and React DOM track the same major (19); React Flow 13 supports React 18+ and pairs with Vite 8 via `@vitejs/plugin-react` 6; TypeScript 7 is the native (Go) compiler and builds in milliseconds. The previous rollup version override was removed — it was a workaround for an unavailable 4.69.2 tarball and is no longer needed. There are no pinned exact versions; after any upgrade, run the build to verify.

| Package | Version range | Role |
|---|---:|---|
| `react`, `react-dom` | `^19.3.1` | UI runtime (kept in sync) |
| `@xyflow/react` | `^13.0.3` | Interactive graph canvas |
| `lucide-react` | `^1.87.0` | Icons |
| `zod` | `^4.6.7` | Data validation (build/test time only, not shipped to the browser) |
| `vite` | `^8.4.1` | Dev server and production bundler |
| `@vitejs/plugin-react` | `^6.3.1` | React transform / Fast Refresh; supports Vite 8 |
| `typescript` | `^7.0.2` | Type checking |
| `@types/react` | `^19.3.3` | React type definitions |
| `@types/react-dom` | `^19.3.0` | React DOM type definitions |

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Research data

- All content lives in `public/research/mong-caregiver-burden-research.json`. The path is fixed as `PROJECT_FILE` in `src/App.tsx`.
- Display text lives in `public/i18n/en.json` and `public/i18n/ko.json`, keyed by component/source/connection id; the research file holds only structure and citation data. The header toggle switches language, and the choice persists in `localStorage`.
- Components use four types — `input`, `source`, `node`, `output` — and connections use `supports`, `contradicts`, `references`, `relates-to` or `derived-from`.
- The JSON files are validated at build/test time against the Zod schemas in `src/types.ts` (`scripts/validate-json.mjs`): invalid fields, duplicate ids, connections pointing at missing components, or `sourceIds` pointing at missing sources fail `npm test` and `npm run build`, so a bad edit never deploys.
- Node positions are generated automatically at runtime, so there is no layout to maintain by hand.

## Deploy to GitHub Pages

1. Push the project to the `main` branch of a GitHub repository.
2. Open **Settings → Pages** and select **GitHub Actions** as the deployment source.
3. The included workflow installs dependencies and builds/deploys the `dist/` directory on every push to `main`.
4. Find the public URL in the repository's Pages settings or the deployment workflow.

Vite uses a relative asset base (`./`) so the built app works on GitHub Pages project sites and custom domains.

## Important notes

- GitHub Pages is static hosting: there is no backend, authentication, database or live collaboration.
- All files under `public/` are publicly accessible. Do not commit confidential or unpublished sensitive research.
- The site displays the supplied research data; it does not independently verify the sources or claims.
- External sources are opened in a new tab. The app does not scrape external websites.

## Roadmap

This file includes the roadmap for this repository. Whenever an item is finished, please remove it from this file.

- [ ] Optional: Have different types of themes not only light / dark theme. (We should not replace the dark / light theme but rather add more themes)

## Diagram-inspired concepts

The current project data distinguishes the three actor inputs (dog owner, veterinarian, and shelter) from evidence sources and the report’s illustrative Mong story. The story is a narrative example, not a fourth input category. It also includes concepts taken from the supplied report diagram: everyday load, tipping and breaking points, short-staffed veterinary workload, owner complaints, daily and sudden veterinary costs, limits to coping, shelter capacity, public/private funding pressures, single-person shelter operations, euthanasia pressure, and potential animal-welfare and abandonment consequences. These are represented as conceptual map nodes and relationships; the uploaded diagram is treated as content inspiration, not a visual template.

