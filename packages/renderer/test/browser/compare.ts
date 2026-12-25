import type { ISurface } from "@satd/raster";

import type { IComparison, IPlace } from "./harness.type.ts";

import { BYTES_PER_PIXEL } from "@satd/raster";



/**
 * @description
 * How many of the pixels that differ are reported with their place and their values
 */
const PLACES = 8;

/**
 * @description
 * Compare two surfaces of the same size, channel by channel
 *
 * @param software - What the software paint gives
 * @param renderer - What the renderer gives
 * @returns How many channels and pixels differ, by how much at most, and where the first of them are
 */
export function compareSurfaces(software: ISurface, renderer: ISurface): IComparison {
  const places: Array<IPlace> = [];
  let differing = 0;
  let pixels = 0;
  let most = 0;

  for (let offset = 0; offset < software.pixels.length; offset += BYTES_PER_PIXEL) {
    const one = software.pixels.subarray(offset, offset + BYTES_PER_PIXEL);
    const other = renderer.pixels.subarray(offset, offset + BYTES_PER_PIXEL);
    const differences = Array.from(one, (value, channel) => Math.abs(value - (other.at(channel) ?? Number.NaN)));
    const count = differences.filter(difference => difference !== 0).length;

    if (count > 0) {
      differing += count;
      pixels++;
      most = Math.max(most, ...differences);

      if (places.length < PLACES) {
        places.push({ x: (offset / BYTES_PER_PIXEL) % software.width, y: Math.floor(offset / BYTES_PER_PIXEL / software.width), software: [...one], renderer: [...other] });
      }
    }
  }

  return { channels: software.pixels.length, differing, pixels, most, places };
}
