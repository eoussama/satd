import type { TNullable } from "@eoussama/core";
import type { IPieceShape, ITextDraw, IVector2, TColor, TFont, TPieceKind, TPieceSetting, TPieceValues } from "@satd/model";

import type { IRecipe, TPieceLetters } from "../types/index.ts";

import { createTextDraw, EAlignment, EFont, EPieceDirection, EPieceKind, EPieceSetting, EPieceText, SMOOTH_DOTS, toFloat32 } from "@satd/model";
import { DISC_SPRITE, FLAT_SPRITE } from "../consts/index.ts";



/*
 * The recipes of what comes ready-made, version 1.
 *
 * NOTHING HERE IS EVER CHANGED ONCE IT WAS RELEASED. What somebody made with it is laid out by it again whenever it is resized or set to something else,
 * and has to come out as it was. Whatever is to be better goes into a file of its own, as version 2. So all of it stands in this one file.
 *
 * - All of it is of two sprites every player has: a plain white rectangle, whose size is exactly its text size, and a white disc.
 * - Places are in canvas units, and are held in 32 bits in the end. A pixel is one of the screen the thing is made for.
 * - Of two parts that meet, the second starts at the 32-bit sum of where the first starts and how large it is, which is how the game adds them.
 *   A place that was worked out by itself could be a hair off, and leave a line between the two or have them overlap.
 * - Of the places that do, one is taken that is written with few decimals, since all of it ends up in somebody's code.
 * - The edge of the disc is soft, and that of a rectangle hard. Where a disc rounds the corner of straight edges, it starts half a pixel before
 *   the first pixel they fill, and ends half a pixel before the first one they leave. So the two look like one edge.
 *   And the straight edge goes on a little into the corner, as far as an ideal one is off it by less than a fifth of a pixel.
 */

/**
 * @description
 * How finely places in the middle of something are told: these parts of a unit are exact in 32 bits, with four decimals at most
 */
const GRAIN = 16;

/**
 * @description
 * How finely what meets nothing is told, as a part of a unit
 */
const FINE = 10_000;

/**
 * @description
 * How finely the thickness of a line is told, as a part of a unit
 */
const LINE = 1000;

/**
 * @description
 * How thin a part can be and still be made, in canvas units, and how near a disc can be to another one that does the same
 */
const THIN = 1 / 8;

/**
 * @description
 * How many places next to the one it was worked out for an edge is tried at on each side, for one that takes no long numbers to write
 */
const TRIES = 12;

/**
 * @description
 * How far a straight edge goes on into a corner, for the root of its radius in pixels
 */
const REACH = 0.6;

/**
 * @description
 * Where the middle of the capitals of each font is under the place a text is created at, in canvas units for letters of height 1
 */
const CAPITALS: Readonly<Partial<Record<TFont, number>>> = {
  [EFont.GOTHIC]: 5.5,
  [EFont.SUBTITLES]: 5.1,
  [EFont.MENU]: 5.3,
  [EFont.PRICEDOWN]: 4.3,
};

/**
 * @description
 * How the letters look that something ready-made starts with
 */
const LETTERS: Readonly<Record<typeof EPieceKind.BUTTON | typeof EPieceKind.WINDOW, TPieceLetters>> = {
  [EPieceKind.BUTTON]: { font: EFont.SUBTITLES, letterSize: { x: 0.3, y: 1.2 } },
  [EPieceKind.WINDOW]: { font: EFont.SUBTITLES, letterSize: { x: 0.32, y: 1.3 } },
};

/**
 * @description
 * How high the letters in a ring are for its radius, and how wide they are for their height: those of a number, and those of words
 */
const RING_LETTERS = { height: 0.044, number: 0.24, words: 0.22 } as const;

/**
 * @description
 * How much of the way from one dot of a ring to the next a dot fills, so that there is always a gap
 */
const DOT_FILL = 0.68;

/**
 * @description
 * How far inside the disc of the middle the dots of a ring stand, in diameters of a dot from the edge to the middle of one
 */
const DOT_INSET = 0.95;

/**
 * @description
 * How a ring without gaps is made: from how many discs to how many, how far its edge can be off a circle, in canvas units,
 * and how large its discs are at least, for the radius of the ring, where the middle lies over them and where there is none
 */
const RING = { least: 24, most: 80, off: 0.3, covered: 1 / 4, bare: 1 / 8 } as const;

/**
 * @description
 * How much wider the discs of a ring are than what shows of it, for the middle to lie on its inner edge: at least this many times,
 * and by this much with this part of the radius
 */
