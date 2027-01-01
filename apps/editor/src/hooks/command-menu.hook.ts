import type { TNullable } from "@eoussama/core";
import type { KeyboardEvent } from "react";

import type { IOpenTrial } from "../core/command-menu/trial.helper.ts";
import type { IMenuAhead, IMenuItem, IMenuListing, IMenuPage } from "../core/types/menu.type.ts";

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";

import { findLevel, ROOT_PAGE, subscribeToMenu } from "../core/command-menu/root.helper.ts";
import { openTrial } from "../core/command-menu/trial.helper.ts";
import { MENU_PAGE_STEP } from "../core/consts/menu.const.ts";
import { EMenuPress } from "../core/enums/menu-press.enum.ts";
import { useAnnounceStore } from "../state/announce.state.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useMenuStore } from "../state/menu.state.ts";



/**
 * @description
 * A level of the menu as it is open: what is typed in it and which row is on stay while a level over it is open
 */
interface ILevel {

  /**
   * @description
   * What the level lists
   */
  readonly page: IMenuPage;

  /**
   * @description
   * What is typed in its field
   */
  readonly text: string;

  /**
   * @description
   * The id of the row the user went to, or null while the level says which one is on
   */
  readonly active: TNullable<string>;
}

/**
 * @description
 * The command menu as it is open, for what renders it
 */
export interface ICommandMenuHook {

  /**
   * @description
   * The level that shows
   */
  readonly page: IMenuPage;

  /**
   * @description
   * How many levels are under it, which is how many times the user can go back
   */
  readonly depth: number;

  /**
   * @description
   * What is typed in its field
   */
  readonly text: string;

  /**
   * @description
   * What it lists for that
   */
  readonly listing: IMenuListing;

  /**
   * @description
   * The rows it lists, in order, without their headings
   */
  readonly items: ReadonlyArray<IMenuItem>;

  /**
   * @description
   * Which row is on, or -1 while none is
   */
  readonly active: number;

  /**
   * @description
   * The id of the row that is the value that is set now, or null when there is none
   */
  readonly chosen: TNullable<string>;

  /**
   * @description
   * Take what is typed in the field
   */
  readonly type: (text: string) => void;

  /**
   * @description
   * Take a row as the one that is on
   */
  readonly point: (index: number) => void;

  /**
   * @description
   * Do what a row does, or open what it opens
   */
  readonly choose: (index: number) => void;

  /**
   * @description
   * Go back to the level before
   */
  readonly back: () => void;

  /**
   * @description
   * Take a key that is pressed in the field
   */
  readonly press: (event: KeyboardEvent<HTMLInputElement>) => void;
}

/**
 * @description
 * Open a level of the menu
 *
 * @param page - What the level lists
 * @param text - What is typed in it already, what the level starts with unless given
 * @returns The level
 */
function toLevel(page: IMenuPage, text: string = page.start ?? ""): ILevel {
  return { page, text, active: null };
}

/**
 * @description
 * Open the level the menu begins on: the first one, or the one it was asked to open on, which there is no way back from
 *
 * @param start - What was typed before the menu was there to take it
 * @returns The level
 */
function openFirst(start: string): ILevel {
  const { level } = useDialogStore.getState();
  const page = level === null ? null : findLevel(level);

  return page === null ? toLevel(ROOT_PAGE, start) : toLevel(page, start === "" ? undefined : start);
}

/**
 * @description
 * Find the row that is on: the one the user went to while it is listed, and otherwise the value that is set now on a level that has one,
 * or the first row there is. On a level whose values show on the canvas as they are gone through, none is on before the user
 * typed something or went to one. Where nothing answers to what is typed, none of what is offered in its place is on before
 * the user went to it: nobody asked for it.
 *
 * @param level - The level
 * @param listing - What it lists
 * @param items - The rows of that
 * @param chosen - The value that is set now
 * @returns The index of the row, or -1 for none
 */
function findActive(level: ILevel, listing: IMenuListing, items: ReadonlyArray<IMenuItem>, chosen: TNullable<string>): number {
  const { active, page, text } = level;
  const gone = active === null ? -1 : items.findIndex(item => item.id === active);

  if (gone !== -1 || items.length === 0) {
    return gone;
  }

  if (text === (page.start ?? "")) {
    const set = chosen === null ? -1 : items.findIndex(item => item.id === chosen);

    return set === -1 && page.trial !== undefined && page.start === undefined ? -1 : Math.max(set, 0);
  }

  return listing.isNear === true ? -1 : 0;
}

/**
 * @description
 * Run the command menu: its levels, what is typed in each, the row that is on, and what the keys do.
 * - What a level lists is read again when what is typed changes, and when anything it lists does.
 * - The up and down keys go from row to row, around the ends, and the page keys further. Enter does what the row that is on does.
 * - Escape, and Backspace in an empty field, go back one level, to what was typed there. On the first level Escape closes the menu.
 * - On a level whose values show on the canvas, the one of the row that is on shows, and everything is put back before a value is set,
 *   as the level is left, and as the menu closes. So what is set is one step of the history, and what was only looked at none.
 * - What is done closes the menu first, so that it finds the editor as it was before the menu. A switch keeps it open.
 * - What was done is told to whoever does not see it, and why something cannot be done.
 *
 * @param start - What is typed in the first level as the menu opens
 * @param ahead - What was pressed after that before the menu was there, or nothing unless given
 * @returns The menu, for what renders it
 */
