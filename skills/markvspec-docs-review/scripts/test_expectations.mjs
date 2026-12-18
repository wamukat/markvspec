import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { checkRelease, parseRows, review } from './expectations.mjs'

test('expect one meaningful decision per number even with identical heading names', () => {
  for (const data of ['1\t一致\t根拠', '1\t一致\t根拠\n1\t部分\t差', '2\t一致\t根拠\n1\t不明\t差',
    '1\t部分\t\n2\t一致\t根拠', '1\t一致\t根拠\n3\t一致\t根拠'])
    assert.throws(() => parseRows(data, 2, 3))
})
test('compare by id, reject rewriting predictions after seeing the body', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mvs-expect-'))
  const put = (file, value) => writeFileSync(join(dir, file), value)
  try {
    put('key.json', JSON.stringify({revision: 'example', rows: [{id: 1, group:'組', heading:'h1 題'}, {id: 2, group:'組', heading:'h2 節'}]}))
    put('predictions.tsv', '2\t前提\n1\t手順\n')
    const original = '【組】\n1 h1 題\n2 h2 節\n'
    put('outline.txt', original.replace('題','別'))
    assert.throws(() => review(dir, true), /Changed outline/)
    put('outline.txt', original)
    review(dir, true)
    assert.throws(() => review(dir, true))
    put('comparison.tsv', '1\t部分\t手順の前提なし\n2\t一致\t対象と版を明示\n')
    assert.deepEqual(review(dir, false).counts, {部分: 1, 一致: 1})
    const key = JSON.parse(readFileSync(join(dir, 'key.json'), 'utf8'))
    for (const bad of ['1\t維持\t根拠', '1\t維持\t理由\n2\t保留\t未確認', '1\t修正\t不足\n2\t維持\t理由']) {
      put('decisions.tsv', bad)
      assert.throws(() => checkRelease(dir, key))
    }
    put('decisions.tsv', '1\t維持\t親節で説明済み\n2\t維持\t対象が一致')
    assert.equal(checkRelease(dir, key).count, 2)
    assert.throws(() => checkRelease(dir, {...key, revision: 'another'}), /Different/)
    assert.throws(() => checkRelease(dir, {...key, rows: key.rows.slice(1)}), /Different/)
    put('predictions.tsv', '1\t別の手順\n2\t前提')
    assert.throws(() => review(dir, false), /Changed/)
  } finally {
    rmSync(dir, {recursive:true})
  }
})
