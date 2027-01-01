import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { IScreenLayout } from "../types/layout.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { keepWithTab } from "../tabs/keeper.helper.ts";
import { readShownDocument } from "../typing/shown.helper.ts";
import { isSameSize } from "../view/screen.helper.ts";
import { createLayouter } from "./layouter.helper.ts";



/**
 * @description
 * What lays the document being edited out, which keeps what it worked out from one edit to the next
 */
let layouter = createLayouter();

/**
 * @description
 * The layout that was read last, with what it was laid out from, or null before the first reading
 */
let last: TNullable<{ readonly textdraws: ReadonlyArray<ITextDraw>; readonly hidden: ReadonlySet<string>; readonly layout: IScreenLayout }> = null;

// The layout goes with the tab of its project: thousands of TextDraws are laid out once, and not each time they are gone back to.
keepWithTab("layout", {
  read: () => ({ last, layouter }),
  take: (kept) => {
    last = kept?.last ?? null;
    layouter = kept?.layouter ?? createLayouter();
  },
});

/**
 * @description
 * Read the layout of the document being edited on the target screen, with the widths of the glyphs in force:
 * where the game puts each TextDraw, and what it paints for those that are shown.
 * It is worked out when it is asked for and not before, from the stores as they are, so whoever reads it after a change
 * has the layout of what the stores hold now. It is worked out once for each change, however many read it:
 * while the TextDraws, what is hidden, the widths and the screen stay as they were, the same layout comes back.
 * This is where everything that asks where a TextDraw is gets its answer from.
 * A text that is typed on the canvas is laid out as it is drawn then, without a code that is only begun.
 *
 * @returns The layout of the document as it is now
 */
export function readScreenLayout(): IScreenLayout {
  const { hidden } = useDocumentStore.getState();
  const { screen } = useViewStore.getState();
  const { data } = useGameStore.getState();
  const { textdraws } = readShownDocument();

  if (last === null || last.textdraws !== textdraws || last.hidden !== hidden || last.layout.data !== data || !isSameSize(last.layout.screen, screen)) {
    last = { textdraws, hidden, layout: layouter.layout(textdraws, hidden, data, screen) };
  }

  return last.layout;
}