const COVER = { times: 1.25, by: 0.4, radius: 0.03 } as const;

/**
 * @description
 * What something is laid out in
 */
interface IGround {

  /**
   * @description
   * Where the frame starts, held in 32 bits
   */
  readonly start: IVector2;

  /**
   * @description
   * Where the frame ends, as the game adds its size to where it starts
   */
  readonly end: IVector2;

  /**
   * @description
   * How large the frame is
   */
  readonly size: IVector2;

  /**
   * @description
   * How many pixels of the screen a canvas unit is
   */
  readonly unit: IVector2;
}

/**
 * @description
 * The two radii of a corner that looks round on the screen, in canvas units, or null for one that is not round
 */
type TCorner = TNullable<IVector2>;

/**
 * @description
 * What of its settings something is laid out by
 */
type TRead = Readonly<Record<"color", (key: TPieceSetting) => Pick<ITextDraw, "color" | "named">> & Record<"number", (key: TPieceSetting) => number> & Record<"text", (key: TPieceSetting) => string>>;

/**
 * @description
 * Bring a place in the middle of something to one that is exact in 32 bits
 *
 * @param value - The place, in canvas units
 * @returns The nearest one
 */
function snap(value: number): number {
  return Math.round(value * GRAIN) / GRAIN;
}

/**
 * @description
 * Bring a size to one that is exact in 32 bits and no larger
 *
 * @param value - The size, in canvas units
 * @returns The next one down
 */
function snapDown(value: number): number {
  return Math.floor(value * GRAIN) / GRAIN;
}

/**
 * @description
 * Write a number that meets no other with a few decimals
 *
 * @param value - The number, in canvas units
 * @returns The nearest that is written so
 */
function tidy(value: number): number {
  return Math.round(value * FINE) / FINE;
}

/**
 * @description
 * Add as the game does
 *
 * @param start - Where something starts, in canvas units
 * @param size - How large it is
 * @returns Where it ends
 */
function add(start: number, size: number): number {
  return toFloat32(toFloat32(start) + toFloat32(size));
}

/**
 * @description
 * Find how large something has to be to end at a place, as the game adds the two
 *
 * @param start - Where it starts, held in 32 bits
 * @param end - Where it is to end, held in 32 bits
 * @returns The size, which is one with a few decimals wherever one of those does
 */
function reach(start: number, end: number): number {
  const size = tidy(end - start);

  return add(start, size) === end ? size : toFloat32(end - start);
}

/**
 * @description
 * Tell which pixel of the screen an edge falls on, by the numbers the game works it out with: what starts there fills that one first,
 * and what ends there fills the ones before it
 *
 * @param place - Where the edge is, in canvas units
 * @param unit - How many pixels a canvas unit is on that axis
 * @returns The pixel, counted from the left or from the top
 */
function toPixel(place: number, unit: number): number {
  return Math.ceil(toFloat32(toFloat32(place) * toFloat32(unit)));
}

/**
 * @description
 * Tell where a soft edge has to be to look like a straight one: half a pixel before the pixel that one falls on
 *
 * @param place - Where the straight edge is, in canvas units
 * @param unit - How many pixels a canvas unit is on that axis
 * @returns Where the soft one goes
 */
function soften(place: number, unit: number): number {
  return (toPixel(place, unit) - 0.5) / unit;
}

/**
 * @description
 * Check if something can go from one place to another with a size that is written with a few decimals, as the game adds the two
 *
 * @param start - Where it starts, held in 32 bits
 * @param end - Where it is to end, held in 32 bits
 * @returns True if it can, false otherwise
 */
function isEven(start: number, end: number): boolean {
  return add(start, tidy(end - start)) === end;
}

/**
 * @description
 * List the places something can be at so that its numbers take few decimals to write
 *
 * @param meant - Where it is meant to be, in canvas units
 * @param grain - How finely it is told, as a part of a unit
 * @returns That place, held in 32 bits, and the ones around it, the nearest first
 */
function listNear(meant: number, grain: number): ReadonlyArray<number> {
  return Array.from({ length: 2 * TRIES + 1 }, (_, index) => toFloat32(tidy(meant + (index % 2 === 0 ? -index : index + 1) / 2 / grain)));
}

/**
 * @description
 * Find a place for an edge nobody sees a hair of difference of
 *
 * @param meant - Where it is meant to be, in canvas units
 * @param isFit - Tells of a place, held in 32 bits, whether what starts or ends there has a size that is written with a few decimals
 * @returns The nearest one that does, held in 32 bits, or the one it is meant to be at
 */
