// Run from the repository root. Only the shuffled arrays go to the reader.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { unified } from 'unified'
import parse from 'remark-parse'
import frontmatter from 'remark-frontmatter'

const parser = unified().use(parse).use(frontmatter, ['yaml'])
const home = 'docs-site/src/pages/index.astro'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32e6 })

export function outline(source) {
  return parser.parse(source).children.filter(n => n.type === 'heading')
    .map(n => 'h' + n.depth + ' ' + n.children.map(c =>
      source.slice(c.position.start.offset, c.position.end.offset)).join(''))
}

export function snapshot(ref, currentJa = false) {
  const revision = git('rev-parse', '--verify', ref + '^{commit}').trim()
  const paths = git('ls-tree', '-r', '--name-only', revision).split('\n').filter(p =>
    /^docs\/(ja|en)\/(?!maintainers\/).*\.md$|^README(\.ja)?\.md$|^(packages\/vscode-extension|examples(?:\/.*)?)\/README\.md$/.test(p))
  const menu = 'docs-site/src/manual.json'
  const pages = {}
  if (git('ls-tree', '--name-only', revision, '--', menu).trim()) {
    const groups = JSON.parse(git('show', revision + ':' + menu))
    const current = Object.values(groups).flat().map(slug =>
      'docs/ja/' + (slug.includes('/') ? slug : 'manual/' + slug) + '.md')
    if (!current.length || new Set(current).size !== current.length)
      throw Error('Missing or duplicate Japanese menu entries')
    const others = currentJa ? [] : paths.filter(path => !path.startsWith('docs/ja/'))
    paths.splice(0, paths.length, ...others, ...current)
  } else if (currentJa) throw Error('No Japanese menu in ' + revision)
  for (const path of paths) pages[path] = outline(git('show', revision + ':' + path))
  if (!currentJa) pages[home] = Array.from(git('show', revision + ':' + home)
    .matchAll(/<(h[1-6])\b[^>]*>([^<]+)<\/\1>/g), m => m[1] + ' ' + m[2])
  return { revision, pages }
}

export function verifyScope(expected, submitted) {
  const missing = Object.keys(expected).filter(k => !Object.hasOwn(submitted, k))
  const extra = Object.keys(submitted).filter(k => !Object.hasOwn(expected, k))
  if (missing.length || extra.length)
    throw Error('Japanese menu mismatch: missing ' + missing.join(', ') + ' / extra ' + extra.join(', '))
}

export function hasPeers(lines) {
  const stack = [], seen = new Set()
  for (const [i, line] of lines.entries()) {
    const depth = Number(line[1])
    stack.length = depth
    const key = stack.join('/')
    if (seen.has(key)) return true
    seen.add(key)
    stack.push(i)
  }
  return false
}

export function check(rounds) {
  if (!rounds.length || rounds.length > 3 || new Set(rounds.map(r => r.revision)).size !== rounds.length)
    throw Error('Expected one to three distinct revisions')
  const keys = Object.keys(rounds[0].pages).sort()
  if (!keys.length) throw Error('Empty scope')
  const issues = []
  for (const r of rounds) {
    if (!r.revision || JSON.stringify(keys) !== JSON.stringify(Object.keys(r.pages).sort()))
      throw Error('Check scope, moves and missing pages')
    for (const k of keys) {
      const { lines, reading, scores, reason, verification, progression } = r.pages[k]
      if (typeof r.pages[k].finding !== 'boolean' || !Array.isArray(progression) || progression.length !== 2 || ![0, 1].includes(progression[0]) ||
          ![reading, reason, verification, progression[1]].every(x => typeof x === 'string' && x.trim()) ||
          !Array.isArray(lines) || !lines.length || !Array.isArray(scores) || scores.length !== 2)
        throw Error('Incomplete evidence for ' + k)
      for (const [axis, score] of scores.entries()) {
        const na = axis === 1 && !hasPeers(lines)
        if (na ? score !== null : ![0, 1, 2].includes(score)) throw Error('Invalid score for ' + k)
      }
    }
  }
  for (const k of keys) {
    const last = rounds.at(-1).pages[k]
    if (last.finding) issues.push([k, 'verification', 'mismatch'])
    if (!last.progression[0]) issues.push([k, 'progression', 'prerequisite'])
    for (const axis of [0, 1]) {
      const values = rounds.map(r => r.pages[k].scores[axis])
      if (values.at(-1) === 0) issues.push([k, axis, 'failure'])
      else if ((values.at(-1) === 1 || values.some(x => (x === null) !== (values.at(-1) === null))) &&
               !(typeof last.decision === 'string' && last.decision.trim())) issues.push([k, axis, 'review'])
      if (values.some(x => x !== null && values.at(-1) !== null && x > values.at(-1)))
        issues.push([k, axis, 'decline'])
    }
  }
  return issues
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const currentJa = process.argv.includes('--current-ja')
  const [command, ...args] = process.argv.slice(2).filter(arg => arg !== '--current-ja')
  if (command === 'extract' && args.length === 1) console.log(JSON.stringify(snapshot(args[0], currentJa), null, 2))
  else if (command === 'check') {
    const rounds = args.map(p => JSON.parse(readFileSync(p, 'utf8')))
    const issues = check(rounds)
    for (const r of rounds) {
      const actual = snapshot(r.revision, currentJa)
      if (currentJa) verifyScope(actual.pages, r.pages)
      for (const [k, row] of Object.entries(r.pages))
        if (JSON.stringify(actual.pages[k]) !== JSON.stringify(row.lines)) throw Error('Outline mismatch ' + k)
    }
    console.log(JSON.stringify(issues))
    process.exitCode = issues.length ? 1 : 0
  } else throw Error('Use extract [--current-ja] REF or check [--current-ja] INITIAL.json [PREVIOUS.json] [FINAL.json]')
}
