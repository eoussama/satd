import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";

import type { ICustomEntry } from "../types/custom.type.ts";
import type { IKnownPrefab } from "../types/prefab.type.ts";

import { toDerivedId } from "@satd/dsl";
import { record } from "@satd/history";
import { t } from "@satd/language";
import { canGroup, EMemberKind, groupMembers, isPreviewFont, isSpriteFont, listGroupTextDraws, splitSpriteText } from "@satd/model";
import { becomeCopy, createPrefab } from "@satd/prefab";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { PIECE_TITLES } from "../consts/piece.const.ts";
import { toCustomLibrary } from "../custom/entry.helper.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { findFreeGroupName, getGroupTitle, nameGroup } from "../group/name.helper.ts";
import { getSelectedUnits, toGroupUnit, toPicked } from "../group/unit.helper.ts";
import { carryGuides } from "../guide/keep.helper.ts";
import { readPieces } from "../piece/read.helper.ts";
import { writeProject } from "../storage/projects.helper.ts";
import { changeWork, findAnyWork } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { createPrefabId } from "../utils/id.ts";
import { findPrefab } from "./follow.helper.ts";
import { toPrefabProject } from "./library.helper.ts";
import { offerPiece } from "./offer.helper.ts";



/**
 * @description
 * What the step is called that makes a prefab
 */
const MAKE_LABEL = t("prefab.makeAPrefab");

/**
 * @description
 * What a prefab is named after that is made of what is in no group of its own, with the first number that is free
 */
const NAME_STEM = t("prefab.make.prefab0");

/**
 * @description
 * Tell which group is made a prefab as it is: the one that is selected and nothing else, unless it is a copy of one, or ready-made.
 * What a prefab is made of is what is in the group, and what is ready-made says on its group what it is.
 *
 * @returns The id of the group, or null when what is selected is put in a group first
 */
function readPlainGroup(): TNullable<string> {
  const [unit, ...others] = getSelectedUnits();
  const group = unit?.kind === EMemberKind.GROUP && others.length === 0 ? useDocumentStore.getState().history.present.state.groups.find(({ id }) => id === unit.id) : undefined;

  return group !== undefined && group.piece === undefined && findPrefab(group.copy) === null ? group.id : null;
}

/**
 * @description
 * Put what is selected in a group a prefab is made of. That is called as the next prefab is that has no name of its own.
 * The one around something ready-made is called what that was, which is called what it is from then on: Buy holds a Rounded button.
 *
 * @param document - The document
 * @param taken - The names the prefabs have
 * @returns The document, and the id of the group
 */
function wrap(document: IDocument, taken: ReadonlySet<string>): readonly [document: IDocument, group: string] {
  const [piece, ...others] = readPieces();
  const single = others.length === 0 ? piece : undefined;
  const name = single === undefined ? findFreeGroupName(taken, NAME_STEM) : getGroupTitle(single);
  const [named, inner] = single === undefined ? [document, null] : nameGroup(document, single.id, PIECE_TITLES[single.piece.kind]);
  const id = toDerivedId(name, new Set(named.groups.map(group => group.id)));

  return [groupMembers(named, toPicked(inner === null ? getSelectedUnits() : [toGroupUnit(inner)]), { id, name }), id];
}

/**
 * @description
 * Check if a prefab can be made of what is selected
 *
 * @returns True if something is selected that is a group or can be held together in one, false otherwise
 */
export function canMakePrefab(): boolean {
  const units = getSelectedUnits();

  return units.length > 0 && (readPlainGroup() !== null || canGroup(useDocumentStore.getState().history.present.state, toPicked(units)));
}

/**
 * @description
 * List the custom models that show in a document
 *
 * @param document - The document
 * @returns The custom models, of those of the project
 */
