import { buildChunk, join, toBytes, toField, toFloats } from "./bytes.builder.ts";



/**
 * @description
 * What a test model is made of. Whatever is left out is what a plain white plate has.
 */
export interface IModelInit {

  /**
   * @description
   * The name of the texture of its material, none when left out
   */
  readonly texture?: string;

  /**
   * @description
   * The color of its material
   */
  readonly color?: readonly [red: number, green: number, blue: number, alpha: number];

  /**
   * @description
   * The name of its frame
   */
  readonly frame?: string;

  /**
   * @description
   * The bytes of the collision model SA-MP reads from the file of a custom object, none when left out
   */
  readonly customCollision?: ArrayLike<number>;
}

/**
 * @description
 * What a test collision model is made of
 */
export interface ICollisionInit {

  /**
   * @description
   * The name of the model it belongs to
   */
  readonly name: string;

  /**
   * @description
   * The number of the model it carries
   */
  readonly modelId?: number;

  /**
   * @description
   * The radius of its sphere
   */
  readonly radius: number;

  /**
   * @description
   * How many bytes follow the bounds
   */
  readonly rest?: number;
}

/**
 * @description
 * Build a struct, the chunk that holds the data of the chunk it is in
 *
 * @param content - The bytes of its content
 * @returns The bytes of the chunk
 */
function buildStruct(...content: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
  return buildChunk(0x01, join(...content));
}

/**
 * @description
 * Build a string of a model file, filled up to a whole number of four bytes
 *
 * @param text - The text
 * @returns The bytes of the chunk
 */
function buildString(text: string): Uint8Array<ArrayBuffer> {
  return buildChunk(0x02, toField(text, (text.length + 4) & ~3));
}

/**
 * @description
 * Build a collision model: its tag, its length, the name and the number of its model, its box and its sphere
 *
 * @param init - What it is made of
 * @returns The bytes of the collision model, which are a collision file of one model as well
 */
export function buildCollision(init: ICollisionInit): Uint8Array<ArrayBuffer> {
  const { name, modelId = 0, radius, rest = 0 } = init;

  return join(toField("COL3"), toBytes(64 + rest, 4), toField(name, 22), toBytes(modelId, 2), toFloats(-radius, -radius, -radius, radius, radius, radius, 0, 0, 0, radius), new Uint8Array(rest));
}

/**
 * @description
 * Build a model file: one frame, one plate of two units across that faces the camera and is seen from either side,
 * and the atomic that puts the plate on the frame
 *
 * @param init - What differs from a plain white plate
 * @returns The bytes of the file
 */
export function buildModel(init: IModelInit = {}): Uint8Array<ArrayBuffer> {
  const { texture, color = [255, 255, 255, 255], frame = "plate", customCollision } = init;
  const extension = buildChunk(0x03);
  const named = texture === undefined ? [] : buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), buildString(texture), buildString(""), extension));
  const material = buildChunk(0x07, join(buildStruct(toBytes(0, 4), color, toBytes(0, 4), toBytes(texture === undefined ? 0 : 1, 4), toFloats(1, 1, 1)), named, extension));
  const materials = buildChunk(0x08, join(buildStruct(toBytes(1, 4), [255, 255, 255, 255]), material));
  const corners = [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]];
  const triangles = [[1, 0, 0, 2], [2, 0, 0, 3]];
  const geometry = buildChunk(0x0F, join(
    buildStruct(
      toBytes(0x10066, 4),
      toBytes(triangles.length, 4),
      toBytes(corners.length, 4),
      toBytes(1, 4),
      toFloats(0, 1, 1, 1, 1, 0, 0, 0),
      triangles.flat().flatMap(value => toBytes(value, 2)),
      toFloats(0, 0, 0, 2),
      toBytes(1, 4),
      toBytes(0, 4),
      toFloats(...corners.flat()),
    ),
    materials,
    extension,
  ));

  return buildChunk(0x10, join(
    buildStruct(toBytes(1, 4), toBytes(0, 4), toBytes(0, 4)),
    buildChunk(0x0E, join(buildStruct(toBytes(1, 4), toFloats(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0), [255, 255, 255, 255], toBytes(0, 4)), buildChunk(0x03, buildChunk(0x0253F2FE, toField(frame))))),
    buildChunk(0x1A, join(buildStruct(toBytes(1, 4)), geometry)),
    buildChunk(0x14, join(buildStruct(toBytes(0, 4), toBytes(0, 4), toBytes(5, 4), toBytes(0, 4)), extension)),
    buildChunk(0x03, customCollision === undefined ? [] : buildChunk(0x0253F2FF, customCollision)),
  ));
}

/**
 * @description
 * Build an animation file whose animations have one track each, of one bone that does not move
 *
 * @param animations - The name of each animation, with the number of its bone
 * @returns The bytes of the file
 */
export function buildAnimations(animations: Readonly<Record<string, number>>): Uint8Array<ArrayBuffer> {
  const bodies = Object.entries(animations).map(([name, boneId]) => join(
    toField(name, 24),
    toBytes(1, 4),
    toBytes(10, 4),
    toBytes(1, 4),
    toField("bone", 24),
    toBytes(3, 4),
    toBytes(1, 4),
    toBytes(boneId, 4),
    [0, 0, 0, 0, 0, 0, 0, 16, 0, 0],
  ));
  const body = join(toField("block", 24), toBytes(bodies.length, 4), ...bodies);

  return join(toField("ANP3"), toBytes(body.length, 4), body);
}