export function useCommandMenu(start: string, ahead?: IMenuAhead): ICommandMenuHook {
  const [levels, setLevels] = useState<ReadonlyArray<ILevel>>(() => [openFirst(start)]);
  const [version, setVersion] = useState(0);
  const trialRef = useRef<TNullable<IOpenTrial>>(null);
  const level = levels.at(-1) ?? toLevel(ROOT_PAGE);
  const { page, text } = level;
  // What a level lists is read from the stores, and the version tells that they hold something else.
  // eslint-disable-next-line react/exhaustive-deps
  const listing = useMemo(() => page.list(text), [page, text, version]);
  const items = useMemo(() => listing.sections.flatMap(section => section.rows), [listing]);
  const chosen = page.chosen?.() ?? null;
  const active = findActive(level, listing, items, chosen);
  const item = items[active];

  /**
   * @description
   * Change the level that shows
   *
   * @param part - What to change of it
   */
  const change = (part: Partial<ILevel>): void => {
    setLevels(known => known.map((other, index) => index === known.length - 1 ? { ...other, ...part } : other));
  };

  /**
   * @description
   * Put back what only shows on the canvas
   */
  const settle = (): void => {
    trialRef.current?.stop();
  };

  /**
   * @description
   * Go back to the level before
   */
  const back = (): void => {
    settle();
    setLevels(known => known.length > 1 ? known.slice(0, -1) : known);
  };

  /**
   * @description
   * Do what a row does. One that cannot be done says why, and one that opens a level opens it.
   *
   * @param index - Which row
   */
  const choose = (index: number): void => {
    const picked = items[index];

    if (picked === undefined) {
      return;
    }

    if ((picked.problem ?? null) !== null) {
      useAnnounceStore.getState().say(picked.problem ?? "");

      return;
    }

    settle();

    if (picked.open !== undefined) {
      const next = toLevel(picked.open());

      change({ active: picked.id });
      setLevels(known => [...known, next]);

      return;
    }

    if (picked.stays !== true) {
      useDialogStore.getState().closeMenu(picked.returns === true);
    }

    picked.run?.();
    useMenuStore.getState().use(picked.noted ?? picked.id);
    useAnnounceStore.getState().finish(picked.said?.() ?? picked.title);
  };

  /**
   * @description
   * Take a row as the one that is on
   *
   * @param index - Which row
   */
  const point = (index: number): void => {
    const id = items[index]?.id;

    if (id !== undefined && (id !== level.active || index !== active)) {
      change({ active: id });
    }
  };

  /**
   * @description
   * Go up or down from the row that is on, around the ends for a single step and no further than them for more
   *
   * @param rows - How many rows down
   */
  const step = (rows: number): void => {
    const { length } = items;

    if (length > 0) {
      const next = (active === -1 && rows < 0 ? length : active) + rows;

      point(Math.abs(rows) === 1 ? (next + length) % length : Math.min(length - 1, Math.max(0, next)));
    }
  };

  /**
   * @description
   * Take a key that is pressed in the field. One that only composes a letter is the letter's.
   *
   * @param event - The key going down
   */
  const press = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (page.press !== undefined) {
      const pressed = page.press(event);

      event.preventDefault();
      event.stopPropagation();

      if (pressed !== EMenuPress.WAIT) {
        back();
        change({ active: null });
      }

      return;
    }

    const steps: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1, PageDown: MENU_PAGE_STEP, PageUp: -MENU_PAGE_STEP };
    const rows = steps[event.key];
    const isPlain = !event.ctrlKey && !event.metaKey && !event.altKey;

    if (rows !== undefined && isPlain) {
      event.preventDefault();
      step(rows);
    }
    else if (event.key === "Enter" && isPlain) {
      event.preventDefault();
      choose(active);
    }
    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();

      if (levels.length > 1) {
        back();
      }
      else {
        useDialogStore.getState().closeMenu();
      }
    }
    else if (event.key === "Backspace" && text === "" && levels.length > 1 && !event.repeat) {
      event.preventDefault();
      back();
    }
  };

  // What was pressed before the menu was there is done now, once: the rows first, and then the Enter.
  const goOn = useEffectEvent(() => {
    const { rows, isEntered } = ahead ?? { rows: 0, isEntered: false };
    const { length } = items;
    const next = rows === 0 || length === 0 ? active : (((active === -1 && rows < 0 ? length : active) + rows) % length + length) % length;

    if (isEntered) {
      choose(next);
    }
    else if (rows !== 0) {
      point(next);
    }
  });

  // Nothing of it is known while the menu renders for the first time, since choosing runs a command.
  // eslint-disable-next-line react/set-state-in-effect
  useEffect(() => goOn(), []);

  useEffect(() => subscribeToMenu(() => setVersion(count => count + 1)), []);

  // The values of a level are shown from when it opens until it is left, whichever way that is.
  useLayoutEffect(() => {
    const trial = page.trial === undefined ? null : openTrial(page.trial);

    trialRef.current = trial;

    return () => {
      trial?.stop();
      trialRef.current = null;
    };
  }, [page]);

  // The window can be closed on a value that only shows. It is put back first, ahead of what keeps the project as the window is left.
  useEffect(() => {
    const names = ["beforeunload", "pagehide", "visibilitychange"];
    const onLeave = (): void => trialRef.current?.stop();

    names.forEach(name => window.addEventListener(name, onLeave, true));

    return () => names.forEach(name => window.removeEventListener(name, onLeave, true));
  }, []);

  const showActive = useEffectEvent(() => {
    trialRef.current?.show(item === undefined || item.id === chosen || (item.problem ?? null) !== null ? null : item.show ?? null);
  });

  useEffect(() => showActive(), [page, text, item?.id]);

  return { page, depth: levels.length - 1, text, listing, items, active, chosen, type: typed => change({ text: typed, active: null }), point, choose, back, press };
}
