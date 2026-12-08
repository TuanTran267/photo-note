# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`@cubicasa/cc-photo-note` — a Vue 3 + Element Plus component library (private, published to GitHub Packages) that lets users drag-select regions on an image (or arbitrary slot content such as an SVG floor plan) and attach notes to them. The repo is both the library and a local demo app.

## Commands

The project declares `packageManager: yarn@4.7.0` (a `yarn.lock` exists), though the README uses npm; both lockfiles are tracked.

```bash
yarn dev            # Vite dev server on http://localhost:3000 — runs the demo (src/main.ts → src/demo/PhotoNoteDemo.vue)
yarn build          # Library build to dist/ (ES + UMD + photo-note.css)
yarn preview
yarn publish-package   # npm publish via dotenv (needs GITHUB_TOKEN in .env, see .env.example)
yarn publish-beta      # publish with the `beta` dist-tag; version must have a -beta.N suffix (see BETA-RELEASE.md)
```

There is no test suite, linter, or typecheck script. `scripts/` is gitignored, so `create-beta` won't work in a fresh checkout. Verify changes by running the demo.

## Architecture

- **Two entry points.** `src/index.ts` is the library entry (Vite `build.lib`): exports `PhotoNote` as a named export plus a default Vue plugin that registers it globally, and imports `src/styles/index.scss`. `src/main.ts` is only the dev demo and installs Element Plus itself. `vue` and `element-plus` are Rollup externals; `cssCodeSplit: false` plus a custom `assetFileNames` collapses all CSS into `dist/photo-note.css`.
- **`src/components/PhotoNote.vue` holds nearly all logic** (~2000 lines, `<script setup lang="ts">` + unscoped SCSS). `NotePin.vue` is a small presentational pin, loaded via `defineAsyncComponent` to work around a default-export issue.
- **Coordinate model.** Note `dimensions` (`x, y, width, height`) are stored as fractions (0–1) of the rendered content. Pixel positions for boxes/pins/the floating input are recomputed from `getBoundingClientRect()` of the image wrapper vs. the canvas element; `recalculateNotePositions` re-syncs them on resize/content changes. Any layout/CSS change to the image container can break annotation alignment — check with both portrait and landscape content.
- **Image vs. slot mode.** If `imageUrl` is provided an `<img>` is rendered; otherwise the default slot is. Orientation (`isPortraitImage`) comes from `naturalWidth/Height` for images; for slot content it falls back to SVG `viewBox` → nested `<img>` → bounding box. Portrait/landscape sizing styles live in `src/styles/index.scss`.
- **Parent control via template ref.** `defineExpose` exposes `showInput`, `showTempPin`, `selection`, `isSelecting`, `recalculateNotePositions`, and `resetState()`; consumers rely on these, so treat them as public API. Events: `submit`, `cancel`, `box-click`.
- **Note types/filtering.** Notes have `type: 'customer' | 'internal'` (different gradients); `visibleTypes` filters them, but a note in edit mode stays visible (dashed orange border) and keeps its original index/number.

## Gotchas

- `src/types/index.d.ts` is the hand-written public type surface, shipped as-is (it's in `files` and the `types` export condition). It is not generated from the SFC, so update it whenever props, events, the `Note` shape, or `defineExpose` change in `PhotoNote.vue`.
- `submit` deliberately has two payloads: the full `Note[]` when creating, the trimmed text `string` when editing. Consumers depend on this; changing it is a breaking change.
- Inside `PhotoNote.vue`, `selectedNote` is the index into the full `notes` array, while `v-for` over `filteredNotes` gives filtered indices — use `getOriginalIndex(note)` to compare.
- When releasing, bump `version` in `package.json` and add a Changelog entry to `README.md` (the README is the user-facing doc for props/events/CSS variables — update it when the API changes).
