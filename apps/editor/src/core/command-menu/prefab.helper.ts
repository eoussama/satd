import type { IMenuItem, IMenuText } from "../types/menu.type.ts";
import type { IKnownPrefab, IMeantCopy } from "../types/prefab.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { PIECE_KINDS, PIECE_TITLES, PIECE_WORDS } from "../consts/piece.const.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EMenuMark } from "../enums/menu-mark.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { getGroupPreview } from "../layers/preview.helper.ts";
import { addPiece } from "../piece/place.helper.ts";
import { readUsualPieces } from "../piece/usual.helper.ts";
import { editPrefab, listMeantOwn, putBackOn, readCopies } from "../prefab/copies.helper.ts";
import { describeChanges } from "../prefab/describe.helper.ts";
import { copyPrefab, savePrefab } from "../prefab/file.helper.ts";
import { listCopyTargets, takeBackGiven } from "../prefab/given.helper.ts";
import { importPrefabFiles } from "../prefab/import.helper.ts";
import { removePrefab, renamePrefab } from "../prefab/manage.helper.ts";
import { explainUnplaceable } from "../prefab/own.helper.ts";
import { listPrefabs } from "../prefab/pick.helper.ts";
import { addPrefab } from "../prefab/place.helper.ts";
import { toControlPage } from "./control.helper.ts";
import { remember } from "./library.helper.ts";



/**
 * @description
 * What takes prefabs in from a file
 */
export const PREFAB_IMPORT_ITEM: IMenuItem = {
  id: "prefab:import",
  group: EMenuGroup.COMMANDS,
  title: t("commandMenu.prefab.importPrefabs"),
  place: t("commandMenu.prefab.prefabs"),
  words: t("commandMenu.openLoadTdpComponentSharedFile"),
  run: () => void importPrefabFiles(),
};

/**
 * @description
 * Make what gives a prefab another name
 *
 * @param prefab - The prefab
 * @returns The control
 */
function toNameControl(prefab: IKnownPrefab): IMenuText {
  const { document: { name }, id } = prefab;

  return {
    id: `prefab:rename:${id}`,
    group: EMenuGroup.PREFABS,
    title: t("common.renameName", { name }),
    kind: EMenuControl.TEXT,
    isFreeName: true,
    read: () => name,
    check: typed => typed.trim() === "" ? t("commandMenu.aPrefabNeedsAName") : null,
    write: typed => void renamePrefab(id, typed),
  };
}

/**
 * @description
 * List what is done with a prefab beside putting it on the canvas. It is only found by whoever looks for it by name.
 *
 * @param prefab - The prefab
 * @returns The items
 */
function toActions(prefab: IKnownPrefab): ReadonlyArray<IMenuItem> {
  const { document: { name }, id } = prefab;
  const base = { group: EMenuGroup.PREFABS, rare: true, words: t("commandMenu.prefab.prefab") };
  const control = toNameControl(prefab);

  return [
    { ...base, id: `prefab:edit:${id}`, title: t("commandMenu.editTheOriginalOfName", { name }), words: t("commandMenu.prefabOpenEditName", { name }), problem: id === useProjectStore.getState().id ? t("commandMenu.itIsOpen") : null, run: () => void editPrefab(id) },
    { ...base, id: control.id, title: control.title, value: name, open: () => toControlPage(control) },
    { ...base, id: `prefab:save:${id}`, title: t("commandMenu.saveNameToAFile", { name }), words: t("commandMenu.prefabShareExportTdp"), run: () => void savePrefab(prefab) },
    { ...base, id: `prefab:copy:${id}`, title: t("commandMenu.copyNameAsText", { name }), words: t("commandMenu.prefabShareExportClipboard"), run: () => void copyPrefab(prefab) },
    { ...base, id: `prefab:delete:${id}`, title: t("commandMenu.deleteThePrefabName", { name }), words: t("commandMenu.prefabRemoveErase"), run: () => void removePrefab(id) },
  ];
}

/**
 * @description
 * List what comes ready-made and the prefabs of this browser by their names, each to put on the canvas, and after them what else is done with each prefab
 */
export const listPrefabItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [usePrefabStore.getState().prefabs, useProjectStore.getState().id, useProjectStore.getState().prefab],
  () => {
    const prefabs = listPrefabs();

    return [
      ...PIECE_KINDS.map((kind): IMenuItem => ({
        id: `piece:${kind}`,
        title: PIECE_TITLES[kind],
        group: EMenuGroup.PREFABS,
        words: t("commandMenu.prefabAddPutInsertComponentReadyMade", { pieceWords: PIECE_WORDS[kind] }),
        value: getGroupPreview(readUsualPieces().get(kind)?.textdraws.length ?? 0),
        mark: { kind: EMenuMark.KIND, textdraw: EToolKind.PREFAB },
        noted: "list:prefabs",
        run: () => addPiece(kind),
        said: () => t("commandMenu.addedKind", { kind: PIECE_TITLES[kind] }),
      })),
      ...prefabs.map((prefab): IMenuItem => {
        const { document: { name, textdraws }, id } = prefab;

        return {
          id: `prefab:${id}`,
          title: name,
          group: EMenuGroup.PREFABS,
          words: t("commandMenu.prefabAddPutInsertComponent"),
          value: getGroupPreview(textdraws.length),
          mark: { kind: EMenuMark.KIND, textdraw: EToolKind.PREFAB },
          noted: "list:prefabs",
          problem: explainUnplaceable(id),
          run: () => addPrefab(prefab),
          said: () => t("commandMenu.addedName", { name }),
        };
      }),
      ...prefabs.flatMap(toActions),
    ];
  },
);

/**
 * @description
 * List what was changed on the one copy that is meant by what is selected, each to put back, with what it was given for the settings of its prefab before the rest
 */
export const listChangeItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useDocumentStore.getState().history.present.state, useDocumentStore.getState().selection, useDocumentStore.getState().selectedGroups, usePrefabStore.getState().prefabs],
  () => {
    const copies: ReadonlyArray<IMeantCopy> = readCopies();
    const [own] = listMeantOwn();
    const [meant, ...others] = copies;

    if (meant === undefined || others.length > 0 || own === undefined) {
      return [];
    }

    const { state } = useDocumentStore.getState().history.present;
    const base = { group: EMenuGroup.PREFABS, words: t("commandMenu.prefabResetOverrideChange"), rare: true };

    return [
      ...listCopyTargets(state, copies).filter(({ isGiven }) => isGiven).map(({ setting: { id, name } }): IMenuItem => ({
        ...base,
        id: `change:setting:${id}`,
        title: t("commandMenu.prefab.putBackName", { name }),
        run: () => takeBackGiven(copies, id),
      })),
      ...describeChanges(state, meant).map(({ change, key, subject, what }): IMenuItem => ({
        ...base,
        id: `change:${key}`,
        title: subject === "" ? t("commandMenu.putBackWhat", { what }) : t("commandMenu.putBackWhatOfSubject", { what, subject }),
        run: () => putBackOn([[meant, [change]]]),
      })),
    ];
  },
);
