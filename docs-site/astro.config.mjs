import manualTables from './src/lib/manual-tables.mjs';
import { readFileSync, existsSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs';
import sitemap from '@astrojs/sitemap';
import { legacy, isReference, japaneseSource, japaneseRoute } from './src/routes.mjs';
import manual from './src/manual.json' with {type: 'json'};
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

function title(path) {
  const url = new URL('../docs/' + path, import.meta.url);
  const file = existsSync(new URL(url.href + '.md')) ? url.href + '.md' : url.href + '/index.md';
  return readFileSync(new URL(file), 'utf8').match(/^# (.+)$/mu)[1];
}
function english(path) {
  return { label: title('en/' + path), link: '/' + path + '/' };
}

// These sections moved independently of the rest of their original page.
const movedSections = {
  'ja/guide/actions': {
    'まずこれだけ': 'manual/response/#白紙から作った画面に送信と受信を加える',
    '送信と応答をたどる': 'manual/response/#白紙から作った画面に送信と受信を加える',
  },
  'ja/recipes/pdf-export': {
    '配布前に原稿と環境をそろえる': 'manual/share/#vs-code-と-cli-の-pdf-を見比べる',
  },
  'ja/start/preview': {
    'プレビューから原稿へ戻る': 'manual/editor/#プレビューから原文を探す',
    'vs-code-commands': 'reference/vscode/#vs-code-commands',
    'vs-code-コマンド': 'reference/vscode/#vs-code-commands',
    'format-structure': 'reference/vscode/#format-structure',
    '整形前後の空白を比べる': 'reference/vscode/#format-structure',
  },
  'ja/guide/document-structure': {
    '080-のデータの置き場所': 'manual/load/#開いた-url-から何を受け取るか',
    'データの保存先と有効範囲を決める': 'manual/load/#開いた-url-から何を受け取るか',
  },
};

const keepFragment = new Set(['ja/guide/actions', 'ja/guide/validation', 'ja/guide/migration']);

function redirect(path, href) {
  const refresh = `<meta http-equiv="refresh" content="0;url=${href}">`;
  const preserve = keepFragment.has(path);
  if (!movedSections[path] && !preserve) return refresh;
  const sections = Object.entries(movedSections[path] ?? {});
  const navigate = preserve
    ? `const target = targets.get(key);
    const [pathname, fragment] = (target ? '/markvspec/ja/' + target : ${JSON.stringify(href)}).split('#');
    location.replace(pathname + location.search + (target ? '#' + fragment : location.hash));`
    : `location.replace(targets.has(key) ? '/markvspec/ja/' + targets.get(key) : ${JSON.stringify(href)});`;
  return `<script>
    const targets = new Map(${JSON.stringify(sections)});
    let key;
    try { key = decodeURIComponent(location.hash.slice(1)); } catch {}
    ${navigate}
  </script><noscript>${refresh}</noscript>`;
}

export default defineConfig({
  markdown: { rehypePlugins: [manualTables] },
  site: 'https://wamukat.github.io',
  base: '/markvspec',
  integrations: [
    sitemap({ filter: url => !url.includes('/en/manual/') }),
    {
      name: 'separate-manual-editions',
      hooks: {
        'astro:build:done': ({ dir }) => {
          // Starlight automatically copies untranslated default-language pages.
          // Exclude just those files before Pagefind indexes the site.
          for (const name of Object.values(manual).flat()) {
            if (name === 'index' || existsSync(new URL('./src/content/docs/en/' + japaneseSource(name) + '.md', import.meta.url))) continue;
            const fallback = new URL('en/' + japaneseRoute(japaneseSource(name)) + 'index.html', dir);
            if (existsSync(fallback)) unlinkSync(fallback);
          }
          const moves = Object.entries(legacy).filter(([path]) => !isReference(path) && path !== 'concepts').map(([path, name]) => ['ja/' + path, name]);
          for (const [path, name] of moves) {
            const folder = new URL(path + '/', dir);
            const href = '/markvspec/ja/' + japaneseRoute(japaneseSource(name));
            mkdirSync(folder, { recursive: true });
            writeFileSync(new URL('index.html', folder),
              `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="robots" content="noindex">${redirect(path, href)}<title>ページを移動しました</title><a href="${href}">移動先を開く</a></html>`);
          }
        },
      },
    },
    starlight({
      title: 'MarkVSpec',
      logo: {
        src: './src/assets/markvspec-icon.svg',
      },
      customCss: ['./src/styles/brand.css'],
      head: [{ tag: 'script', attrs: { src: '/markvspec/preview-images.js', defer: true } }],
      favicon: '/favicon.svg',
      defaultLocale: 'ja',
      locales: {
        ja: {
          label: '日本語',
          lang: 'ja',
        },
        en: {
          label: 'English',
          lang: 'en',
        },
      },
      pagefind: true,
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/wamukat/markvspec',
        },
      ],
      routeMiddleware: './src/nav.ts',
      components: { MarkdownContent: './src/ManualContent.astro', LanguageSelect: './src/Switch.astro' },
      sidebar: [
        ...Object.entries(manual).map(([label, pages]) => ({
          label,
          items: pages.map(name => ({
            label: title('ja/' + japaneseSource(name)),
            link: '/' + japaneseRoute(japaneseSource(name)),
          })),
        })),
        {
          label: 'Concepts',
          items: [{ label: title('en/README'), link: '/' }, english('concepts')],
        },
        {
          label: 'Start',
          items: [
            english('start'),
            english('start/first-screen'),
            english('start/preview'),
          ],
        },
        {
          label: 'Library tutorial',
          items: [
            english('guide/library'),
            english('guide/library-search'),
            english('guide/library-deliver'),
          ],
        },
        {
          label: 'Guide',
          items: [
            english('guide'),
            english('guide/markdown-model'),
            english('guide/document-structure'),
            english('guide/layout'),
            english('guide/elements'),
            english('guide/gallery'),
            english('guide/states'),
            english('guide/actions'),
            english('guide/validation'),
            english('guide/screen-data'),
            english('guide/scenarios'),
            english('guide/templates'),
            english('guide/partial-updates'),
            english('guide/project-documents'),
            english('guide/history'),
            english('guide/migration'),
          ],
        },
        {
          label: 'Sharing and review',
          items: [english('start/export'), english('reference/output'), english('start/cli')],
        },
        {
          label: 'Reference',
          items: [
            english('reference'),
            english('reference/structure'),
            english('reference/layout'),
            english('reference/elements'),
            english('reference/file-format'),
            english('reference/sections'),
            english('reference/ids'),
            english('reference/actions'),
            english('reference/validations'),
            english('reference/rules'),
            english('reference/history'),
            english('reference/configuration'),
            english('reference/vscode'),
            english('reference/cli'),
            english('reference/grammar'),
            english('reference/limitations'),
          ],
        },
        {
          label: 'Recipes',
          items: [
            english('recipes'),
            english('recipes/login-form'),
            english('recipes/loading-error'),
            english('recipes/server-partial-update'),
            english('recipes/pdf-export'),
          ],
        },
        {
          label: 'Examples',
          items: [english('examples'), english('guide/find')],
        },
      ],
    }),
  ],
});
