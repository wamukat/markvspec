function stateFlowMermaidSource(source: string, container: HTMLElement): string {
  if (!container.closest(".state-flow-section")) return source;
  return "---\nconfig:\n  flowchart:\n    rankSpacing: 130\n---\n" + source;
}

/** Keep this function self-contained. It is embedded in the HTML renderers. */
function layoutStateFlowLabels(output: HTMLElement) {
  if (!output.closest(".state-flow-section")) return;
  const svg = output.querySelector("svg");
  const screenMatrix = svg?.getScreenCTM();
  if (!svg || !screenMatrix) return;
  const view = svg.viewBox.baseVal;
  if (!view.width || !view.height) return;
  const toSvg = screenMatrix.inverse();
  if (!Number.isFinite(toSvg.a)) return;

  type Point = { x: number; y: number };
  type Box = { left: number; top: number; right: number; bottom: number };
  type Matrix2D = Pick<DOMMatrix, "a" | "b" | "c" | "d" | "e" | "f">;
  const gap = 6;
  const padding = 8;
  const frame = { left: view.x, top: view.y, right: view.x + view.width, bottom: view.y + view.height };
  // getScreenCTM() can return a legacy SVGMatrix without transformPoint().
  function transformPoint(matrix: Matrix2D, { x, y }: Point): Point {
    return { x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f };
  }
  function corners(a: Point, b: Point): Box {
    return {
      left: Math.min(a.x, b.x), top: Math.min(a.y, b.y),
      right: Math.max(a.x, b.x), bottom: Math.max(a.y, b.y)
    };
  }
  function bounds(element: SVGGraphicsElement): Box {
    const rect = element.getBoundingClientRect();
    return corners(
      transformPoint(toSvg, { x: rect.left, y: rect.top }),
      transformPoint(toSvg, { x: rect.right, y: rect.bottom })
    );
  }
  function center(box: Box): Point {
    return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  }
  function move(box: Box, from: Point, to: Point): Box {
    const x = to.x - from.x;
    const y = to.y - from.y;
    return { left: box.left + x, top: box.top + y, right: box.right + x, bottom: box.bottom + y };
  }
  function intersects(a: Box, b: Box): boolean {
    return a.left < b.right + gap && b.left < a.right + gap
      && a.top < b.bottom + gap && b.top < a.bottom + gap;
  }
  function inside(box: Box, container: Box, inset = 0): boolean {
    return box.left >= container.left + inset && box.right <= container.right - inset
      && box.top >= container.top + inset && box.bottom <= container.bottom - inset;
  }
  function distance(a: Point, b: Point): number {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  // Mermaid splits a self-loop into three paths. All three belong to the middle label.
  function routeId(id: string): string {
    return id.replace(/-cyclic-special-(?:1|mid|2)$/, "-cyclic-special");
  }
  function crosses(box: Box, a: Point, b: Point, margin: number): boolean {
    const x = b.x - a.x;
    const y = b.y - a.y;
    const [left, right] = [box.left - margin, box.right + margin];
    const [top, bottom] = [box.top - margin, box.bottom + margin];
    if (Math.max(a.x, b.x) < left || Math.min(a.x, b.x) > right
      || Math.max(a.y, b.y) < top || Math.min(a.y, b.y) > bottom) return false;
    const [x1, x2] = x ? [(left - a.x) / x, (right - a.x) / x] : [0, 1];
    const [y1, y2] = y ? [(top - a.y) / y, (bottom - a.y) / y] : [0, 1];
    return Math.max(0, Math.min(x1, x2), Math.min(y1, y2))
      <= Math.min(1, Math.max(x1, x2), Math.max(y1, y2));
  }
  // Reserve states, arrowheads and any labels that fit as drawn.
  const occupied = Array.from(svg.querySelectorAll<SVGGraphicsElement>("g.node"), bounds);
  const paths = Array.from(svg.querySelectorAll<SVGPathElement>(".edgePaths path[data-id]")).flatMap(path => {
    const matrix = path.getScreenCTM();
    if (!matrix) return [];
    const length = path.getTotalLength();
    const segments = Math.max(1, Math.ceil(length / 3));
    const points = Array.from({ length: segments + 1 }, (_, step) =>
      transformPoint(toSvg, transformPoint(matrix, path.getPointAtLength(length * step / segments))));
    if (path.hasAttribute("marker-end")) {
      const tip = points[segments];
      occupied.push(corners(tip, tip));
    }
    const id = path.getAttribute("data-id")!;
    return [{ path, id, route: routeId(id), points, box: bounds(path) }];
  });
  function hitsForeignPath(box: Box, route: string): boolean {
    return paths.some(edge => edge.route !== route && intersects(box, edge.box)
      && edge.points.some((point, index) => index > 0 && crosses(box, edge.points[index - 1], point, gap / 2)));
  }
  const displaced: { label: SVGGElement; box: Box; id: string }[] = [];
  for (const label of svg.querySelectorAll<SVGGElement>("g.edgeLabel")) {
    const box = bounds(label);
    if (box.left === box.right || box.top === box.bottom) continue;
    const id = label.querySelector("[data-id]")?.getAttribute("data-id") ?? "";
    if (occupied.some(other => intersects(box, other)) || hitsForeignPath(box, routeId(id)) || !inside(box, frame)) {
      displaced.push({ label, box, id });
    } else {
      occupied.push(box);
    }
  }
  if (!displaced.length) return;

  let expanded = { ...frame };
  for (const { label, box, id } of displaced) {
    const origin = center(box);
    const ownRoute = routeId(id);
    const fits = (point: Point, keepInside: boolean) => {
      const candidate = move(box, origin, point);
      return (!keepInside || inside(candidate, expanded, padding))
        && !occupied.some(other => intersects(candidate, other)) && !hitsForeignPath(candidate, ownRoute);
    };
    const route = paths.filter(edge => edge.route === ownRoute);
    const path = route.find(edge => edge.id === id)?.path;
    // Leave the path endpoints free so the direction and arrowhead remain visible.
    const points = route.flatMap(edge => edge.points.slice(1, -1))
      .sort((a, b) => distance(a, origin) - distance(b, origin));

    let position = points.find(point => fits(point, true)) ?? points.find(point => fits(point, false));
    if (!position) {
      const halfWidth = (box.right - box.left) / 2;
      const halfHeight = (box.bottom - box.top) / 2;
      const nearby: Point[] = [
        { x: origin.x - halfWidth - gap, y: origin.y },
        { x: origin.x + halfWidth + gap, y: origin.y },
        { x: origin.x, y: origin.y - halfHeight - gap },
        { x: origin.x, y: origin.y + halfHeight + gap }
      ];
      // Try the spaces next to the objects that block the original label.
      for (const obstacle of occupied.filter(other => intersects(box, other))) {
        const xs = [obstacle.left - gap - halfWidth, obstacle.right + gap + halfWidth, origin.x];
        const ys = [obstacle.top - gap - halfHeight, obstacle.bottom + gap + halfHeight, origin.y];
        for (const x of xs) {
          for (const y of ys) nearby.push({ x, y });
        }
      }
      nearby.sort((a, b) => distance(a, origin) - distance(b, origin));
      position = nearby.find(point => fits(point, true));
      if (!position) {
        // Use an outside slot beyond the graph and all previously placed labels.
        const obstacles = [...occupied, ...paths.map(edge => edge.box)];
        const right = obstacles.reduce((edge, other) => Math.max(edge, other.right), expanded.right);
        const bottom = obstacles.reduce((edge, other) => Math.max(edge, other.bottom), expanded.bottom);
        const outside = [
          { x: right + gap + halfWidth, y: origin.y },
          { x: origin.x, y: bottom + gap + halfHeight }
        ];
        position = outside.sort((a, b) => distance(a, origin) - distance(b, origin))[0];
      }
    }

    const parentMatrix = (label.parentElement as SVGGraphicsElement | null)?.getScreenCTM();
    if (!parentMatrix) continue;
    const toParent = parentMatrix.inverse().multiply(screenMatrix);
    const from = transformPoint(toParent, origin);
    const to = transformPoint(toParent, position);
    label.setAttribute("transform", "translate(" + (to.x - from.x) + " " + (to.y - from.y) + ") " + (label.getAttribute("transform") ?? ""));
    const placed = move(box, origin, position);

    if (!points.includes(position)) {
      // An off-path label gets a leader, drawn under all backgrounds, to its edge.
      const anchor = points
        .filter(point => {
          const tip = corners(point, point);
          return !occupied.some(other => inside(tip, other)) && !hitsForeignPath(tip, ownRoute);
        })
        .sort((a, b) => distance(a, position) - distance(b, position))[0] ?? points[0] ?? origin;
      const start = transformPoint(toParent, anchor);
      const leader = svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "line");
      leader.setAttribute("data-state-flow-leader-for", id);
      leader.setAttribute("x1", String(start.x));
      leader.setAttribute("y1", String(start.y));
      leader.setAttribute("x2", String(to.x));
      leader.setAttribute("y2", String(to.y));
      leader.setAttribute("stroke", path ? getComputedStyle(path).stroke : "#506783");
      leader.setAttribute("stroke-dasharray", "2 2");
      label.parentElement?.prepend(leader);
    }

    occupied.push(placed);
    expanded = {
      left: Math.min(expanded.left, placed.left - padding),
      top: Math.min(expanded.top, placed.top - padding),
      right: Math.max(expanded.right, placed.right + padding),
      bottom: Math.max(expanded.bottom, placed.bottom + padding)
    };
  }
  if (expanded.left !== frame.left || expanded.top !== frame.top
    || expanded.right !== frame.right || expanded.bottom !== frame.bottom) {
    const width = expanded.right - expanded.left;
    const height = expanded.bottom - expanded.top;
    svg.setAttribute("viewBox", [expanded.left, expanded.top, width, height].join(" "));
    svg.style.maxWidth = width + "px";
  }
}

export function stateFlowLabelLayoutScript(): string {
  return "const stateFlowMermaidSource = " + stateFlowMermaidSource.toString() + ";\n"
    + "const layoutStateFlowLabels = " + layoutStateFlowLabels.toString() + ";";
}
