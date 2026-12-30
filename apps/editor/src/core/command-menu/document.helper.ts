import type { IEditorIssue } from "../types/issue.type.ts";
import type { IMenuItem } from "../types/menu.type.ts";

import { listGroupTextDraws } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { DOCUMENT_ISSUE_TITLE } from "../consts/issue.const.ts";
import { getSelectionBounds } from "../document/selection.helper.ts";
import { ELayersTab } from "../enums/layers-tab.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EMenuMark } from "../enums/menu-mark.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { getGroupTitle } from "../group/name.helper.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { formatSeverity } from "../issues/issue.helper.ts";
import { pickTextDraw } from "../layers/pick.helper.ts";
import { getGroupPreview, getLayerPreview } from "../layers/preview.helper.ts";
import { findRowKey, listLayers } from "../layers/rows.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { revealRect } from "../view/reveal.helper.ts";
import { remember } from "./library.helper.ts";



/**
 * @description
 * Bring what is selected into view
 */
function revealSelection(): void {
  const { history, selection } = useDocumentStore.getState();
  const bounds = getSelectionBounds(selection, history.present.state, readScreenLayout());

  if (bounds !== null) {
    revealRect(bounds);
  }
}

/**
 * @description
 * Go to a TextDraw: select it alone, the way a click on it does, and bring it into view
 *
 * @param id - The id of the TextDraw
 */
function goToTextDraw(id: string): void {
  pickTextDraw(id, { range: false, toggle: false });
  revealSelection();
}

/**
 * @description
 * Go to a group: select it as one, the way a click on its row does, and bring it into view
 *
 * @param id - The id of the group
 */
function goToGroup(id: string): void {
  const unit = toGroupUnit(id);
  const key = findRowKey(useDocumentStore.getState().history.present.state, unit);

  selectUnits([unit]);
  useLayersStore.getState().track(key, key);
  revealSelection();
}

/**
 * @description
 * Show a tab of the layers panel, which is opened when it is collapsed
 *
 * @param tab - Which tab
 */
export function showLayersTab(tab: (typeof ELayersTab)[keyof typeof ELayersTab]): void {
  const { settings, togglePanel } = useSettingsStore.getState();

  if (settings.panels[EPanel.LAYERS].collapsed) {
    togglePanel(EPanel.LAYERS);
  }

  useLayersStore.getState().showTab(tab);
}

/**
 * @description
 * List the TextDraws of the document, in the order the list of layers has them, each to go to. They are found by their names and by what they show.
 */
export const listTextDrawItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useDocumentStore.getState().history.present.state.textdraws, useModelStore.getState().names],
  () => {
    const { textdraws } = useDocumentStore.getState().history.present.state;
    const known = new Map(textdraws.map(textdraw => [textdraw.id, textdraw]));

    return listLayers({ textdraws }).flatMap((id): ReadonlyArray<IMenuItem> => {
      const textdraw = known.get(id);

      if (textdraw === undefined) {
        return [];
      }

      const preview = getLayerPreview(textdraw);

      return [{
        id: `textdraw:${id}`,
        title: textdraw.name,
        group: EMenuGroup.TEXTDRAWS,
        // A comma in a text ends no name of it.
        words: preview.replaceAll(",", " "),
        value: preview,
        mark: { kind: EMenuMark.KIND, textdraw: getTextDrawKind(textdraw) },
        noted: "list:textdraws",
        run: () => goToTextDraw(id),
        said: () => `Selected ${textdraw.name}`,
      }];
    });
  },
);

/**
 * @description
 * List the groups of the document, one before those in it, each to go to. They are found by their names.
 */
export const listGroupItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useDocumentStore.getState().history.present.state],
  () => {
    const { state } = useDocumentStore.getState().history.present;

    return state.groups.map((group): IMenuItem => {
      const title = getGroupTitle(group);

      return {
        id: `group:${group.id}`,
        title,
        group: EMenuGroup.GROUPS,
        value: getGroupPreview(listGroupTextDraws(state, [group.id]).length),
        mark: { kind: EMenuMark.GROUP, copy: group.copy },
        noted: "list:groups",
        run: () => goToGroup(group.id),
        said: () => `Selected ${title}`,
      };
    });
  },
);

/**
 * @description
 * Go to what an issue is with: its TextDraw, and the list of issues, where all of what is wrong is said
 *
 * @param issue - The issue
 */
function goToIssue(issue: IEditorIssue): void {
  if (issue.textdrawId !== null) {
    goToTextDraw(issue.textdrawId);
  }

  showLayersTab(ELayersTab.ISSUES);
}

/**
 * @description
 * List what is wrong with the document, each to go to. It is found by the name of the TextDraw and by the words of what is wrong.
 */
export const listIssueItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useIssuesStore.getState().issues, useDocumentStore.getState().history.present.state.textdraws],
  () => {
    const { textdraws } = useDocumentStore.getState().history.present.state;
    const names = new Map(textdraws.map(textdraw => [textdraw.id, textdraw.name]));

    return useIssuesStore.getState().issues.map((issue, index): IMenuItem => {
      const title = (issue.textdrawId === null ? null : names.get(issue.textdrawId)) ?? DOCUMENT_ISSUE_TITLE;

      return {
        id: `issue:${index}`,
        title,
        group: EMenuGroup.ISSUES,
        words: `${formatSeverity(issue.severity)}, issue, problem, ${issue.message.replaceAll(",", " ")}`,
        value: issue.message,
        mark: { kind: EMenuMark.ISSUE, severity: issue.severity },
        noted: "list:issues",
        run: () => goToIssue(issue),
        said: () => `Went to ${title}. ${issue.message}`,
      };
    });
  },
);
