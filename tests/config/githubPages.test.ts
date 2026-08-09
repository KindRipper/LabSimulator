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
    expect(workflow).toContain('actions/checkout@v6')
    expect(workflow).toContain('actions/setup-node@v7')
    expect(workflow).toContain('actions/configure-pages@v5')
    expect(workflow).toContain('actions/upload-pages-artifact@v4')
    expect(workflow).toContain('actions/deploy-pages@v4')
  })
})
