import type { ILibraryListing } from "../core/types/game.type.ts";

import { useEffect, useState } from "react";
import { readLibrary } from "../core/game/libraries.helper.ts";
import { useGameStore } from "../state/game.state.ts";



/**
 * @description
 * What is known of the libraries before any was read
 */
const NONE: ReadonlyMap<string, ILibraryListing> = new Map();

/**
 * @description
 * Read what sprite libraries of the user's game hold, and keep what is known of them up to date.
 * The libraries are read one after another, in the order they are given, and each is known as soon as it is read.
 * What was read stays known when other libraries are asked for, and is read anew once something else is known of the game:
 * a library in an archive is there when the folder is back within reach. Nothing is read once what used it is gone.
 *
 * @param libraries - The names of the libraries to read. The list has to stay the same one for as long as it asks for the same.
 * @returns What each library that was read holds, by its name
 */
export function useLibraryListings(libraries: ReadonlyArray<string>): ReadonlyMap<string, ILibraryListing> {
  const game = useGameStore(state => state.game);
  const [held, setHeld] = useState({ game, listings: NONE });

  useEffect(() => {
    let stopped = false;

    /**
     * @description
     * Read the libraries one after another, until all are read or none is wanted anymore
     *
     * @returns A promise that settles once the reading is over
     */
    const read = async (): Promise<void> => {
      for (const library of libraries) {
        const listing = await readLibrary(library);

        if (stopped) {
          return;
        }

        setHeld((known) => {
          const listings = known.game === game ? known.listings : NONE;

          return listings.get(library) === listing ? known : { game, listings: new Map(listings).set(library, listing) };
        });
      }
    };

    void read();

    return () => {
      stopped = true;
    };
  }, [libraries, game]);

  return held.game === game ? held.listings : NONE;
}
