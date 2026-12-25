import type { IVertex } from "../types/index.ts";



/**
 * @description
 * One of the two planes the graphics card cuts a triangle at, as what tells how far inside it a vertex lies
 *
 * @param vertex - The vertex
 * @returns How far inside the plane the vertex lies, which is below 0 outside
 */
type TPlane = (vertex: IVertex) => number;

/**
 * @description
 * Find how far a vertex lies inside the near plane, where the depth is 0
 *
 * @param vertex - The vertex
 * @returns How far in front of the near plane the vertex lies
 */
function toNearSide(vertex: IVertex): number {
  return vertex.z;
}

/**
 * @description
 * Find how far a vertex lies inside the far plane, where the depth is all of the distance
 *
 * @param vertex - The vertex
 * @returns How far in front of the far plane the vertex lies
 */
function toFarSide(vertex: IVertex): number {
  return vertex.w - vertex.z;
}

/**
 * @description
 * The two planes a triangle is cut at, as Direct3D has them. What lies off the sides of the picture is not cut:
 * no pixel is there to draw it in.
 */
const PLANES: ReadonlyArray<TPlane> = [toNearSide, toFarSide];

/**
 * @description
 * Find the vertex where an edge crosses a plane. Everything a vertex holds changes evenly along an edge
 * before the graphics card divides by the distance, so each value is taken as far between the two ends as the crossing is.
 *
 * @param from - The end of the edge
 * @param to - Its other end
 * @param share - How far the crossing lies from the first end toward the second, from 0 to 1
 * @returns The vertex at the crossing
 */
function interpolate(from: IVertex, to: IVertex, share: number): IVertex {
  const between = (first: number, second: number): number => first + (second - first) * share;

  return {
    x: between(from.x, to.x),
    y: between(from.y, to.y),
    z: between(from.z, to.z),
    w: between(from.w, to.w),
    red: between(from.red, to.red),
    green: between(from.green, to.green),
    blue: between(from.blue, to.blue),
    alpha: between(from.alpha, to.alpha),
    u: between(from.u, to.u),
    v: between(from.v, to.v),
  };
}

/**
 * @description
 * Cut a polygon at one plane, keeping the side that lies inside
 *
 * @param vertices - The corners of the polygon, in order
 * @param plane - The plane
 * @returns The corners of what is left, in the same order, which are none when nothing is
 */
function cut(vertices: ReadonlyArray<IVertex>, plane: TPlane): ReadonlyArray<IVertex> {
  return vertices.flatMap((vertex, index) => {
    const next = vertices[(index + 1) % vertices.length] ?? vertex;
    const here = plane(vertex);
    const there = plane(next);

    if (here >= 0) {
      return there >= 0 ? [vertex] : [vertex, interpolate(vertex, next, here / (here - there))];
    }

    return there >= 0 ? [interpolate(vertex, next, here / (here - there))] : [];
  });
}

/**
 * @description
 * Cut a triangle at the near and the far plane of the camera, as the graphics card does before it draws it.
 * A triangle that reaches behind the camera, as one of a model that is zoomed in on does, is drawn up to the near plane
 * and no further. One with a corner whose place is not a number is dropped.
 * See "The camera" in docs/rendering/previews.md for the two planes.
 *
 * @param vertices - The three corners of the triangle
 * @returns The corners of what is left of it, in the same order: none, three, or more where a corner was cut off
 */
export function clipTriangle(vertices: ReadonlyArray<IVertex>): ReadonlyArray<IVertex> {
  return vertices.every(vertex => Number.isFinite(vertex.x + vertex.y + vertex.z + vertex.w)) ? PLANES.reduce(cut, vertices) : [];
}
