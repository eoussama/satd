import type { TNullable } from "@eoussama/core";

import type { TGamePart } from "../enums/index.ts";
import type { IGameFile, IGameFolder, IGamePart } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { GAME_DICTIONARIES, GAME_PART_PATHS, LIBRARY_EXTENSION, LIBRARY_FOLDER } from "../consts/index.ts";
import { EGamePart } from "../enums/index.ts";
import { isLibraryPlace } from "./library.helper.ts";
import { splitPath, toPathKey } from "./path.helper.ts";



/**
 * @description
 * What the editor does without each thing it reads, in words to show a user
 */
const WITHOUT: Readonly<Record<TGamePart, string>> = {
  [EGamePart.FONT_DATA]: "Text is laid out with stand-in widths, so it can break its lines elsewhere than in the game. Positions, colors, sprites and Pawn code are exact without the widths.",
  [EGamePart.FONT_SHEETS]: "Text is drawn with a stand-in font. Where a text sits and where its lines break are the same without the sheets.",
  [EGamePart.SPRITES]: "A sprite whose library is missing is drawn as its rectangle with its name, at its own place and size.",
  [EGamePart.BUTTONS]: "The pictures of the buttons ~u~, ~d~, ~<~ and ~>~ cannot be drawn, and the room each takes in a text stays empty. The rest of the text is drawn as it is.",
  [EGamePart.SAMP_SPRITES]: "SA-MP installs them, not the game. A sprite of samaps or vehicleprev is drawn as its rectangle with its name.",
  [EGamePart.MODELS]: "A model preview is drawn as its rectangle with the number of its model.",
};

/**
 * @description
 * The place of every file the editor knows by its name, in the form paths are compared in:
 * the files of each thing it reads, and those of the dictionaries the game makes itself
 */
const KNOWN_PLACES: ReadonlySet<string> = new Set([...Object.values(GAME_PART_PATHS).flat(), ...GAME_DICTIONARIES.values()].map(toPathKey));

/**
 * @description
 * The place of each of those files under its name alone, which is how a file with no folder is told
 */
const LOOSE_PLACES: ReadonlyMap<string, string> = new Map(Array.from(KNOWN_PLACES, place => [place.slice(place.lastIndexOf("/") + 1), place]));

/**
 * @description
 * How many names the longest place has that the editor knows a file by, a sprite library included.
 * A file speaks for a folder by that many names at the end of its path at most, however deep it lies.
 */
const LONGEST_PLACE = Math.max(splitPath(LIBRARY_FOLDER).length + 1, ...Array.from(KNOWN_PLACES, place => splitPath(place).length));

/**
 * @description
 * A folder of a listing that may be the game's, and how many files speak for it
 */
interface ICandidate {

  /**
   * @description
   * The names of the path of the folder, as the listing writes them
   */
  readonly names: ReadonlyArray<string>;

  /**
   * @description
   * How many files of the listing lie under it where the game keeps a file the editor knows
   */
  readonly votes: number;
}

/**
 * @description
 * Find the folder of a listing that is the game's: the one most files lie under where the game keeps a file
 * the editor knows. Of two folders with as many files, the one nearer the top of the listing is taken,
 * and of two that are as near, the one the listing has first.
 * Only the end of each path is looked at, so a listing of a whole disk costs no more for the depth of its folders.
 *
 * @param paths - The path of each file of the listing, as the names it is made of
 * @returns The names of the path of the folder, none for the top of the listing, or null if no folder is the game's
 */
function findRoot(paths: ReadonlyArray<ReadonlyArray<string>>): TNullable<ReadonlyArray<string>> {
  const candidates = new Map<string, ICandidate>();

  for (const names of paths) {
    for (let depth = Math.max(names.length - LONGEST_PLACE, 0); depth < names.length; depth++) {
      const place = names.slice(depth).join("/").toLowerCase();

      if (KNOWN_PLACES.has(place) || isLibraryPlace(place)) {
        const root = names.slice(0, depth);
        const key = root.join("/").toLowerCase();
        const candidate = candidates.get(key) ?? { names: root, votes: 0 };

        candidates.set(key, { names: candidate.names, votes: candidate.votes + 1 });
      }
    }
  }

  const best = Array.from(candidates.values()).reduce<TNullable<ICandidate>>((kept, candidate) => {
    const isBetter = isNil(kept) || candidate.votes > kept.votes || (candidate.votes === kept.votes && candidate.names.length < kept.names.length);

    return isBetter ? candidate : kept;
  }, null);

  return best?.names ?? null;
}

