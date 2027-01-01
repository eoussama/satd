import type { TNullable } from "@eoussama/core";
import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { IProject } from "../types/project.type.ts";
import type { IVersionQuestion } from "../types/question.type.ts";
import type { ITabWork } from "../types/tab.type.ts";

import { t } from "@satd/language";
import { canHold, countTaken, dropCopies } from "@satd/prefab";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { putBackground } from "../background/picture.helper.ts";
import { holdUntilGone } from "../cleaning/clean.helper.ts";
import { listProjectUses } from "../cleaning/uses.helper.ts";
import { PREFAB_FILE } from "../consts/file.const.ts";
import { settleCustoms } from "../custom/custom.helper.ts";
import { withCustom } from "../custom/entry.helper.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { askForFiles, readHandedFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { findFreeGroupName } from "../group/name.helper.ts";
import { carryGuides } from "../guide/keep.helper.ts";
import { keepEveryChange, keepProject, readKeptTime } from "../project/autosave.helper.ts";
import { isSameProject } from "../project/content.helper.ts";
import { bringBeside } from "../project/manage.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { describeDifference } from "../project/versions.helper.ts";
import { readProject, toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { changeKeeping, changeWork, findWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { createPrefabId } from "../utils/id.ts";
import { joinNames } from "../utils/names.ts";
import { isSameBackground } from "../view/background.helper.ts";
import { isSameSize } from "../view/screen.helper.ts";
import { holdProject, isHeld, releaseProject } from "../window/hold.helper.ts";
import { parsePrefabs } from "./file.helper.ts";
import { readPrefabs } from "./known.helper.ts";
import { toPrefab, toPrefabProject } from "./library.helper.ts";
import { changePrefab, withHeld } from "./manage.helper.ts";
import { countOn, noteMark } from "./taken.helper.ts";



/**
 * @description
 * Keep a prefab that came from elsewhere, and know it at once
 *
 * @param prefab - The prefab
 * @returns A promise that settles with whether the browser keeps it, which is said when it does not
 */
async function keep(prefab: IKnownPrefab): Promise<boolean> {
  const [error, summary] = await writeProject(prefab.id, toPrefabProject(prefab), Date.now());

  if (error !== null) {
    notify(t("prefab.nameCouldNotBeKeptInThis", { name: prefab.document.name, message: error.message }), { tone: EToastTone.ERROR });

    return false;
  }

  usePrefabStore.getState().put(prefab);
  useProjectStore.getState().keep(summary, null);

  return true;
}

/**
 * @description
 * Put what came from elsewhere in place of a prefab that is open, as a step of it that can be undone
 *
 * @param given - The prefab as it came
 * @param work - What the window has of the one that is open
 * @returns A promise that settles with whether it took the place
 */
async function replaceOpen(given: IKnownPrefab, work: ITabWork): Promise<boolean> {
  const { document, id } = given;
  const { document: { history: { present: { state } } }, project: { kept, prefab } } = work;
  const mark = countOn(prefab, kept?.document ?? state, state);

  if (!await changePrefab(id, t("prefab.takeAnotherVersion"), () => document)) {
    return false;
  }

  const screen = given.screen ?? work.view.screen;
  const { hoverColor, hoverNamed } = given.hoverColor === null ? work.view : { ...given, hoverColor: given.hoverColor };
  const [hidden, locked] = [new Set(given.hidden), new Set(given.locked)];

  if (id === useProjectStore.getState().id) {
    given.customs.forEach(custom => useCustomStore.getState().put(custom));
    void settleCustoms();
    useDocumentStore.setState({ hidden, locked });
    useViewStore.getState().setScreen(screen);
    useViewStore.getState().setHoverColor(hoverColor, hoverNamed);
  }
  else {
    changeWork(id, own => ({
      ...own,
      document: { ...own.document, hidden, locked },
      customs: { ...own.customs, customs: given.customs.reduce(withCustom, own.customs.customs) },
      view: isSameSize(screen, own.view.screen) ? { ...own.view, hoverColor, hoverNamed } : { ...own.view, hoverColor, hoverNamed, screen, isFitted: true },
    }));
  }

  if (given.background !== null && !isSameBackground(given.background, work.view.background)) {
    void putBackground(id, given.background);
  }

  if (mark !== null) {
    noteMark(state, mark);
    noteMark(findWork(id)?.document.history.present.state ?? document, given);
  }

  // What is changed on it from here on is counted on from it.
  await keepProject(id);

  return true;
}

/**
 * @description
 * Take the later version of a prefab that holds the same in both: what is a copy of that one is of no newer prefab than this browser has then.
 * Nothing else about it changes, and one that another window has is left to that.
 *
 * @param id - The id of the prefab
 * @param version - The version it came in
 * @returns A promise that settles once it is in that version
 */
async function renew(id: string, version: number): Promise<void> {
  const own = findWork(id)?.project.prefab ?? null;
  const wasHeld = isHeld(id);

  if (own !== null) {
    // The browser keeps it with the next change of it, which is counted on from there.
    changeKeeping(id, { prefab: { ...own, version: Math.max(own.version, version) } });

    return;
  }

  if (!await holdProject(id)) {
    return;
  }

  const [, kept] = await readProject(id);
  const mark = kept?.project.editor.prefab;

  if (kept !== null && mark !== undefined) {
    const { project, summary: { updatedAt } } = kept;
    const [, summary] = await writeProject(id, { ...project, editor: { ...project.editor, prefab: { ...mark, version: Math.max(mark.version, version) } } }, updatedAt, updatedAt);

    if (summary !== null) {
      useProjectStore.getState().keep(summary, null);
    }
  }

  if (!wasHeld) {
    releaseProject(id);
  }
}

/**
 * @description
 * Put what came from elsewhere in place of what this browser has of a prefab. Its copies follow it as they follow any change of it,
 * and where it is open it is a step that can be undone.
 *
 * @param known - The prefab as this browser has it
 * @param given - The prefab as it came
 * @returns A promise that settles with whether it took the place
 */
async function replace(known: IKnownPrefab, given: IKnownPrefab): Promise<boolean> {
  const { document, id } = given;
  const work = findWork(id);

  if (work !== null) {
    return replaceOpen(given, work);
  }

  return withHeld(id, async () => {
    const { document: next, editor } = toPrefabProject({ ...given, ...countTaken(known, given, Date.now()) });
    const [, kept] = await readProject(id);
    const own = kept?.project.editor ?? editor;
    // What came does not say where it was looked at from or how it is exported, nor at times its screen, what lies behind it and its hover color. That stays as it was.
    const project = createProject(next, {
      ...own,
      sheet: null,
      hidden: editor.hidden,
      locked: editor.locked,
      customs: editor.customs,
      screen: editor.screen ?? own.screen,
      background: editor.background ?? own.background,
      hoverColor: editor.hoverColor ?? own.hoverColor,
      hoverNamed: (editor.hoverColor === null ? own : editor).hoverNamed,
      prefab: editor.prefab ?? null,
    });
    const [error, summary] = await writeProject(id, project, Date.now());

    if (error === null) {
      useProjectStore.getState().keep(summary, null);
    }
    else {
      notify(t("prefab.nameCouldNotBeKeptInThis", { name: document.name, message: error.message }), { tone: EToastTone.ERROR });
    }

    return error === null;
  });
}

/**
 * @description
 * Bring back what a prefab was before what came from elsewhere took its place, as the user asked right after. Its copies follow it back:
 * it is in a later version than the one that goes. Where it is open it is a step of it that can be undone.
 * One that was changed since stays as it is, and what it was is brought back beside it.
 *
 * @param id - The id of the prefab
 * @param before - What it was
 * @param since - When the browser kept what took its place, in milliseconds since the first of January 1970
 * @returns A promise that settles once it is back, or was said not to be
 */
async function takeBack(id: string, before: IProject, since: number): Promise<void> {
  const old = toPrefab(id, before);

  await keepEveryChange(id);

  const [, now] = await readProject(id);
  const work = findWork(id);

  if (old === null || (now !== null && now.summary.updatedAt !== since)) {
    await bringBeside(toProjectRecord(id, before, since), before, null);
  }
  else if (work === null) {
    await withHeld(id, async () => {
      const taken = now === null ? null : toPrefab(id, now.project);
      const [error, summary] = await writeProject(id, { ...before, editor: { ...before.editor, prefab: countTaken(taken ?? old, old, Date.now()) } }, Date.now());

      if (error === null) {
        useProjectStore.getState().keep(summary, null);
      }
      else {
        notify(t("prefab.nameCouldNotBeBroughtBackMessage", { name: before.document.name, message: error.message }), { tone: EToastTone.ERROR });
      }

      return error === null;
    });
  }
  else {
    await replaceOpen(old, work);
  }
}

/**
 * @description
 * Read a prefab as this browser has it by now. What was changed a moment ago on one that is open is kept first,
 * and one that another window has just kept may not be known here yet.
 *
 * @param id - The id of the prefab
 * @returns A promise that settles with the prefab, or with null when it is not here
 */
async function readKnown(id: string): Promise<TNullable<IKnownPrefab>> {
  if (findWork(id) !== null) {
    await keepProject(id);
  }

  const [, kept] = await readProject(id);

  return (kept === null ? null : toPrefab(id, kept.project)) ?? readPrefabs().get(id) ?? null;
}

/**
 * @description
 * Check if a prefab that came from elsewhere is just as the one this browser has, whichever of the two is the later version.
 * One that does not say its screen, what lies behind it or its hover color is taken to have those the other has.
 *
 * @param known - The prefab as this browser has it
 * @param given - The prefab as it came
 * @returns True if it is, false otherwise
 */
function isSamePrefab(known: IKnownPrefab, given: IKnownPrefab): boolean {
  const { background, hoverColor, hoverNamed, screen } = known;
  const hover = given.hoverColor === null ? { hoverColor, hoverNamed } : null;

  return isSameProject(toPrefabProject(known), toPrefabProject({ ...given, screen: given.screen ?? screen, background: given.background ?? background, ...hover }));
}

/**
 * @description
 * Ask which is to be kept of a prefab this browser has and the one of the same id that came from elsewhere
 *
 * @param known - The prefab as this browser has it
 * @param given - The prefab as it came
 * @param from - What it came in, such as the name of a file
 * @returns The question
 */
function createQuestion(known: IKnownPrefab, given: IKnownPrefab, from: string): IVersionQuestion {
  return {
    title: t("prefab.whichNameDoYouWantToKeep", { name: known.document.name }),
    message: t("prefab.thisBrowserHasThePrefabAlreadyAnd", { from, document: describeDifference(known.document, given.document, from) }),
    versions: [
      {
        title: t("prefab.inThisBrowser"),
        name: known.document.name,
        count: known.document.textdraws.length,
        changedAt: known.version,
        outcome: t("prefab.everythingStaysAsItIs"),
        choose: t("prefab.keepThisBrowsers"),
      },
      {
        title: t("common.fromName", { name: from }),
        name: given.document.name,
        count: given.document.textdraws.length,
        changedAt: given.version,
        outcome: t("prefab.itTakesThePlaceOfTheOne"),
        choose: t("prefab.takeTheOther"),
      },
    ],
    alternative: t("prefab.import.keepBoth"),
  };
}

/**
 * @description
 * Have the copies of a prefab in another one be of the id that one was given here
 *
 * @param prefab - The prefab that holds the copies
 * @param ids - The new id of each prefab that has one, by the id it came with
 * @returns The prefab, under its new id where it has one itself
 */
function renumber(prefab: IKnownPrefab, ids: ReadonlyMap<string, string>): IKnownPrefab {
  const groups = prefab.document.groups.map(group => group.copy !== undefined && ids.has(group.copy.prefab)
    ? { ...group, copy: { ...group.copy, prefab: ids.get(group.copy.prefab) ?? group.copy.prefab } }
    : group);
  const document = { ...prefab.document, groups };

  carryGuides(prefab.document, document);

  return { ...prefab, id: ids.get(prefab.id) ?? prefab.id, document };
}

/**
 * @description
 * Have a prefab that came from elsewhere hold no copy of one that holds it by now, among those there are here, which would have no end.
 * What was such a copy is a plain group.
 *
 * @param prefab - The prefab
 * @returns The prefab, which is the very one it was where it holds none
 */
function endWithin(prefab: IKnownPrefab): IKnownPrefab {
  const document = dropCopies(prefab.document, copy => !canHold(readPrefabs(), prefab.id, copy.prefab));

  if (document === prefab.document) {
    return prefab;
  }

  carryGuides(prefab.document, document);

  return { ...prefab, document };
}

/**
 * @description
 * Take prefabs from elsewhere in among those of this browser. One that is not here yet is kept as it is, and one that is and holds the same stays,
 * in the later version of the two, since the copies that come from there are as that one.
 * Where it is here and does not, the user is asked which to keep: the one that is here, the other, or both. Taking the other can be undone right after.
 * The project that is on is left as it is.
 *
 * @param given - The prefabs
 * @param from - What they came in, such as the name of a file
 * @returns A promise that settles with the prefabs that are here now of those, or were
 */
export async function importPrefabs(given: ReadonlyArray<IKnownPrefab>, from: string): Promise<ReadonlyArray<string>> {
  const ids = new Map<string, string>();
  const [taken, same, replaced]: [Array<IKnownPrefab>, Array<IKnownPrefab>, Array<IKnownPrefab>] = [[], [], []];
  const asked: Array<readonly [IKnownPrefab, IKnownPrefab]> = [];

  for (const prefab of given) {
    const known = await readKnown(prefab.id);

    if (known === null) {
      const [error, kept] = await readProject(prefab.id);

      // Something else is under the id, or something that cannot be read, such as the prefab as a newer version of the editor kept it. It stays as it is.
      if (kept !== null || error?.failure === EStorageFailure.UNREADABLE) {
        ids.set(prefab.id, createPrefabId());
      }

      taken.push(prefab);
    }
    else if (isSamePrefab(known, prefab)) {
      same.push(prefab);

      if (prefab.version > known.version) {
        await renew(prefab.id, prefab.version);
      }
    }
    else {
      asked.push([known, prefab]);
    }
  }

  for (const [known, prefab] of asked) {
    const answer = await useDialogStore.getState().ask(createQuestion(known, prefab, from));

    if (answer === EAnswer.SECOND) {
      replaced.push(prefab);
    }
    else if (answer === EAnswer.ALTERNATIVE) {
      const { name } = prefab.document;
      const names = new Set([...readPrefabs().values(), ...taken].map(({ document }) => document.name));

      ids.set(prefab.id, createPrefabId());
      // The two are told apart by their names, as any two are that are made here.
      taken.push({ ...prefab, document: names.has(name) ? renameDocument(prefab.document, findFreeGroupName(names, name)) : prefab.document });
    }
  }

  const [kept, changed]: [Array<IKnownPrefab>, Array<IKnownPrefab>] = [[], []];

  for (const one of taken) {
    const prefab = endWithin(renumber(one, ids));

    if (await keep(prefab)) {
      kept.push(prefab);
    }
  }

  const undone: Array<readonly [bringBack: () => Promise<void>, letGo: () => void]> = [];

  for (const prefab of replaced) {
    const { id } = prefab;
    const known = await readKnown(id);
    const [, before] = await readProject(id);

    if (known !== null && await replace(known, endWithin(renumber(prefab, new Map([...ids].filter(([other]) => other !== id)))))) {
      const since = readKeptTime(id);

      changed.push(prefab);
      undone.push(...before === null ? [] : [[async () => takeBack(id, before.project, since), holdUntilGone(listProjectUses(before.project))] as const]);
    }
  }

  const [first] = [...kept, ...changed, ...same];

  if (first !== undefined) {
    useToolStore.getState().pick({ prefab: first.id });
  }

  const action = { label: t("prefab.import.show"), run: () => useToolStore.getState().openPicker(EToolKind.PREFAB) };

  if (kept.length > 0) {
    notify(t("prefab.namesAreAmongYourPrefabs", { count: kept.length, names: joinNames(kept.map(({ document }) => document.name)) }), { action });
  }

  if (changed.length > 0) {
    const letGo = (): void => undone.forEach(([, release]) => release());

    /**
     * @description
     * Bring back all that was there, one after the other: one that holds another comes before it in a file, and does not follow that back by itself then
     *
     * @returns A promise that settles once they are back, or were said not to be
     */
    const undo = async (): Promise<void> => {
      for (const [bringBack] of undone) {
        await bringBack();
      }
    };

    // One that is open in a browser that keeps nothing is undone on its tab.
    notify(t("prefab.namesAreNowAsFromHas", { count: changed.length, names: joinNames(changed.map(({ document }) => document.name)), from }), undone.length < changed.length ? { action, onExpire: letGo } : { action: { label: t("prefab.import.undo"), run: () => void undo().finally(letGo) }, onExpire: letGo });
  }

  if (kept.length + changed.length === 0 && same.length > 0 && asked.length === 0) {
    notify(t("prefab.namesAreAmongYourPrefabsAlready", { count: same.length, names: joinNames(same.map(({ document }) => document.name)), from }));
  }

  return [...kept, ...changed, ...same].map(({ id }) => id);
}

/**
 * @description
 * Take the prefabs of a text in, as the one of a file or one that was pasted. What is wrong with it is said.
 *
 * @param text - The text, which is not trusted
 * @param from - What it came in, such as the name of a file
 * @returns A promise that settles with the ids of the prefabs that are here now of those in it
 */
export async function importPrefabText(text: string, from: string): Promise<ReadonlyArray<string>> {
  const [error, prefabs] = parsePrefabs(text);

  if (error !== null) {
    notify(t("prefab.noPrefabWasTakenFromFromMessage", { from, message: error.message }), { tone: EToastTone.ERROR });

    return [];
  }

  return importPrefabs(prefabs, from);
}

/**
 * @description
 * Ask the user for files of prefabs, and take in what they hold
 *
 * @returns A promise that settles once they are taken in or refused, or the user gave up
 */
export async function importPrefabFiles(): Promise<void> {
  const [error, files] = await askForFiles(PREFAB_FILE, true);
  let unread: TNullable<Error> = error;

  for (const handed of files ?? []) {
    const [problem, file] = await readHandedFile(handed);

    unread = problem ?? unread;

    if (file !== null) {
      await importPrefabText(file.text, file.name);
    }
  }

  if (unread !== null) {
    notify(t("prefab.aFileCouldNotBeOpenedUnread", { unread: describeFileError(unread) }), { tone: EToastTone.ERROR });
  }
}
