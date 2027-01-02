import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";

import type { IExportSettings } from "../types/export.type.ts";
import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { ILiveScript, IScript, IScriptSource } from "../types/script.type.ts";

import { createDocument } from "@satd/model";
import { isCopy } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useScriptStore } from "../../state/script.state.ts";
import { readSettledDocument, subscribeToSettledDocument } from "../../state/stores.helper.ts";
import { useViewStore } from "../../state/view.state.ts";
import { LONG_SCRIPT, WRITING_DELAY, WRITING_MISSES, WRITING_SHARE, WRITING_SLICE, WRITING_SLICE_SHORT } from "../consts/export.const.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { EReach } from "../enums/reach.enum.ts";
import { revealPieces } from "../prefab/copies.helper.ts";
import { keepWithTab } from "../tabs/keeper.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { toNotes } from "./note.helper.ts";
import { toScriptContent, writeScript } from "./script.helper.ts";



/*
 * How the Pawn code stays what the document is.
 *
 * It is written here and nowhere else, for whoever shows it: the panel beside the canvas and the dialog that exports it say the same,
 * and what is copied and downloaded is what they say. While it shows nowhere nothing is written.
 *
 * - A change is written in the next frame, while a drag goes on too. The time that takes is kept to a tenth of what there is,
 *   so a screen of 60 TextDraws has its code with every other frame, and one of a few hundred several times a second.
 * - Code that takes longer than the canvas may wait, time after time, is written once the change is over: a drag has ended,
 *   and nothing was typed for a moment. Until then the store says that the code is behind. The code of a short script is also written
 *   as a drag rests: it is slow only where the computer was for a moment, and goes along again from there.
 * - The code of a project goes with its tab, and is there at once as the project is gone back to.
 */

/**
 * @description
 * What of a document its code is written from
 */
export type TWrittenDocument = Pick<IDocument, "groups" | "palettes" | "textdraws">;

/**
 * @description
 * No prefabs, for a document whose code goes by none
 */
const NO_PREFABS: ReadonlyArray<IKnownPrefab> = [];

/**
 * @description
 * How many show the code now
 */
let holders = 0;

/**
 * @description
 * Stops the listening, while somebody shows the code
 */
let stop: TNullable<() => void> = null;

/**
 * @description
 * The frame the code is written in next, or null while none waits
 */
let frame: TNullable<number> = null;

/**
 * @description
 * The wait for a change to be over, while there is one
 */
let resting: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * When the code was written last, in the time of the page
 */
let written = Number.NEGATIVE_INFINITY;

/**
 * @description
 * How long the code took to write last, in milliseconds
 */
let spent = 0;

/**
 * @description
 * How long that was for each of its TextDraws. It says nothing of many when it was only a few, which take about as long as one does.
 */
let pace = 0;

/**
 * @description
 * How many times in a row the code took longer to write than the canvas may wait
 */
let misses = 0;

/**
 * @description
 * Check if some code takes longer to write than the canvas may wait
 *
 * @param time - How long it takes, in milliseconds
 * @param count - How many TextDraws it is of
 * @returns True if it does, false otherwise
 */
function isSlow(time: number, count: number): boolean {
  return time > (count > LONG_SCRIPT ? WRITING_SLICE : WRITING_SLICE_SHORT);
}

/**
 * @description
 * Read the prefabs the code of a document goes by: what is ready-made in a copy is told by them. They are known a moment after the editor opened.
 *
 * @param groups - The groups of the document
 * @returns All of this browser where there is a copy, which are the very same for as long as none of them is other, or none
 */
export function readCodePrefabs(groups: TWrittenDocument["groups"]): ReadonlyArray<IKnownPrefab> {
  return groups.some(isCopy) ? usePrefabStore.getState().prefabs : NO_PREFABS;
}

/**
 * @description
 * Read what the code is to be written from now. The TextDraws are as a drag that goes on has them, and what is selected is what was as it began,
 * as in the panels: what a rectangle is drawn around on the canvas is selected once it is drawn.
 *
 * @returns The TextDraws and how they are written
 */
function readSource(): IScriptSource {
  const { history } = useDocumentStore.getState();
  const { selection } = readSettledDocument();
  const { settings } = useExportStore.getState();
  const { id: project } = useProjectStore.getState();
  const { hoverColor } = useViewStore.getState();
  const { groups, palettes, textdraws: design } = history.present.state;
  const prefabs = readCodePrefabs(groups);
  const selected = useScriptStore.getState().reach === EReach.SELECTED ? getSelectedTextDraws({ history, selection }) : [];

  return selected.length === 0
    ? { textdraws: design, design, groups, palettes, prefabs, settings, hoverColor, project, picked: null }
    : { textdraws: selected, design, groups, palettes, prefabs, settings, hoverColor, project, picked: selection };
}

/**
 * @description
 * Check if some code is what would be written now. The TextDraws that are selected are looked up anew once any of the document changes,
 * so the names of a script, which go by all of them, are up to date with them.
 *
 * @param script - The code, or null for none
 * @param source - What it would be written from
 * @returns True if it is, false otherwise
 */
function isCurrent(script: TNullable<ILiveScript>, source: IScriptSource): script is ILiveScript {
  return script !== null
    && script.textdraws === source.textdraws
    && script.groups === source.groups
    && script.palettes === source.palettes
    && script.prefabs === source.prefabs
    && script.project === source.project
    && script.hoverColor === source.hoverColor
    && script.settings.pawn === source.settings.pawn
    && script.settings.read === source.settings.read;
}

/**
 * @description
 * Check if the code that was written last is that of the document and its options as they are now, with none on its way
 *
 * @returns True if it is, false otherwise
 */
export function isScriptCurrent(): boolean {
  return isCurrent(useScriptStore.getState().script, readSource());
}

