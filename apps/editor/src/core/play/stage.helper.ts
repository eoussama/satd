import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TColor } from "@satd/model";
import type { IPoint, ISize } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";
import type { IClickArea, IPlayFrame } from "../types/play.type.ts";
import type { IPlayGraphics } from "./graphics.helper.ts";

import { t } from "@satd/language";
import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { usePlayStore } from "../../state/play.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { GAME_VIEW_PART } from "../consts/part.const.ts";
import { createLayouter } from "../layout/layouter.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { whenIdle } from "../utils/idle.ts";
import { getViewMode } from "../view/mode.helper.ts";
import { findPointed, listAreas } from "./area.helper.ts";
import { readCalled, writeClickCall } from "./call.helper.ts";
import { openGraphics } from "./graphics.helper.ts";
import { createPlayPainter } from "./painter.helper.ts";
import { listZones } from "./zone.helper.ts";



/**
 * @description
 * Nothing hidden: what is hidden in the editor is left out of what the preview shows
 */
const NONE: ReadonlySet<string> = new Set();

/**
 * @description
 * How large the game's screen shows, and how
 */
interface IPlaySize {

  /**
   * @description
   * How large it is in device pixels
   */
  readonly pixels: ISize;

  /**
   * @description
   * How many device pixels a CSS pixel takes
   */
  readonly ratio: number;

  /**
   * @description
   * How many CSS pixels a pixel of the game's screen takes
   */
  readonly zoom: number;
}

/**
 * @description
 * Tell how large the game's screen shows whole and as large as it goes. Its width is a whole number of device pixels, so that its edges are sharp.
 *
 * @param room - The room there is for it, in CSS pixels
 * @param screen - The size of the screen, in pixels
 * @param ratio - How many device pixels a CSS pixel takes
 * @returns How large it shows, which is a pixel at least
 */
export function fitScreen(room: ISize, screen: ISize, ratio: number): IPlaySize {
  const width = Math.max(1, Math.floor(Math.min(room.width, room.height * screen.width / screen.height) * ratio));
  const zoom = width / screen.width / ratio;

  return { pixels: { width, height: Math.max(1, Math.round(screen.height * zoom * ratio)) }, ratio, zoom };
}

/**
 * @description
 * Run the preview in the page: the game's screen as a player sees it, whole and as large as it goes, painted straight from the stores,
 * and what a player does with it. No component is between them: while the pointer moves only the screen is painted.
 *
 * - The cursor is where the pointer is, or on what the keyboard went to. What it points at is found with every move, and is painted
 *   with the hover color on the next frame.
 * - A click counts when the button is let go, or the finger, on whatever the cursor is on then. The script is told of it, and so is a screen reader.
 * - What can be selected is told to the store, for the page to have a stop of the Tab key for each. A stop is a button marked with `data-zone`:
 *   going to it puts the cursor on it, and pressing it clicks there.
 *
 * @param room - The element whose size is the room there is for the screen
 * @param board - The element that is as large as the screen shows, in the middle of it, which holds those buttons
 * @param host - The element in the board the screen is painted in
 * @returns Ends it, and takes everything out of the page again
 */
