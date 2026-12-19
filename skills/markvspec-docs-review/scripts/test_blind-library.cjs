const assert = require('node:assert/strict')
const { test } = require('node:test')
const fs = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { extract, prepare } = require('./blind-library.cjs')

const example = '<pre><code>' + ['first', '\n', '  - second'].map(line =>
  '<div class="ec-line"><div class="code"><span>' + line + '</span></div></div>'
).join('') + '</code></pre>'
const hidden = '<details open><summary>ヒント</summary><p>秘密</p>' + example + '</details>'
function page(content) {
  return '<main><h1>題</h1><section class="sl-markdown-content">' + content + '</section></main>'
}

test('plain text removes answers, attributes, other UI and links, retaining indentation', () => {
  const { text, removed, blocks } = extract(page(hidden + '<figure class="library-pair">図の説明</figure>' +
    '<p data-copy="秘密">設問<a href="/manual-files/秘密">の続き</a></p>' +
    '<script>秘密</script><aside hidden>秘密</aside><button>秘密</button>' + example))
  assert.equal(text, '題\n\n設問の続き\n\n~~~\nfirst\n\n  - second\n~~~')
  assert.equal(removed, 1)
  assert.equal(blocks, 1)
})

test('unexpected markup and exposed examples stop preparation', () => {
  assert.throws(() => extract(page('<pre>code</pre>')), /line markup/)
  for (const leak of ['完成例', 'https://example.org', '/manual-files/test']) {
    assert.throws(() => extract(page('<p>' + leak + '</p>')), /answer/)
  }
})

test('issue only the inspected bytes to a fresh directory', t => {
  const root = fs.mkdtempSync(join(tmpdir(), 'library-review-'))
  t.after(() => fs.rmSync(root, { recursive: true }))
  const write = (n, content) => fs.writeFileSync(join(root, n + '.html'), page(content))
  const first = hidden.repeat(3) + example.repeat(8)
  write('library', first)
  write('library-search', hidden.repeat(3) + example.repeat(10))
  write('library-deliver', hidden.repeat(4) + example.repeat(5))
  const { digest } = prepare(root, join(root, 'inspect'))
  const dir = join(root, 'student')
  write('library', first + '<p>未確認の追記</p>')
  assert.throws(() => prepare(root, dir, digest), /Unreviewed/)
  assert.equal(fs.existsSync(dir), false)
  write('library', first.replaceAll('details', 'div'))
  assert.throws(() => prepare(root, dir, digest), /structure/)
  write('library', first)
  prepare(root, dir, digest)
  assert.deepEqual(fs.readdirSync(dir).sort(), ['1.txt', '2.txt', '3.txt'])
  assert.throws(() => prepare(root, dir, digest), { code: 'EEXIST' })
})

test('keep step numbers, nested bullets and numbering resets', () => {
  const {text} = extract(page('<ol start="2"><li>続き<ul><li>補足</li></ul></li>' +
    '<li>条件</li><li value="6">末尾</li></ol><ol><li>別の手順</li></ol>'))
  assert.match(text, /2\. 続き\n・補足\n3\. 条件\n6\. 末尾/)
  assert.match(text, /1\. 別の手順/)
})
