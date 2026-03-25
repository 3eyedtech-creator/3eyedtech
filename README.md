# 3eyedtech

Interactive visualizations that make complex systems easier to learn. This repository hosts the **3eyedtech** web hub and its learning apps.

**Repository:** [github.com/3eyedtech-creator/3eyedtech](https://github.com/3eyedtech-creator/3eyedtech)

## What’s inside

| Route | Description |
|--------|-------------|
| **`/`** | Landing page with project cards for each visualization (brand: **3eyedtech**). |
| **`/gpgpu`** | **GPGPU Architecture Explorer** — CUDA execution model, GPU specs (H100, A100, RTX), thread hierarchy, SM architecture, memory hierarchy, performance (roofline, occupancy), CPU vs GPU, guided tour, quiz, and reference glossary. |

The GPGPU experience is a Next.js port of the reference design in `gpu_explorer.html`.

## Tech stack

- [Next.js](https://nextjs.org) (App Router), React 19, TypeScript  
- Styling: Tailwind CSS 4 + custom CSS in `src/app/globals.css`  
- Tests: [Vitest](https://vitest.dev) + Testing Library  

## Getting started

Install dependencies:

```bash
npm install
```

Run the dev server (uses Webpack for stable file watching on some Windows setups):

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the landing page, or [http://localhost:3000/gpgpu](http://localhost:3000/gpgpu) for the GPGPU explorer.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production server (after `build`) |
| `npm run lint` | ESLint |
| `npm run test` | Vitest (unit tests) |

## Project layout (high level)

```
src/app/
  page.tsx          # Landing (3eyedtech hub)
  gpgpu/page.tsx    # GPGPU Architecture Explorer
  globals.css       # Shared + app-specific styles
src/components/tabs/  # Tab panels (CPU vs GPU, tour, quiz, reference, warp timeline, …)
src/lib/              # Data: GPUs, kernels, memory, tour, quiz, reference
```

## Deploy

You can deploy on [Vercel](https://vercel.com) or any host that supports Next.js. Connect the GitHub repo and set the framework to Next.js; the app builds with `npm run build`.

---

Built with [Next.js](https://nextjs.org).
