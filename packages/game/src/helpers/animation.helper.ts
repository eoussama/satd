import type { TNullable } from "@eoussama/core";
import type { TTextKey } from "@satd/language";

import type { IAnimationTrack } from "@satd/models";

import type { IGameCache, IGameFolder, IGameProblem, ILoadedAnimation, ILoadedFile } from "../types/index.ts";
import { isDefined, isNil } from "@eoussama/core";
import { t } from "@satd/language";
import { EArchiveEntryKind, findAnimation, findAnimationGroup, IDLE_ANIMATION_PLACE, listAnimations, parseAnimationGroups, readAnimation } from "@satd/models";
import { toNameKey } from "@satd/preview";

import { ANIMATION_GROUPS_PATH, ANIMATIONS_PATH } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { loadArchiveFile } from "./archive.helper.ts";
import { toLineProblems } from "./definitions.helper.ts";
import { loadGameFile } from "./file.helper.ts";



/**
 * @description
 * The name of the animation file that is no part of an archive, in the form names are compared in.
 * Of the groups of the stock game, only that of skaters has its animations in another.
 */
const PED_ANIMATIONS = "PED";

/**
 * @description
 * What an animation that is not there costs, in words to show a user
 */
const WITHOUT_POSE: TTextKey = "game.aSkinOfTheGroupIsNot";

/**
 * @description
 * Find an animation in an animation file and read its tracks
 *
 * @param file - The file, by its bytes
 * @param name - The name of the animation
 * @param source - What to call the file in a problem
 * @param path - The place of the file in the game's folder, or that of the archive it is in
 * @returns The tracks, or what kept them from being read
 */
function readTracks(file: Uint8Array, name: string, source: string, path: string): { readonly animation: TNullable<ReadonlyArray<IAnimationTrack>>; readonly problems: ReadonlyArray<IGameProblem> } {
  const [listError, entries] = listAnimations(file);
  const entry = isNil(entries) ? null : findAnimation(entries, name);

  if (listError === null && isNil(entry)) {
    return { animation: null, problems: [{ code: EGameProblemCode.INVALID_ANIMATIONS, path, message: t("game.sourceHasNoAnimationNamedNameWithoutpose", { source, name, withoutPose: t(WITHOUT_POSE) }) }] };
  }

  const [error, animation] = isNil(entry) ? [listError, null] : readAnimation(file, entry);

  return isNil(animation)
    ? { animation: null, problems: [{ code: EGameProblemCode.INVALID_ANIMATIONS, path, message: t("game.sourceIsNotAFileOfAnimations", { source, message: error?.message ?? "", withoutPose: t(WITHOUT_POSE) }) }] }
    : { animation, problems: [] };
}

/**
 * @description
 * Read the animation the skins of an animation group stand in: the fourth of the group in the game's list,
 * from the animation file the list names. That file is anim/ped.ifp for all but one group of the stock game,
 * whose file is in an archive. It is read once for a group.
 * See "Which animation" in docs/models.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param name - The name of the group, which the definition of a skin gives
 * @param cache - What was read of the game before
 * @returns The tracks of the animation, what has been read of the game, and what kept them from being read if anything did
 */
export async function loadIdleAnimation(folder: TNullable<IGameFolder>, name: string, cache: IGameCache): Promise<ILoadedAnimation> {
  const kept = cache.models.animations.get(name);

  if (isDefined(kept)) {
    return { animation: kept, cache, problems: [] };
  }

  const list = await loadGameFile(folder, ANIMATION_GROUPS_PATH, cache);
  const groups = isNil(list.file) ? { groups: [], problems: [] } : parseAnimationGroups(list.file.bytes);
  const group = findAnimationGroup(groups, name);
  const animationName = group?.animations[IDLE_ANIMATION_PLACE];

  if (isNil(group) || isNil(animationName)) {
    const problems = isNil(list.file)
      ? list.problems
      : [...toLineProblems(ANIMATION_GROUPS_PATH, groups.problems), { code: EGameProblemCode.INVALID_ANIMATIONS, path: ANIMATION_GROUPS_PATH, message: t("game.animationgroupspathHasNoIdleAnimationForThe", { animationGroupsPath: ANIMATION_GROUPS_PATH, name, withoutPose: t(WITHOUT_POSE) }) }];

    return { animation: null, cache: list.cache, problems };
  }

  const isLoose = toNameKey(group.fileName) === PED_ANIMATIONS;
  const loaded: ILoadedFile = isLoose
    ? await loadGameFile(folder, ANIMATIONS_PATH, list.cache)
    : await loadArchiveFile(folder, group.fileName, EArchiveEntryKind.ANIMATION, list.cache);

  if (isNil(loaded.file)) {
    return { animation: null, cache: loaded.cache, problems: loaded.problems };
  }

  const { animation, problems } = readTracks(loaded.file.bytes, animationName, isLoose ? ANIMATIONS_PATH : `${group.fileName}.${EArchiveEntryKind.ANIMATION}`, loaded.file.path);
  const { cache: read } = loaded;

  return isNil(animation)
    ? { animation: null, cache: read, problems }
    : { animation, cache: { ...read, models: { ...read.models, animations: new Map(read.models.animations).set(name, animation) } }, problems: [] };
}
