import type { TNullable } from "@eoussama/core";
import type { IPrefabMark } from "@satd/prefab";

import type { IProjectMark } from "../types/project.type.ts";
import type { IProjectSummary } from "../types/storage.type.ts";
import type { ITabWork } from "../types/tab.type.ts";

import { panBy } from "@satd/viewport";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { fitView, isSameCamera } from "../view/camera.helper.ts";
import { hasSize } from "../view/screen.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";
import { handBack, readKept } from "./keeper.helper.ts";



/**
 * @description
 * What parts of the editor keep of a project while nobody asks them
 */
const UNASKED: ReadonlyMap<string, unknown> = new Map();

/**
 * @description
 * Read what the window has of the project that is being edited, as the stores hold it now. It costs nothing, however large the project is.
 *
 * @returns What the stores hold of it
 */
export function readWork(): ITabWork {
  const { background, camera, hoverColor, hoverNamed, screen, stage } = useViewStore.getState();

  return {
    document: useDocumentStore.getState(),
    view: { background, camera, hoverColor, hoverNamed, isFitted: false, screen, stage },
    customs: useCustomStore.getState(),
    exported: useExportStore.getState(),
    sheet: useSheetStore.getState(),
    project: useProjectStore.getState(),
    layers: useLayersStore.getState(),
    guide: useGuideStore.getState().selected,
    issues: useIssuesStore.getState(),
    picture: usePictureStore.getState().picture,
    beside: UNASKED,
  };
}

/**
 * @description
 * Find what the window has of a project that is open
 *
 * @param id - The id of the project
 * @returns What the stores hold of the one that is being edited, what its tab has of any other,
 * or null for one that is not open or was not read yet
 */
export function findWork(id: string): TNullable<ITabWork> {
  return id === useProjectStore.getState().id ? readWork() : useTabsStore.getState().tabs.find(tab => tab.id === id)?.work ?? null;
}

/**
 * @description
 * Find what the window has of a project, whether it is open or its tab was closed and can be opened again
 *
 * @param id - The id of the project
 * @returns What it has of the project, or null when it has nothing
 */
export function findAnyWork(id: string): TNullable<ITabWork> {
  return findWork(id) ?? useTabsStore.getState().closed.find(tab => tab.id === id)?.work ?? null;
}

/**
 * @description
 * Change what the window has of a project whose tab is not on, as when something of it was written meanwhile. So it is with one whose tab was closed,
 * for when that is opened again. One that is on is changed in the stores, and one the window has nothing of has nothing to change.
 *
 * @param id - The id of the project
 * @param change - Makes what it has after the change of what it has
 */
export function changeWork(id: string, change: (work: ITabWork) => ITabWork): void {
  const { change: changeTab, closed, shelve } = useTabsStore.getState();
  const work = id === useProjectStore.getState().id ? null : findAnyWork(id);

  if (work !== null) {
    const next = change(work);

    // Only one of the two has it.
    changeTab(id, { work: next });

    if (closed.some(tab => tab.id === id)) {
      shelve(closed.map(tab => tab.id === id ? { ...tab, work: next } : tab));
    }
  }
}

/**
 * @description
 * Change how a project is kept, or what file it is tied to, whether its tab is on or not. One the window has nothing of has nothing to change.
 *
 * @param id - The id of the project
 * @param change - What changes
 */
export function changeKeeping(id: string, change: Partial<ITabWork["project"]>): void {
  if (id === useProjectStore.getState().id) {
    useProjectStore.setState(change);
  }
  else {
    changeWork(id, work => ({ ...work, project: { ...work.project, ...change } }));
  }
}

/**
 * @description
 * Take note that the browser kept a project, whether its tab is on or not: it is listed as it was kept, and what it held then is what is kept of it.
 * A window that left it to another one meanwhile has nothing to keep of it anymore.
 *
 * @param summary - What the lists show of the project as it was kept
 * @param mark - What the project held when it was kept
 * @param prefab - What was kept of the prefab the project is, nothing unless given
 */