/**
 * @description
 * Give up on whatever waits to be written
 */
function giveUp(): void {
  if (frame !== null) {
    cancelAnimationFrame(frame);
    frame = null;
  }

  if (resting !== null) {
    clearTimeout(resting);
    resting = null;
  }
}

/**
 * @description
 * Write the code of a document, or of some of its TextDraws. What is ready-made in a copy of a prefab is written as what is ready-made anywhere else.
 *
 * @param document - The document
 * @param settings - How the project is exported
 * @param textdraws - The TextDraws to write, all of them unless given
 * @returns The code, with what there is to say of it
 */
export function writeDocument(document: TWrittenDocument, settings: IExportSettings, textdraws: ReadonlyArray<ITextDraw> = document.textdraws): IScript {
  const { palettes, textdraws: design } = document;
  const { groups, textdraws: whole } = revealPieces(createDocument({ name: "", textdraws: [...design], groups: [...document.groups], palettes: [...palettes] }));
  const ids = new Set(textdraws.map(({ id }) => id));

  return writeScript(textdraws.length === design.length ? whole : whole.filter(({ id }) => ids.has(id)), settings, whole, groups, palettes, useViewStore.getState().hoverColor);
}

/**
 * @description
 * Write some code
 *
 * @param source - What it is written from
 * @returns The code, with what there is to say of it
 */
function writeSource(source: IScriptSource): IScript {
  const { design, groups, palettes, settings, textdraws } = source;

  return writeDocument({ groups, palettes, textdraws: design }, settings, textdraws);
}

/**
 * @description
 * Write the code as the document is now, show it, and take note of how long that took
 *
 * @param source - What it is written from
 */
function write(source: IScriptSource): void {
  const { length } = source.textdraws;
  const start = performance.now();

  giveUp();

  const script = writeSource(source);

  useScriptStore.getState().take({ ...script, ...source }, toNotes(script.issues, source.textdraws, useDocumentStore.getState().history.present.state.name));

  written = performance.now();
  spent = written - start;
  pace = spent / Math.max(1, length);
  misses = !isSlow(spent, length) ? 0 : length > LONG_SCRIPT ? WRITING_MISSES : misses + 1;
}

/**
 * @description
 * Have the code written, unless it says the document already: in the next frame there is time for it in, or once the change is over
 */
function writeSoon(): void {
  const { script, wait } = useScriptStore.getState();
  const source = readSource();
  const expected = pace * source.textdraws.length;

  if (isCurrent(script, source)) {
    giveUp();
    wait(false);

    return;
  }

  if (misses >= WRITING_MISSES && isSlow(expected, source.textdraws.length)) {
    giveUp();
    wait(true);

    resting = setTimeout(() => {
      resting = null;

      const now = readSource();

      // A drag that rests is not over. In a long script it is heard of once it is, so that it goes on without a hitch.
      if (useDocumentStore.getState().history.gesture === null || now.textdraws.length <= LONG_SCRIPT) {
        write(now);
      }
    }, WRITING_DELAY);

    return;
  }

  // What was written last is what the time was taken by. More of it, such as all of a document after one TextDraw of it, does not wait for longer.
  const rest = Math.min(spent, expected) * WRITING_SHARE;

  const onFrame = (): void => {
    frame = null;

    if (performance.now() < written + rest) {
      frame = requestAnimationFrame(onFrame);
    }
    else {
      write(readSource());
    }
  };

  frame ??= requestAnimationFrame(onFrame);
}

/**
 * @description
 * Have the code written and kept up to date for as long as somebody shows it. It is there at once.
 *
 * @returns Says that it is not shown there anymore
 */
export function holdScript(): () => void {
  let isHeld = true;

  holders++;

  if (stop === null) {
    const told = onceChanged(writeSoon);
    const unsubscribes = [
      useDocumentStore.subscribe((state, previous) => state.history !== previous.history && told()),
      subscribeToSettledDocument(writeSoon),
      useExportStore.subscribe(told),
      useViewStore.subscribe((state, previous) => state.hoverColor !== previous.hoverColor && told()),
      usePrefabStore.subscribe(told),
      useScriptStore.subscribe((state, previous) => state.reach !== previous.reach && writeSoon()),
      keepWithTab("script", {
        read: () => ({ script: useScriptStore.getState().script, notes: useScriptStore.getState().notes }),
        take: (kept) => {
          // The code of the project that was left is none to wait behind.
          written = Number.NEGATIVE_INFINITY;

          if (kept !== null && isCurrent(kept.script, readSource())) {
            useScriptStore.getState().take(kept.script, kept.notes);
          }
        },
      }),
    ];

    stop = () => unsubscribes.forEach(unsubscribe => unsubscribe());
    write(readSource());
  }

  return () => {
    holders -= isHeld ? 1 : 0;
    isHeld = false;

    if (holders === 0) {
      stop?.();
      stop = null;
      giveUp();
      useScriptStore.getState().drop();
    }
  };
}

/**
 * @description
 * Get the code as the document and its options are now, which the code that shows may be a moment behind of. It is brought up to date with it.
 *
 * @returns The code, with what it was written from
 */
export function readScript(): ILiveScript {
  const source = readSource();

  if (stop !== null && !isCurrent(useScriptStore.getState().script, source)) {
    write(source);
  }

  const { script } = useScriptStore.getState();

  return isCurrent(script, source) ? script : { ...writeSource(source), ...source };
}

/**
 * @description
 * Get what a file of the code holds, as the document and its options are now: the code, in the bytes its letters need
 *
 * @returns What the file holds
 */
export function readScriptContent(): BlobPart {
  const { code, settings } = readScript();

  return toScriptContent(code, settings.pawn.accents);
}
