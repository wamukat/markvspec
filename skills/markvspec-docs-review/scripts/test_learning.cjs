const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {fixtures, observe} = require('./learning.cjs')

test('generate distinct controls without changing the response reference', () => {
  const cases = fixtures(fs.readFileSync(__dirname + '/../../../docs-site/public/manual-files/library/07/book.vspec.md', 'utf8'))
  for (const source of Object.values(cases)) assert.match(source, /response: A-Apply\.P1\.response/)
  assert.match(cases.both, /action: A-Appl\n/)
  assert.match(cases.both, /hidden when: failed/)
  assert.doesNotMatch(cases.start, /- ready\n- failed/)
})

test('separate invisible retry from missing start, reject incomplete evidence', () => {
  const text = `SCR-ENTRY
状態比較
ready★ 初期
E-Book · E-Apply
waiting
E-Book · E-Apply 無効
done
E-Book
failed
E-Book · E-Apply
アクション詳細
A-Apply 予約を送る
遷移元
ready, failed
処理
診断
なし。`
  assert.deepEqual(observe(text), [false,false,false])
  assert.deepEqual(observe(text.replace('ready, failed','ready')), [false,false,true])
  assert.deepEqual(observe(text.replace('failed\nE-Book · E-Apply','failed\nE-Book')), [false,true,false])
  for (const key of ['SCR-ENTRY','状態比較','遷移元','診断']) assert.throws(() => observe(text.replace(key,'')))
})
