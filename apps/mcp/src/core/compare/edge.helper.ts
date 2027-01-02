import type { TNullable } from "@eoussama/core";

import type { IArea, ILights, IView, TEdges } from "../../types/index.ts";



/**
 * @description
 * How far around its place the edge of a rectangle is looked for, in pixels
 */
const EDGE_REACH = 64;

/**
 * @description
 * How many steps of light there have to be from one side of an edge to the other for it to be seen
 */
const LEAST_STEP = 6;

/**
 * @description
 * Tell how light a line is on the whole
 *
 * @param lights - The picture it is in
 * @param isUpright - Whether it goes up and down
 * @param line - Where it is, in pixels
 * @param start - Where it starts
 * @param end - Where it ends
 * @returns How light it is, or null where too little of it is in the picture
 */
function getLine(lights: ILights, isUpright: boolean, line: number, start: number, end: number): TNullable<number> {
  let [sum, count] = [0, 0];

  for (let along = Math.round(start); along < Math.round(end); along++) {
    const [x, y] = isUpright ? [line, along] : [along, line];

    if (x >= 0 && y >= 0 && x < lights.width && y < lights.height) {
      sum += lights.values[y * lights.width + x] ?? 0;
      count++;
    }
  }

  return count < 3 ? null : sum / count;
}

/**
 * @description
 * Tell where an edge of a rectangle is in the picture. It is a line along which the light goes up or down all at once, which shows over any world,
 * and through a panel that is see-through as well.
 *
 * @param view - The screen and the picture
 * @param area - Where the rectangle is, in pixels, with the parts of them
 * @param isUpright - Whether it is an edge at the left or the right of it
 * @param isEnd - Whether it is the right or the bottom one
 * @returns How many pixels farther right or down it is there, or null where that cannot be told
 */
function findEdge(view: IView, area: IArea, isUpright: boolean, isEnd: boolean): TNullable<number> {
  const { dark, light, other } = view.lights;
  const [from, size, place, length] = isUpright ? [area.x, area.width, area.y, area.height] : [area.y, area.height, area.x, area.width];
  // Round corners and what else is at the ends of an edge is left out.
  const mean = (lights: ILights, line: number): TNullable<number> => getLine(lights, isUpright, line, place + length * 0.25, place + length * 0.25 + length * 0.5);
  const edge = Math.round(isEnd ? from + size : from);
  const [inside, outside] = isEnd ? [edge - 2, edge + 1] : [edge + 1, edge - 2];

  // At the edge of the picture there is nothing beside it, and it can be farther out.
  if (mean(other, inside) === null || mean(other, outside) === null) {
    return null;
  }

  const getOwnStep = (beside: number): number => {
    // What lies behind the screen is told from what is seen of it there, through as much of the screen as there is.
    const [seen, darkest, lightest] = [mean(other, beside), mean(dark, beside), mean(light, beside)];
    const world = seen === null || darkest === null || lightest === null || lightest - darkest < 12 ? 128 : Math.max(0, Math.min(255, (seen - darkest) * 255 / (lightest - darkest)));
    const look = (line: number): number => (mean(dark, line) ?? 0) + ((mean(light, line) ?? 0) - (mean(dark, line) ?? 0)) * world / 255;

    return look(inside) - look(outside);
  };
  // Right beside the edge lies the panel of the picture where that is the larger one. What is farther away is the world then.
  const near = getOwnStep(outside);
  const step = Math.abs(near) >= LEAST_STEP ? near : getOwnStep(outside + (isEnd ? EDGE_REACH : -EDGE_REACH));

  // Where what is drawn later hides the edge, or it has the light of what is beside it, it is not to be seen.
  if (Math.abs(step) < LEAST_STEP) {
    return null;
  }

  const getStep = (by: number): number => {
    const [first, second] = [mean(other, inside + by), mean(other, outside + by)];

    return first === null || second === null ? 0 : (first - second) * Math.sign(step);
  };
  const most = Math.abs(step) * 0.55;

  if ([-1, 0, 1].some(by => getStep(by) >= most)) {
    return 0;
  }

  let [found, best] = [0, 0];

  for (let by = -EDGE_REACH; by <= EDGE_REACH; by++) {
    const there = getStep(by);

    if (there > best) {
      [found, best] = [by, there];
    }
  }

  return best >= most ? found : null;
}

/**
 * @description
 * Tell where the four edges of a rectangle are in the picture
 *
 * @param view - The screen and the picture
 * @param area - Where the rectangle is, in units of the canvas
 * @returns How far each is from there
 */
export function findEdges(view: IView, area: IArea): TEdges {
  const { perUnit, shown } = view;
  const own = { x: (area.x - shown.x) * perUnit.x, y: (area.y - shown.y) * perUnit.y, width: area.width * perUnit.x, height: area.height * perUnit.y };

  const find = (isUpright: boolean, isEnd: boolean): TNullable<number> => {
    const by = findEdge(view, own, isUpright, isEnd);

    return by === null ? null : by / (isUpright ? perUnit.x : perUnit.y);
  };

  return { left: find(true, false), top: find(false, false), right: find(true, true), bottom: find(false, true) };
}
