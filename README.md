# DES61501

A frontend-only, public, read-only visual research map built with React, TypeScript, Vite and React Flow.

## Requirements

- Node.js 20 or newer (the included GitHub Actions workflow uses Node.js 22)
- npm 10 or newer

There is no test, lint or separate typecheck step. `npm run build` (TypeScript build + Vite) is the full verification.

## Dependencies and installation

Direct dependencies are pinned to exact versions to avoid unexpected major/minor updates during installation. React and React DOM are kept on the same 18.3.1 release; React Flow 12.8.5 is used with the React 18 peer API; Vite 6.0.7 is paired with `@vitejs/plugin-react` 4.3.4 (whose release notes explicitly add Vite 6 peer support). Rollup is overridden to 4.69.1, a published release, to avoid the unavailable 4.69.2 tarball reported during installation. The remaining versions are pinned to the original project versions rather than upgrading across major versions.

| Package | Pinned version | Role |
|---|---:|---|
| `react`, `react-dom` | `18.3.1` | UI runtime (kept in sync) |
| `@xyflow/react` | `12.8.5` | Interactive graph canvas |
| `lucide-react` | `0.468.0` | Icons |
| `zod` | `3.24.1` | Data validation |
| `vite` | `6.0.7` | Dev server and production bundler |
| `@vitejs/plugin-react` | `4.3.4` | React transform / Fast Refresh; supports Vite 6 |
| `typescript` | `5.7.2` | Type checking |
| `@types/react` | `18.3.18` | React type definitions |
| `@types/react-dom` | `18.3.5` | React DOM type definitions |
| `rollup` override | `4.69.1` | Vite's bundler dependency |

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
- Components use four types — `input`, `source`, `node`, `output` — and connections use `supports`, `contradicts`, `references`, `relates-to` or `derived-from`.
- On load the file is validated against the Zod schemas in `src/types.ts`. Invalid fields, connections pointing at missing components, or `sourceIds` pointing at missing sources stop the map from rendering; the details are logged to the browser console.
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

- [ ] Edit the title so that it says, "Caregiver burdens".
- [ ] Change icon to be a cloud or something similar to that.
- [ ] Remove the footer.
- [ ] If possible make the contrast between the boxes and the background a bit stronger.
- [ ] If you hover / press on a node or interconnection, highlight the immediate neighbour nodes / interconnections. This should also put these on top so that the user can see it clearly.
- [ ] Fix the github button to link correctly to the repository. The repository is `https://github.com/spiros132/DES61501`.
- [ ] Optimise the map, now when we move around the map it doesn't lag that much, but when we zoom in / out of the map it lags a lot. (Make sure that the user experience is smooth)
- [ ] Make the nodes a bit more apart, right now different interconnections / arrows are below the nodes and the user can't really see them.
- [ ] Optional: Have different types of themes not only light / dark theme. (We should not replace the dark / light theme but rather add more themes)

## Diagram-inspired concepts

The current project data distinguishes the three actor inputs (dog owner, veterinarian, and shelter) from evidence sources and the report’s illustrative Mong story. The story is a narrative example, not a fourth input category. It also includes concepts taken from the supplied report diagram: everyday load, tipping and breaking points, short-staffed veterinary workload, owner complaints, daily and sudden veterinary costs, limits to coping, shelter capacity, public/private funding pressures, single-person shelter operations, euthanasia pressure, and potential animal-welfare and abandonment consequences. These are represented as conceptual map nodes and relationships; the uploaded diagram is treated as content inspiration, not a visual template.