function toFreeEdge(meant: number, isFit: (place: number) => boolean): number {
  return listNear(meant, FINE).find(isFit) ?? toFloat32(tidy(meant));
}

/**
 * @description
 * Find the edge of a line that is some pixels from another edge, wherever that falls between the pixels
 *
 * @param from - The edge it is counted from, held in 32 bits
 * @param pixels - How many pixels it is further to the right or down, or to the left or up for less than none
 * @param unit - How many pixels a canvas unit is on that axis
 * @param other - The edge of the line across from it, where there is one: what lies between the two has a size as well
 * @returns The edge, held in 32 bits: as far as the pixels are, give or take a hair, and one with a few decimals wherever there is such a one
 */
function toLineEdge(from: number, pixels: number, unit: number, other?: number): number {
  const [meant, wanted] = [Math.round((from + pixels / unit) * LINE) / LINE, toPixel(from, unit) + pixels];
  const places = listNear(meant, LINE).filter(place => toPixel(place, unit) === wanted);
  const even = places.filter(place => pixels < 0 ? isEven(place, from) : isEven(from, place));

  return even.find(place => other === undefined || isEven(other, place)) ?? even[0] ?? places[0] ?? toFloat32(meant);
}

/**
 * @description
 * Hold a place in 32 bits
 *
 * @param place - The place, in canvas units
 * @returns The same as the game has it
 */
function hold(place: IVector2): IVector2 {
  return { x: toFloat32(place.x), y: toFloat32(place.y) };
}

/**
 * @description
 * Read what something is laid out in
 *
 * @param shape - What it is laid out from
 * @returns Its frame, and how large a canvas unit is on its screen
 */
function toGround(shape: Pick<IPieceShape, "place" | "screen" | "size">): IGround {
  const { place, screen, size } = shape;

  return {
    start: place,
    end: { x: add(place.x, size.x), y: add(place.y, size.y) },
    size,
    unit: { x: screen.width / 640, y: screen.height / 448 },
  };
}

/**
 * @description
 * Read the settings of something by what each of them is
 *
 * @param values - What it is set to
 * @param named - Which of the colors among them follow one of a palette
 * @returns What reads one
 */
function toRead(values: TPieceValues, named: IPieceShape["named"]): TRead {
  return {
    color: (key) => {
      const link = named?.[key];

      return { color: Number(values[key]), ...link === undefined ? null : { named: { color: link } } };
    },
    number: key => Number(values[key]),
    text: key => String(values[key]),
  };
}

/**
 * @description
 * Make a plain rectangle
 *
 * @param part - Which part it is
 * @param start - Where it starts, in canvas units
 * @param end - Where it ends, in canvas units
 * @param color - Its color
 * @returns The TextDraw
 */
function toFlat(part: string, start: IVector2, end: IVector2, color: Pick<ITextDraw, "color" | "named">): ITextDraw {
  const [from, to] = [hold(start), hold(end)];

  return createTextDraw({ id: part, name: part, font: EFont.SPRITE, text: FLAT_SPRITE, position: from, textSize: { x: reach(from.x, to.x), y: reach(from.y, to.y) }, ...color });
}

/**
 * @description
 * Make a disc. Its picture is three times its radius, with the disc in the middle.
 *
 * @param part - Which part it is
 * @param corner - Where the rectangle around the disc starts, in canvas units
 * @param size - How large that rectangle is
 * @param color - Its color
 * @returns The TextDraw
 */
function toDisc(part: string, corner: IVector2, size: IVector2, color: Pick<ITextDraw, "color" | "named">): ITextDraw {
  return createTextDraw({
    id: part,
    name: part,
    font: EFont.SPRITE,
    text: DISC_SPRITE,
    position: { x: tidy(corner.x - size.x / 4), y: tidy(corner.y - size.y / 4) },
    textSize: { x: tidy(size.x * 1.5), y: tidy(size.y * 1.5) },
    ...color,
  });
}

/**
 * @description
 * Make a text, with no shadow
 *
 * @param part - Which part it is
 * @param letters - How its letters look
 * @param rest - What it says, where it is and what else there is to it
 * @returns The TextDraw
 */
function toText(part: string, letters: TPieceLetters, rest: Pick<ITextDraw, "color" | "named" | "position" | "text"> & Partial<Pick<ITextDraw, "alignment" | "selectable" | "textSize">>): ITextDraw {
  return createTextDraw({ id: part, name: part, ...letters, ...rest, shadow: 0 });
}

