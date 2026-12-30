import type { ICustomModel } from "@satd/game";

import type { ICustomEntry, ICustomStatus } from "../types/custom.type.ts";

import { toError, tryCatch } from "@eoussama/core";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { toPlainName } from "../character/plain.helper.ts";
import { holdUntilGone, pauseCleaning } from "../cleaning/clean.helper.ts";
import { listUses } from "../cleaning/uses.helper.ts";
import { CUSTOM_ACCEPT } from "../consts/file.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { pickFiles } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { getGameClient } from "../game/client.helper.ts";
import { forgetLibrary } from "../game/libraries.helper.ts";
import { retryTextures } from "../game/textures.helper.ts";
import { forgetPortrait } from "../model/portrait.helper.ts";
import { retryPreviews } from "../preview/previews.helper.ts";
import { changeWork, findAnyWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { joinNames } from "../utils/names.ts";
import { getCustomName, toCustomLibrary, withCustom } from "./entry.helper.ts";
import { NO_FILES, sortFiles } from "./given.helper.ts";



/**
 * @description
 * The numbers of the custom models the worker was handed last, whose pictures and textures change when they go
 */
let handed: ReadonlyArray<number> = [];

/**
 * @description
 * The numbers of the custom models that came or went and whose pictures and textures were not made anew yet.
 * An answer of the worker that another change overtook leaves them to the next.
 */
const touched = new Set<number>();

/**
 * @description
 * Have everything made anew that shows some custom models: their previews, the sprites that name their dictionaries,
 * and what the pickers show of both
 *
 * @param models - The numbers of the models
 */
function refresh(models: ReadonlyArray<number>): void {
  if (models.length === 0) {
    return;
  }

  retryPreviews(models);

  for (const model of models) {
    retryTextures(toCustomLibrary(model));
    forgetLibrary(toCustomLibrary(model));
    forgetPortrait(model);
  }

  useGameStore.getState().bump();
}

/**
 * @description
 * Hand the custom models of the project to the worker, in place of those it had, and take how each stands in this browser.
 * What shows any of them, or one that is gone, is made anew. A project without any that follows one without any asks for nothing.
 *
 * @returns A promise that settles with how each stands, or with none when the project was left meanwhile
 */
export async function settleCustoms(): Promise<ReadonlyArray<ICustomStatus>> {
  const { customs } = useCustomStore.getState();

  if (customs.length === 0 && handed.length === 0) {
    return [];
  }

  const before = handed;

  handed = customs.map(custom => custom.model);
  [...before, ...handed].forEach(model => touched.add(model));

  const [error, statuses] = await tryCatch(async () => getGameClient().customs(customs));

  if (error !== null || useCustomStore.getState().customs !== customs) {
    return [];
  }

  const models = Array.from(touched);

  touched.clear();
  useCustomStore.getState().settle(statuses);
  refresh(models);

  return statuses;
}

/**
 * @description
 * Hand the custom models of the project to the worker, and say which of some of them this browser does not have the files of,
 * as when a project or a prefab comes from another one. The toast leads to where the files are given again.
 *
 * @param isAsked - Tells which it is said of, by their numbers. It is of every one unless given.
 * @returns A promise that settles once how they stand is known
 */
export async function settleAndTell(isAsked: (model: number) => boolean = () => true): Promise<void> {
  const missing = (await settleCustoms()).filter(status => status.isMissing && isAsked(status.model)).map(status => status.model);

  if (missing.length > 0) {
    const names = joinNames(useCustomStore.getState().customs.filter(custom => missing.includes(custom.model)).map(custom => `${getCustomName(custom)} (${custom.model})`));

    notify(missing.length === 1
      ? `The files of the custom model ${names} are not in this browser. A placeholder stands in for it until you give them.`
      : `The files of the custom models ${names} are not in this browser. Placeholders stand in for them until you give them.`, {
      action: { label: missing.length === 1 ? "Give its files" : "Give their files", run: () => useDialogStore.getState().openCustoms(missing[0]) },
    });
  }
}

/**
 * @description
 * Take the custom models of a project that is being opened, and say which of them this browser does not have the files of
 *
 * @param customs - The custom models the project names
 * @returns A promise that settles once how they stand is known
 */
export async function openCustoms(customs: ReadonlyArray<ICustomEntry>): Promise<void> {
  useCustomStore.getState().open(customs);

  return settleAndTell();
}

/**
 * @description
 * Take a custom model in for the project being edited, in place of the one it has under the same number if there is one.
 * The worker checks the two files the way the game reads them, and keeps them in the browser. It is of that project whichever tab is on once it has.
 *
 * @param custom - The number of the model, and that of the model it is based on
 * @param shape - Its model file
 * @param textures - Its texture dictionary
 * @returns A promise that settles with whether it was taken in, and with what is wrong or worth knowing
 */
export async function addCustom(custom: ICustomModel, shape: File, textures: File): Promise<readonly [taken: boolean, problems: ReadonlyArray<string>]> {
  const { id } = useProjectStore.getState();
  const resume = pauseCleaning();
  // The names are kept and searched, and a Mac gives a letter and its accent in two pieces.
  const [error, taking] = await tryCatch(async () => getGameClient().takeCustom(custom, { name: toPlainName(shape.name), file: shape }, { name: toPlainName(textures.name), file: textures }));

  resume();

  if (error !== null) {
    return [false, [`The files could not be read. ${describeFileError(toError(error))}`]];
  }

  if (taking.entry === null) {
    return [false, taking.problems];
  }

  const { entry } = taking;

  // Another project was gone to meanwhile. The model is there as this one is gone back to, and the worker has one that is none of the other.
  if (useProjectStore.getState().id !== id) {
    const isOpen = findAnyWork(id) !== null;

    changeWork(id, work => ({ ...work, customs: { ...work.customs, customs: withCustom(work.customs.customs, entry) } }));
    handed = [...handed, custom.model];
    await settleCustoms();

    return [isOpen, isOpen ? taking.problems : []];
  }

  const { put, statuses, settle } = useCustomStore.getState();

  put(entry);
  settle([...Array.from(statuses.values()).filter(status => status.model !== custom.model), { model: custom.model, isMissing: false, problem: null }]);
  handed = useCustomStore.getState().customs.map(other => other.model);
  refresh([custom.model]);

  return [true, taking.problems];
}

/**
 * @description
 * Ask the user for the two files of a custom model this browser does not have them of, and take them in.
 * The dialog of the custom models goes on asking, and says what is wrong, when they are not the two, or not files the game reads.
 *
 * @param entry - The custom model, as the project names it
 * @returns A promise that settles once the files are taken in, the dialog asks for them, or the user gave up
 */
export async function askForCustomFiles(entry: ICustomEntry): Promise<void> {
  const files = await pickFiles(CUSTOM_ACCEPT, true);
  const [{ shape, textures }] = sortFiles(NO_FILES, files);

  if (files.length === 0) {
    return;
  }

  const [isTaken, problems] = shape === null || textures === null
    ? [false, [`${getCustomName(entry)} needs two files, chosen together: its model file (.dff) and its texture dictionary (.txd).`]]
    : await addCustom({ model: entry.model, base: entry.base }, shape, textures);

  if (problems.length > 0) {
    notify(problems.join(" "), { tone: EToastTone.ERROR });
  }

  if (!isTaken) {
    useDialogStore.getState().openCustoms(entry.model);
  }
}

/**
 * @description
 * Take a custom model out of the project being edited, with a toast that offers to bring it back:
 * its files stay in the browser until then, and for as long as any project has them. A preview of it shows what the game shows for a number no model has.
 *
 * @param entry - The custom model
 */
export function removeCustom(entry: ICustomEntry): void {
  const { id } = useProjectStore.getState();
  const letGo = holdUntilGone(listUses([], [entry]));

  useCustomStore.getState().remove(entry.model);
  void settleCustoms();

  notify(`Removed ${getCustomName(entry)}`, {
    action: {
      label: "Undo",
      run: () => {
        // Another tab may be on by then. The worker is handed the model once the one of its project is gone back to.
        if (useProjectStore.getState().id === id) {
          useCustomStore.getState().put(entry);
          void settleCustoms();
        }
        else {
          changeWork(id, work => ({ ...work, customs: { ...work.customs, customs: withCustom(work.customs.customs, entry) } }));
        }

        letGo();
      },
    },
    onExpire: letGo,
  });
}