function listShown(document: Pick<IDocument, "textdraws">): ReadonlyArray<ICustomEntry> {
  const models = new Set(document.textdraws.filter(({ font }) => isPreviewFont(font)).map(({ preview }) => preview.model));
  const libraries = new Set(document.textdraws.filter(({ font }) => isSpriteFont(font)).map(({ text }) => splitSpriteText(text)?.library.toLowerCase()));

  return useCustomStore.getState().customs.filter(({ model }) => models.has(model) || libraries.has(toCustomLibrary(model).toLowerCase()));
}

/**
 * @description
 * Have what a prefab was made of be the first copy of it, selected, as one step of the project it is in. Another tab can be on by then, or that one closed.
 *
 * @param project - The id of the project
 * @param before - The document the prefab was made of
 * @param after - The document with the copy
 * @param group - The id of the group of the copy
 * @returns True if it is, false where the document was changed meanwhile, or another window has it
 */
function putFirst(project: string, before: IDocument, after: IDocument, group: string): boolean {
  const work = findAnyWork(project);

  if (work?.document.history.present.state !== before || work.project.away !== null) {
    return false;
  }

  if (project === useProjectStore.getState().id) {
    useDocumentStore.getState().change(MAKE_LABEL, () => after, null, [], [group]);
  }
  else {
    carryGuides(before, after);
    changeWork(project, aside => ({
      ...aside,
      document: { ...aside.document, history: record(aside.document.history, after, { label: MAKE_LABEL }), selection: listGroupTextDraws(after, [group]), selectedGroups: [group] },
    }));
  }

  return true;
}

/**
 * @description
 * Whether a prefab is being made. The browser takes a moment to keep it, and what is asked again meanwhile was asked of the same group.
 */
let isMaking = false;

/**
 * @description
 * Make a prefab of what is selected, and have it be the first copy of that
 *
 * @returns A promise that settles with the prefab, or with null when the browser could not keep it, which is said
 */
async function make(): Promise<TNullable<IKnownPrefab>> {
  const { history } = useDocumentStore.getState();
  const { id: project } = useProjectStore.getState();
  const { state } = history.present;
  const taken = new Set(usePrefabStore.getState().prefabs.map(({ document }) => document.name));
  const plain = readPlainGroup();
  const [document, group] = plain === null ? wrap(state, taken) : [state, plain];
  const title = getGroupTitle(document.groups.find(({ id }) => id === group) ?? { name: "" });
  const made = createPrefab(document, group, { id: createPrefabId(), name: taken.has(title) ? findFreeGroupName(taken, title) : title, now: Date.now() });
  const base = { ...made, document: offerPiece(made.document) };
  // The original opens on the screen it was made on, where it looks as it did.
  const prefab: IKnownPrefab = { ...base, customs: listShown(base.document), screen: useViewStore.getState().screen, background: null, hoverColor: null, hoverNamed: null, hidden: [], locked: [] };
  const { name } = prefab.document;
  const [error, summary] = await writeProject(prefab.id, toPrefabProject(prefab), prefab.version);

  if (error !== null) {
    notify(t("prefab.nameCouldNotBeMadeAPrefab", { name, message: error.message }), { tone: EToastTone.ERROR });

    return null;
  }

  usePrefabStore.getState().put(prefab);
  useProjectStore.getState().keep(summary, null);
  useToolStore.getState().pick({ prefab: prefab.id });

  if (!putFirst(project, state, becomeCopy(document, group, prefab), group)) {
    notify(t("prefab.nameIsAmongYourPrefabsWhatIt", { name }));
  }

  return prefab;
}

/**
 * @description
 * Make a prefab of the group that is selected, or of what is, which is put in a group first. The prefab has the name of the group, or the next that is free.
 * The browser keeps it before anything changes, and nothing does when it cannot. The group is the first copy of it then, as one step,
 * and undoing that leaves the prefab where it is. One that is made of something ready-made and nothing else has what is set on that as its settings. Asked again before that is done, it makes no other one.
 *
 * @returns A promise that settles with the prefab, or with null when none was made
 */
export async function makePrefab(): Promise<TNullable<IKnownPrefab>> {
  if (isMaking) {
    return null;
  }

  isMaking = true;

  return make().finally(() => {
    isMaking = false;
  });
}
