import type { TNullable } from "@eoussama/core";
import type { IPalette } from "@satd/model";

import type { IPaletteChange } from "../palette.type.ts";



/**
 * @description
 * The palettes of this browser, which every tab and every window of it has. A project has a copy of each it uses in its document,
 * so none of it is lost with these.
 */
export interface IPaletteState {

  /**
   * @description
   * The palettes, in the order they were made. The list is never changed in place, and nor is a palette.
   */
  readonly palettes: ReadonlyArray<IPalette>;

  /**
   * @description
   * Whether the browser keeps the palettes, which it is taken to until it does not. The window has them for as long as it is open where it does not.
   */
  readonly isKept: boolean;

  /**
   * @description
   * The palettes that are being typed in the text of the project that is on and that the browser is yet to hear of, by their ids, each as the browser had it as that began.
   * The project has others for that moment, and is as in the browser all the same. The map is never changed in place.
   */
  readonly typed: ReadonlyMap<string, IPalette>;

  /**
   * @description
   * Have the browser keep a palette, in place of the one it has under that id. It is put among those that are there at this very moment,
   * whatever another window did to the others meanwhile.
   *
   * @param id - The id of the palette
   * @param palette - The palette, or null to have it go
   * @param index - How many are to stand before one that was not there, all of them unless given
   */
  readonly put: (id: string, palette: TNullable<IPalette>, index?: number) => void;

  /**
   * @description
   * Show a palette as it is while something of it is dragged, in this window alone. Nothing is kept of it.
   *
   * @param palette - The palette, which there is one of under its id
   */
  readonly show: (palette: IPalette) => void;

  /**
   * @description
   * Take which palettes are being typed and are yet to come to the browser
   *
   * @param typed - Each as the browser had it as that began, by its id
   */
  readonly wait: (typed: ReadonlyMap<string, IPalette>) => void;

  /**
   * @description
   * Take the palettes as another window of the editor has just kept them
   *
   * @returns What is other than this window had it, each palette once
   */
  readonly follow: () => ReadonlyArray<IPaletteChange>;

  /**
   * @description
   * Have the browser keep the palettes this window has again, beside what it has of others
   */
  readonly keep: () => void;
}
