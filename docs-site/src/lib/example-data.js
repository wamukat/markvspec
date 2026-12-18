import { legacy } from '../routes.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { loadExampleCatalog } from '../../../scripts/example-catalog.mjs';

const cwd = process.cwd();
export const repoRoot = existsSync(join(cwd, 'examples', 'catalog.yml'))
  ? cwd
  : resolve(cwd, '..');
export const examplesDir = join(repoRoot, 'examples');
export const githubBlobBaseUrl = 'https://github.com/wamukat/markvspec/blob/main/';
export const githubRawBaseUrl = 'https://raw.githubusercontent.com/wamukat/markvspec/main/';

const projectExamples = [
  {
    filePath: join(repoRoot, 'examples/07-project-documents/account-project.vspec.project.md'),
    href: '/examples/project/account-project.html',
    repoPath: 'examples/07-project-documents/account-project.vspec.project.md',
    slug: 'account-project',
    summary: 'Project preview index that also exports a document-list inventory.',
    teaches: ['Project preview', 'Document-list export', 'Screen/template/partial inventory'],
    title: 'Project Documents',
  },
];

export function getExamples() {
  const files = collectVspecFiles(examplesDir);
  const catalog = loadExampleCatalog(repoRoot);
  const entriesByPath = new Map(catalog.examples.map((entry) => [entry.path, entry]));

  return files.map((filePath) => {
    const repoPath = toPosixPath(relative(repoRoot, filePath));
    const entry = entriesByPath.get(repoPath);
    const source = readFileSync(filePath, 'utf8');
    const metadata = exampleMetadata(source, filePath);
    const slug = basename(filePath, '.vspec.md');
    const sourceDependencies = exampleSourceDependencies(source, filePath);
    const editable = metadata.type === 'screen' && !sourceDependencies.template && !sourceDependencies.partials.length;
    const relativeExamplePath = toPosixPath(relative(examplesDir, filePath));
    return {
      filePath,
      repoPath,
      relativeExamplePath,
      dynamicPreviewPath: `/examples/dynamic/${basename(filePath, '.vspec.md')}.html`,
      sourceAssetPath: `/examples/source/${relativeExamplePath}`,
      sourceDependencies,
      slug,
      editorPath: editable ? `/examples/editor/${slug}.html` : undefined,
      source,
      id: metadata.id,
      type: metadata.type,
      title: entry?.title ?? metadata.title,
      route: metadata.route,
      locale: metadata.locale,
      kind: entry?.kind ?? metadata.type ?? 'screen',
      stage: entry?.stage ?? 'examples',
      stageLabel: stageLabel(entry?.stage ?? 'examples'),
      summary: entry?.summary ?? 'Compare the MarkVSpec source with the browser-generated design document.',
      teaches: entry?.teaches ?? [],
      learningPath: Boolean(entry?.learningPath),
      docs: entry?.docs ?? {},
      next: entry?.next ?? [],
    };
  });
}

export function getProjectExamples() {
  return projectExamples.map((example) => ({
    ...example,
    source: readFileSync(example.filePath, 'utf8'),
  }));
}

export function getLearningPath(examples) {
  const byRepoPath = new Map(examples.map((example) => [example.repoPath, example]));
  const learning = examples.filter((example) => example.learningPath);
  const learningPaths = new Set(learning.map((example) => example.repoPath));
  const pointedTo = new Set();
  for (const example of learning) {
    for (const nextPath of example.next) {
      if (learningPaths.has(nextPath)) {
        pointedTo.add(nextPath);
      }
    }
  }

  const ordered = [];
  const visited = new Set();
  const starts = learning.filter((example) => !pointedTo.has(example.repoPath));
  for (const start of starts) {
    let current = start;
    while (current && !visited.has(current.repoPath)) {
      ordered.push(current);
      visited.add(current.repoPath);
      const nextPath = current.next.find((path) => learningPaths.has(path) && !visited.has(path));
      current = nextPath ? byRepoPath.get(nextPath) : undefined;
    }
  }

  for (const example of learning) {
    if (!visited.has(example.repoPath)) {
      ordered.push(example);
    }
  }
  return ordered;
}

export function groupExamplesByStage(examples) {
  const groups = new Map();
  for (const example of examples) {
    const group = groups.get(example.stageLabel) ?? [];
    group.push(example);
    groups.set(example.stageLabel, group);
  }
  return [...groups.entries()].map(([label, items]) => ({ label, items }));
}

export function groupExamplesByKind(examples) {
  const groups = new Map();
  for (const example of examples) {
    const group = groups.get(example.kind) ?? [];
    group.push(example);
    groups.set(example.kind, group);
  }
  return [...groups.entries()].map(([label, items]) => ({ label, items }));
}

