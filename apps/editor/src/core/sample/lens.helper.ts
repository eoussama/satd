import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { ISample } from "../types/sample.type.ts";
import type { ISampler } from "./read.helper.ts";

import { t } from "@satd/language";
import { findPaletteColor, formatHexColor } from "@satd/model";
import { screenToWorld, worldToScreen } from "@satd/viewport";
import { useAnnounceStore } from "../../state/announce.state.ts";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useSampleStore } from "../../state/sample.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ANNOUNCE_REST } from "../consts/announce.const.ts";
import { KEPT_MESSAGE, LENS_OFFSETS, SAMPLE_MARGIN, SAMPLE_MARK, SAMPLE_STEPS, SAMPLE_WORDS } from "../consts/lens.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { readStageTheme } from "../stage/theme.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { getRulerInsets, getViewCenter, isUnderRuler } from "../view/camera.helper.ts";
import { giveColor } from "./give.helper.ts";
import { createSampler } from "./read.helper.ts";



/**
 * @description
 * What the magnifier is made of on the page
 */
export interface ILensParts {

  /**
   * @description
   * All of it, which goes along with the pointer
   */
  readonly lens: HTMLElement;

  /**
   * @description
   * The canvas with the pixels around the one that is pointed at
   */
  readonly canvas: HTMLCanvasElement;

  /**
   * @description
   * The color, as a patch of it
   */
  readonly swatch: HTMLElement;

  /**
   * @description
   * What the color of a palette is called that it follows, before the color itself
   */
  readonly name: HTMLElement;

  /**
   * @description
   * The color, as it is written
   */
  readonly value: HTMLElement;

  /**
   * @description
   * What the color is of
   */
  readonly title: HTMLElement;

  /**
   * @description
   * What marks the pixel on the canvas while the arrow keys have the color picker, where no pointer shows it
   */
  readonly mark: HTMLElement;
}

/**
 * @description
 * How far each arrow key goes, across and down
 */
const ARROWS: Readonly<Record<string, IPoint>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/**
 * @description
 * What reads the screen while the tool is taken up, or null while it is not
 */
let sampler: TNullable<ISampler> = null;

/**
 * @description
 * Moves what the color picker points at by pixels of the game's screen, across and down, or does nothing while the tool is not taken up
 */
let step: (by: IPoint) => void = () => {};

/**
 * @description
 * Write a color the way it is told apart: one a TextDraw was given as Pawn writes it, with its alpha, and one that only shows with none
 *
 * @param sample - What is pointed at
 * @returns The color, or an empty text where there is none
 */
function writeColor(sample: ISample): string {
  const text = sample.taken === null ? "" : formatHexColor(sample.taken.color);

  return sample.taken?.isGiven === false ? `#${text.slice(2, 8)}` : text;
}

/**
 * @description
 * Tell what the color of a palette is called that what is pointed at follows
 *
 * @param sample - What is pointed at
 * @returns The name, or an empty text for a color that is free
 */
function nameColor(sample: ISample): string {
  const named = sample.taken?.named;

  return named === undefined ? "" : findPaletteColor(useDocumentStore.getState().history.present.state.palettes, named)?.name ?? "";
}

/**
 * @description
 * Find the pixel of the game's screen a place of the stage is on
 *
 * @param place - The place, in CSS pixels from the corner of the stage
 * @returns The pixel, by its column and its row, which can be off the screen
 */
function toPixel(place: IPoint): IPoint {
  const { x, y } = screenToWorld(useViewStore.getState().camera, place);

  return { x: Math.floor(x), y: Math.floor(y) };
}

/**
 * @description
 * Take the color at a place of the stage and put the tool down, as one that draws is once it drew. Where there is no color nothing is taken and the tool stays,
 * and where the browser keeps the color to itself that is said. It is to be called in the very press that asks for it: Safari lets a page write to the clipboard in no other.
 *
 * @param place - The place, in CSS pixels from the corner of the stage
 */
