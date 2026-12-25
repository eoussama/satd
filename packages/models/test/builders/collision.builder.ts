import { join, toBytes, toField, toFloats, toText } from "./bytes.builder.ts";



/**
 * @description
 * What a test collision model is built from. Whatever is left out is what a small model of San Andreas has:
 * the third form, a box of one unit around the origin, the sphere around that box, and nothing after its bounds.
 */
export interface ICollisionInit {

  /**
   * @description
   * The four characters of the tag, which say what form the model is in
   */
  readonly tag?: string;

  /**
   * @description
   * The name of the model the collision model belongs to, or the bytes of its field
   */
  readonly name?: ArrayLike<number> | string;

  /**
   * @description
   * The model number the collision model carries
   */
  readonly modelId?: number;

  /**
   * @description
   * The least corner of the box
   */
  readonly min?: readonly [x: number, y: number, z: number];

  /**
   * @description
   * The greatest corner of the box
   */
  readonly max?: readonly [x: number, y: number, z: number];

  /**
   * @description
   * The center of the sphere
   */
  readonly center?: readonly [x: number, y: number, z: number];

  /**
   * @description
   * The radius of the sphere
   */
  readonly radius?: number;

  /**
   * @description
   * What follows the bounds: the spheres, boxes and triangles of the model
   */
  readonly rest?: ArrayLike<number>;

  /**
   * @description
   * The length the model says follows its length field, which is what does follow it when left out
   */
  readonly length?: number;
}

/**
 * @description
 * Build a collision model: its tag, its length, its name, its model number, its bounds in the order of its form,
 * then whatever follows them
 *
 * @param init - Whatever differs from a small model of San Andreas
 * @returns The bytes of the collision model
 */
export function buildCollision(init: ICollisionInit = {}): Uint8Array<ArrayBuffer> {
  const tag = init.tag ?? "COL3";
  const box = toFloats(...(init.min ?? [-0.5, -0.5, -0.5]), ...(init.max ?? [0.5, 0.5, 0.5]));
  const center = toFloats(...(init.center ?? [0, 0, 0]));
  const radius = toFloats(init.radius ?? 1);
  const bounds = tag === "COLL" ? join(radius, center, box) : join(box, center, radius);
  const rest = init.rest ?? [];

  return join(toText(tag), toBytes(init.length ?? 64 + rest.length, 4), toField(init.name ?? "crate", 22), toBytes(init.modelId ?? 0, 2), bounds, rest);
}
