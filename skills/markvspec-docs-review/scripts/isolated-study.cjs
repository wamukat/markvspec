// Facilitator only. Never copy the input log or the marker list to a reader.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { strict: assert } = require('node:assert')

const digest = value => createHash('sha256').update(value).digest('hex')
const markers = [
  /markvspec|\.vspec\.md|manual\/library|蔵書検索|予約ボタン|図書館/i,
  /## (?:Layout:|Elements|States|Actions|Business Rules)|(?:visible|hidden|disabled) when:/i,
  /\b(?:SCR-(?:BOOK|SEARCH)|A-(?:Apply|Search|Reserve|Receive)|E-(?:Query|Book|Reserve)|L-Page)\b/i,
  /2,400円|電池12本|\.codex\/visualizations/i,
]

function checkedPath(value) {
  try { return fs.realpathSync(value) } catch { throw Error('Invalid session directory') }
}

function inspect(raw, room) {
  const root = checkedPath(room)
  for (let p = root; ; p = path.dirname(p)) {
    for (const name of ['.git', 'AGENTS.md', 'AGENTS.override.md']) {
      assert(!fs.existsSync(path.join(p, name)), 'Project or instructions in reader path')
    }
    if (path.dirname(p) === p) break
  }
  const rows = raw.trim().split('\n').map(line => {
    try { return JSON.parse(line) } catch { throw Error('Invalid session record') }
  })
  const context = rows.filter(r => r.type === 'turn_context')
  assert.equal(context.length, 1, 'Need one fresh turn before revealing materials')
  const { cwd, model, effort } = context[0].payload
  const meta = rows.filter(r => r.type === 'session_meta')
  assert.equal(meta.length, 1, 'Missing or duplicate session metadata')
  const { id, cwd: start } = meta[0].payload
  assert(typeof id === 'string' && id.trim(), 'Missing session ID')
  assert(checkedPath(cwd) === root && checkedPath(start) === root, 'Wrong session directory')
  assert(model && effort, 'Missing model or reasoning setting')
  for (const role of ['developer', 'user']) {
    assert(rows.some(r => r.type === 'response_item' && r.payload.role === role &&
      Array.isArray(r.payload.content) && r.payload.content.some(c =>
        typeof c.text === 'string' && c.text.trim())), 'Missing initial instruction text')
  }
  const normalized = JSON.stringify(rows).normalize('NFKC')
  assert(!markers.some(re => re.test(normalized)), 'Possible prior exposure. Withhold materials.')
  return { session: digest(id), model, effort, bytes: Buffer.byteLength(raw), sha256: digest(raw) }
}

// Use the inspected plain-text chapters from blind-library.cjs, not the Markdown
// source, which also contains answers. No changes to partial examples or diffs.
function examples(chapter, expected) {
  const parts = chapter.split(/^~~~$/m)
  assert.equal(parts.length, 2 * expected + 1, 'Unexpected code delimiters')
  return parts.filter((_, i) => i % 2).map(s => {
    assert(s.startsWith('\n') && s.endsWith('\n') && s.trim(), 'Malformed code block')
    return '~~~' + s + '~~~\n'
  })
}

function issue(b, c, destination) {
  const chapters = [8, 10, 5].map((count, i) => {
    const file = (i + 1) + '.txt'
    const read = dir => examples(fs.readFileSync(path.join(dir, file), 'utf8'), count)
    const blocks = read(b)
    const other = read(c)
    assert(blocks.every((s, j) => s === other[j]), 'Different code in chapter ' + (i + 1))
    return { file, blocks }
  })
  fs.mkdirSync(destination, { mode: 0o700 })
  return chapters.map(({ file, blocks }) => {
    const text = blocks.join('\n')
    fs.writeFileSync(path.join(destination, file), text, { flag: 'wx', mode: 0o400 })
    return { file, count: blocks.length, sha256: digest(text) }
  })
}

if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2)
  if (mode === 'inspect' && args.length === 2) {
    console.log(JSON.stringify(inspect(fs.readFileSync(args[0], 'utf8'), args[1])))
  } else if (mode === 'examples' && args.length === 3) {
    console.log(JSON.stringify(issue(...args)))
  } else throw Error('inspect SESSION_JSONL ROOM | examples B C NEW_DIR')
}

module.exports = { inspect, examples, issue }
