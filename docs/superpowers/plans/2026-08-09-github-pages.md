# GitHub Pages Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish LabSimulator at `https://kindripper.github.io/LabSimulator/` and redeploy it automatically after every push to `main`.

**Architecture:** Vite emits a static `dist` bundle with the repository subpath as its production base. A GitHub Actions Pages workflow builds and deploys that bundle; the existing local repository is renamed to `main` and pushed to the empty GitHub repository.

**Tech Stack:** Vue 3, TypeScript, Vite, Vitest, GitHub Actions, GitHub Pages

## Global Constraints

- Remote repository: `https://github.com/KindRipper/LabSimulator.git`.
- Public URL: `https://kindripper.github.io/LabSimulator/`.
- Production base path: `/LabSimulator/`.
- Default branch: `main`.
- Build command: `npm run build`; deployment artifact: `dist`.
- Never place credentials or tokens in files, commits, or command output.
- Preserve browser-local saves; add no backend, analytics, custom domain, or shared saves.

---

### Task 1: Configure and verify the Pages build

**Files:**
- Create: `tests/config/githubPages.test.ts`
- Modify: `vite.config.ts`
- Create: `.github/workflows/deploy-pages.yml`

**Interfaces:**
- Consumes: existing `npm run build` and Vite `dist` output.
- Produces: a static bundle rooted at `/LabSimulator/` and an automatic Pages workflow triggered by `main`.

- [ ] **Step 1: Write the failing configuration contract**

Create `tests/config/githubPages.test.ts`:

```ts
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import viteConfig from '../../vite.config'

describe('GitHub Pages deployment', () => {
  it('builds assets under the repository project path', () => {
    expect(viteConfig).toMatchObject({ base: '/LabSimulator/' })
  })

  it('deploys dist from main with the official Pages actions', () => {
    const workflowPath = resolve('.github/workflows/deploy-pages.yml')
    expect(existsSync(workflowPath)).toBe(true)
    const workflow = readFileSync(workflowPath, 'utf8')
    expect(workflow).toContain("branches: ['main']")
    expect(workflow).toContain('npm ci')
    expect(workflow).toContain('npm run build')
    expect(workflow).toContain("path: './dist'")
    expect(workflow).toContain('actions/deploy-pages@')
  })
})
```

- [ ] **Step 2: Run the test and confirm RED**

Run: `npm.cmd run test:run -- tests/config/githubPages.test.ts`

Expected: FAIL because `vite.config.ts` has no `/LabSimulator/` base and the workflow does not exist.

- [ ] **Step 3: Configure Vite and the workflow**

Add `base: '/LabSimulator/'` to `defineConfig()` in `vite.config.ts`.

Create `.github/workflows/deploy-pages.yml` with:

```yaml
name: Deploy GitHub Pages

on:
  push:
    branches: ['main']
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825a76410c181273ba90b1 # v7
      - uses: actions/setup-node@820762786026740c76f36085b0efc47a31fe5020 # v7
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/configure-pages@45bfe0192ca1faeb007ade9deae92b16b8254a0d # v6
      - uses: actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9 # v5
        with:
          path: './dist'
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@cd2ce8c7412a3c822fba905e8c8f067250dcc443 # v5
```

- [ ] **Step 4: Verify GREEN and the production artifact**

Run:

```powershell
npm.cmd run test:run -- tests/config/githubPages.test.ts
npm.cmd run test:run
npm.cmd run build
rg -n '/LabSimulator/assets/' dist/index.html
git diff --check
```

Expected: all tests and build pass; `dist/index.html` references `/LabSimulator/assets/`; diff-check is clean.

- [ ] **Step 5: Commit**

```powershell
git add vite.config.ts .github/workflows/deploy-pages.yml tests/config/githubPages.test.ts
git commit -m "ci: deploy the game to GitHub Pages"
```

---

### Task 2: Connect, push, and verify the public site

**Files:**
- No product files changed.

**Interfaces:**
- Consumes: the committed Pages workflow and static build from Task 1.
- Produces: remote branch `origin/main` and the public Pages URL.

- [ ] **Step 1: Confirm the local release state**

Run:

```powershell
git status --short
git branch --show-current
git log -1 --oneline
```

Expected: clean status and current branch `master` before its one-time rename.

- [ ] **Step 2: Rename the default branch and add the remote**

Run:

```powershell
git branch -M main
git remote add origin https://github.com/KindRipper/LabSimulator.git
git remote -v
```

Expected: local branch is `main`; fetch and push URLs both match the approved repository.

- [ ] **Step 3: Push the complete history**

Run: `git push -u origin main`

Expected: Git Credential Manager may open browser authorization; after approval, `main` is created and tracks `origin/main`.

- [ ] **Step 4: Verify repository and deployment**

Run:

```powershell
git ls-remote --heads origin main
git status --short --branch
```

Then verify the Actions run and open `https://kindripper.github.io/LabSimulator/`. If Pages is not enabled, select **Repository Settings → Pages → Source: GitHub Actions**, rerun the workflow, and verify the URL again.

- [ ] **Step 5: Record the result**

Report the pushed commit, Actions outcome, public URL, and whether the user had to enable the one-time Pages setting. Do not claim publication until the URL returns a successful response.
