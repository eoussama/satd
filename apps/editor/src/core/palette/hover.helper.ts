import type { TNullable } from "@eoussama/core";
import type { IHistory } from "@satd/history";
import type { IDocument, INamedColor, IPalette, TColor } from "@satd/model";

import type { IColorFollowing } from "../types/palette.type.ts";
import type { IEditorData } from "../types/project.type.ts";
import type { IViewState } from "../types/state/view-state.type.ts";

import { getNamedColor, readUsedPalettes, settleNamed } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { amendDocument } from "../document/amend.helper.ts";
import { isOnlyShown } from "../project/shown.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { isWritten } from "./settle.helper.ts";



/*
 * How the color what a player points at takes follows a color of a palette.
 *
 * That color is in no document and in no step of the history, and neither is what it follows, which stands beside it. Its palette is put into the document as no step
 * either, for the file to have it, and goes from there as any palette does: once nothing follows it anymore, and the browser has it.
 * The number is worked out again whenever a palette is another, by an undo too: from the palette of the project, or that of the browser where the project has none.
 * Where neither has the color it stays as it was, and is free, until an undo brings that back.
 * Whoever takes the palette out of the text of the project takes it from the hover color too, as from everything in the document. The browser has it still,
 * and it is not brought from there: its block would be in the text again under the hands of whoever deletes it, and twice once it is pasted somewhere else.
 */

/**
 * @description
 * The color what a player points at takes, and what it follows
 */
export type THover = Pick<IViewState, "hoverColor" | "hoverNamed">;

/**
 * @description
 * Bring the hover color together with the palettes, by the rules every color of a document goes by: a number it was given lets go of what it followed, but for one
 * that only differs in its alpha, and a palette that is another brings the number along
 *
 * @param hover - The color, and what it is said to follow
 * @param palettes - The palettes there are
 * @param before - The two before it was given another number. Nobody gave it one unless given.
 * @returns The two, which are the very ones they were where there is nothing to bring together
 */
export function settleHover(hover: THover, palettes: ReadonlyArray<IPalette>, before?: THover): THover {
  const toColored = ({ hoverColor, hoverNamed }: THover): Parameters<typeof settleNamed>[0] => ({ colors: { hover: hoverColor }, named: hoverNamed === null ? undefined : { hover: hoverNamed } });
  const change = settleNamed(toColored(hover), before === undefined ? undefined : toColored(before), palettes);

  return change === null ? hover : { hoverColor: change.colors.hover ?? hover.hoverColor, hoverNamed: change.named?.hover ?? null };
}

/**
 * @description
 * What the hover color of a project followed that is gone since
 */
interface ILostHover extends THover {

  /**
   * @description
   * Whether it was taken out of the text of the project, its palette or its line alone. It is back only once the project has it again then, whatever the browser has.
   */
  readonly isTakenOut: boolean;
}

/**
 * @description
 * What the hover color of a project followed that is gone since, by the id of the project, with the number it has kept.
 * As that color is in no step of the history, it is noted here for an undo to have it follow again.
 */
const lost = new Map<string, ILostHover>();

/**
 * @description
 * Bring the hover color of a project that is open together with its palettes, once those are others. What it follows can be gone from them, which is noted,
 * and what is noted is followed again once it is back, unless the color is another one by then.
 *
 * @param project - The id of the project
 * @param hover - The color, and what it follows
 * @param palettes - The palettes there are
 * @param isTakenOut - Whether what is gone was taken out of the text of the project. It was not unless given.
 * @returns The two, which are the very ones they were where there is nothing to bring together
 */
export function settleOpenHover(project: string, hover: THover, palettes: ReadonlyArray<IPalette>, isTakenOut: boolean = false): THover {
  const known = lost.get(project);

  if (hover.hoverNamed === null) {
    return known !== undefined && known.hoverColor === hover.hoverColor && known.hoverNamed !== null && getNamedColor(palettes, known.hoverNamed) === hover.hoverColor
      ? { hoverColor: known.hoverColor, hoverNamed: known.hoverNamed }
      : hover;
  }

  const next = settleHover(hover, palettes);

  if (next.hoverNamed === null) {
    lost.set(project, { hoverColor: next.hoverColor, hoverNamed: hover.hoverNamed, isTakenOut });
  }
  else {
    lost.delete(project);
  }

  return next;
}

