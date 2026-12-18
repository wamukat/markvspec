import test from 'node:test'
import assert from 'node:assert/strict'
import { check, outline, hasPeers, snapshot, verifyScope } from './headings.mjs'

function result(revision, scores = [2, 2], lines = ['h1 Title', 'h2 A', 'h2 B']) {
  return { revision, pages: { doc: { lines, reading: 'Summary', reason: 'Evidence', scores, verification: 'Compared', finding: false, progression: [1, 'Explained before use'] } } }
}

test('skip front matter, examples and comments, retain depth', () => {
  assert.deepEqual(outline('---\na: b\n---\n# Title\n\n~~~md\n## States\n~~~\n<!-- # X -->\n## Use **this**'), ['h1 Title', 'h2 Use **this**'])
  assert.equal(hasPeers(['h1 Main', 'h2 X', 'h3 A']), false)
  assert.equal(hasPeers(['h1 Main', 'h2 X', 'h3 A', 'h2 Y']), true)
})
test('missing observations and invalid exclusions block', () => {
  const r = result('a')
  assert.throws(() => check([r, { revision: 'b', pages: {} }]))
  assert.throws(() => check([result('a', [2, null])]))
  assert.deepEqual(check([result('a', [2, null], ['h1 Only'])]), [])
  r.pages.doc.progression[0] = 0
  assert.equal(check([r])[0][2], 'prerequisite')
  r.pages.doc.progression[0] = 1
  r.pages.doc.finding = true
  assert.equal(check([r])[0][2], 'mismatch')
  delete r.pages.doc.reading
  assert.throws(() => check([r]))
})
test('check both baselines, even with a decision', () => {
  const r = result('c', [1, 2])
  assert.equal(check([r]).length, 1)
  r.pages.doc.decision = 'Reader verified'
  assert.deepEqual(check([r]), [])
  assert.deepEqual(check([result('a'), result('b', [1, 2]), r]), [['doc', 0, 'decline']])
  assert.equal(check([result('a', [2, 0])])[0][2], 'failure')
  assert.deepEqual(check([result('a', [0, 1]), result('b')]), [])
})

test('current Japanese edition rejects missing pages or archived substitutes', () => {
  const {pages} = snapshot('9ea79329', true)
  assert.equal(Object.keys(pages).length, 26)
  verifyScope(pages, pages)
  const incomplete = { ...pages }
  delete incomplete['docs/ja/manual/checks.md']
  assert.throws(() => verifyScope(pages, incomplete), /missing docs\/ja\/manual\/checks/)
  incomplete['docs/ja/guide/validation.md'] = []
  assert.throws(() => verifyScope(pages, incomplete), /extra docs\/ja\/guide/)
})
