// Calibration for the Japanese, single-layout retry exercise only.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

function observe(text) {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  const after = (label, start = 0) => {
    const i = lines.indexOf(label, start)
    assert(i >= 0 && lines[i + 1], 'missing preview evidence: ' + label)
    return i + 1
  }
  after('SCR-ENTRY')
  const comparison = after('状態比較')
  const actions = after('アクション詳細', comparison)
  const trigger = after('A-Apply 予約を送る', actions)
  const from = lines[after('遷移元', trigger)].split(/,\s*/)
  const diagnostics = lines.slice(after('診断', actions)).join('\n')
  const row = state => {
    const i = after(state, comparison)
    assert(i < actions && lines[i].includes('E-Book'), 'missing state: ' + state)
    return lines[i].split(' · ')
  }
  assert(row('ready★ 初期').includes('E-Apply'))
  assert(row('waiting').includes('E-Apply 無効'))
  assert(!row('done').some(s => s.startsWith('E-Apply')))
  assert(from.includes('ready'))
  const broken = diagnostics.includes('missing action A-Appl.')
  assert(broken || diagnostics === 'なし。', 'unexpected diagnostics')
  return [broken, !row('failed').includes('E-Apply'), !from.includes('failed')]
}

function fixtures(book) {
  const clean = book.replaceAll('SCR-BOOK', 'SCR-ENTRY').replaceAll('A-Reserve', 'A-Apply')
    .replaceAll('E-Reserve', 'E-Apply').replaceAll('この本を予約', '取り置きを申し込む')
    .replaceAll('銀河鉄道の夜', '注文の多い料理店')
  const ref = clean.replace('action: A-Apply', 'action: A-Appl')
  const hide = s => s.replace('hidden when: done\n\n### E-BranchLabel',
    'hidden when: done\n- hidden when: failed\n\n### E-BranchLabel')
  const cases = {clean, word: clean.replace('取り置きを申し込む', '申込む'), ref,
    hidden: hide(clean), both: hide(ref), start: clean.replace('- ready\n- failed', '- ready')}
  assert.equal(new Set(Object.values(cases)).size, 6, 'review the changed source')
  return cases
}

const expected = {clean:'000', word:'000', ref:'100', hidden:'010', both:'110', start:'001'}
if (require.main === module) {
  const [, , dir, mode] = process.argv
  if (mode === '--prepare') {
    const book = fs.readFileSync(path.join(__dirname,
      '../../../docs-site/public/manual-files/library/07/book.vspec.md'), 'utf8')
    fs.mkdirSync(dir)
    for (const [name, content] of Object.entries(fixtures(book))) {
      fs.writeFileSync(path.join(dir, name + '.vspec.md'), content, {flag: 'wx'})
    }
    process.exit(0)
  }
  for (const [name, bits] of Object.entries(expected)) {
    const view = fs.readFileSync(path.join(process.argv[2], name + '.view'), 'utf8')
    assert(view.includes(name === 'word' ? '申込む' : '取り置きを申し込む'), name)
    const flags = observe(view).map(Number).join('')
    assert.equal(flags, bits, name)
    console.log(name, flags)
  }
}
module.exports = {observe, fixtures}
