import type { TNullable } from "@eoussama/core";
import type { IDocument, IPalette } from "@satd/model";

import type { IPaletteChange, IPaletteDrag, IPaletteStep, TPaletteMaker } from "../types/palette.type.ts";

import { t } from "@satd/language";
import { bringPalettes, isSamePalette, withPalette } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { EPaletteStanding } from "../enums/palette-standing.enum.ts";
import { findFreeGroupName } from "../group/name.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { changeAtOnce } from "../utils/at-once.ts";
import { describePaletteStep } from "./describe.helper.ts";
import { followEverywhere, spreadPalettes } from "./follow.helper.ts";
import { listPalettes } from "./list.helper.ts";
import { notePaletteStep } from "./step.helper.ts";



/*
 * What is done to palettes.
 *
 * A palette is of the browser, and changed from any tab. Each thing that is done is one step of the project that is on, though that may not use the palette:
 * the project is changed, what the step did is noted beside its document, the browser keeps it, and every other project that is open follows as one step of it.
 * All of it goes through `takePaletteStep`. What the project has otherwise than the browser is its own, and what is done to it stays in it.
 */

/**
 * @description
 * What a palette that has no name is called after, which makes Palette 1 of the first one
 */
const NAMELESS = t("palette.change.palette0");

/**
 * @description
 * Take in what other windows did to the palettes, and have the projects of this one follow. The browser tells of it a moment later than it is there,
 * and nothing is done to a palette before all of it is known.
 */
export function hearPalettes(): void {
  followEverywhere(usePaletteStore.getState().follow());
}

/**
 * @description
 * Read the document of the project that is on
 *
 * @returns The document
 */
