const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const { join } = require('node:path')
const { inspect, examples, issue } = require('./isolated-study.cjs')

function directory(t) {
  const dir = fs.mkdtempSync(join(os.tmpdir(), 'reader-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

function log(cwd, content = '作業方法') {
  return [
    { type: 'session_meta', payload: { id: 'trial', cwd } },
    { type: 'response_item', payload: { role: 'developer', content: [{ text: content }] } },
    { type: 'response_item', payload: { role: 'user', content: [{ text: '初見試験' }] } },
    { type: 'turn_context', payload: { cwd, model: 'fixture', effort: 'low' } },
  ].map(row => JSON.stringify(row)).join('\n')
}

test('rejects product hints, DSL examples, missing records and resumed turns', t => {
  const dir = directory(t)
  const clean = log(dir)
  assert.equal(inspect(clean, dir).bytes, Buffer.byteLength(clean))
  for (const cue of ['markVSpec', '## Layout: desktop', 'A-Reserve', 'E-Query', '電池12本']) {
    assert.throws(() => inspect(log(dir, cue), dir), /exposure/)
  }
  for (const partial of ['', '{}', clean.replace('developer', 'other'), clean + '\n' + clean]) {
    assert.throws(() => inspect(partial, dir))
  }
})

test('rejects a different room and project instructions above the room', t => {
  const dir = directory(t)
  const room = join(dir, 'room')
  fs.mkdirSync(room)
  assert.throws(() => inspect(log(dir), room), e =>
    e.message === 'Wrong session directory' && !e.message.includes(dir))
  assert.throws(() => inspect(log(room).replace(room, dir), room), /Wrong session/)
  assert.throws(() => inspect(log(room).replace('trial', ''), room), /session ID/)
  assert.throws(() => inspect(log(room, '  '), room), /instruction text/)
  fs.writeFileSync(join(dir, 'AGENTS.md'), 'instructions')
  assert.throws(() => inspect(log(room), room), /Project/)
})

test('keeps partial examples and diffs intact, removes surrounding prose', () => {
  const example = '~~~\n  - one\n\n-- label: old\n~~~\n'
  assert.deepEqual(examples('問題\n' + example + 'ヒント\n', 1), [example])
  assert.throws(() => examples(example, 2))
  assert.throws(() => examples('~~~\n~~~\n', 1))
})

test('blocks a code mismatch before issuing any file and never overwrites', t => {
  const dir = directory(t)
  const [b, c, d] = ['b', 'c', 'd'].map(x => join(dir, x))
  for (const source of [b, c]) {
    fs.mkdirSync(source)
    for (const [i, count] of [8, 10, 5].entries()) {
      fs.writeFileSync(join(source, (i + 1) + '.txt'), ('~~~\nx\n~~~\n').repeat(count))
    }
  }
  const third = join(c, '3.txt')
  fs.writeFileSync(third, fs.readFileSync(third, 'utf8').replace('x', 'y'))
  assert.throws(() => issue(b, c, d), /Different/)
  assert(!fs.existsSync(d))
  fs.copyFileSync(join(b, '3.txt'), third)
  assert.deepEqual(issue(b, c, d).map(r => r.count), [8, 10, 5])
  assert.throws(() => issue(b, c, d), /EEXIST/)
})