/**
 * @description
 * Tell where a text has to be created for the middle of its capitals to be at a height
 *
 * @param middle - The height, in canvas units
 * @param letters - How its letters look
 * @returns The y of its position
 */
function toLine(middle: number, letters: TPieceLetters): number {
  return snap(middle - (CAPITALS[letters.font] ?? 0) * letters.letterSize.y);
}

/**
 * @description
 * Find the radii of the corners of something: as round as they are asked to be, and no rounder than fits
 *
 * @param corner - How high a corner is to be, in canvas units
 * @param ground - What it is laid out in
 * @returns The radii across and down
 */
function toCorner(corner: number, ground: IGround): TCorner {
  const { size, unit } = ground;
  const radius = Math.min(corner, size.y / 2, size.x / 2 * unit.x / unit.y);
  const [x, y] = [Math.min(snap(radius * unit.y / unit.x), snapDown(size.x / 2)), Math.min(snap(radius), snapDown(size.y / 2))];

  return x > 0 && y > 0 ? { x, y } : null;
}

/**
 * @description
 * Where the four discs of round corners go, and how far the straight edges between them reach
 */
interface IRounding {

  /**
   * @description
   * Where the first disc starts on each axis, and where the last one does, in canvas units
   */
  readonly first: IVector2;
  readonly last: IVector2;

  /**
   * @description
   * How large a disc is
   */
  readonly disc: IVector2;

  /**
   * @description
   * Where the straight edges start on each axis, and where they end
   */
  readonly from: IVector2;
  readonly to: IVector2;

  /**
   * @description
   * Whether there is anything between two corners on each axis
   */
  readonly isApart: Readonly<Record<"x" | "y", boolean>>;
}

/**
 * @description
 * Work out where round corners go. On an axis nothing lies on between them, one disc takes all of it.
 *
 * @param corner - The radii of the corners
 * @param ground - What it is laid out in
 * @returns Where the discs go, and the straight edges between them
 */
function toRounding(corner: IVector2, ground: IGround): IRounding {
  const { end, size, start, unit } = ground;
  const isApart = { x: size.x - 2 * corner.x >= THIN, y: size.y - 2 * corner.y >= THIN };
  const along = (axis: "x" | "y", other: "x" | "y"): Readonly<Record<"disc" | "first" | "from" | "last" | "to", number>> => {
    // The edges on an axis are straight for as long as there is something between the corners on the other one. Something thinner than a pixel can have none.
    const soft = [soften(start[axis], unit[axis]), soften(end[axis], unit[axis])] as const;
    const [near, far] = isApart[other] && soft[1] > soft[0] ? soft : [start[axis], end[axis]];
    const disc = isApart[axis] ? 2 * corner[axis] : far - near;
    const inward = Math.min(corner[axis], snap(REACH * Math.sqrt(corner[axis] * unit[axis]) / unit[axis]));

    const [from, meant] = [toFloat32(tidy(start[axis] + corner[axis] - inward)), end[axis] - corner[axis] + inward];

    return { first: near, last: far - disc, disc, from, to: toFreeEdge(meant, place => isEven(from, place)) };
  };
  const [x, y] = [along("x", "y"), along("y", "x")];

  return {
    first: { x: x.first, y: y.first },
    last: { x: x.last, y: y.last },
    disc: { x: x.disc, y: y.disc },
    from: { x: x.from, y: y.from },
    to: { x: x.to, y: y.to },
    isApart,
  };
}

/**
 * @description
 * Lay out a rectangle with round corners: a disc in each, and two rectangles across one another
 *
 * @param stem - What the names of its parts start with
 * @param ground - What it is laid out in
 * @param radius - How high a corner is to be, in canvas units
 * @param color - Its color
 * @returns Its TextDraws: one with no round corners, and three where the corners take all of a side
 */
