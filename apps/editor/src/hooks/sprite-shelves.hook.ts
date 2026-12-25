import type { ILibraryFile } from "@satd/game";

import type { ISpriteShelf } from "../core/types/sprite.type.ts";

import { useMemo } from "react";
import { buildSpriteShelves } from "../core/sprite/shelf.helper.ts";
import { useCustomStore } from "../state/custom.state.ts";
import { useGameStore } from "../state/game.state.ts";



/**
 * @description
 * The libraries of a game nothing is known of: none
 */
const NO_LIBRARIES: ReadonlyArray<ILibraryFile> = [];

/**
 * @description
 * Tell what there is to pick a sprite from: the libraries of the user's game, and the dictionaries of the custom models
 * of the project
 *
 * @returns The shelves of the sprite picker, none while neither is there. The list stays the same one until either changes.
 */
export function useSpriteShelves(): ReadonlyArray<ISpriteShelf> {
  const libraries = useGameStore(state => state.game?.libraries ?? NO_LIBRARIES);
  const customs = useCustomStore(state => state.customs);

  return useMemo(() => buildSpriteShelves(libraries, customs), [libraries, customs]);
}
