# AGENTS.md

Frontend-only, read-only research map: React 19 + TypeScript 7 + Vite 8 + React Flow 13 (`@xyflow/react`). Static GitHub Pages deploy; no backend, database, tests, linter or formatter.

## Commands

- `npm install` then `npm run dev`
- `npm test` — layout regression tests plus JSON data validation; needs Node 22.6+ for direct TypeScript execution.
- `npm run build` — validates the JSON data first, then runs `tsc -b`, `vite build` and JSON minification. There is no separate typecheck or lint script.
- `npm run preview` to check the production build.

Node >= 22.6 (CI uses 22). Direct dependencies use caret ranges; keep react and react-dom on the same major (currently 19), and pair `@vitejs/plugin-react` with the installed Vite major. Upgrades are allowed — run `npm run build` to verify after any bump.

## Architecture

- `src/App.tsx` contains almost all logic: data load, filtering, graph layout, edges, panels, theme.
- Node positions are computed at runtime by `arrangeComponents` / `packWithoutOverlap` from component IDs. The `position` field in the data schema is ignored — to change placement, edit the packing constants (`NODE_W`, `NODE_H`, `NODE_GAP`, radii) in `App.tsx`, not the JSON.
- Edges are routed by `nearestHandles` to fixed handle IDs in `src/nodes/ResearchNode.tsx` (`source-top|right|bottom|left`, `target-*`). Renaming handles silently breaks edge rendering.
- `<ReactFlow key={filter + query}>` remounts the canvas whenever the filter or search changes, which resets zoom/pan.

## Research data

- All content lives in `public/research/mong-caregiver-burden-research.json`; the path is hardcoded as `PROJECT_FILE` in `src/App.tsx`.
- Schemas are Zod definitions in `src/types.ts`. `scripts/validate-json.mjs` rejects invalid data, duplicate ids, and dangling `connections[].source/target` or `sourceIds` references. It runs during `npm test` and `npm run build` (and therefore in CI before deploy); the browser trusts the deployed JSON and does not re-validate.
- `vite.config.ts` sets `base: './'` for GitHub Pages; relative asset paths work for project sites and custom domains.
- Layout logic (node packing, handle selection, card arrangement) lives in `src/layout.ts`, tested by `scripts/layout.test.ts`. Node size constants (`NODE_W`, `NODE_H`) live there and must stay in sync with the `.research-node` CSS size.

## Repo conventions

- `README.md` is the project's backlog: roadmap items are removed when finished, so update it alongside completed work. Don't rewrite the roadmap wholesale.
- Everything under `public/` is published. Never add confidential or unpublished research.