export function takeColorAt(place: IPoint): void {
  const sample = sampler?.read(toPixel(place)) ?? null;

  if (sample?.isKept === true) {
    notify(KEPT_MESSAGE, { tone: EToastTone.ERROR });
  }

  if (sample === null || sample.taken === null) {
    return;
  }

  giveColor(sample.taken);
  useToolStore.getState().take(null);
}

/**
 * @description
 * Do what a key does that is for the color picker while the canvas has the keys: an arrow key goes by a pixel of the game's screen, ten with Shift,
 * and Enter takes the color. Where nothing is pointed at yet either of them only shows where it is, which is in the middle of the view.
 *
 * @param event - The key going down
 */
export function pressSampleKey(event: KeyboardEvent): void {
  const arrow = ARROWS[event.key];
  const { position } = useCursorStore.getState();

  if (position === null) {
    step({ x: 0, y: 0 });
  }
  else if (arrow !== undefined) {
    const size = event.shiftKey ? SAMPLE_STEPS.large : SAMPLE_STEPS.small;

    step({ x: arrow.x * size, y: arrow.y * size });
  }
  else if (!event.repeat) {
    takeColorAt(position);
  }
}

/**
 * @description
 * Have the magnifier go along with what the color picker points at, for as long as the tool is taken up: the pointer, a finger, or the pixel the arrow keys have it on.
 *
 * - It is written and painted straight on the page, once for each picture of the display, and again only where another pixel is pointed at or something of the screen changed.
 *   No component renders.
 * - It stands right of the pointer and below it, or on the other side where the canvas ends, and over a finger.
 * - The canvas follows the arrow keys once they leave the view, and the pixel they have it on is marked, since no pointer is there.
 * - Once it rests, a screen reader is told the color and what it is of.
 *
 * @param parts - What the magnifier is made of
 * @returns Ends it
 */
