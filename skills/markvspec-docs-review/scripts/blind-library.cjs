// Only the facilitator uses this script. Never serve the source directory.
const { createHash } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { load } = require('cheerio')

const chapters = ['library', 'library-search', 'library-deliver']
const hash = text => createHash('sha256').update(text).digest('hex')

function extract(html) {
  const $ = load(html)
  const body = $('main .sl-markdown-content')
  const title = $('main h1')
  if (body.length !== 1 || title.length !== 1) throw Error('Unexpected article layout')
  const removed = body.find('details').length
  const excluded = 'details, summary, figure.library-pair, script, style, template, button, svg, .sl-anchor-link, [hidden], [aria-hidden="true"]'
  body.add(title).find(excluded).remove()
  const blocks = body.find('pre')
  blocks.each((_, block) => {
    const lines = $(block).find('.ec-line .code').toArray()
    if (!lines.length || lines.length !== $(block).find('.ec-line').length) {
      throw Error('Check code line markup')
    }
    const code = lines.map(line => $(line).text().replace(/\n$/, '').replaceAll('\u00a0', ' '))
    $(block).text('\n~~~\n' + code.join('\n') + '\n~~~\n')
  })
  body.find('ul > li').prepend('\n・')
  body.find('ol').each((_, list) => {
    const items = $(list).children('li')
    const reversed = $(list).is('[reversed]')
    let n = Number($(list).attr('start') ?? (reversed ? items.length : 1))
    items.each((_, item) => {
      n = Number($(item).attr('value') ?? n)
      if (!Number.isInteger(n)) throw Error('Check step numbering')
      $(item).prepend('\n' + n + '. ')
      n += reversed ? -1 : 1
    })
  })
  // Emit text only. Keep the introductory noun phrase but never its href.
  const text = [title.text(), ...body.children().toArray().map(el => $(el).text().trim())]
    .join('\n\n')
    .replace('予約画面の完成例と照合する', '')
    .replace('完成例の PDF（約7 MB） でも試せます。', '')
  if (/完成例|解答|manual-files|https?:|<\/?(?:details|summary)\b/i.test(text)) {
    throw Error('Check for answer or external source')
  }
  return { text, removed, blocks: blocks.length }
}

function prepare(source, destination, approved) {
  const pages = chapters.map((slug, i) => {
    const html = readFileSync(join(source, slug + '.html'))
    const { text, removed, blocks } = extract(html)
    if (removed !== [3, 3, 4][i] || blocks !== [8, 10, 5][i]) {
      throw Error('Check tutorial structure: ' + slug)
    }
    return { slug, removed, blocks, source: hash(html), digest: hash(text), text }
  })
  const digest = hash(JSON.stringify(pages.map(p => p.digest)))
  if (approved !== undefined && approved !== digest) throw Error('Unreviewed reader text')
  mkdirSync(destination, { mode: 0o700 })
  pages.forEach(({ text }, i) => {
    writeFileSync(join(destination, (i + 1) + '.txt'), text, { flag: 'wx', mode: 0o400 })
  })
  return { digest, pages: pages.map(({ text, ...info }) => info) }
}

if (require.main === module) {
  const [mode, source, destination, digest, ...extra] = process.argv.slice(2)
  if (!destination || extra.length || !(mode === 'inspect' && digest === undefined ||
      mode === 'issue' && /^[a-f0-9]{64}$/.test(digest))) {
    throw Error('inspect SOURCE PRIVATE_DIR | issue SOURCE NEW_DIR REVIEWED_DIGEST')
  }
  console.log(JSON.stringify(prepare(source, destination, digest), null, 2))
}

module.exports = { extract, prepare }
