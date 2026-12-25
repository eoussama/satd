import type { TNullable } from "@eoussama/core";
import type { IDefinitionFile, ILineProblem } from "@satd/models";

import type { IGameCache, IGameFolder, IGameProblem, ILoadedDefinitions } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { CLIENT_DEFINITIONS } from "@satd/catalog";
import { EListedFileKind, parseDefinitionFile, parseFileList } from "@satd/models";
import { toModelTable } from "@satd/preview";

import { CUSTOM_DEFINITIONS_PATH, DEFAULT_DEFINITION_PATHS, DEFAULT_LIST_PATH, EMPTY_GAME_CACHE, MAP_LIST_PATH, SAMP_DEFINITIONS_PATH } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { bindModels } from "./archive.helper.ts";
import { listCustomModels, toCustomDefinition } from "./custom.helper.ts";
import { hasGameFile, loadGameFile } from "./file.helper.ts";
import { splitPath } from "./path.helper.ts";



/**
 * @description
 * Give the problems of the lines of a text file of the game as one problem of the file, which tells the first of them
 *
 * @param path - The place of the file in the game's folder
 * @param problems - What is wrong with its lines
 * @returns One problem, or none for a file with nothing wrong
 */
export function toLineProblems(path: string, problems: ReadonlyArray<ILineProblem>): ReadonlyArray<IGameProblem> {
  const [first, ...others] = problems;

  if (isNil(first)) {
    return [];
  }

  const message = `${path}, line ${first.line}: ${first.message}.${others.length === 0 ? "" : ` ${others.length} more of its lines cannot be read.`}`;

  return [{ code: EGameProblemCode.INVALID_LINE, path, message }];
}

/**
 * @description
 * Say that definition files are missing, as one problem however many they are
 *
 * @param paths - The files, by their places in the game's folder
 * @param folder - The game's folder, or null when there is none to read from
 * @returns One problem, or none when nothing is missing
 */
function toMissingProblems(paths: ReadonlyArray<string>, folder: TNullable<IGameFolder>): ReadonlyArray<IGameProblem> {
  const [first, ...others] = paths;

  if (isNil(first)) {
    return [];
  }

  const files = others.length === 0 ? `${first} was` : `${first} and ${others.length} more of the files that say what a model number is were`;
  const reason = isNil(folder) ? "not kept, and there is no game folder to read from" : "not found in the game folder";

  return [{ code: EGameProblemCode.MISSING_FILE, path: first, message: `${files} ${reason}. A model that is declared there cannot be shown.` }];
}

/**
 * @description
 * Read what each model number of a game is: from every definition file its two lists name, in the order it reads them,
 * then from the two of SA-MP. What the client changes in the game's own files is laid over those,
 * since it serves the game a few files of its own that no folder has. The custom models that are at hand come last.
 * All of it is read once. A file that is missing costs the models it declares.
 * The archives a player's lists name are not looked at: the client serves the game lists of its own.
 * See "Definition files" in docs/models.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param cache - What was read of the game before, nothing when left out
 * @returns What each model number is, what has been read of the game, and what could not be read
 */
export async function loadDefinitions(folder: TNullable<IGameFolder>, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedDefinitions> {
  let read = bindModels(folder, cache);
  const kept = read.models.definitions;

  if (isDefined(kept)) {
    return { ...kept, cache: read };
  }

  const problems: Array<IGameProblem> = [];
  const missing: Array<string> = [];

  const take = async (path: string): Promise<TNullable<Uint8Array>> => {
    if (!hasGameFile(folder, path, read)) {
      missing.push(path);

      return null;
    }

    const loaded = await loadGameFile(folder, path, read);

    read = loaded.cache;
    problems.push(...loaded.problems);

    return loaded.file?.bytes ?? null;
  };

  const takeList = async (path: string): Promise<ReadonlyArray<string>> => {
    const bytes = await take(path);

    return isNil(bytes) ? [] : parseFileList(bytes).files.filter(file => file.kind === EListedFileKind.DEFINITIONS).map(file => splitPath(file.path).join("/"));
  };

  const takeDefinitions = async (paths: ReadonlyArray<string>): Promise<ReadonlyArray<IDefinitionFile>> => {
    const files: Array<IDefinitionFile> = [];

    for (const path of paths) {
      const bytes = await take(path);

      if (isDefined(bytes)) {
        const file = parseDefinitionFile(bytes);

        files.push(file);
        problems.push(...toLineProblems(path, file.problems));
      }
    }

    return files;
  };

  const hasList = hasGameFile(folder, DEFAULT_LIST_PATH, read);
  const stock = await takeDefinitions([...hasList ? await takeList(DEFAULT_LIST_PATH) : DEFAULT_DEFINITION_PATHS, ...await takeList(MAP_LIST_PATH)]);
  const added = await takeDefinitions([SAMP_DEFINITIONS_PATH, CUSTOM_DEFINITIONS_PATH].filter(path => hasGameFile(folder, path, read)));
  const declared = toModelTable([...stock, { models: CLIENT_DEFINITIONS, parents: [], problems: [] }, ...added]);
  const models = new Map(declared.models);

  problems.unshift(...toMissingProblems(missing, folder));

  for (const custom of listCustomModels(read)) {
    const definition = toCustomDefinition(custom, declared);

    if (isDefined(definition)) {
      models.set(custom.model, definition);
    }
    else {
      const message = `The client makes no custom model ${custom.model} of ${custom.base}. ${custom.model > 0 ? "A skin has to be based on a skin." : "An object has to be based on an object of the map."}`;

      problems.push({ code: EGameProblemCode.INVALID_CUSTOM_MODEL, path: null, message });
    }
  }

  const definitions = { table: { models, parents: declared.parents }, problems };

  return { ...definitions, cache: { ...read, models: { ...read.models, definitions } } };
}
