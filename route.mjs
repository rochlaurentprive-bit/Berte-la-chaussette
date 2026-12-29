// Les rectangles sont déjà élargis pour laisser passer le personnage.
export function inside(p, b) {
  return p.x > b.left && p.x < b.right && p.z > b.top && p.z < b.bottom;
}
export function crosses(a, b, r) {
  // Exclure les segments du même côté avant les divisions. Les contacts
  // tangents au bord sont permis. Aucun tableau temporaire dans la boucle A*.
  if (
    (a.x <= r.left && b.x <= r.left) ||
    (a.x >= r.right && b.x >= r.right) ||
    (a.z <= r.top && b.z <= r.top) ||
    (a.z >= r.bottom && b.z >= r.bottom)
  )
    return false;
  const dx = b.x - a.x,
    dz = b.z - a.z;
  let start = 0,
    end = 1;
  if (Math.abs(dx) < 1e-8) {
    if (a.x <= r.left || a.x >= r.right) return false;
  } else {
    const u = (r.left - a.x) / dx,
      v = (r.right - a.x) / dx;
    start = Math.max(start, Math.min(u, v));
    end = Math.min(end, Math.max(u, v));
    if (start >= end) return false;
  }
  if (Math.abs(dz) < 1e-8) return a.z > r.top && a.z < r.bottom;
  const u = (r.top - a.z) / dz,
    v = (r.bottom - a.z) / dz;
  return Math.max(start, Math.min(u, v)) < Math.min(end, Math.max(u, v));
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function planRoute(from, to, obstacles, limit) {
  const start = { x: from.x, z: from.z };
  // Une pile portant le personnage ou l'indice peut être franchie par un saut.
  const boxes = [];
  for (const box of obstacles) {
    if (!inside(start, box) && !inside(to, box)) boxes.push(box);
    // Au bord, retirer seulement la marge de guidage. Le volume de collision
    // reste infranchissable, y compris juste après un repositionnement.
    else if (box.core && !inside(start, box.core) && !inside(to, box.core))
      boxes.push(box.core);
  }
  const clear = (a, b) => !boxes.some((r) => crosses(a, b, r));
  if (clear(start, to)) return [to];
  const nodes = [start, to];
  for (const b of boxes) {
    for (const x of [b.left - 0.14, b.right + 0.14])
      for (const z of [b.top - 0.14, b.bottom + 0.14]) {
        const point = { x, z };
        if (
          Math.max(Math.abs(x), Math.abs(z)) <= limit &&
          !boxes.some((r) => inside(point, r))
        )
          nodes.push(point);
      }
  }
  const cost = nodes.map(() => Infinity),
    prev = [],
    visited = new Set();
  cost[0] = 0;
  while (true) {
    let current = -1,
      best = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (visited.has(i) || !Number.isFinite(cost[i])) continue;
      const score = cost[i] + distance(nodes[i], to);
      if (score < best) {
        best = score;
        current = i;
      }
    }
    if (current < 0) return [to];
    if (current === 1) break;
    visited.add(current);
    for (let i = 1; i < nodes.length; i++) {
      if (visited.has(i)) continue;
      const next = cost[current] + distance(nodes[current], nodes[i]);
      if (next < cost[i] && clear(nodes[current], nodes[i])) {
        cost[i] = next;
        prev[i] = current;
      }
    }
  }
  const route = [];
  for (let i = 1; i !== 0; i = prev[i]) route.unshift(nodes[i]);
  return route;
}