export function noteKept(summary: IProjectSummary, mark: IProjectMark, prefab: TNullable<IPrefabMark> = null): void {
  const { id, keep } = useProjectStore.getState();

  if (prefab !== null) {
    changeKeeping(summary.id, { prefab });
  }

  keep(summary, mark);

  if (summary.id !== id && findWork(summary.id)?.project.away === null) {
    changeKeeping(summary.id, { kept: mark });
  }
}

/**
 * @description
 * List the projects the window has something of: those that are open, without the ones that were not read yet
 *
 * @returns Their ids, that of the one that is on first
 */
export function listLoaded(): ReadonlyArray<string> {
  const { id } = useProjectStore.getState();

  return [id, ...useTabsStore.getState().tabs.filter(tab => tab.id !== id && tab.work !== null).map(tab => tab.id)];
}

/**
 * @description
 * Take what the window has of the project that is being edited away with its tab: what the stores hold of it,
 * and what parts of the editor keep of it beside them. The stores hold it on until another project takes its place.
 *
 * @returns What it is put back with
 */
export function takeWork(): ITabWork {
  const work = readWork();
  const { camera, screen, stage } = work.view;
  const { options, placed } = useViewStore.getState();
  const { selectedGroups, selection, history, hidden, locked } = work.document;
  const { customs, statuses } = work.customs;
  const { area, settings } = work.exported;
  const { asked, behind, caret, draft, isLeft, kept: text, note, said, typed } = work.sheet;
  const { away, failure, file, kept, prefab, status } = work.project;
  const { active, anchor, roamed } = work.layers;
  const { issues, severities } = work.issues;

  return {
    document: { hidden, history, locked, selectedGroups, selection },
    view: { ...work.view, isFitted: !placed || isSameCamera(camera, fitView(getScreenRect(screen), stage, options)) },
    customs: { customs, statuses },
    exported: { area, settings },
    sheet: { asked, behind, caret, draft, isLeft, kept: text, note, said, typed },
    project: { away, failure, file, kept, prefab, status },
    layers: { active, anchor, roamed },
    guide: work.guide,
    issues: { issues, severities },
    picture: work.picture,
    beside: readKept(),
  };
}

/**
 * @description
 * Put what the window has of a project back in the stores, in place of the one they hold: all of it as it was left, whatever it holds.
 * What the stage shows stays in its place in the window when a panel came or went meanwhile, and a view that was fitted is fitted to the stage as it is.
 * It is for within `changeAtOnce`, after `open` of the project store: nothing is compared, and nothing kept, until all of it is there.
 *
 * @param work - What the window has of it
 */
export function giveWork(work: ITabWork): void {
  const { background, camera, hoverColor, hoverNamed, isFitted, screen, stage: before } = work.view;
  const { restore, stage: now } = useViewStore.getState();
  // Without a stage, as on the start page, the view is as it was on the last one, and goes along with the next as that is measured.
  const stage = hasSize(now) ? now : before;

  useCustomStore.setState(work.customs);
  // The text is there before the document, which is told of as soon as it is another.
  useSheetStore.setState(work.sheet);
  useDocumentStore.setState(work.document);
  restore(screen, isFitted ? null : panBy(camera, { x: before.x - stage.x, y: before.y - stage.y }), background, hoverColor, hoverNamed);

  if (!isFitted) {
    useViewStore.setState({ stage });
  }

  useExportStore.setState(work.exported);
  usePictureStore.getState().show(work.picture);
  useLayersStore.setState({ ...work.layers, renaming: null });
  // After the document, with which the guide goes that was selected in the other.
  useGuideStore.setState({ selected: work.guide, hovered: null, moved: null });
  useIssuesStore.setState(work.issues);
  handBack(work.beside);
  useProjectStore.setState(work.project);
}