/**
 * @description
 * Find the place of a file by its name alone, whatever folder it lies in: where the game keeps a file
 * of that name, or the folder of sprite libraries for any other texture dictionary
 *
 * @param names - The names of the path of the file, as the listing writes them
 * @returns The place of the file, or null if it has none: its path names nothing, or its name is none the editor knows
 */
function findLoosePlace(names: ReadonlyArray<string>): TNullable<string> {
  const name = names.at(-1)?.toLowerCase();

  if (isNil(name)) {
    return null;
  }

  return LOOSE_PLACES.get(name) ?? (name.endsWith(LIBRARY_EXTENSION) ? toPathKey(`${LIBRARY_FOLDER}/${name}`) : null);
}

/**
 * @description
 * Find the place of a file in the game's folder: its path from that folder
 *
 * @param names - The names of the path of the file, as the listing writes them
 * @param root - The names of the path of the game's folder
 * @returns The place of the file, or null if it lies outside the game's folder
 */
function findPlace(names: ReadonlyArray<string>, root: ReadonlyArray<string>): TNullable<string> {
  const isUnder = names.length > root.length && root.every((part, index) => part.toLowerCase() === names[index]?.toLowerCase());

  return isUnder ? names.slice(root.length).join("/").toLowerCase() : null;
}

/**
 * @description
 * Write a list of things the way a sentence names them: a, a and b, or a, b and c
 *
 * @param items - The things to name, of which there is at least one
 * @returns The list
 */
function formatList(items: ReadonlyArray<string>): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/**
 * @description
 * Tell what the game's folder has of one of the things the editor reads
 *
 * @param part - The thing to tell about
 * @param files - The files of the game's folder, each under its place
 * @returns What the folder has of it, what it lacks, and what the editor does without that
 */
function surveyPart(part: TGamePart, files: ReadonlyMap<string, IGameFile>): IGamePart {
  const paths = GAME_PART_PATHS[part];
  const libraries = part === EGamePart.SPRITES ? Array.from(files).filter(([place]) => isLibraryPlace(place)) : [];
  const found = [...paths.flatMap(path => files.get(toPathKey(path)) ?? []), ...libraries.map(([, file]) => file)];
  const missing = [...paths.filter(path => !files.has(toPathKey(path))), ...(part === EGamePart.SPRITES && libraries.length === 0 ? [LIBRARY_FOLDER] : [])];

  return {
    part,
    found: found.map(file => file.path),
    missing,
    message: missing.length === 0 ? null : `${formatList(missing)} ${missing.length === 1 ? "was" : "were"} not found. ${WITHOUT[part]}`,
  };
}

/**
 * @description
 * Find the game in a listing of files, and tell what it has of each thing the editor reads.
 * The user may have picked the game's folder, a folder above it, or a models or a data folder on its own:
 * the game's folder is the one most files lie under where the game keeps a file the editor knows,
 * whatever the case of the letters. Files outside it are left alone.
 * When no folder of the listing is the game's, its files are taken by their names alone, whatever folder each lies in:
 * each is put where the game keeps a file of that name, and any other texture dictionary in its folder
 * of sprite libraries, under the name it has. That is how the two font files are found when they are handed over
 * on their own or in a folder of any name, the sprite libraries when their folder is picked without the one above it,
 * and a dictionary of the user's own.
 * No file is read. A file is known by its name here, and by what it holds once it is read.
 * See "Which file is for what" and "With no files" in docs/assets.md.
 *
 * @param files - The files of the listing
 * @returns The game's folder: where it is, its files, and what it has and lacks of each thing the editor reads
 */
export function findGameFolder(files: ReadonlyArray<IGameFile>): IGameFolder {
  const listed = files.map(file => ({ file, names: splitPath(file.path) }));
  const root = findRoot(listed.map(entry => entry.names));
  const placed = new Map<string, IGameFile>();

  for (const { file, names } of listed) {
    const place = isNil(root) ? findLoosePlace(names) : findPlace(names, root);

    if (!isNil(place) && !placed.has(place)) {
      placed.set(place, file);
    }
  }

  return {
    root: root?.join("/") ?? null,
    files: placed,
    parts: Object.values(EGamePart).map(part => surveyPart(part, placed)),
  };
}
