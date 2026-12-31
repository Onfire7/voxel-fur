/**
 * Drawing helpers that reproduce Voxel Art's projection and shading.
 *
 * Boxes are oblique: going one unit deeper moves a point right by 1 and up by
 * 0.8. The front face is the plain color, the top gets 38 % white and the side
 * 24 % black.
 */

/** Fur: no fill of its own, so it inherits the species color from the group. */
export const FUR = { fur: true };
/** Fur lightened or darkened, so markings follow whatever color is picked. */
export const PALE = { fur: true, tint: '#fff4e2', opacity: 0.7 };
export const SHADE = { fur: true, tint: '#000000', opacity: 0.22 };

const n = (v) => String(Math.round(v * 100) / 100);
const poly = (points) =>
  `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}z`;

const path = (d, fill, opacity) => ({
  name: 'path',
  type: 'element',
  attributes: {
    d,
    ...(fill === undefined ? {} : { fill }),
    ...(opacity === undefined ? {} : { 'fill-opacity': n(opacity) }),
  },
});

function paint(d, color) {
  if (typeof color === 'string') return [path(d, color)];
  return color.tint
    ? [path(d), path(d, color.tint, color.opacity)]
    : [path(d)];
}

/** A box given by its front face and its depth. */
export function box(x, y, w, h, depth, color = FUR) {
  const [r, b, dx, dy] = [x + w, y + h, depth, depth * 0.8];
  const top = [[x, y], [r, y], [r + dx, y - dy], [x + dx, y - dy]];
  const side = [[r, y], [r + dx, y - dy], [r + dx, b - dy], [r, b]];
  const outline = [
    [x, y], [x + dx, y - dy], [r + dx, y - dy], [r + dx, b - dy], [r, b], [x, b],
  ];
  return [
    ...paint(poly(outline), color),
    path(poly(top), '#ffffff', 0.38),
    path(poly(side), '#000000', 0.24),
  ];
}

const rectPath = ([x, y, w, h]) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;

/** Flat marking made of one or more [x, y, w, h] rectangles facing the viewer. */
export const flat = (rects, color, opacity) =>
  opacity === undefined
    ? paint(rects.map(rectPath).join(''), color)
    : [path(rects.map(rectPath).join(''), color, opacity)];

/** Head box of Voxel Art. The front face is what every face part is placed on. */
export const HEAD = { x: 29, y: 31.5, w: 60, h: 55, depth: 10 };

/** Marking on the right side of the head: depth from/to, then y and height. */
export function onSide(from, to, y, h, color) {
  const x = HEAD.x + HEAD.w;
  const d = poly([
    [x + from, y - from * 0.8],
    [x + to, y - to * 0.8],
    [x + to, y + h - to * 0.8],
    [x + from, y + h - from * 0.8],
  ]);
  return [...paint(d, color), path(d, '#000000', 0.24)];
}

/** Marking on top of the head: x and width at the front edge, depth from/to. */
export function onTop(x, w, from, to, color) {
  const at = (px, depth) => [px + depth, HEAD.y - depth * 0.8];
  const d = poly([at(x, from), at(x + w, from), at(x + w, to), at(x, to)]);
  return [...paint(d, color), path(d, '#ffffff', 0.38)];
}

export const component = (name, transform, extra = {}) => ({
  name,
  type: 'component',
  ...(transform ? { attributes: { transform } } : {}),
  ...extra,
});

export const group = (children, extra = {}) => ({
  name: 'g',
  type: 'element',
  ...extra,
  children,
});
