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
    expect(workflow).toContain('actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6')
    expect(workflow).toContain('actions/setup-node@820762786026740c76f36085b0efc47a31fe5020 # v7')
    expect(workflow).toContain('actions/configure-pages@983d7736d9b0ae728b81ab479565c72886d7745b # v5')
    expect(workflow).toContain('actions/upload-pages-artifact@7b1f4a764d45c48632c6b24a0339c27f5614fb0b # v4')
    expect(workflow).toContain('actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e # v4')
  })
})