export function relatedDocs(example) {
  const links = [];
  for (const [group, keys] of Object.entries(example.docs)) {
    for (const key of keys) {
      for (const lang of ['en', 'ja']) {
        const slug = legacy[group + '/' + key];
        const title = lang === 'ja' && readFileSync(join(repoRoot, 'docs/ja/manual', slug + '.md'), 'utf8').split('\n')[0].slice(2);
        if (title && links.some(link => link.label === title)) continue;
        links.push({
          href: lang === 'ja' ? '/ja/manual/' + slug + '/' : `/en/${group}/${key}/`,
          label: title || `English: ${titleize(group)} / ${titleize(key)}`,
        });
      }
    }
  }
  return links;
}

export function nextExamples(example, examples) {
  const byRepoPath = new Map(examples.map((item) => [item.repoPath, item]));
  return example.next.map((repoPath) => byRepoPath.get(repoPath)).filter(Boolean);
}

export function sourceLines(source) {
  return source.split(/\r?\n/u).map((line, index) => ({
    number: index + 1,
    text: line,
  }));
}

function collectVspecFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectVspecFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.vspec.md')) {
      files.push(fullPath);
    }
  }
  return files.sort((a, b) => a.localeCompare(b));
}

function exampleMetadata(markdown, filePath) {
  return {
    id: frontMatterValue(markdown, 'id'),
    type: frontMatterValue(markdown, 'type'),
    title: frontMatterValue(markdown, 'title') || frontMatterValue(markdown, 'id') || basename(filePath, '.vspec.md'),
    route: frontMatterValue(markdown, 'route'),
    locale: frontMatterValue(markdown, 'locale'),
  };
}

function frontMatterValue(markdown, key) {
  const frontMatter = markdown.match(/^---\n([\s\S]*?)\n---/u)?.[1] ?? '';
  const line = frontMatter.split(/\r?\n/u).find((item) => item.startsWith(`${key}:`));
  if (!line) {
    return '';
  }
  return line.slice(key.length + 1).trim().replace(/^["']|["']$/gu, '');
}

function exampleSourceDependencies(markdown, filePath) {
  const frontMatter = markdown.match(/^---\n([\s\S]*?)\n---/u)?.[1] ?? '';
  const template = frontMatterBlockValue(frontMatter, 'template', 'src');
  const templateId = frontMatterBlockValue(frontMatter, 'template', 'id');
  const partials = frontMatterPartialReferences(frontMatter, filePath);

  return {
    template: template ? sourceDependency(filePath, template, templateId) : undefined,
    partials,
  };
}

function frontMatterBlockValue(frontMatter, blockName, key) {
  const lines = frontMatter.split(/\r?\n/u);
  let inBlock = false;
  for (const line of lines) {
    if (/^\S/u.test(line)) {
      inBlock = line.trim() === `${blockName}:`;
      continue;
    }
    if (!inBlock) {
      continue;
    }
    const match = new RegExp(`^\\s+${key}:\\s*(.+)$`, 'u').exec(line);
    if (match) {
      return unquoteScalar(match[1].trim());
    }
  }
  return '';
}

function frontMatterPartialReferences(frontMatter, filePath) {
  const lines = frontMatter.split(/\r?\n/u);
  const partials = [];
  let inReferences = false;
  let inPartials = false;
  for (const line of lines) {
    if (/^\S/u.test(line)) {
      inReferences = line.trim() === 'references:';
      inPartials = false;
      continue;
    }
    if (!inReferences) {
      continue;
    }
    if (/^\s{2}\S/u.test(line)) {
      inPartials = line.trim() === 'partials:';
      continue;
    }
    if (!inPartials) {
      continue;
    }
    const match = /^\s{4}([^:\s]+):\s*(.+)$/u.exec(line);
    if (match) {
      partials.push(sourceDependency(filePath, unquoteScalar(match[2].trim()), match[1]));
    }
  }
  return partials;
}

function sourceDependency(sourceFilePath, referencePath, id) {
  const resolvedPath = resolve(dirname(sourceFilePath), referencePath);
  return {
    id,
    path: toPosixPath(relative(examplesDir, resolvedPath)),
    href: `/examples/source/${toPosixPath(relative(examplesDir, resolvedPath))}`,
  };
}

function unquoteScalar(value) {
  return value.replace(/^["']|["']$/gu, '');
}

function stageLabel(value) {
  const labels = new Map([
    ['beginner', 'Beginner'],
    ['form-validation', 'Form And Validation'],
    ['loading-empty-error', 'Loading, Empty, And Error'],
    ['partial-update', 'Partial Updates'],
    ['navigation-overlay', 'Navigation And Overlay UI'],
    ['reuse-template', 'Reuse And Templates'],
    ['responsive-layout', 'Responsive Layout'],
    ['content-display', 'Content And Display Details'],
  ]);
  return labels.get(value) ?? titleize(value);
}

function titleize(value) {
  return value.replaceAll('-', ' ').replace(/\b\w/gu, (match) => match.toUpperCase());
}

function toPosixPath(filePath) {
  return filePath.split(/[\\/]/u).join('/');
}