function layRounded(stem: string, ground: IGround, radius: number, color: Pick<ITextDraw, "color" | "named">): Array<ITextDraw> {
  const { end, start } = ground;
  const corner = toCorner(radius, ground);

  if (corner === null) {
    return [toFlat(`${stem}_fill`, start, end, color)];
  }

  const { disc, first, from, isApart, last, to } = toRounding(corner, ground);

  return [
    toDisc(`${stem}_top_left`, first, disc, color),
    ...isApart.x ? [toDisc(`${stem}_top_right`, { x: last.x, y: first.y }, disc, color)] : [],
    ...isApart.y ? [toDisc(`${stem}_bottom_left`, { x: first.x, y: last.y }, disc, color)] : [],
    ...isApart.x && isApart.y ? [toDisc(`${stem}_bottom_right`, last, disc, color)] : [],
    ...isApart.x ? [toFlat(`${stem}_fill`, { x: from.x, y: start.y }, { x: to.x, y: end.y }, color)] : [],
    ...isApart.y ? [toFlat(`${stem}_sides`, { x: start.x, y: from.y }, { x: end.x, y: to.y }, color)] : [],
  ];
}

/**
 * @description
 * Lay out a rectangle with round corners and a text in its middle, which is what is clicked: the area for that is as wide as the button,
 * and goes from the top of the letters down to the edge of the button
 *
 * @param ground - What it is laid out in
 * @param read - Reads its settings
 * @param letters - How its letters look
 * @returns Its TextDraws
 */
function layButton(ground: IGround, read: TRead, letters: TPieceLetters): Array<ITextDraw> {
  const { end, size, start, unit } = ground;
  const y = toLine(start.y + size.y / 2, letters);

  return [
    ...layRounded("button", ground, read.number(EPieceSetting.CORNER), read.color(EPieceSetting.COLOR)),
    toText("button_label", letters, {
      ...read.color(EPieceSetting.TEXT_COLOR),
      text: read.text(EPieceSetting.TEXT),
      position: { x: tidy(start.x + size.x / 2), y },
      // The game scales how high a click on centered text lands as it does what is across the screen.
      textSize: { x: snap(Math.max(1, end.y - y) * unit.y / unit.x), y: size.x },
      alignment: EAlignment.CENTER,
      selectable: true,
    }),
  ];
}

/**
 * @description
 * Tell what lines at the four edges of something leave free, each of them as many pixels thick, wherever the thing is
 *
 * @param border - How thick they are to be, in canvas units
 * @param ground - What it is laid out in
 * @returns Where what is between them starts and ends: whole pixels in from the frame, at least one unless there is no line, and no more than fit
 */
function toInside(border: number, ground: IGround): Readonly<Record<"end" | "start", IVector2>> {
  const { end, size, start, unit } = ground;
  const most = Math.floor(Math.min(size.x * unit.x, size.y * unit.y) / 2);
  const pixels = border <= 0 ? 0 : Math.max(1, Math.min(most, Math.round(border * unit.y)));

  if (pixels === 0) {
    return { start, end };
  }

  const near = (axis: "x" | "y"): number => Math.min(end[axis], toLineEdge(start[axis], pixels, unit[axis]));
  const far = (axis: "x" | "y"): number => Math.max(near(axis), toLineEdge(end[axis], -pixels, unit[axis], near(axis)));

  return { start: { x: near("x"), y: near("y") }, end: { x: far("x"), y: far("y") } };
}

/**
 * @description
 * Lay out four lines around nothing
 *
 * @param ground - What it is laid out in
 * @param read - Reads its settings
 * @returns Its TextDraws
 */
function layFrame(ground: IGround, read: TRead): Array<ITextDraw> {
  const { end, start } = ground;
  const inside = toInside(read.number(EPieceSetting.THICKNESS), ground);
  const color = read.color(EPieceSetting.COLOR);

  return [
    toFlat("frame_top", start, { x: end.x, y: inside.start.y }, color),
    toFlat("frame_bottom", { x: start.x, y: inside.end.y }, end, color),
    toFlat("frame_left", { x: start.x, y: inside.start.y }, { x: inside.start.x, y: inside.end.y }, color),
    toFlat("frame_right", { x: inside.end.x, y: inside.start.y }, { x: end.x, y: inside.end.y }, color),
  ];
}

/**
 * @description
 * Find a color between two
 *
 * @param from - The first
 * @param to - The other
 * @param way - How much of the way to the other it is, from 0 to 1
 * @returns The color, each of its red, green, blue and alpha that far along
 */
function mix(from: TColor, to: TColor, way: number): TColor {
  return [24, 16, 8, 0].reduce((color, shift) => {
    const [first, last] = [(from >>> shift) & 0xFF, (to >>> shift) & 0xFF];

    return color * 0x100 + Math.round(first + (last - first) * way);
  }, 0);
}

/**
 * @description
 * Lay out a rectangle that goes from one color to another, in strips of one color each
 *
 * @param ground - What it is laid out in
 * @param read - Reads its settings
 * @returns Its TextDraws. One so small that some of its strips would have no size has fewer of them.
 */
