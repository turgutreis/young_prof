# AGENTS.md

Instructions for AI coding agents working on the **Young Professionals EU (`sohbet-webseite`)** repository.

## 1. Git Workflow & Branching (Mandatory)

- **Source branch**: Always branch from the latest **`develop`**, never from `main`.
  ```bash
  git checkout develop
  git pull origin develop
  git checkout -b <type>/<short-description>
  ```
- **Never commit or push directly to `main` or `develop`.**
- **Branch naming**:
  - `feat/<slug>` — new features
  - `fix/<slug>` — bug fixes
  - `refactor/<slug>` — code restructuring without behavior change
  - `chore/<slug>` — docs, config, dependencies, tooling
- **Merging**:
  - Merge `feat/*`, `fix/*`, `refactor/*`, and `chore/*` into **`develop`** (via Pull Request preferred).
  - Every push to `develop` automatically updates the Vercel Preview environment.
  - Only merge `develop` into **`main`** for an explicit release requested by a maintainer.
- **Keep commits focused and descriptive**, using Conventional Commits (e.g. `feat(ui): ...`, `fix(pdf): ...`, `chore: ...`).

## 2. Releases & Versioning

- **Do not bump version numbers** on feature or bugfix branches.
- Only when releasing `develop` → `main`:
  1. Update the version in **both** `package.json` (`"version"`) and `nuxt.config.ts` (`runtimeConfig.public.appVersion`).
  2. Follow Semantic Versioning: `MAJOR.MINOR.PATCH`.
  3. Commit as `chore: bump version to vX.Y.Z` and create an annotated Git tag `vX.Y.Z`.
  4. Fast-forward `develop` to `main` after the release so both branches stay aligned.

## 3. Build & Verification

- Before committing or opening a PR, verify the production build passes:
  ```bash
  npm run build
  ```
- Do not commit `.nuxt/`, `.output/`, `node_modules/`, or `.env` files.

## 4. Security & Secrets

- **Never hardcode** passwords, API keys, tokens, or secrets in code or config files.
- **Never store** credentials or admin passwords in `localStorage` or `sessionStorage`.
- Admin authentication uses **Supabase Auth** with HMAC-signed `HttpOnly` session cookies (`server/utils/auth.ts`, `server/utils/supabase.ts`).
- Keep environment variables documented in `.env.example` with placeholder values only.

## 5. Project Conventions

- **Tech stack**: Nuxt 3 (SSR), Vue 3 (`<script setup lang="ts">`), Vuetify 3, Cloudflare R2 (media/PDF storage), Supabase Auth, hosted on Vercel.
- **UI language**: All user-facing labels, headings, placeholders, and messages in the app must be in **Turkish**.
- **Media & PDFs**:
  - Use `<SkeletonImage />` (`components/SkeletonImage.vue`) for content images so loading states stay smooth.
  - PDF viewing uses `pdfjs-dist` `<canvas>` rendering in `components/PdfViewerModal.vue` (avoid native `<iframe>` PDF embeds, which break on mobile).
- **Keep changes scoped**: Only modify files relevant to the current task. Do not refactor unrelated sections without being asked.
- **Key directories**:
  - `pages/index.vue` — public site (Müfredat, Kütüphane, Aktiviteler, Gezi Rehberi, İletişim)
  - `pages/admin.vue` — admin dashboard
  - `components/` — reusable UI components (`SkeletonImage.vue`, `PdfViewerModal.vue`, etc.)
  - `server/api/` — Nuxt server routes (public content, admin uploads, auth, helpers)
  - `types/curriculum.ts` — shared TypeScript interfaces
  - `assets/css/main.css` — global styles and design tokens
