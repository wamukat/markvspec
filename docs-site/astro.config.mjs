import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://wamukat.github.io',
  base: '/markvspec',
  integrations: [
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
      sidebar: [
        {
          label: '何が作れる？',
          translations: {
            en: 'Concepts',
          },
          items: [{ slug: 'concepts' }],
        },
        {
          label: '試して学ぶ',
          translations: {
            en: 'Start',
          },
          items: [
            { slug: 'start' },
            { slug: 'start/first-screen' },
            { slug: 'start/preview' },
          ],
        },
        {
          label: '画面を作る・直す',
          translations: {
            en: 'Guide',
          },
          items: [
            { slug: 'guide' },
            { slug: 'guide/markdown-model' },
            { slug: 'guide/document-structure' },
            { slug: 'guide/layout' },
            { slug: 'guide/elements' },
            { slug: 'guide/states' },
            { slug: 'guide/actions' },
            { slug: 'guide/validation' },
            { slug: 'guide/screen-data' },
            { slug: 'guide/scenarios' },
            { slug: 'guide/templates' },
            { slug: 'guide/partial-updates' },
            { slug: 'guide/project-documents' },
            { slug: 'guide/history' },
            { slug: 'guide/migration' },
          ],
        },
        {
          label: '共有・レビュー',
          translations: { en: 'Sharing and review' },
          items: [{ slug: 'start/export' }, { slug: 'reference/output' }],
        },
        {
          label: '記法・ツール',
          translations: {
            en: 'Reference',
          },
          items: [
            { slug: 'reference' },
            { slug: 'reference/layout' },
            { slug: 'reference/elements' },
            { slug: 'reference/file-format' },
            { slug: 'reference/sections' },
            { slug: 'reference/ids' },
            { slug: 'reference/actions' },
            { slug: 'reference/validations' },
            { slug: 'reference/rules' },
            { slug: 'reference/history' },
            { slug: 'reference/configuration' },
            { slug: 'reference/vscode' },
            { slug: 'reference/cli' },
            { slug: 'reference/grammar' },
            { slug: 'reference/limitations' },
          ],
        },
        {
          label: 'レシピ',
          translations: {
            en: 'Recipes',
          },
          items: [
            { slug: 'recipes' },
            { slug: 'recipes/login-form' },
            { slug: 'recipes/loading-error' },
            { slug: 'recipes/server-partial-update' },
            { slug: 'recipes/pdf-export' },
          ],
        },
        {
          label: '画面例',
          translations: {
            en: 'Examples',
          },
          items: [{ slug: 'examples' }],
        },
      ],
    }),
  ],
});
