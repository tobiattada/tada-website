// Runs before each build. If a ketubah text still uses a tag that was renamed or deleted in the admin, the tag is
// skipped for that build (and named in the log) so one old tag can't stop the whole site from updating.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const file = 'src/content/ketubah-questionnaire.yaml'
const lines = readFileSync(file, 'utf8').split('\n')
const out = []
let text = ''
let changed = false
for (let i = 0; i < lines.length; i++) {
  const name = /^  - name: (.*)$/.exec(lines[i])
  if (name) text = name[1]
  if (lines[i].trimEnd() !== '    tags:') {
    out.push(lines[i])
    continue
  }
  const keep = []
  while (/^      - /.test(lines[i + 1] ?? '')) {
    const tag = lines[++i].trim().slice(2).trim().replace(/^(['"])(.*)\1$/, '$2')
    if (existsSync(`src/content/text-tags/${tag}.yaml`)) keep.push(lines[i])
    else {
      changed = true
      console.warn(`Skipped the old tag "${tag}" on the text "${text}". Choose its new tag in the admin.`)
    }
  }
  if (keep.length) out.push('    tags:', ...keep)
  else out.push('    tags: []')
}
if (changed) writeFileSync(file, out.join('\n'))