export function followSample(parts: ILensParts): () => void {
  const { canvas, lens, mark, name, swatch, title, value } = parts;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  let request: TNullable<number> = null;
  let rest: TNullable<ReturnType<typeof setTimeout>> = null;
  let shown: TNullable<IPoint> = null;
  let isStale = true;
  let isByKeys = false;
  let isMoving = false;

  sampler = context === null ? null : createSampler(context, readStageTheme().surround);

  /**
   * @description
   * Say what is pointed at once nothing changed for a moment
   *
   * @param sample - What it is
   */
  const say = (sample: ISample): void => {
    if (rest !== null) {
      clearTimeout(rest);
    }

    rest = setTimeout(() => {
      useAnnounceStore.getState().say([nameColor(sample), writeColor(sample), SAMPLE_WORDS[sample.kind].said(sample.name)].filter(part => part !== "").join(", "));
    }, ANNOUNCE_REST);
  };

  /**
   * @description
   * Put the magnifier beside a place of the stage, all of it over the stage
   *
   * @param place - The place, in CSS pixels from the corner of the stage
   * @param isFinger - Whether a finger is there, which it stands over
   */
  const put = (place: IPoint, isFinger: boolean): void => {
    const { stage } = useViewStore.getState();
    const { offsetHeight: height, offsetWidth: width } = lens;
    const fit = (start: number, size: number, room: number): number => Math.max(0, Math.min(start, room - size));
    const beside = (at: number, size: number, room: number): number => at + LENS_OFFSETS.pointer + size > room ? at - LENS_OFFSETS.pointer - size : at + LENS_OFFSETS.pointer;
    const above = place.y - LENS_OFFSETS.finger - height;
    const x = isFinger ? place.x - width / 2 : beside(place.x, width, stage.width);
    const y = isFinger ? above < 0 ? place.y + LENS_OFFSETS.finger : above : beside(place.y, height, stage.height);

    lens.style.transform = `translate(${Math.round(stage.x + fit(x, width, stage.width))}px, ${Math.round(stage.y + fit(y, height, stage.height))}px)`;
  };

  /**
   * @description
   * Bring the magnifier up to what is pointed at now
   */
  const draw = (): void => {
    request = null;

    const { camera, options, stage } = useViewStore.getState();
    const { finger } = useSampleStore.getState();
    const place = finger ?? useCursorStore.getState().position;
    const isShown = place !== null && (finger !== null || !isUnderRuler(place, options));

    lens.style.visibility = isShown ? "visible" : "hidden";
    mark.style.visibility = isShown && isByKeys ? "visible" : "hidden";

    if (!isShown) {
      shown = null;

      return;
    }

    const pixel = toPixel(place);

    if (sampler !== null && (isStale || shown?.x !== pixel.x || shown.y !== pixel.y)) {
      const sample = sampler.read(pixel);

      swatch.style.backgroundColor = sample.taken === null ? "transparent" : `#${formatHexColor(sample.taken.color).slice(2)}`;
      name.textContent = nameColor(sample);
      swatch.parentElement?.toggleAttribute("data-named", name.textContent !== "");
      value.textContent = sample.taken === null ? sample.isKept ? t("sample.notReadable") : t("sample.noColor") : writeColor(sample);
      title.textContent = SAMPLE_WORDS[sample.kind].title(sample.name);
      say(sample);
      shown = pixel;
      isStale = false;
    }

    put(place, finger !== null);

    if (isByKeys) {
      const size = Math.max(camera.zoom, SAMPLE_MARK);
      const middle = worldToScreen(camera, { x: pixel.x + 0.5, y: pixel.y + 0.5 });

      Object.assign(mark.style, { width: `${size}px`, height: `${size}px`, transform: `translate(${stage.x + middle.x - size / 2}px, ${stage.y + middle.y - size / 2}px)` });
    }
  };

  /**
   * @description
   * Ask for the magnifier to be brought up to date with the next picture of the display
   */
  const schedule = (): void => {
    request ??= requestAnimationFrame(draw);
  };

  /**
   * @description
   * Have what is pointed at read again though it is the same pixel, since something of the screen changed
   */
  const refresh = onceChanged((): void => {
    isStale = true;
    schedule();
  });

  // It starts in the middle of the view, and never leaves the screen.
  step = (by: IPoint): void => {
    const { camera, options, panBy, screen, stage } = useViewStore.getState();
    const { position } = useCursorStore.getState();
    const from = toPixel(position ?? getViewCenter(stage, options));
    const hold = (value: number, size: number): number => Math.max(0, Math.min(size - 1, value));
    const pixel = { x: hold(from.x + by.x, screen.width), y: hold(from.y + by.y, screen.height) };
    const place = worldToScreen(camera, { x: pixel.x + 0.5, y: pixel.y + 0.5 });
    const insets = getRulerInsets(options);
    const into = (at: number, start: number, end: number): number => at < start + SAMPLE_MARGIN ? start + SAMPLE_MARGIN - at : at > end - SAMPLE_MARGIN ? end - SAMPLE_MARGIN - at : 0;
    const pan = { x: into(place.x, insets.x, stage.width), y: into(place.y, insets.y, stage.height) };

    isByKeys = true;
    isMoving = true;
    panBy(pan);
    useCursorStore.getState().move({ x: place.x + pan.x, y: place.y + pan.y });
    isMoving = false;
    schedule();
  };

  const unsubscribes = [
    useCursorStore.subscribe(() => {
      isByKeys = isMoving;
      schedule();
    }),
    useSampleStore.subscribe(schedule),
    useViewStore.subscribe((state, before) => state.background === before.background && state.screen === before.screen && state.options === before.options ? schedule() : refresh()),
    useDocumentStore.subscribe(refresh),
    useGameStore.subscribe(refresh),
    useHudStore.subscribe(refresh),
    usePictureStore.subscribe(refresh),
  ];

  draw();

  return () => {
    unsubscribes.forEach(unsubscribe => unsubscribe());
    sampler = null;
    step = () => {};

    if (request !== null) {
      cancelAnimationFrame(request);
    }

    if (rest !== null) {
      clearTimeout(rest);
    }

    // No pointer is where the arrow keys went.
    if (isByKeys) {
      useCursorStore.getState().move(null);
    }
  };
}