function layGradient(ground: IGround, read: TRead): Array<ITextDraw> {
  const { end, size, start } = ground;
  const axis = read.text(EPieceSetting.DIRECTION) === EPieceDirection.ACROSS ? "x" : "y";
  const count = read.number(EPieceSetting.STEPS);
  const [from, to] = [read.color(EPieceSetting.FROM).color, read.color(EPieceSetting.TO).color];
  const strips: Array<ITextDraw> = [];
  let at = start[axis];

  for (let step = 1; step <= count; step++) {
    const next = step === count ? end[axis] : Math.max(at, Math.min(end[axis], snap(start[axis] + size[axis] * step / count)));
    const color = { color: mix(from, to, (step - 1) / (count - 1)) };

    if (next > at) {
      strips.push(toFlat(`gradient_${step}`, { ...start, [axis]: at }, { ...end, [axis]: next }, color));
      at = toFloat32(next);
    }
  }

  return strips;
}

/**
 * @description
 * Tell where the edge of what fills a bar is that moves as it fills. It is right on the ends of the way when the bar is empty and when it is full,
 * and meets nothing in between.
 *
 * @param from - The edge it moves away from, held in 32 bits
 * @param to - The edge it is at when the bar is full, held in 32 bits
 * @param part - How full the bar is, from 0 to 1
 * @returns The edge, held in 32 bits
 */
function toFillEdge(from: number, to: number, part: number): number {
  if (part <= 0 || part >= 1) {
    return part <= 0 ? from : to;
  }

  const [least, most] = [Math.min(from, to), Math.max(from, to)];

  return Math.min(most, Math.max(least, toFreeEdge(from + (to - from) * part, place => place >= least && place <= most && (from < to ? isEven(from, place) : isEven(place, from)))));
}

/**
 * @description
 * Lay out a bar that is as full as it is told to be, over a background that is seen around it as a border
 *
 * @param ground - What it is laid out in
 * @param read - Reads its settings
 * @returns Its two TextDraws. The one that fills it is there with no size when it is empty.
 */
function layBar(ground: IGround, read: TRead): Array<ITextDraw> {
  const { end, start } = ground;
  const inside = toInside(read.number(EPieceSetting.BORDER), ground);
  const part = read.number(EPieceSetting.FULL) / 100;
  const isUp = read.text(EPieceSetting.DIRECTION) === EPieceDirection.UP;
  const color = read.color(EPieceSetting.COLOR);
  const [from, to] = [inside.start, inside.end];

  return [
    toFlat("bar_back", start, end, read.color(EPieceSetting.BACKGROUND)),
    isUp
      ? toFlat("bar_fill", { x: from.x, y: toFillEdge(to.y, from.y, part) }, to, color)
      : toFlat("bar_fill", from, { x: toFillEdge(from.x, to.x, part), y: to.y }, color),
  ];
}

/**
 * @description
 * Tell how many discs a ring without gaps takes: as few as leave its edge nearly a circle, and as many on each quarter
 *
 * @param radius - The radius of the ring, in canvas units
 * @param disc - The radius of a disc
 * @returns How many
 */
function countRing(radius: number, disc: number): number {
  const way = radius - disc;

  for (let count = RING.least; count < RING.most; count += 4) {
    const half = Math.PI / count;

    // Between two discs the edge is where they cross.
    if (radius - (way * Math.cos(half) + Math.sqrt(disc ** 2 - (way * Math.sin(half)) ** 2)) < RING.off) {
      return count;
    }
  }

  return RING.most;
}

/**
 * @description
 * Lay out a ring that is as full as it is told to be, as steps that are discs. Step 1 is at the top, and they go around as a clock does.
 * All of them are always there, lit or not, so that filling the ring only gives some of them another color.
 * They are made from the last to the first: what is lit lies over what is not, and ends round.
 *
 * @param ground - What it is laid out in
 * @param read - Reads its settings
 * @param given - How the letters of its text look, as far as that is not as they start
 * @returns Its TextDraws
 */
