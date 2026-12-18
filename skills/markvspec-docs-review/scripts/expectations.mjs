import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { snapshot } from './headings.mjs'

function outline(rows) {
  const lines = []
  let previous
  for (const { id, group, heading } of rows) {
    if (group !== previous) lines.push('【' + group + '】')
    lines.push(id + ' ' + heading)
    previous = group
  }
  return lines.join('\n') + '\n'
}

function inventory(ref) {
  const { revision, pages } = snapshot(ref, true)
  const menu = JSON.parse(execFileSync('git', ['show', revision + ':docs-site/src/manual.json']))
  const rows = []
  for (const [group, slugs] of Object.entries(menu)) {
    for (const slug of slugs) {
      const file = 'docs/ja/' + (slug.includes('/') ? slug : 'manual/' + slug) + '.md'
      if (!pages[file]?.length) throw Error('No headings: ' + file)
      for (const heading of pages[file]) {
        const id = rows.length + 1
        rows.push({ id, group, file, heading })
      }
    }
  }
  return { revision, rows }
}

export function prepare(ref, dir) {
  const { revision, rows } = inventory(ref)
  mkdirSync(dir)
  writeFileSync(join(dir, 'outline.txt'), outline(rows))
  writeFileSync(join(dir, 'key.json'), JSON.stringify({ revision, rows }, null, 2))
}

export function parseRows(text, count, width, labels = ['一致', '部分', '不一致', '曖昧']) {
  const entries = new Map()
  for (const line of text.replace(/\r?\n$/, '').split(/\r?\n/)) {
    const [id, ...fields] = line.split('\t').map(x => x.trim())
    const n = Number(id)
    if (!Number.isInteger(n) || n < 1 || n > count || entries.has(n) ||
        fields.length !== width - 1 || fields.some(x => !x) ||
        (width === 3 && !labels.includes(fields[0])))
      throw Error('Invalid or duplicate row: ' + id)
    entries.set(n, fields)
  }
  if (!count || entries.size !== count) throw Error('Incomplete rows: ' + entries.size + '/' + count)
  return entries
}

export function review(dir, seal) {
  const read = f => readFileSync(join(dir, f), 'utf8')
  const { revision, rows } = JSON.parse(read('key.json'))
  if (read('outline.txt') !== outline(rows)) throw Error('Changed outline')
  const predictions = parseRows(read('predictions.tsv'), rows.length, 2)
  const fixed = JSON.stringify({ revision, rows: rows.map(r => ({ ...r, prediction: predictions.get(r.id)[0] })) }, null, 2)
  if (seal) return writeFileSync(join(dir, 'sealed.json'), fixed, { flag: 'wx' })
  if (read('sealed.json') !== fixed) throw Error('Changed predictions or outline')
  const comparison = parseRows(read('comparison.tsv'), rows.length, 3)
  const counts = {}
  for (const [status] of comparison.values()) counts[status] = (counts[status] ?? 0) + 1
  return { revision, count: rows.length, counts }
}

export function checkRelease(dir, expected) {
  const result = review(dir, false)
  const key = JSON.parse(readFileSync(join(dir, 'key.json'), 'utf8'))
  if (JSON.stringify(key) !== JSON.stringify(expected)) throw Error('Different revision or incomplete menu')
  const decisions = parseRows(readFileSync(join(dir, 'decisions.tsv'), 'utf8'),
    result.count, 3, ['維持', '修正', '保留'])
  const pending = [...decisions].filter(([, [status]]) => status !== '維持').map(([id]) => id)
  if (pending.length) throw Error('Unresolved headings: ' + pending.join(', '))
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, first, second] = process.argv
  if (mode === 'prepare') prepare(first, second)
  else if (mode === 'release') console.log(JSON.stringify(checkRelease(second, inventory(first))))
  else if (mode === 'seal') review(first, true)
  else if (mode === 'check') console.log(JSON.stringify(review(first, false)))
  else throw Error('Use prepare REF NEW_DIR, seal DIR check DIR or release REF DIR')
}
