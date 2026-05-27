# Toneme

The DNA of your voice. Toneme is a client-side React app for turning an input vector plus reusable rules into a selectable article flavor tree, then exporting minimal JSON or enriched Markdown.

## What It Does

| Area | MVP behavior |
|---|---|
| Input vector | Seed idea, goal, target time, polarity, taste, platform config, viewer config, template |
| Skeleton model | Single-source JSON AST of point nodes |
| Metadata | Fixed PVCA score containers with dynamic sub-metadata |
| Coach | Lightweight feedback ledger from edits/deletes/sentence swaps |
| Views | Source tree, design preview, markup view, selected bird's-eye view |
| Export | Minimal selected JSON and enriched Markdown |

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Docs

- [Implementation PRD](docs/article-skeleton-forge-prd.md)
- [Desktop QA screenshot](qa/desktop.png)
- [Mobile QA screenshot](qa/mobile.png)

## Current Limitations

| Limitation | Notes |
|---|---|
| No real LLM generation | MVP uses deterministic local generation behind the final AST contract. |
| No backend | State is local React state plus browser-local save. |
| No media output | Audio, B-roll, video rendering, and auto-publishing are out of MVP scope. |