function layRadial(ground: IGround, read: TRead, given: Partial<TPieceLetters>): Array<ITextDraw> {
  const { size, start } = ground;
  const middle = { x: start.x + size.x / 2, y: start.y + size.y / 2 };
  // Everything round is told by how high it is, and is as wide as that looks on the screen.
  const radius = size.y / 2;
  const across = size.x / size.y;
  const thickness = Math.min(radius, read.number(EPieceSetting.THICKNESS));
  const dots = read.text(EPieceSetting.DOTS);
  const isSmooth = dots === SMOOTH_DOTS;
  const [lit, unlit, dial] = [read.color(EPieceSetting.COLOR), read.color(EPieceSetting.BACKGROUND), read.color(EPieceSetting.MIDDLE)];
  const hasMiddle = (dial.color & 0xFF) !== 0;
  const full = read.number(EPieceSetting.FULL);

  /**
   * @description
   * Make a disc by its middle and its radius
   *
   * @param part - Which part it is
   * @param at - Its middle, from the middle of the ring, in units down
   * @param half - Its radius down
   * @param color - Its color
   * @returns The TextDraw
   */
  const toRound = (part: string, at: IVector2, half: number, color: Pick<ITextDraw, "color" | "named">): ITextDraw =>
    toDisc(part, { x: middle.x + (at.x - half) * across, y: middle.y + at.y - half }, { x: 2 * half * across, y: 2 * half }, color);

  /**
   * @description
   * Work out how large a step is, how far its middle is from that of the ring, and how many there are
   *
   * @returns The radius of a step, the way to it, and the number of steps
   */
  const toSteps = (): readonly [half: number, way: number, count: number] => {
    if (isSmooth) {
      const wide = hasMiddle
        ? Math.max(thickness * COVER.times, thickness + COVER.by + radius * COVER.radius, radius * RING.covered)
        : Math.max(thickness, radius * RING.bare);
      const half = Math.min(radius, wide) / 2;

      return [half, radius - half, countRing(radius, half)];
    }

    const count = Number(dots);
    const room = 2 * Math.PI * DOT_FILL / count;
    const inset = hasMiddle ? DOT_INSET : 0.5;
    const wide = Math.min(thickness, radius * room / (1 + room * inset));

    return [wide / 2, radius - wide * inset, count];
  };

  const [half, way, count] = toSteps();
  const shown = full <= 0 ? 0 : full >= 100 ? count : Math.max(1, Math.min(count - 1, Math.round(count * full / 100)));
  const steps = Array.from({ length: count }, (_, index) => {
    const step = count - index;
    const turn = 2 * Math.PI * (step - 1) / count;

    return toRound(`radial_step_${step}`, { x: Math.sin(turn) * way, y: -Math.cos(turn) * way }, half, step <= shown ? lit : unlit);
  });
  // The middle lies under dots, which stand in it, and over a ring without gaps, whose edge inside is a clean circle with that.
  const inside = isSmooth ? radius - thickness : radius;
  const plate = hasMiddle && inside >= THIN ? [toRound("radial_middle", { x: 0, y: 0 }, inside, dial)] : [];
  const says = read.text(EPieceSetting.TEXT_KIND);
  const isNumber = says === EPieceText.PERCENT;
  const height = Math.round(radius * RING_LETTERS.height * LINE) / LINE;
  const letters = {
    font: isNumber ? EFont.MENU : EFont.SUBTITLES,
    letterSize: { x: Math.round(height * (isNumber ? RING_LETTERS.number : RING_LETTERS.words) * LINE) / LINE, y: height },
    ...given,
  };
  const label = says === EPieceText.NONE
    ? []
    : [toText("radial_label", letters, {
        ...read.color(EPieceSetting.TEXT_COLOR),
        text: isNumber ? `${full}%` : read.text(EPieceSetting.TEXT),
        position: { x: tidy(middle.x), y: toLine(middle.y, letters) },
        alignment: EAlignment.CENTER,
      })];

  return [...isSmooth ? [] : plate, ...steps, ...isSmooth ? plate : [], ...label];
}

/**
 * @description
 * Lay out a rectangle with round corners under a bar with a title
 *
 * @param ground - What it is laid out in
 * @param read - Reads its settings
 * @param letters - How the letters of its title look
 * @returns Its TextDraws: three with no round corners
 */
