# GitHub Pages Deployment Design

## Goal

Publish the existing offline Vue/Vite game from
`https://github.com/KindRipper/LabSimulator` at
`https://kindripper.github.io/LabSimulator/`, with automatic redeployment after
every push to the default branch.

## Repository and branch

- Add the empty GitHub repository as the `origin` remote.
- Rename the local default branch from `master` to `main` before the first push.
- Push the complete existing history; do not generate a second README, `.gitignore`,
  or unrelated bootstrap commit.

## Build configuration

- Keep the application as a static Vite build with `npm run build`.
- Set Vite's production base path to `/LabSimulator/` so built assets resolve from
  the GitHub project-site subdirectory.
- Keep local development behavior unchanged.

## Deployment workflow

- Add `.github/workflows/deploy-pages.yml` using GitHub's official Pages actions.
- Trigger on pushes to `main` and allow manual dispatch.
- Install dependencies with `npm ci`, build the project, upload `dist`, and deploy
  it through the `github-pages` environment.
- Grant only the workflow permissions required for Pages deployment.

## Verification and failure handling

- Run the full test suite and production build locally before pushing.
- Verify the built HTML references `/LabSimulator/` assets.
- Push only after the local gate passes.
- If HTTPS authentication is requested, use GitHub Credential Manager/browser
  authorization; never place a token in repository files or command output.
- After the workflow completes, verify the public Pages URL. If GitHub requires a
  one-time repository setting, select **Settings → Pages → Source: GitHub Actions**
  and rerun the workflow.

## Non-goals

- No backend, database, analytics, custom domain, or shared cloud saves.
- Each player's saves remain in that browser's local storage.
