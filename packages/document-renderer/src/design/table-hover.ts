// Paint cells, not just the row: sticky headings and striped cells are opaque.
export function tableHoverCss(table: string): string {
  return `@media screen and (hover:hover){
  ${table}>tbody>tr:hover>:is(th,td){background:#c5e3ff}
}`;
}
