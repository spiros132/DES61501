# AGENTS.md

Frontend-only, read-only research map: React 19 + TypeScript 7 + Vite 8 + React Flow 13 (`@xyflow/react`). Static GitHub Pages deploy; no backend, database, tests, linter or formatter.

## Commands

- `npm install` then `npm run dev`
- `npm run build` — the only verification step. Runs `tsc -b` then `vite build`; there is no separate typecheck, lint or test script.
- `npm run preview` to check the production build.

Node >= 20.19 (CI uses 22). Direct dependencies use caret ranges; keep react and react-dom on the same major (currently 19), and pair `@vitejs/plugin-react` with the installed Vite major. Upgrades are allowed — run `npm run build` to verify after any bump.

## Architecture

- `src/App.tsx` contains almost all logic: data load, filtering, graph layout, edges, panels, theme.
- Node positions are computed at runtime by `arrangeComponents` / `packWithoutOverlap` from component IDs. The `position` field in the data schema is ignored — to change placement, edit the packing constants (`NODE_W`, `NODE_H`, `NODE_GAP`, radii) in `App.tsx`, not the JSON.
- Edges are routed by `nearestHandles` to fixed handle IDs in `src/nodes/ResearchNode.tsx` (`source-top|right|bottom|left`, `target-*`). Renaming handles silently breaks edge rendering.
- `<ReactFlow key={filter + query}>` remounts the canvas whenever the filter or search changes, which resets zoom/pan.

## Research data

- All content lives in `public/research/mong-caregiver-burden-research.json`; the path is hardcoded as `PROJECT_FILE` in `src/App.tsx`.
- Schemas are Zod definitions in `src/types.ts`. `loadProject` in `src/data.ts` rejects invalid data and dangling `connections[].source/target` or `sourceIds` references at runtime. Validation errors surface only in the browser console, so check it after editing the JSON.
- `loadProjectIndex` expects `public/research/index.json`, which does not exist and is unused.
- `vite.config.ts` sets `base: './'` for GitHub Pages. CI passes `VITE_BASE` but the config never reads it — setting that env var has no effect.

## Repo conventions

- `README.md` is the project's backlog: roadmap items are removed when finished, so update it alongside completed work. Don't rewrite the roadmap wholesale.
- Everything under `public/` is published. Never add confidential or unpublished research.
