import type { IFrameInit } from "./frame.builder.ts";

import { join, toBytes, toFloats } from "./bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct, LIBRARY_ID } from "./chunk.builder.ts";
import { buildFrameList } from "./frame.builder.ts";



/**
 * @description
 * What a test atomic is built from. Whatever is left out is what most atomics of the game have:
 * the first frame, the first geometry, the flags 5, and an empty extension.
 */
export interface IAtomicInit {

  /**
   * @description
   * The index of the atomic's frame
   */
  readonly frame?: number;

  /**
   * @description
   * The index of the atomic's geometry
   */
  readonly geometry?: number;

  /**
   * @description
   * The flags of the atomic
   */
  readonly flags?: number;

  /**
   * @description
   * The chunk of a geometry of the atomic's own, which goes between its struct and its extension
   */
  readonly ownGeometry?: ArrayLike<number>;

  /**
   * @description
   * The additions of the extension of the atomic
   */
  readonly additions?: ReadonlyArray<ArrayLike<number>>;
}

/**
 * @description
 * What a test clump is built from. Whatever is left out is what the smallest clump has:
 * one frame, no geometries, no atomics, no lights, and an empty extension.
 */
export interface IClumpInit {

  /**
   * @description
   * What each frame is built from
   */
  readonly frames?: ReadonlyArray<IFrameInit>;

  /**
   * @description
   * The chunks of the geometries of the geometry list
   */
  readonly geometries?: ReadonlyArray<ArrayLike<number>>;

  /**
   * @description
   * How many geometries the geometry list says it holds, which is how many are given when left out
   */
  readonly geometryCount?: number;

  /**
   * @description
   * The chunks of the atomics
   */
  readonly atomics?: ReadonlyArray<ArrayLike<number>>;

  /**
   * @description
   * How many atomics the struct says there are, which is how many are given when left out
   */
  readonly atomicCount?: number;

  /**
   * @description
   * How many lights the clump has, each on the first frame
   */
  readonly lights?: number;

  /**
   * @description
   * The additions of the extension of the clump
   */
  readonly additions?: ReadonlyArray<ArrayLike<number>>;

  /**
   * @description
   * The library id of the chunk of the clump
   */
  readonly libraryId?: number;
}

/**
 * @description
 * Build the 16 bytes of the struct of an atomic
 *
 * @param init - Whatever differs from most atomics of the game
 * @returns The bytes of the struct, without the header of its chunk
 */
export function buildAtomicStruct(init: IAtomicInit = {}): Uint8Array<ArrayBuffer> {
  return join(toBytes(init.frame ?? 0, 4), toBytes(init.geometry ?? 0, 4), toBytes(init.flags ?? 5, 4), toBytes(0, 4));
}

/**
 * @description
 * Build the chunk of an atomic: its struct, a geometry of its own when it has one, then its extension
 *
 * @param init - Whatever differs from most atomics of the game
 * @returns The bytes of the chunk
 */
export function buildAtomic(init: IAtomicInit = {}): Uint8Array<ArrayBuffer> {
  return buildChunk(0x14, join(buildStruct(buildAtomicStruct(init)), init.ownGeometry ?? [], buildExtension(...(init.additions ?? []))));
}

/**
 * @description
 * Build a geometry list: a struct that counts the geometries, then their chunks
 *
 * @param geometries - The chunks of the geometries
 * @param count - How many geometries the struct says there are, which is how many are given when left out
 * @returns The bytes of the chunk
 */
export function buildGeometryList(geometries: ReadonlyArray<ArrayLike<number>>, count: number = geometries.length): Uint8Array<ArrayBuffer> {
  return buildChunk(0x1A, join(buildStruct(toBytes(count, 4)), ...geometries));
}

/**
 * @description
 * Build a light of a clump as its file holds one: a struct with the index of its frame, then the chunk of the light,
 * which has a struct and an extension of its own
 *
 * @returns The bytes of the two chunks
 */
export function buildLight(): Uint8Array<ArrayBuffer> {
  return join(buildStruct(toBytes(0, 4)), buildChunk(0x12, join(buildStruct(join(toFloats(10, 1, 1, 1, 0), toBytes(0x00800003, 4))), buildExtension())));
}

/**
 * @description
 * Build the chunk of a clump: its struct, its frame list, its geometry list, its atomics, its lights, then its extension
 *
 * @param init - Whatever differs from the smallest clump
 * @returns The bytes of the chunk, which are those of a model file
 */
export function buildClump(init: IClumpInit = {}): Uint8Array<ArrayBuffer> {
  const atomics = init.atomics ?? [];

  return buildChunk(0x10, join(
    buildStruct(join(toBytes(init.atomicCount ?? atomics.length, 4), toBytes(init.lights ?? 0, 4), toBytes(0, 4))),
    buildFrameList(init.frames ?? [{}]),
    buildGeometryList(init.geometries ?? [], init.geometryCount),
    ...atomics,
    ...Array.from({ length: init.lights ?? 0 }, () => buildLight()),
    buildExtension(...(init.additions ?? [])),
  ), init.libraryId ?? LIBRARY_ID);
}
