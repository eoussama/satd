import type { TNullable } from "@eoussama/core";

import type { IPaletteMoment } from "../palette/say.helper.ts";
import type { IMoment, ISaidElsewhere } from "../types/announce.type.ts";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ANNOUNCE_REST } from "../consts/announce.const.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { describeChange } from "./change.helper.ts";



/**
 * @description
 * What says by itself what is done with it: a field, a control that shows a value or whether it is on, and one of several to choose from
 */
const SAYS_ITS_VALUE = "input, textarea, [contenteditable='true'], [role='slider'], [role='switch'], [role='combobox'], [role='option'], [aria-pressed]";

/**
 * @description
 * What says by itself what is selected
 */
const SAYS_ITS_SELECTION = "[role='listbox'], [role='tree']";

/**
 * @description
 * Read what the editor is like now
 *
 * @returns The moment
 */
function readMoment(): IMoment {
  const { hidden, history, locked, selectedGroups, selection } = useDocumentStore.getState();
  const { tabs } = useTabsStore.getState();
  const { id } = useProjectStore.getState();

  return {
    hidden,
    history,
    locked,
    selectedGroups,
    selection,
    issues: useIssuesStore.getState().issues,
    tool: useToolStore.getState().tool,
    project: id,
    tab: [tabs.findIndex(tab => tab.id === id) + 1, tabs.length],
    guide: useGuideStore.getState().selected,
    shared: usePaletteStore.getState().palettes,
  };
}

/**
 * @description
 * Tell what the thing that has the focus says by itself
 *
 * @returns What it says
 */
function readSaid(): ISaidElsewhere {
  const active = document.activeElement;

  return { selection: active?.matches(SAYS_ITS_SELECTION) === true, edits: active?.matches(SAYS_ITS_VALUE) === true };
}

/**
 * @description
 * Tell a screen reader what changes on the canvas and in the document, whatever it was changed with: the arrow keys, a shortcut, an item of a menu.
 * It is told once everything has rested for a moment, by what it was when something was told last. So a key that is held is told of once,
 * with where it led, and a drag once it is over. What the control that has the focus says by itself is left to it.
 * A tool that is taken up is told by what is done with it.
 * What was done from the command menu is told here too, for it to be told once and not beside what it changed.
 *
 * @param rest - How long everything has to stay as it is before it is told, in milliseconds
 * @returns Stops the watching, and gives up on what was about to be told
 */
export function watchChanges(rest: number = ANNOUNCE_REST): () => void {
  let timer: TNullable<ReturnType<typeof setTimeout>> = null;
  let told = readMoment();

  /**
   * @description
   * Say what changed since something was told last, or wait on while a drag goes on
   */
  const tell = (): void => {
    const now = readMoment();

    if (now.history.gesture !== null || useToolStore.getState().held !== null) {
      timer = setTimeout(tell, rest);

      return;
    }

    const [before, after] = [told, now].map(({ history, shared }) => ({ document: history.present.state, shared })) as [IPaletteMoment, IPaletteMoment];
    const palettes = PALETTES_PART.get()?.describePalettes(before, after) ?? null;

    timer = null;
    useAnnounceStore.getState().say(describeChange(told, now, readScreenLayout(), readSaid(), useAnnounceStore.getState().takeDone(), palettes));
    told = now;
  };

  /**
   * @description
   * Start the wait anew when something of what is told of is another than it was a moment ago
   */
  const follow = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
    }

    timer = setTimeout(tell, rest);
  };

  const unsubscribes = [
    useDocumentStore.subscribe(follow),
    useIssuesStore.subscribe(follow),
    useToolStore.subscribe(({ tool }, before) => tool !== before.tool && follow()),
    useGuideStore.subscribe(({ selected }, before) => selected !== before.selected && follow()),
    usePaletteStore.subscribe(follow),
    useProjectStore.subscribe(({ id }, before) => id !== before.id && follow()),
    useAnnounceStore.subscribe(({ done }, before) => done !== null && done !== before.done && follow()),
  ];

  return () => {
    unsubscribes.forEach(unsubscribe => unsubscribe());

    if (timer !== null) {
      clearTimeout(timer);
    }
  };
}