/**
 * @description
 * Bring the hover color of a project the browser keeps together with the palettes of its document
 *
 * @param editor - What is kept beside the document
 * @param palettes - The palettes of the document
 * @returns What is to be kept
 */
export function settleKeptHover(editor: IEditorData, palettes: ReadonlyArray<IPalette>): IEditorData {
  const { hoverNamed, ...rest } = editor;

  if (hoverNamed === undefined) {
    return editor;
  }

  const settled = settleHover({ hoverColor: editor.hoverColor ?? DEFAULT_HOVER_COLOR, hoverNamed }, palettes);

  return { ...rest, hoverColor: settled.hoverColor, ...settled.hoverNamed === null ? null : { hoverNamed: settled.hoverNamed } };
}

/**
 * @description
 * List the palettes the hover color of the project that is on can follow a color of: those of its document, and behind them those of the browser that it does not have
 *
 * @param document - The document
 * @returns The palettes
 */
function listFollowed(document: IDocument): ReadonlyArray<IPalette> {
  const own = new Set(document.palettes.map(({ id }) => id));

  return [...document.palettes, ...usePaletteStore.getState().palettes.filter(({ id }) => !own.has(id))];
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
 * Bring the hover color of the project that is on together with its palettes, and have the document have the one it follows.
 * One that only shows, as it is gone through in the command menu, is left as it is.
 */
export function bringHover(): void {
  const { hoverColor, hoverNamed, setHoverColor } = useViewStore.getState();
  const { id: project } = useProjectStore.getState();

  if ((hoverNamed === null && !lost.has(project)) || isOnlyShown()) {
    return;
  }

  const document = readPresent();
  const palettes = hoverNamed === null && lost.get(project)?.isTakenOut === true ? document.palettes : listFollowed(document);
  const next = settleOpenHover(project, { hoverColor, hoverNamed }, palettes, isWritten(document));
  const lacking = palettes.slice(document.palettes.length).find(({ id }) => id === next.hoverNamed?.palette);

  setHoverColor(next.hoverColor, next.hoverNamed);

  // A document that is dragged is made of the one it was before, which has the palette once that is over.
  if (lacking !== undefined && useDocumentStore.getState().history.gesture === null) {
    amendDocument({ ...document, palettes: [...document.palettes, lacking] });
  }
}

/**
 * @description
 * Let go of what the hover color follows where its palette was taken out of the text, by the last step or by one an undo or a redo goes back to.
 * In a document that is older than what the color follows nobody took it out, and the palette is brought there.
 *
 * @param history - The history by now
 * @param before - The history before that
 */
function leaveTakenOut(history: IHistory<IDocument>, before: IHistory<IDocument>): void {
  const { hoverColor, hoverNamed, setHoverColor } = useViewStore.getState();
  const origin = history.past.at(-1);
  const has = ({ state }: Pick<IHistory<IDocument>["present"], "state">): boolean => state.palettes.some(({ id }) => id === hoverNamed?.palette);
  // Another project is gone to with a history that has nothing to do with the one before.
  const isSame = [origin?.state, history.future[0]?.state].includes(before.present.state) || (origin !== undefined && origin === before.past.at(-1));

  if (!isSame || has(history.present) || !has(before.present)) {
    return;
  }

  const steps = [...history.past, history.present];
  const last = steps.findLastIndex(has);
  const taken = last === -1 ? undefined : steps[last + 1];

  if (taken !== undefined && isWritten(taken.state)) {
    lost.set(useProjectStore.getState().id, { hoverColor, hoverNamed, isTakenOut: true });
    setHoverColor(hoverColor, null);
  }
}

/**
 * @description
 * Have the palette go from the document that the hover color followed until now, unless something else follows it still, or the browser does not have it
 *
 * @param before - What it followed, or null where it followed nothing
 */
function letGo(before: TNullable<INamedColor>): void {
  const document = readPresent();
  const id = before?.palette;

  if (id === undefined || id === useViewStore.getState().hoverNamed?.palette || readUsedPalettes(document).has(id) || usePaletteStore.getState().palettes.every(palette => palette.id !== id)) {
    return;
  }

  const palettes = document.palettes.filter(palette => palette.id !== id);

  if (palettes.length < document.palettes.length) {
    amendDocument({ ...document, palettes });
  }
}

/**
 * @description
 * Give the project that is on a hover color that is dragged, or that only shows. Nothing of the document is another before it is kept.
 *
 * @param color - The color
 * @param before - The hover color before the drag, and what it followed
 */
export function showHover(color: TColor, before: THover = useViewStore.getState()): void {
  const { hoverColor, hoverNamed } = settleHover({ hoverColor: color, hoverNamed: before.hoverNamed }, listFollowed(readPresent()), before);

  useViewStore.getState().setHoverColor(hoverColor, hoverNamed);
}

/**
 * @description
 * Be done with a drag of the hover color
 *
 * @param before - The hover color before the drag, and what it followed
 * @param isKept - Whether the color it has by now is kept, or it is as before
 */
export function endHover(before: THover, isKept: boolean): void {
  if (isKept) {
    lost.delete(useProjectStore.getState().id);
    letGo(before.hoverNamed);
  }
  else {
    useViewStore.getState().setHoverColor(before.hoverColor, before.hoverNamed);
  }
}

/**
 * @description
 * Give the project that is on another hover color. It lets go of the color of a palette it followed, but for one that only differs in its alpha.
 *
 * @param color - The color
 */
export function changeHover(color: TColor): void {
  const { hoverColor, hoverNamed } = useViewStore.getState();

  showHover(color);
  endHover({ hoverColor, hoverNamed }, true);
}

/**
 * @description
 * Show what the hover color looks like once it follows a color of a palette, or have it follow that
 *
 * @param named - The color of a palette, or null to let go of the one it follows and keep the color
 */
export function setHoverNamed(named: TNullable<INamedColor>): void {
  const { hoverColor, setHoverColor } = useViewStore.getState();
  const color = named === null ? hoverColor : getNamedColor(listFollowed(readPresent()), named);

  if (color !== null) {
    setHoverColor(color, named);
  }
}

/**
 * @description
 * Have the hover color of the project that is on follow a color of a palette, whose palette the document has from then on
 *
 * @param named - The color of a palette, or null to let go of the one it follows and keep the color
 */
export function followHover(named: TNullable<INamedColor>): void {
  const { hoverNamed } = useViewStore.getState();

  lost.delete(useProjectStore.getState().id);
  setHoverNamed(named);
  bringHover();
  letGo(hoverNamed);
}

/**
 * @description
 * Tell what the hover color has to do with palettes, for the field it is changed in
 *
 * @param named - What it follows, or null where it follows nothing
 * @returns That, and what has it follow another color
 */
export function toHoverFollowing(named: TNullable<INamedColor>): IColorFollowing {
  return {
    named,
    follow: followHover,
    followNew: (fresh, make) => {
      make();
      followHover(fresh);
    },
  };
}

/**
 * @description
 * Keep the hover color of the project that is on as its palettes have it, whatever changes them
 *
 * @returns Stops the watching
 */
export function watchHover(): () => void {
  const bring = onceChanged(bringHover);
  const unsubscribes = [
    useDocumentStore.subscribe(({ history }, { history: before }) => {
      if (history.present.state.palettes !== before.present.state.palettes) {
        leaveTakenOut(history, before);
        bring();
      }
    }),
    usePaletteStore.subscribe(bring),
    useViewStore.subscribe(({ hoverNamed }, before) => hoverNamed !== before.hoverNamed && bring()),
    useProjectStore.subscribe(({ id }, before) => id !== before.id && bring()),
  ];

  bringHover();

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}