function layWindow(ground: IGround, read: TRead, letters: TPieceLetters): Array<ITextDraw> {
  const { end, size, start, unit } = ground;
  const [bar, body] = [read.color(EPieceSetting.BAR_COLOR), read.color(EPieceSetting.COLOR)];
  const height = Math.min(read.number(EPieceSetting.BAR_HEIGHT), size.y);
  const line = toFreeEdge(start.y + height, place => isEven(start.y, place) && isEven(place, end.y));
  // A disc of the lower corners reaches twice its radius up, and is not to lie over the bar.
  const corner = toCorner(Math.min(read.number(EPieceSetting.CORNER), height, (size.y - height) / 2), ground);
  const pad = snap(8 * unit.y / unit.x);
  const title = toText("window_title", letters, {
    ...read.color(EPieceSetting.TEXT_COLOR),
    text: read.text(EPieceSetting.TEXT),
    position: { x: tidy(start.x + pad), y: toLine(start.y + height / 2, letters) },
    textSize: { x: tidy(start.x + Math.max(size.x - pad, 2 * pad)), y: 0 },
  });
  const hasBody = end.y - line >= THIN;

  if (corner === null) {
    return [toFlat("window_bar", start, { x: end.x, y: line }, bar), ...hasBody ? [toFlat("window_body", { x: start.x, y: line }, end, body)] : [], title];
  }

  const { disc, first, from, isApart, last, to } = toRounding(corner, ground);

  return [
    toDisc("window_bar_left", first, disc, bar),
    ...isApart.x ? [toDisc("window_bar_right", { x: last.x, y: first.y }, disc, bar), toFlat("window_bar", { x: from.x, y: start.y }, { x: to.x, y: line }, bar)] : [],
    ...height - corner.y >= THIN ? [toFlat("window_bar_sides", { x: start.x, y: from.y }, { x: end.x, y: line }, bar)] : [],
    toDisc("window_bottom_left", { x: first.x, y: last.y }, disc, body),
    ...isApart.x ? [toDisc("window_bottom_right", last, disc, body), toFlat("window_body", { x: from.x, y: line }, { x: to.x, y: end.y }, body)] : [],
    toFlat("window_body_sides", { x: start.x, y: line }, { x: end.x, y: toFreeEdge(to.y, place => isEven(line, place)) }, body),
    title,
  ];
}

/**
 * @description
 * Tell which frame something takes of the one it is given. A ring is as large as fits, in the middle, and as wide as it is high on the screen.
 *
 * @param shape - What it is, its frame and its screen
 * @returns The frame, which is the one that was given for everything else
 */
function fitFirst(shape: Pick<IPieceShape, "kind" | "place" | "screen" | "size">): Readonly<Record<"place" | "size", IVector2>> {
  const { kind, place, size } = shape;

  if (kind !== EPieceKind.RADIAL) {
    return { place, size };
  }

  const { unit } = toGround(shape);
  const [across, down] = [size.x * unit.x, size.y * unit.y];

  // One that is as wide as it is high keeps its numbers, down to the last bit.
  if (Math.abs(across - down) < 1 / LINE * unit.y) {
    return { place, size };
  }

  const pixels = Math.min(across, down);
  const next = { x: toFloat32(tidy(pixels / unit.x)), y: toFloat32(tidy(pixels / unit.y)) };

  return { place: { x: toFloat32(tidy(place.x + (size.x - next.x) / 2)), y: toFloat32(tidy(place.y + (size.y - next.y) / 2)) }, size: next };
}

/**
 * @description
 * Lay something out by the recipe of its kind, version 1
 *
 * @param shape - What it is laid out from
 * @param letters - How the letters of its text look, as far as that is not as they start
 * @returns Its TextDraws, in the order they are drawn
 */
function layFirst(shape: IPieceShape, letters: Partial<TPieceLetters> = {}): ReadonlyArray<ITextDraw> {
  const ground = toGround(shape);
  const read = toRead(shape.values, shape.named);
  const recipes: Readonly<Record<TPieceKind, () => ReadonlyArray<ITextDraw>>> = {
    [EPieceKind.PANEL]: () => layRounded("panel", ground, read.number(EPieceSetting.CORNER), read.color(EPieceSetting.COLOR)),
    [EPieceKind.BUTTON]: () => layButton(ground, read, { ...LETTERS[EPieceKind.BUTTON], ...letters }),
    [EPieceKind.FRAME]: () => layFrame(ground, read),
    [EPieceKind.GRADIENT]: () => layGradient(ground, read),
    [EPieceKind.BAR]: () => layBar(ground, read),
    [EPieceKind.RADIAL]: () => layRadial(ground, read, letters),
    [EPieceKind.WINDOW]: () => layWindow(ground, read, { ...LETTERS[EPieceKind.WINDOW], ...letters }),
  };

  return recipes[shape.kind]();
}

/**
 * @description
 * How everything ready-made is made, version 1
 */
export const FIRST_RECIPE: IRecipe = { lay: layFirst, fit: fitFirst };