function readPresent(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Find a palette of a list
 *
 * @param palettes - The list
 * @param id - The id of the palette
 * @returns The palette, or null when the list does not have it
 */
function find(palettes: ReadonlyArray<IPalette>, id: string): TNullable<IPalette> {
  return palettes.find(palette => palette.id === id) ?? null;
}

/**
 * @description
 * Put a palette into a document in the place of the one that has its id, or take that out. A document without one has none after it either.
 *
 * @param document - The document
 * @param id - The id of the palette
 * @param palette - The palette, or null to have it go
 * @returns The document
 */
function putOwn(document: IDocument, id: string, palette: TNullable<IPalette>): IDocument {
  if (find(document.palettes, id) === null) {
    return document;
  }

  return { ...document, palettes: palette === null ? document.palettes.filter(other => other.id !== id) : withPalette(document.palettes, palette) };
}

/**
 * @description
 * Do something to palettes as one step of the project that is on, for every tab and window to follow. Nothing is done in a project that another window has.
 *
 * @param step - What is done
 * @returns True if anything was, false otherwise
 */
export function takePaletteStep(step: IPaletteStep): boolean {
  const { label, mergeKey = null, palettes = new Map<string, TNullable<IPalette>>(), update = (document: IDocument) => document } = step;

  if (useProjectStore.getState().away !== null) {
    return false;
  }

  hearPalettes();

  const { palettes: shared } = usePaletteStore.getState();
  // Those that are new come behind the others, in their order.
  const places = [...shared.map(({ id }) => id), ...Array.from(palettes.keys()).filter(id => find(shared, id) === null)];
  const changes = Array.from(palettes, ([id, after]): IPaletteChange => {
    const index = places.indexOf(id);

    return { before: shared[index] ?? null, after, index };
  }).filter(({ after, before }) => !isSamePalette(before, after));
  const { state } = useDocumentStore.getState().history.present;
  const called = label ?? describePaletteStep(changes);

  changeAtOnce(() => {
    useDocumentStore.getState().change(called, (document) => {
      const updated = update(document);
      const along = changes.reduce((next, { after, before }) => {
        const id = (after ?? before)?.id ?? "";
        const own = find(next.palettes, id);

        return own !== null && before !== null && isSamePalette(own, before) ? putOwn(next, id, after) : next;
      }, updated);
      const next = bringPalettes(along, changes.flatMap(({ after }) => after ?? []));

      // A step that is in no document is another document with the same in it.
      return next === document && changes.length > 0 ? { ...document } : next;
    }, mergeKey);

    if (changes.length > 0) {
      notePaletteStep(readPresent(), changes);
      spreadPalettes(changes, called);
    }
  });

  return readPresent() !== state;
}

/**
 * @description
 * Change a palette wherever it is used, as one step. One the project has otherwise than the browser, or that the browser does not have, is changed in the project alone.
 *
 * @param id - The id of the palette
 * @param make - Makes the changed palette, or null to have it go
 * @param options - What else belongs to the step
 * @returns True if it was changed, false otherwise, as where there is no such palette
 */
export function changePalette(id: string, make: TPaletteMaker, options: Omit<IPaletteStep, "palettes"> = {}): boolean {
  if (useProjectStore.getState().away !== null) {
    return false;
  }

  hearPalettes();

  const [own, shared] = [readPresent(), usePaletteStore.getState()].map(({ palettes }) => find(palettes, id)) as [TNullable<IPalette>, TNullable<IPalette>];
  const palette = own ?? shared;
  const next = palette === null ? null : make(palette);

  if (palette === null || (isSamePalette(palette, next) && options.update === undefined)) {
    return false;
  }

  if (own === null || isSamePalette(own, shared)) {
    return takePaletteStep({ ...options, palettes: new Map([[id, next]]) });
  }

  return takePaletteStep({
    ...options,
    label: options.label ?? describePaletteStep([{ before: palette, after: next, index: 0 }]),
    update: document => putOwn(options.update?.(document) ?? document, id, next),
  });
}

/**
 * @description
 * Find a name for a palette that no other of the browser has: its own, or that with the next number that is free
 *
 * @param palette - The palette
 * @returns The palette under that name
 */
export function giveFreeName(palette: IPalette): IPalette {
  const taken = new Set(usePaletteStore.getState().palettes.filter(({ id }) => id !== palette.id).map(({ name }) => name));

  return taken.has(palette.name) ? { ...palette, name: findFreeGroupName(taken, palette.name) } : palette;
}

/**
 * @description
 * Put a new palette among those of the browser, as one step. It gets a number behind its name where the browser has that name already.
 *
 * @param palette - The palette, whose id nothing has yet
 * @param options - What else belongs to the step, such as what follows the palette from the start
 * @returns The palette as it is among them, or null where none could be made, as in a project that another window has
 */
export function addPalette(palette: IPalette, options: Omit<IPaletteStep, "palettes"> = {}): TNullable<IPalette> {
  hearPalettes();

  const named = giveFreeName(palette);

  return takePaletteStep({ ...options, palettes: new Map([[palette.id, named]]) }) ? named : null;
}

/**
 * @description
 * Put palettes that came as text among those of the browser, as one step, and say so. One the browser has the very same of stays the one it is,
 * and one whose name it has gets a number behind that.
 *
 * @param palettes - The palettes, at least one, those the browser has under the ids it has them by
 */
export function takePalettes(palettes: ReadonlyArray<IPalette>): void {
  hearPalettes();

  const { palettes: shared } = usePaletteStore.getState();
  const taken = new Set(shared.map(({ name }) => name));
  const added = palettes.filter(({ id }) => find(shared, id) === null).map((palette) => {
    const like = palette.name.trim() === "" ? NAMELESS : palette.name;
    const name = taken.has(like) || like === NAMELESS ? findFreeGroupName(taken, like) : like;

    taken.add(name);

    return { ...palette, name };
  });
  const [first, ...others] = added.length === 0 ? palettes : added;

  if (first === undefined || (added.length > 0 && !takePaletteStep({ palettes: new Map(added.map(palette => [palette.id, palette])) }))) {
    return;
  }

  if (added.length === 0) {
    notify(others.length === 0 ? t("palette.thisBrowserHasNameAlready", { name: first.name }) : t("palette.thisBrowserHasThesePalettesAlready"));
  }
  else {
    notify(others.length === 0 ? t("palette.addedNameToThePalettesOfThis", { name: first.name }) : t("palette.addedCountPalettesToThisBrowser", { count: added.length }));
  }
}

/**
 * @description
 * Put a palette that only this project has among those of the browser, or in the place of the one of the browser that has other colors, as one step.
 * The projects that are open and have the one of the browser as it was go along.
 *
 * @param id - The id of the palette
 * @returns True if it was, false otherwise
 */
export function sharePalette(id: string): boolean {
  hearPalettes();

  const own = find(readPresent().palettes, id);

  if (own === null) {
    return false;
  }

  const named = find(usePaletteStore.getState().palettes, id) === null ? giveFreeName(own) : own;

  return takePaletteStep({ palettes: new Map([[id, named]]), update: document => named === own ? document : putOwn(document, id, named) });
}

/**
 * @description
 * What the step is called that brings the project to the palettes of the browser
 */
const TAKE_LABEL = t("palette.useThisBrowsersColors");

/**
 * @description
 * Have the browser take what became of its palettes in the project that is on, which has them so already by steps of its own, as what is typed in its text does.
 * One that another window changed meanwhile stays as it is there, and the project has other colors for it then.
 *
 * @param changes - What became of each palette
 */
export function shareChanges(changes: ReadonlyArray<IPaletteChange>): void {
  hearPalettes();

  const { palettes } = usePaletteStore.getState();
  const known = changes.flatMap(({ after, before }) => {
    const index = palettes.findIndex(({ id }) => id === (after ?? before)?.id);

    return index !== -1 && isSamePalette(palettes[index], before) ? [{ after, before, index }] : [];
  });

  if (known.length > 0) {
    spreadPalettes(known, describePaletteStep(known));
  }
}

/**
 * @description
 * Bring the project that is on to the palettes of the browser that have other colors, as one step of it alone.
 * A color the browser's no longer has stays as it was where it is used, and is free.
 *
 * @param ids - The ids of the palettes, all of them unless given
 * @returns True if any was other, false otherwise
 */
export function takeSharedPalettes(ids?: ReadonlyArray<string>): boolean {
  hearPalettes();

  const { palettes, typed } = usePaletteStore.getState();
  const others = listPalettes(readPresent(), palettes, typed)
    .filter(({ palette: { id }, standing }) => standing === EPaletteStanding.OTHER && (ids === undefined || ids.includes(id)))
    .flatMap(({ palette: { id } }) => find(palettes, id) ?? []);

  return others.length > 0 && takePaletteStep({ label: TAKE_LABEL, update: document => others.reduce((next, palette) => putOwn(next, palette.id, palette), document) });
}

/**
 * @description
 * What ends the drag of a palette that goes on and keeps what it changed, or null while none does
 */
let settle: TNullable<() => void> = null;

/**
 * @description
 * End the drag of a palette that goes on, if one does, and keep what it changed. It is for before the project is kept in the middle of one:
 * the project would have another color than the browser for a palette that nobody changed in it alone.
 */
export function settlePaletteDrag(): void {
  settle?.();
}

/**
 * @description
 * Begin to change a palette little by little, as with a color of it that is dragged in a picker. What follows it on the canvas goes along with each move, and nothing of it
 * is kept, or comes to another tab, before it ends: it is one step then, made of the palette as it is by that time.
 * The panels stay with the document as it was, as in any drag that can change thousands of TextDraws. Only what shows palettes goes along.
 * Whoever leaves the project meanwhile, as with the shortcut of another tab, ends it and has it kept, as any other drag.
 *
 * @param id - The id of the palette
 * @param label - What the step is called
 * @returns The drag, or null where there is no such palette, or another window has the project
 */
export function dragPalette(id: string, label: string): TNullable<IPaletteDrag> {
  hearPalettes();

  const [own, shared] = [readPresent(), usePaletteStore.getState()].map(({ palettes }) => find(palettes, id)) as [TNullable<IPalette>, TNullable<IPalette>];
  const { beginGesture, history: origin } = useDocumentStore.getState();
  let last: TNullable<TPaletteMaker> = null;
  let isOver = false;
  let stop = (): void => {};

  if (useProjectStore.getState().away !== null || (own === null && shared === null)) {
    return null;
  }

  /**
   * @description
   * End the drag, unless it is over
   *
   * @param isKept - Whether what it changed is kept
   */
  const end = (isKept: boolean): void => {
    if (isOver) {
      return;
    }

    isOver = true;
    settle = null;
    stop();
    useDocumentStore.getState().cancelGesture();

    if (own === null && shared !== null) {
      usePaletteStore.getState().show(shared);
    }

    if (isKept && last !== null) {
      changePalette(id, last, { label });
    }
    else {
      // What another window did to it meanwhile was not to be seen here.
      hearPalettes();
    }

    useToolStore.getState().hold(null);
  };

  useToolStore.getState().hold(useDocumentStore.getState());
  beginGesture(label);

  stop = useDocumentStore.subscribe(({ history }) => {
    if (history.gesture === null) {
      const isKept = history.present.state !== origin.present.state;

      stop();

      if (history !== origin) {
        // It was made a step of the project alone, and is to be one of the palette, or none, as where it was undone in the middle.
        useDocumentStore.getState().take(origin);
      }

      end(isKept);
    }
  });

  settle = () => end(true);

  return {
    move(make): void {
      if (isOver) {
        return;
      }

      last = make;

      if (own === null && shared !== null) {
        usePaletteStore.getState().show(make(shared) ?? shared);
      }

      // In a project that does not use it, it is another document with nothing in it that is other, as the step is.
      useDocumentStore.getState().updateGesture(document => own === null ? { ...document } : putOwn(document, id, make(own)));
    },
    end,
  };
}
