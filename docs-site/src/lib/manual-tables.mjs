// Reuse the Markdown headings as visual labels at narrow widths. Keep the
// original header cells (including links) and the DOM reading order intact.
function headingText(node) {
  return node.value ?? node.children.map(headingText).join('');
}

function annotateTable(table) {
  const head = table.children.find(child => child.tagName === 'thead');
  const body = table.children.find(child => child.tagName === 'tbody');
  const headers = head?.children.find(child => child.tagName === 'tr')
    ?.children.filter(child => child.tagName === 'th');
  if (!body || !headers || headers.length < 3) return;

  const labels = headers.map(headingText);
  // Explicit roles preserve table navigation when CSS changes display.
  table.properties.role = 'table';
  table.properties.dataColumns = labels.length;
  for (const group of [head, body]) {
    group.properties.role = 'rowgroup';
    for (const row of group.children.filter(child => child.tagName === 'tr')) {
      row.properties.role = 'row';
      const cells = row.children.filter(child => child.type === 'element');
      cells.forEach((cell, i) => {
        if (group === head) {
          cell.properties.scope = 'col';
          cell.properties.role = 'columnheader';
          return;
        }
        cell.properties.role = 'cell';
        cell.properties.dataColumn = labels[i];
        // One grid item even when the value mixes prose, code, and links.
        cell.children = [{ type: 'element', tagName: 'span', properties: {}, children: cell.children }];
      });
    }
  }
}

export default function manualTables() {
  return (tree, file) => {
    if (!file.path?.replaceAll('\\', '/').includes('/docs/ja/')) return;
    function visit(node) {
      if (node.tagName === 'table') annotateTable(node);
      else node.children?.forEach(visit);
    }
    visit(tree);
  };
}
