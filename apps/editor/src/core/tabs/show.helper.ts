import type { ITab } from "../types/tab.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { leaveField } from "../project/autosave.helper.ts";
import { isSameContent, readProjectMark } from "../project/mark.helper.ts";
import { putShownBack } from "../project/shown.helper.ts";
import { isProjectKept } from "../project/snapshot.helper.ts";
import { settleTyping } from "../sheet/engine.helper.ts";
import { changeAtOnce } from "../utils/at-once.ts";
import { releaseProject } from "../window/hold.helper.ts";
import { isPinned } from "./pin.helper.ts";
import { keepTabs } from "./record.helper.ts";
import { readWork, takeWork } from "./work.helper.ts";



/**
 * @description
 * Read what the project that is on is called
 *
 * @returns The name of its document
 */
export function readName(): string {
  return useDocumentStore.getState().history.present.state.name;
}

/**
 * @description
 * Check if the project that is on is a new one with nothing in it that nobody touched: there is nothing in it, nothing to undo in it,
 * and the browser was given nothing of it to keep. Looking around in it is not touching it.
 *
 * @returns True if it is, false once anything was done with it
 */
export function isUntouched(): boolean {
  const { document: { history: { future, past, present } }, project: { away, file, kept } } = readWork();

  return away === null
    && file === null
    && !isProjectKept()
    && present.state.textdraws.length + past.length + future.length === 0
    && (kept === null || isSameContent(readProjectMark(), kept));
}

/**
 * @description
 * Check if the project that is on gives its tab to another one that is opened, as an empty one nobody touched does unless its tab is pinned
 *
 * @returns True if it does, false otherwise
 */
export function isGivingWay(): boolean {
  return isUntouched() && !isPinned();
}

/**
 * @description
 * End whatever is being done with the project that is on, as it is about to be left: a drag, a value that only shows,
 * and what is typed in a field or in the text of the document, which is taken as typed
 */
export function endWork(): void {
  putShownBack();
  leaveField();
  settleTyping();
  useDocumentStore.getState().commitGesture();
  useToolStore.setState({ drag: null, held: null, menu: null, reached: null });
  usePropertiesStore.getState().answer();
}

/**
 * @description
 * Show a project, on the tab it has or on one of its own. What the window has of the one that is on goes with the tab of that one,
 * and nobody is told of anything until all of the other is there. An empty project nobody touched gives its tab to one that has none, unless it is pinned.
 *
 * @param id - The id of the project
 * @param fill - Puts the project in the stores, which hold the other one until then
 * @param index - How many tabs are to stand before its own when it has none yet, all of them unless given
 */
export function showOnTab(id: string, fill: () => void, index?: number): void {
  // Before anything is read of the other tabs: what ends here can change them, as a color of a palette does.
  endWork();

  const { id: on, open } = useProjectStore.getState();
  const { closed, tabs: before } = useTabsStore.getState();
  const opened = before.find(tab => tab.id === id);
  const isGiven = opened === undefined && isGivingWay();
  const own: ITab = { id, name: "", work: null, isBehind: false, isAway: false, isNew: false, isPinned: opened?.isPinned === true };
  // One that comes behind the pinned ones at the soonest leaves them before all others.
  const place = Math.max(index ?? before.length, before.filter(tab => tab.isPinned).length);
  // One that is shown in its own place, as another version of it is, has nothing to keep of the one before.
  const left = on === id || isGiven ? null : { name: readName(), work: takeWork() };
  const tabs = before.map(tab => tab.id === id || (isGiven && tab.id === on) ? own : tab.id === on && left !== null ? { ...tab, ...left } : tab);

  changeAtOnce(() => {
    open(id);
    useTabsStore.setState({
      tabs: tabs.includes(own) ? tabs : tabs.toSpliced(place, 0, own),
      closed: closed.filter(tab => tab.id !== id),
      going: null,
      renaming: false,
    });
    fill();
    useTabsStore.getState().change(id, { name: readName() });
  });

  if (isGiven) {
    releaseProject(on);
  }

  keepTabs();
}