export function openStage(room: HTMLElement, board: HTMLElement, host: HTMLElement): () => void {
  const layouter = createLayouter();
  let graphics: TNullable<IPlayGraphics> = null;
  let size: TNullable<IPlaySize> = null;
  let request: TNullable<number> = null;
  let isDisposed = false;

  // What the screen shows, and what it was worked out from.
  let layout: TNullable<IScreenLayout> = null;
  let textdraws: ReadonlyArray<ITextDraw> = [];
  let shown: ReadonlyArray<ITextDraw> = [];
  let areas: ReadonlyArray<IClickArea> = [];

  // The cursor of the game: where it is, and where the pointer is, which it goes back to when the keyboard leaves what it was on.
  let cursor: TNullable<IPoint> = null;
  let pointer: TNullable<IPoint> = null;
  let pressed: TNullable<number> = null;

  const painter = createPlayPainter(host, () => graphics);

  /**
   * @description
   * Lay the TextDraws out with the hover color in place of the color of each that is pointed at, which is all the game does with it.
   * Only those are laid out anew.
   *
   * @param pointed - The ids of the ones that are pointed at
   * @param color - The hover color
   * @returns The layout
   */
  const tint = (pointed: ReadonlySet<string>, color: TColor): IScreenLayout => {
    const painted = pointed.size === 0 ? shown : shown.map(textdraw => pointed.has(textdraw.id) ? { ...textdraw, color } : textdraw);

    return layouter.layout(painted, NONE, useGameStore.getState().data, useViewStore.getState().screen);
  };

  /**
   * @description
   * Paint the screen as the stores have it now
   */
  function paint(): void {
    request = null;

    if (size === null || layout === null) {
      return;
    }

    // The window can have gone to a display that gives a pixel another number of its own.
    if (size.ratio !== window.devicePixelRatio) {
      resize();

      return;
    }

    const { background, hoverColor, options, screen, webgl } = useViewStore.getState();
    const { game, revision } = useGameStore.getState();
    const pointed = new Set(usePlayStore.getState().pointed);

    const frame: IPlayFrame = {
      document: { ...useDocumentStore.getState().history.present.state, textdraws: shown },
      hidden: NONE,
      layout,
      tint: () => tint(pointed, hoverColor),
      pointed,
      hoverColor,
      // The one who looks at the canvas in outline by choice sees the game here all the same.
      mode: getViewMode({ ...options, outline: false }, game !== null, webgl),
      revision,
      background,
      picture: usePictureStore.getState().picture,
      hud: useHudStore.getState().images,
      camera: { x: 0, y: 0, zoom: size.zoom },
      screen,
      pixels: size.pixels,
      ratio: size.ratio,
    };

    // What paints the game view can still be on its way, which is no reason to say that it paints nothing.
    usePlayStore.getState().setPainting(painter.paint(frame) || GAME_VIEW_PART.get() === null);
  }

  /**
   * @description
   * Have the screen painted on the next frame
   */
  const schedule = (): void => {
    request ??= requestAnimationFrame(paint);
  };

  /**
   * @description
   * Find what the cursor points at, now that it or the screen is another
   */
  const point = (): void => {
    const { isSelecting, point: take } = usePlayStore.getState();

    take(isSelecting && cursor !== null ? findPointed(areas, cursor) : []);
  };

  /**
   * @description
   * Read the screen from the stores, with what can be selected on it, unless it is what it was.
   * What is hidden in the editor is left out, as it is in the exported picture. The names of the TextDraws are the editor's, and are left out too.
   */
  const read = (): void => {
    const next = readScreenLayout();
    const { hidden, history } = useDocumentStore.getState();
    const { textdraws: all } = history.present.state;

    if (next === layout) {
      return;
    }

    layout = next;
    areas = listAreas(next.list);
    shown = all.filter(textdraw => !hidden.has(textdraw.id)).map(textdraw => ({ ...textdraw, name: "" }));

    // What the script was told is of TextDraws that are no longer what they were.
    if (all !== textdraws) {
      textdraws = all;
      usePlayStore.getState().forget();
    }

    usePlayStore.getState().takeZones(listZones(areas, all, next.screen));
    point();
  };

  /**
   * @description
   * Click where the cursor is. The script is told of the TextDraw with the highest id there, and of nothing when there is none.
   */
  const click = (): void => {
    const { pointed, tell } = usePlayStore.getState();
    const clicked = textdraws.find(textdraw => textdraw.id === pointed.at(-1));

    if (clicked !== undefined) {
      const call = writeClickCall(clicked, useDocumentStore.getState().history.present.state, useExportStore.getState().settings);

      tell(clicked.id, call);
      useAnnounceStore.getState().say(t("play.theScriptIsToldCall", { call }));
    }
  };

  /**
   * @description
   * Give the screen the size it shows at in the room there is, and paint it at once: giving a canvas a size clears it
   */
  function resize(): void {
    const { screen } = useViewStore.getState();
    const { width, height, left, top } = room.getBoundingClientRect();
    const ratio = window.devicePixelRatio;

    if (width <= 0 || height <= 0) {
      return;
    }

    size = fitScreen({ width, height }, screen, ratio);

    const [wide, tall] = [size.pixels.width / ratio, size.pixels.height / ratio];
    // It starts on a device pixel, wherever the room for it starts.
    const toStart = (from: number, rest: number): number => Math.round((from + rest / 2) * ratio) / ratio - from;

    Object.assign(board.style, { width: `${wide}px`, height: `${tall}px`, left: `${toStart(left, width - wide)}px`, top: `${toStart(top, height - tall)}px` });

    if (request !== null) {
      cancelAnimationFrame(request);
    }

    paint();
  }

  /**
   * @description
   * Follow a change of a store: what the screen shows, how large it is, or how it is painted
   */
  const follow = (): void => {
    const before = layout?.screen;

    read();

    if (before !== undefined && layout !== null && (before.width !== layout.screen.width || before.height !== layout.screen.height)) {
      resize();
    }

    schedule();
  };

  /**
   * @description
   * Have the graphics card paint, once files of the game are known and what paints with them is there
   */
  const prepareGame = (): void => {
    const part = GAME_VIEW_PART.get();

    if (isDisposed || graphics !== null || useGameStore.getState().game === null) {
      return;
    }

    if (part === null) {
      void askForPart(GAME_VIEW_PART, t("common.theGameView"), prepareGame).then(loaded => loaded !== null && prepareGame());

      return;
    }

    graphics = openGraphics(part.createGamePainter, () => !isDisposed && schedule());
    schedule();
  };

  /**
   * @description
   * Put the cursor where the pointer is
   *
   * @param event - What the pointer did over the screen
   */
  const move = (event: PointerEvent): void => {
    const { left, top, width, height } = board.getBoundingClientRect();
    const { screen } = useViewStore.getState();
    const [x, y] = [event.clientX - left, event.clientY - top];

    // A finger can slide off the screen while it is down. The cursor is nowhere then.
    pointer = x < 0 || y < 0 || x >= width || y >= height ? null : { x: x / width * screen.width, y: y / height * screen.height };
    cursor = pointer;
    point();
  };

  /**
   * @description
   * Find what can be selected that something of the page stands for
   *
   * @param target - What the focus or a press is on
   * @returns Where the keyboard points at it, or null when it stands for nothing
   */
  const findPlace = (target: TNullable<EventTarget>): TNullable<IPoint> => {
    const id = target instanceof Element ? target.closest<HTMLElement>("[data-zone]")?.dataset.zone : undefined;

    return usePlayStore.getState().zones.find(zone => zone.id === id)?.place ?? null;
  };

  /**
   * @description
   * Take the pointer off the screen. The cursor goes back to what the keyboard is on, if it is on anything.
   */
  const leave = (): void => {
    pressed = null;
    pointer = null;
    cursor = findPlace(document.activeElement);
    point();
  };

  /**
   * @description
   * Take note of the press of the main button, or of a finger
   *
   * @param event - The press
   */
  const press = (event: PointerEvent): void => {
    move(event);

    if (event.button === 0 && event.isPrimary) {
      pressed = event.pointerId;
    }
  };

  /**
   * @description
   * Click where the button is let go of. A finger is gone then, and the cursor with it.
   *
   * @param event - The release
   */
  const release = (event: PointerEvent): void => {
    const isClick = event.button === 0 && event.pointerId === pressed;

    move(event);

    if (isClick) {
      pressed = null;
      click();
    }

    if (event.pointerType === "touch") {
      leave();
    }
  };

  /**
   * @description
   * Put the cursor on what the focus went to
   *
   * @param event - The focus going there
   */
  const focus = (event: FocusEvent): void => {
    cursor = findPlace(event.target) ?? cursor;
    point();
  };

  /**
   * @description
   * Give the cursor back to the pointer as the focus goes on
   */
  const blur = (): void => {
    cursor = pointer;
    point();
  };

  /**
   * @description
   * Click what was pressed with a key, or by what reads the page out
   *
   * @param event - The press
   */
  const pressZone = (event: MouseEvent): void => {
    const place = findPlace(event.target);

    if (place !== null) {
      cursor = place;
      point();
      click();
    }
  };

  /**
   * @description
   * Keep the menu of the browser away, which the game does not have
   *
   * @param event - The menu about to open
   */
  const keepMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  const observer = new ResizeObserver(resize);
  const unsubscribes = [
    useDocumentStore.subscribe(follow),
    useViewStore.subscribe(follow),
    useGameStore.subscribe((state, previous) => {
      if (state.game !== previous.game) {
        prepareGame();
      }

      follow();
    }),
    usePictureStore.subscribe(schedule),
    useHudStore.subscribe(schedule),
    usePlayStore.subscribe((state, previous) => {
      if (state.isSelecting !== previous.isSelecting) {
        point();
      }

      if (state.pointed !== previous.pointed) {
        schedule();
      }
    }),
  ];

  // The pointer can lie over the screen from the start, or what it is over can move from under it.
  board.addEventListener("pointerenter", move);
  board.addEventListener("pointermove", move);
  board.addEventListener("pointerdown", press);
  board.addEventListener("pointerup", release);
  board.addEventListener("pointerleave", leave);
  board.addEventListener("pointercancel", leave);
  board.addEventListener("contextmenu", keepMenu);
  board.addEventListener("focusin", focus);
  board.addEventListener("focusout", blur);
  board.addEventListener("click", pressZone);

  usePlayStore.getState().forget();
  read();
  prepareGame();
  resize();

  // The first click does not wait for the code to be written for its names, which takes a while for a screen full of TextDraws.
  const rest = whenIdle(() => void readCalled(useDocumentStore.getState().history.present.state, useExportStore.getState().settings));

  // Not every browser measures in device pixels, which also tells of another display, and one that does not refuses to be asked.
  try {
    observer.observe(room, { box: "device-pixel-content-box" });
  }
  catch {
    observer.observe(room);
  }

  return () => {
    isDisposed = true;
    rest();
    observer.disconnect();
    unsubscribes.forEach(unsubscribe => unsubscribe());

    if (request !== null) {
      cancelAnimationFrame(request);
    }

    painter.dispose();
    usePlayStore.getState().point([]);
  };
}
