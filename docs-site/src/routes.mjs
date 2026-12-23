// Former URLs are used only for incoming links and cross-edition navigation.
export const legacy = {
  concepts:'decide',start:'try','start/first-screen':'try','start/preview':'editor','start/export':'share',
  guide:'screen','guide/markdown-model':'screen','guide/document-structure':'structure','guide/layout':'layout',
  'guide/elements':'elements','guide/states':'views','guide/actions':'actions','guide/validation':'checks',
  'guide/screen-data':'load','guide/scenarios':'views','guide/templates':'reuse','guide/partial-updates':'response',
  'guide/project-documents':'project','guide/history':'project','guide/migration':'upgrade',
  reference:'find','reference/layout':'layout','reference/elements':'gallery','reference/file-format':'syntax',
  'reference/sections':'syntax','reference/ids':'syntax','reference/actions':'response','reference/validations':'checks',
  'reference/rules':'checks','reference/history':'project','reference/configuration':'labels','reference/vscode':'editor',
  'reference/cli':'cli','reference/output':'read','reference/grammar':'syntax','reference/limitations':'fix',
  recipes:'examples','recipes/login-form':'examples','recipes/loading-error':'load','recipes/server-partial-update':'response',
  'recipes/pdf-export':'share',examples:'examples',
};

export function japaneseSource(name) {
  return name.includes('/') ? name : 'manual/' + name;
}

export function japaneseRoute(path) {
  if (path === 'manual/index') return '';
  return path.replace(/\/index$/, '') + '/';
}

export function isReference(path) {
  return path === 'reference' || path.startsWith('reference/');
}

// New English pages have counterparts, but no legacy URLs to redirect.
export const counterparts = {
  'guide/library': 'library',
  'guide/library-search': 'library-search',
  'guide/library-deliver': 'library-deliver',
  'guide/gallery': 'gallery',
  'guide/find': 'find',
  'start/cli': 'cli',
};
