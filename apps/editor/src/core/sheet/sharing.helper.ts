import type { IDocument } from "@satd/model";

import type { IPaletteChange } from "../types/palette.type.ts";

import { isSamePalette } from "@satd/model";
import { usePaletteStore } from "../../state/palette.state.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { notePaletteStep } from "../palette/step.helper.ts";



/*
 * How the browser hears of what is typed in a palette of the text.
 *
 * What is typed there is of the project at once, and the canvas goes along with every letter. The browser, and with it every other tab and window, hears of it
 * once the caret has left the block: a line that is cut and pasted a line lower is gone for a moment, and with it all that follows it anywhere else.
 * Each step that is typed says beside its document what it did all the same, so an undo of it is right before and after that.
 *
 * It goes by what is so of a palette anyway: one the project has as the browser has it is the browser's, and any other is the project's own.
 * One whose block is deleted is gone from the project, and never from the browser.
 *
 * What waits is in the store of the palettes, each as the browser had it as the typing began: whoever tells how the two stand to each other is to know of it.
 * One whose block is gone waits as well: it may be on its way to another place.
 */

/**
 * @description
 * Note what a step of the typing did to the palettes of the browser
 *
 * @param before - The document before the step
 * @param after - The document the step made
 */
export function noteTyped(before: IDocument, after: IDocument): void {
  const { palettes, typed, wait } = usePaletteStore.getState();
  const waiting = new Map(typed);

  const changes = before.palettes.flatMap((palette): Array<IPaletteChange> => {
    const now = after.palettes.find(({ id }) => id === palette.id);
    const index = palettes.findIndex(({ id }) => id === palette.id);
    const shared = palettes[index];
    // Where the two are the same it begins here, whatever waited: an undo or a redo in between took the browser along.
    const base = shared !== undefined && isSamePalette(shared, palette) ? shared : waiting.get(palette.id);

    if (now === undefined || base === undefined || isSamePalette(palette, now)) {
      return [];
    }

    waiting.set(palette.id, base);

    return [{ before: palette, after: now, index }];
  });

  if (changes.length > 0) {
    notePaletteStep(after, changes);
    wait(waiting);
  }
}

/**
 * @description
 * Tell the browser what was typed in the palettes the caret has left
 *
 * @param document - The document of the project that is on
 * @param within - The ids of the palettes the caret is still in, none unless given
 */
export function shareTyped(document: IDocument, within: ReadonlyArray<string> = []): void {
  const { typed, wait } = usePaletteStore.getState();

  const changes = Array.from(typed).flatMap(([id, before]): Array<IPaletteChange> => {
    const after = document.palettes.find(palette => palette.id === id);

    // One whose block is gone stays in the browser as it was.
    return within.includes(id) || after === undefined ? [] : [{ before, after, index: 0 }];
  });
  const part = PALETTES_PART.get();

  if (changes.length === 0) {
    return;
  }

  if (part === null) {
    // It is loaded ahead as the editor starts. Until it is there what was typed waits for the caret to go somewhere else.
    void PALETTES_PART.load();

    return;
  }

  part.shareChanges(changes.filter(({ after, before }) => !isSamePalette(before, after)));
  wait(new Map([...typed].filter(([id]) => changes.every(({ before }) => before?.id !== id))));
}

/**
 * @description
 * Forget what the browser was to hear of, as another project is gone to
 */
export function forgetTyped(): void {
  usePaletteStore.getState().wait(new Map());
}
