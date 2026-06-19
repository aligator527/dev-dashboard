# DevPulse — Interactive GitHub Dev Dashboard
![screenhot](./repository/screenshot.png)

A custom, real-time GitHub dashboard for your personal account. Dark-mode-first,
motion-rich, and built with a UI/UX-competition mindset for 2026.

![tech](https://img.shields.io/badge/React-19-149eca) ![tech](https://img.shields.io/badge/Vite-8-646cff) ![tech](https://img.shields.io/badge/Tailwind-v4-38bdf8)

## Stack

- **React 19 + Vite** (with the React Compiler)
- **Tailwind CSS v4** — dark-first design tokens in `oklch`, glass surfaces, ambient aurora
- **shadcn-style primitives** built on the unified `radix-ui` package
- **Lucide React** icons + **Framer Motion** for transitions, drag-and-drop and micro-interactions
- **Recharts** for interactive analytics (lazy-loaded into its own chunk)
- **GitHub REST API** for live user, repo, commit, PR and Actions data

## Features
![screenshot2](./repository/screenshot2.png)

### Layout & modular architecture
- **Top navigation** — ⌘K command palette search, quick-create (repo / gist / issue), live status, theme toggle, profile menu.
- **Collapsible left sidebar** — Workspace, Repositories, Pull Requests, Issues, Team Insights (animated active indicator, mobile drawer).
- **Grid workspace** — drag-and-drop widgets; layout persists to local storage.

### Core interactive widgets
- **Activity Heatmap Matrix** — a full year of contributions with a 3D hover tilt; each cell reveals exact commit counts, PRs, reviews and issues.
- **CI/CD Pipeline Canvas** — a live node graph of GitHub Actions runs; failed stages glow, with one-click re-run and a logs panel.
- **Pull Request & Review Hub** — PRs grouped by priority, mergeability checks, reviewer stacks, inline commenting and direct review links.
- **Developer Analytics** — commit velocity, code churn and language distribution, filterable by date range and repository.

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
```

Open **Settings** (profile menu or the warning banner) to point the dashboard at any
GitHub username. A **personal access token** is optional — it removes rate limits and
unlocks private data, and is stored only in your browser's local storage.

Without a reachable account (or when rate-limited) the dashboard gracefully renders a
rich **demo dataset** so every widget stays interactive.

## Scripts

| Command           | Description                          |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Start the Vite dev server            |
| `npm run build`   | Type-check and build for production   |
| `npm run preview` | Preview the production build          |
| `npm run lint`    | Run ESLint                           |
