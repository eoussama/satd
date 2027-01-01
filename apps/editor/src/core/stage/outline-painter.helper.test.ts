import type { ITextDraw } from "@satd/model";

import type { IContextCall } from "../../test/context.ts";
import type { IContentFrame } from "../types/frame.type.ts";

import { EHudPart } from "@satd/hud";
import { ELayoutKind, EPrintKind, TOKEN_COLORS } from "@satd/layout";
import { createDocument, createTextDraw, EAlignment, EFont, EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useModelStore } from "../../state/model.state.ts";
import { createRecordingContext } from "../../test/context.ts";
import { nest } from "../../test/groups.ts";
import { layOut } from "../../test/layout.ts";
import { putPiece } from "../../test/pieces.ts";
import { createDraw } from "../../test/sheet.ts";
import { TEST_THEME } from "../../test/theme.ts";
import { toCssColor } from "../color/color.helper.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { createOutlinePainter } from "./outline-painter.helper.ts";



// A screen as large as the canvas, looked at from its corner at a zoom of 1: a canvas unit is a pixel of the screen,
// and a pixel of the screen a pixel of the canvas the frame is painted on.
const SCREEN = { width: 640, height: 448 };

/**
 * @description
 * Make a frame that shows a screen as large as the canvas from its corner, on a canvas of 1000 by 700
 *
 * @param textdraws - The TextDraws of its document
 * @param change - What differs from that frame
 * @returns The frame
 */
function frame(textdraws: ReadonlyArray<ITextDraw> = [], change: Partial<IContentFrame> = {}): IContentFrame {
  const base = {
    document: createDocument({ name: "Untitled", textdraws }),
    hidden: new Set<string>(),
    mode: EViewMode.OUTLINE,
    revision: 0,
    background: DEFAULT_BACKGROUND,
    picture: null,
    hud: [],
    camera: { x: 0, y: 0, zoom: 1 },
    screen: SCREEN,
    pixels: { width: 1000, height: 700 },
    ratio: 1,
    ...change,
  };

  return { layout: layOut(textdraws, { screen: base.screen, hidden: base.hidden }), ...base };
}

/**
 * @description
 * Paint the outlines of a frame on a context of its own, with a painter that has painted nothing before
 *
 * @param painted - The frame to paint
 * @param isOutlined - Tells whether a TextDraw is drawn, every one unless given
 * @returns Every call the painting made, in order
 */
function paint(painted: IContentFrame, isOutlined?: (id: string) => boolean): Array<IContextCall> {
  const { context, calls } = createRecordingContext();

  createOutlinePainter(TEST_THEME).paint(context, painted, isOutlined);

  return calls;
}

/**
 * @description
 * Pick the rectangles a painting drew in the color of the outlines, at one opacity, by the lines along their sides
 *
 * @param calls - The calls of the painting
 * @param alpha - The opacity: 1 for a box or a picture, 0.5 for the rectangle around a line of text
 * @returns The lines, each as x, y, width and height: the top, the bottom, the left and the right one of each rectangle, and one alone for a rectangle that is no wider or higher than that
 */
function rects(calls: ReadonlyArray<IContextCall>, alpha: number = 1): Array<ReadonlyArray<unknown>> {
  return calls.filter(({ state }) => state.globalAlpha === alpha).flatMap(({ args, method, state }) => {
    if (method === "strokeRect" && state.strokeStyle === "outline" && state.lineJoin === "miter") {
      const [x = 0, y = 0, width = 0, height = 0] = args.map(Number);
      const line = Number(state.lineWidth);
      const [left, top] = [x - line / 2, y - line / 2];

      return [[left, top, width + line, line], [left, top + height, width + line, line], [left, top, line, height + line], [left + width, top, line, height + line]];
    }

    return method === "fillRect" && state.fillStyle === "outline" ? [args] : [];
  });
}

/**
 * @description
 * Pick the texts a painting drew in one color
 *
 * @param calls - The calls of the painting
 * @param fillStyle - The color: "text" for what a line says, "name" for a name or for what a picture is of
 * @returns The calls that drew them
 */
function texts(calls: ReadonlyArray<IContextCall>, fillStyle: string): Array<IContextCall> {
  return calls.filter(call => call.method === "fillText" && call.state.fillStyle === fillStyle);
}

/**
 * @description
 * Read the numbers a call was made with
 *
 * @param call - The call, or nothing when no such call was made
 * @returns What it was called with, as numbers, which is nothing for no call
 */
function numbers(call: IContextCall | undefined): Array<number> {
  return (call?.args ?? []).map(Number);
}

const SPRITE = createTextDraw({ id: "a", name: "Logo", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 64, y: 64 } });
const BOX = createTextDraw({ id: "b", name: "Panel", text: "_", useBox: true, position: { x: 100, y: 100 }, textSize: { x: 300, y: 0 }, letterSize: { x: 0, y: 5 } });
const TEXT = createTextDraw({ id: "t", name: "Title", text: "Hello", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 }, shadow: 0 });

describe("the outline painter", () => {
  describe("what is made of plain rectangles and discs", () => {
    const button = (change: Partial<ITextDraw> = {}): IContentFrame => {
      const base = createTextDraw({ id: "fill", name: "Fill", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 100, y: 100 }, textSize: { x: 200, y: 50 }, color: 0x112233FF, group: "g" });
      const textdraws = [base, { ...base, id: "sides", name: "Sides", position: { x: 80, y: 110 }, textSize: { x: 240, y: 30 } }, { ...TEXT, id: "label", name: "Label", group: "g" }].map(textdraw => ({ ...textdraw, ...change }));

      return { ...frame(textdraws), document: createDocument({ name: "Untitled", textdraws, groups: [{ id: "g", name: "Buy", group: null }] }) };
    };

    it("should be one line around what is in one group, with no diagonals, and nothing written in it or over it", () => {
      const calls = paint(button());

      // Twelve corners: a cross, whose edges within it are not drawn.
      expect(calls.filter(call => call.method === "moveTo" && call.state.strokeStyle === "outline" && call.state.globalAlpha === 1)).toHaveLength(12);
      expect(calls.filter(call => call.method === "moveTo" && call.state.globalAlpha === 0.5)).toEqual([]);
      expect(rects(calls)).toEqual([]);
      expect(texts(calls, "name").map(call => call.args[0])).toEqual(["Label"]);
      expect(texts(calls, "text").map(call => call.args[0])).toEqual(["Hello"]);
    });

    it("should have no names over it where all of it is ready-made, that of its text neither", () => {
      const document = putPiece(nest(), EPieceKind.BUTTON);
      const calls = paint({ ...frame(document.textdraws), document });

      expect(texts(calls, "name")).toEqual([]);
      expect(texts(calls, "text").map(call => call.args[0])).toEqual(["Button"]);
    });

    it("should be told by all of it where only some is on the canvas, as a ring is that is looked at closely", () => {
      const document = putPiece(nest(), EPieceKind.RADIAL);
      const circles = (camera: IContentFrame["camera"], mode: IContentFrame["mode"] = EViewMode.OUTLINE): number => paint({ ...frame(document.textdraws, { camera, mode }), document }).filter(call => call.method === "ellipse" && call.state.lineWidth === 1).length;

      // The disc of the middle, and its twenty-four dots as one. The shade under the lines is not counted.
      expect(circles({ x: 0, y: 0, zoom: 1 })).toBe(2);
      expect(circles({ x: 126, y: 132, zoom: 8 })).toBe(2);
      // Over what the game view painted each dot is at whole pixels of the game's screen, of which one is eleven of the display here.
      expect(circles({ x: 95, y: 95, zoom: 11 }, EViewMode.GAME)).toBe(2);
      expect(circles({ x: 126, y: 132, zoom: 11 }, EViewMode.GAME)).toBe(2);
    });

    it("should be drawn each by itself where they are in no group", () => {
      const calls = paint(button({ group: null }));

      expect(rects(calls)).toHaveLength(8);
      expect(texts(calls, "name").map(call => call.args[0])).toContain("LD_SPAC:white");
    });

    it("should have the shade under it that every line has over a light background", () => {
      const shaded = paint({ ...button(), background: { ...DEFAULT_BACKGROUND, kind: EBackground.CHECKERBOARD } }).filter(call => call.method === "moveTo" && call.state.lineWidth === 3);

      expect(shaded).toHaveLength(12);
    });
  });

  describe("words where there are words already", () => {
    const names = (...textdraws: ReadonlyArray<ITextDraw>): Array<unknown> => texts(paint(frame(textdraws)), "name").map(call => call.args[0]).filter(word => word !== SPRITE.text);

    it("should leave out a name that would lie on another, and keep the first", () => {
      expect(names(BOX, { ...BOX, id: "c", name: "Header" }, { ...BOX, id: "d", name: "Apart", position: { x: 100, y: 300 } })).toEqual(["Panel", "Apart"]);
    });

    it("should leave out a name that would lie on what a text says, whichever of the two comes first", () => {
      const under = { ...BOX, id: "c", name: "Under", position: { x: 100, y: 125 } };

      expect(names(TEXT, under)).toEqual(["Title"]);
      expect(names(under, TEXT)).toEqual(["Title"]);
    });

    it("should leave out a name that would lie on the label of the screen, which stands over its corner", () => {
      const at = (x: number): ITextDraw => ({ ...SPRITE, name: `At ${x}`, position: { x, y: 0 } });
      const camera = { x: -20, y: -30, zoom: 1 };
      const said = texts(paint(frame([at(0), { ...at(300), id: "c" }], { camera })), "name").map(call => call.args[0]);

      expect(said).not.toContain("At 0");
      expect(said).toContain("At 300");
    });

    it("should not take the words of a text for in the way of its own name", () => {
      expect(names(TEXT)).toEqual(["Title"]);
    });
  });

  describe("beyond the edge of the game's screen", () => {
    const LOOK = { ...TEST_THEME, outerOutline: "outer-outline", outerText: "outer-text" };
    const ACROSS = { ...TEXT, name: "Over", position: { x: 600, y: 100 } };

    /**
     * @description
     * Paint some TextDraws in a look that is not as dark as the game's screen
     *
     * @param textdraws - The TextDraws
     * @param change - What differs from the frame of the tests
     * @returns Every call the painting made, in order
     */
    const paintLight = (textdraws: ReadonlyArray<ITextDraw>, change?: Partial<IContentFrame>): Array<IContextCall> => {
      const { context, calls } = createRecordingContext();

      createOutlinePainter(LOOK).paint(context, frame(textdraws, change));

      return calls;
    };

    it("should draw with the colors of the look there, and with those of the screen on it", () => {
      const calls = paintLight([ACROSS]);
      const written = calls.filter(call => call.method === "fillText").map(call => [call.args[0], call.state.fillStyle]);
      const clips = calls.filter(call => call.method === "clip");

      // The game leaves out the last two letters, which would start right of its screen.
      expect(written).toEqual([["Hel", "text"], ["Over", "name"], ["Hel", "outer-text"], ["Over", "outer-outline"]]);
      expect(clips.map(call => call.args)).toEqual([["evenodd"], ["evenodd"]]);

      // The first is the screen, 640 by 448 from the corner of the canvas, and the second all of the canvas but that.
      const [on, beyond] = clips.map(call => calls.slice(0, calls.indexOf(call)).filter(({ method }) => method === "rect").map(({ args }) => args));

      expect(on).toEqual([[0, 0, 640, 448]]);
      expect(beyond?.slice(-2)).toEqual([[0, 0, 1000, 700], [0, 0, 640, 448]]);
      expect(calls.filter(call => call.method === "save")).toHaveLength(2);
      expect(calls.filter(call => call.method === "restore")).toHaveLength(2);
    });

    it("should shade what lies on a screen that may be light, and nothing beyond it", () => {
      const calls = paintLight([ACROSS], { background: { kind: EBackground.COLOR, color: 0xFFFFFFFF } });

      expect(calls.filter(call => call.method === "strokeText").map(call => call.args[0])).toEqual(["Hel", "Over"]);
      expect(calls.filter(call => call.method === "fillText").map(call => call.state.fillStyle)).toEqual(["text", "text", "outer-text", "outer-outline"]);
    });

    it("should give what a token colors an edge there where it is as light as what surrounds the screen is, and where it is as dark", () => {
      const text = { ...ACROSS, text: "~y~Gold~l~In", position: { x: 560, y: 100 } };
      const edges = (surround: string): Array<ReadonlyArray<unknown>> => {
        const { context, calls } = createRecordingContext();

        createOutlinePainter({ ...LOOK, surround }).paint(context, frame([text]));

        return calls.slice(calls.findLastIndex(call => call.method === "clip")).filter(call => call.method === "strokeText").map(call => [call.args[0], call.state.strokeStyle]);
      };

      expect(edges("#dfe3ee")).toEqual([["Gold", "shade"]]);
      expect(edges("#0b0f18")).toEqual([["In", "outline"]]);
    });

    it("should draw on the other side only what lies there, and leave out the names it leaves out on the screen", () => {
      const hidden = { ...BOX, id: "h", name: "Hidden", position: { x: 600, y: 125 } };
      const calls = paintLight([ACROSS, hidden, SPRITE]);
      const [, second] = calls.filter(call => call.method === "clip");
      const written = calls.slice(calls.indexOf(second!)).filter(call => call.method === "fillText").map(call => call.args[0]);

      // The sprite is all on the screen, and the name of the box would lie on what the text says.
      expect(written).toEqual(["Hel", "Over"]);
    });

    it("should draw once where nothing lies beyond it, a name over the top edge included, and where both sides have the same colors", () => {
      expect(paintLight([TEXT]).some(call => call.method === "clip")).toBe(false);
      expect(paintLight([{ ...TEXT, position: { x: 100, y: 4 } }]).some(call => call.method === "clip")).toBe(true);
      expect(paint(frame([ACROSS])).some(call => call.method === "clip")).toBe(false);
    });
  });

  describe("over what may be as light as its lines", () => {
    const LIGHT = { background: { kind: EBackground.COLOR, color: 0xFFFFFFFF } } as const;

    it("should lay a dark shade under every line, three times as thick and drawn at once", () => {
      const calls = paint(frame([SPRITE, BOX, TEXT], LIGHT));
      const [shade] = calls.filter(call => call.method === "stroke");

      expect(shade?.state).toMatchObject({ strokeStyle: "shade", lineWidth: 3, globalAlpha: 0.4 });

      // The sprite, the box and the line of the text. Each is stroked along the middle of the lines that lie over it.
      expect(calls.filter(call => call.method === "rect")).toHaveLength(3);
      expect(numbers(calls.find(call => call.method === "rect"))).toEqual([100.5, 100.5, 63, 63]);
      expect(calls.indexOf(shade ?? calls[0]!)).toBeLessThan(calls.findIndex(call => call.method === "fillRect"));
    });

    it("should write every word in the color of text, over a dark edge of its own", () => {
      const calls = paint(frame([{ ...SPRITE, textSize: { x: 200, y: 64 } }, { ...TEXT, position: { x: 100, y: 300 } }], LIGHT));
      const words = calls.filter(call => call.method === "fillText");

      expect(words.map(call => call.args[0])).toEqual(["Hello", "hud:radardisc", "Logo", "Title"]);
      expect(words.every(call => call.state.fillStyle === "text")).toBe(true);

      for (const word of words) {
        const edge = calls[calls.indexOf(word) - 1];

        expect(edge).toMatchObject({ method: "strokeText", args: word.args, state: { strokeStyle: "shade", lineJoin: "round" } });
      }
    });

    it("should do so over a checkerboard, a color and a picture, and over whatever the game view painted, but not over black", () => {
      const isShaded = (change: Partial<IContentFrame>): boolean => paint(frame([SPRITE], change)).some(call => call.method === "strokeText");

      for (const kind of [EBackground.CHECKERBOARD, EBackground.COLOR, EBackground.PICTURE]) {
        expect(isShaded({ background: { kind, color: 0x000000FF } })).toBe(true);
      }

      expect(isShaded({ mode: EViewMode.GAME })).toBe(true);
      expect(isShaded({})).toBe(false);
    });

    it("should do so over black for what lies over the HUD alone, and not for what the chat lies over", () => {
      const far = createTextDraw({ ...SPRITE, id: "b", name: "Far", position: { x: 400, y: 300 } });
      const image = document.createElement("canvas");
      const listShaded = (isOver: boolean): Array<unknown> => paint(frame([SPRITE, far], { hud: [{ part: isOver ? EHudPart.CHAT : EHudPart.MAP, isOver, rect: { x: 90, y: 90, width: 40, height: 40 }, image }] })).filter(call => call.method === "strokeText").map(call => call.args[0]);

      expect(listShaded(false)).toContain("Logo");
      expect(listShaded(false)).not.toContain("Far");
      expect(listShaded(true)).toEqual([]);
    });
  });

  describe("a picture", () => {
    it("should be drawn as the rectangle the layout gives a sprite or a model preview: its four sides, inside its edges", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW]) {
        expect(rects(paint(frame([{ ...SPRITE, font }])))).toEqual([
          [100, 100, 64, 1],
          [100, 163, 64, 1],
          [100, 100, 1, 64],
          [163, 100, 1, 64],
        ]);
      }
    });

    it("should be stretched as the screen stretches a unit", () => {
      const [top, , left] = rects(paint(frame([SPRITE], { screen: { width: 1280, height: 896 }, camera: { x: 0, y: 0, zoom: 0.5 } })));
      const wide = rects(paint(frame([SPRITE], { screen: { width: 1280, height: 448 } })));

      expect(top).toEqual([100, 100, 64, 1]);
      expect(left).toEqual([100, 100, 1, 64]);
      expect(wide[0]).toEqual([200, 100, 128, 1]);
    });

    it("should be marked with its two diagonals, quieter than its rectangle", () => {
      const calls = paint(frame([SPRITE]));
      const stroke = calls.find(call => call.method === "stroke");

      expect(calls.filter(call => call.method === "moveTo").map(call => call.args)).toEqual([[100, 100], [164, 100]]);
      expect(calls.filter(call => call.method === "lineTo").map(call => call.args)).toEqual([[164, 164], [100, 164]]);
      expect(stroke?.state).toMatchObject({ globalAlpha: 0.5, strokeStyle: "outline", lineWidth: 1 });
    });

    it("should say what a sprite is of in its middle, where there is room", () => {
      const [caption] = texts(paint(frame([{ ...SPRITE, textSize: { x: 200, y: 64 } }])), "name");

      expect(caption?.args).toEqual(["hud:radardisc", 200, 132]);
      expect(caption?.state).toMatchObject({ font: "10px Inter", textAlign: "center", textBaseline: "middle" });
    });

    it("should say which model a preview shows by its name, and by its number alone where the name does not fit", () => {
      const show = (model: number, width: number): unknown => {
        const preview = createTextDraw({ id: "p", name: "Car", font: EFont.PREVIEW, position: { x: 100, y: 100 }, textSize: { x: width, y: 64 }, preview: { model } });

        return texts(paint(frame([preview])), "name")[0]?.args[0];
      };

      expect(show(411, 200)).toBe("Infernus (411)");
      expect(show(411, 75)).toBe("Model 411");
      expect(show(12345, 200)).toBe("Model 12345");
    });

    it("should be called by its name once the user's game is known to have one", () => {
      const preview = createTextDraw({ id: "p", name: "Crate", font: EFont.PREVIEW, position: { x: 100, y: 100 }, textSize: { x: 200, y: 64 }, preview: { model: 1500 } });
      const painter = createOutlinePainter(TEST_THEME);
      const painted = frame([preview]);
      const read = (): unknown => {
        const { context, calls } = createRecordingContext();

        painter.paint(context, painted);

        return texts(calls, "name")[0]?.args[0];
      };

      expect(read()).toBe("Model 1500");
      useModelStore.getState().take(new Map([[1500, "crate"]]));
      expect(read()).toBe("crate (1500)");
    });

    it("should leave out what it is of where that does not fit", () => {
      const captions = texts(paint(frame([{ ...SPRITE, textSize: { x: 40, y: 64 } }])), "name").map(call => call.args[0]);

      expect(captions).not.toContain("hud:radardisc");
    });

    it("should be drawn from its near corner when its size is told from the far one", () => {
      const [top] = rects(paint(frame([{ ...SPRITE, position: { x: 164, y: 164 }, textSize: { x: -64, y: -64 } }])));

      expect(top).toEqual([100, 100, 64, 1]);
    });
  });

  describe("a text", () => {
    it("should have its box drawn as the rectangle the game gives it, with the pixels the game adds on every side", () => {
      const [top, , left] = rects(paint(frame([BOX])));

      // The box runs from the x of the text to the x of its text size, and one line of a letter size of 5 is 45 pixels tall.
      expect(top).toEqual([96, 96, 208, 1]);
      expect(left).toEqual([96, 96, 1, 53]);
    });

    it("should be its box alone where its letters have no width, which would stick out of it as a line", () => {
      const calls = paint(frame([{ ...BOX, text: "box", letterSize: { x: 0, y: 5 } }]));

      expect(rects(calls)).toHaveLength(4);
      expect(rects(calls, 0.5)).toEqual([]);
      expect(texts(calls, "text")).toEqual([]);
    });

    it("should have a quiet rectangle around the glyphs of each line the game draws something of, and no other rectangle", () => {
      const calls = paint(frame([TEXT]));

      expect(rects(calls)).toEqual([]);
      expect(rects(calls, 0.5)).toHaveLength(4);
      expect(rects(calls, 0.5)[0]?.slice(0, 2)).toEqual([100, 100]);
    });

    it("should have a rectangle for each line the game breaks it into", () => {
      const broken = { ...TEXT, text: "One~n~Two~n~Three" };
      const tops = rects(paint(frame([broken])), 0.5).filter((_, index) => index % 4 === 0).map(rect => rect[1]);

      expect(tops).toHaveLength(3);
      expect(new Set(tops).size).toBe(3);
    });

    it("should break where the game breaks it at its text size, which no token says", () => {
      const wrapped = { ...TEXT, text: "One two three four", textSize: { x: 200, y: 0 } };

      expect(texts(paint(frame([wrapped])), "text").length).toBeGreaterThan(1);
    });

    it("should say what each line says inside the rectangle of the line, in the interface font, without the tokens", () => {
      const said = texts(paint(frame([{ ...TEXT, text: "~z~First ~h~line~n~Second" }])), "text");

      expect(said.map(call => call.args[0])).toEqual(["First line", "Second"]);
      expect(said[0]?.state).toMatchObject({ fillStyle: "text", font: "100px Inter", textBaseline: "middle" });
    });

    it("should write what a token colors in that color, where it stands in the line, and the rest in the quiet one", () => {
      const calls = paint(frame([{ ...TEXT, name: "", text: "Red ~r~and ~y~~h~yellow~w~~n~white" }]));
      const said = calls.filter(call => call.method === "fillText");

      // Every letter is 60 wide at the size they are measured at, and the spaces at the end of a color are not written.
      expect(said.map(call => [call.state.fillStyle, ...call.args])).toEqual([
        ["text", "Red", 0, 0],
        ["rgb(180 25 29 / 1)", "and", 240, 0],
        ["rgb(255 255 148 / 1)", "yellow", 480, 0],
        ["rgb(225 225 225 / 1)", "white", 0, 0],
      ]);
      expect(calls.filter(call => call.method === "strokeText")).toEqual([]);
    });

    it("should give every letter the color the game draws it in, on lines that wrap and go on in the color before them as well", () => {
      const draw = createDraw(20_270_101);
      const styles = new Set(Object.values(TOKEN_COLORS).map(toCssColor));
      const words = ["Red", " ", "gold ", "a", "~r~", "~y~", "~l~", "~h~", "~w~", "~n~", "~z~", "~G~"];

      for (let count = 0; count < 200; count++) {
        // With a color no token gives, what is its own is told from what is not.
        const textdraw = { ...TEXT, name: "", text: Array.from({ length: 12 }, () => draw.pick(words)).join(""), color: 0x123456FF, position: { x: 20, y: 20 }, textSize: { x: 400, y: 0 } };
        const shown = frame([textdraw]);
        const layout = shown.layout.layouts.get("t");
        const drawn = layout?.kind !== ELayoutKind.TEXT ? [] : layout.prints.filter(({ kind }) => kind === EPrintKind.LINE).flatMap(({ glyphs }) => glyphs.map(({ color }) => toCssColor(color)));
        const written = paint(shown).filter(call => call.method === "fillText").flatMap(({ args: [said], state }) => [...String(said).replaceAll(" ", "")].map(() => state.fillStyle));

        // What is only lighter than its own color is told from no other here: it stays the quiet one.
        expect(written.map((style, index) => style === "text" ? drawn[index] : style)).toEqual(drawn);
        expect(written.every((style, index) => style !== "text" || !styles.has(String(drawn[index])))).toBe(true);
      }
    });

    it("should write a colored line from its left end, whatever side the text is aligned to, with every letter where it would be otherwise", () => {
      const read = (text: string): ReadonlyArray<unknown> => {
        const aligned = { ...TEXT, name: "", text, alignment: EAlignment.RIGHT, position: { x: 400, y: 100 }, textSize: { x: 640, y: 400 } };
        const calls = paint(frame([aligned]));
        const [squeeze = 0, , , , x = 0] = numbers(calls.find(call => call.method === "setTransform")).map(Number);
        const [said] = calls.filter(call => call.method === "fillText");

        return [said?.state.textAlign, Math.round(x - (said?.state.textAlign === "right" ? squeeze * 60 * 7 : 0))];
      };

      expect(read("Buy now")[0]).toBe("right");
      expect(read("~r~Buy now")).toEqual(["left", read("Buy now")[1]]);
    });

    it("should give letters that are as dark as the screen a light edge, before any letter is written, and no others one", () => {
      const calls = paint(frame([{ ...TEXT, name: "", text: "~l~Black ~b~blue ~r~red ~w~white" }]));
      const written = calls.filter(call => call.method === "strokeText" || call.method === "fillText").map(call => [call.method, call.args[0], call.method === "strokeText" ? call.state.strokeStyle : null]);

      expect(written.slice(0, 2)).toEqual([["strokeText", "Black", "outline"], ["strokeText", "blue", "outline"]]);
      expect(written.slice(2).map(([method, said]) => [method, said])).toEqual([["fillText", "Black"], ["fillText", "blue"], ["fillText", "red"], ["fillText", "white"]]);
    });

    it("should give every letter the edge it stands out from the most where what lies behind can be anything", () => {
      const calls = paint(frame([{ ...TEXT, name: "", text: "Own ~l~black ~r~red ~y~yellow" }], { background: { kind: EBackground.COLOR, color: 0x808080FF } }));

      expect(calls.filter(call => call.method === "strokeText").map(call => [call.args[0], call.state.strokeStyle])).toEqual([["Own", "shade"], ["black", "text"], ["red", "text"], ["yellow", "shade"]]);
    });

    it("should set every line in the one size its letters were measured at, with the canvas scaled to the size it shows at", () => {
      const calls = paint(frame([TEXT]));
      const [transform] = calls.filter(call => call.method === "setTransform");
      const [, , , height] = numbers({ method: "", args: rects(calls, 0.5)[2] ?? [], state: {} });

      // The letters take 0.72 of the height of the rectangle of the line.
      expect(numbers(transform)[3]).toBeCloseTo(Number(height) * 0.72 / 100, 9);
      expect(texts(calls, "text")[0]?.args).toEqual(["Hello", 0, 0]);
    });

    it("should make a line as wide as the game does, squeezed or stretched, whatever it is in the interface font", () => {
      for (const letterSize of [{ x: 0.05, y: 4 }, { x: 0.48, y: 1.12 }, { x: 0.98, y: 2.76 }, { x: 1.1, y: 1 }]) {
        const calls = paint(frame([{ ...TEXT, text: "A line of letters", letterSize }]));
        const [transform] = calls.filter(call => call.method === "setTransform");
        const [, , width] = numbers({ method: "", args: rects(calls, 0.5)[0] ?? [], state: {} });

        // Every letter is 60 wide at the size they are measured at.
        expect(Number(numbers(transform)[0]) * 60 * "A line of letters".length).toBeCloseTo(Number(width), 6);
      }
    });

    it("should keep the letters of a line that goes past an edge of the screen as wide as they are on it, and leave out those the game does", () => {
      const read = (x: number): readonly [said: unknown, squeeze: number, at: number] => {
        const calls = paint(frame([{ ...TEXT, text: "A line of letters", position: { x, y: 100 } }]));
        const [transform] = calls.filter(call => call.method === "setTransform");

        return [texts(calls, "text")[0]?.args[0], Number(numbers(transform)[0]), Number(numbers(transform)[4])];
      };

      const [whole, squeeze, at] = read(100);
      const [right, squeezedRight, atRight] = read(600);
      const [left, squeezedLeft] = read(-20);

      expect(whole).toBe("A line of letters");
      expect(String(whole).startsWith(String(right))).toBe(true);
      expect(String(whole).endsWith(String(left))).toBe(true);
      expect([String(right).length, String(left).length].every(length => length > 0 && length < 17)).toBe(true);
      expect(squeezedRight).toBeCloseTo(squeeze, 2);
      expect(squeezedLeft).toBeCloseTo(squeeze, 2);
      expect(atRight - at).toBe(500);
    });

    it("should measure what a line says as a whole, as it is drawn, and only once for as long as it says that", () => {
      const { context, calls } = createRecordingContext();
      const painter = createOutlinePainter(TEST_THEME);

      painter.paint(context, frame([TEXT]));
      painter.paint(context, frame([{ ...TEXT, position: { x: 200, y: 100 } }, { ...TEXT, id: "u", text: "World" }]));

      expect(calls.filter(call => call.method === "measureText").map(call => call.args[0]).filter(text => String(text).length > 1)).toEqual(["Hello", "World"]);
    });

    it("should leave the place of a button free, with what stands on each side of it where the game puts it", () => {
      const calls = paint(frame([{ ...TEXT, text: "~z~Go ~u~ up", letterSize: { x: 1, y: 3 } }]));
      const [before, after] = calls.filter(call => call.method === "setTransform").slice(0, 2).map(call => numbers(call));
      const [left, , width, height] = numbers({ method: "", args: rects(calls, 0.5)[0] ?? [], state: {} });
      const [, , , tall] = numbers({ method: "", args: rects(calls, 0.5)[2] ?? [], state: {} });

      expect(texts(calls, "text").map(call => call.args[0])).toEqual(["Go ", " up"]);
      expect([before?.[4], height]).toEqual([left, 1]);

      // Three letters and a button that is a little wider than the line is high, and then three letters to the end of it.
      const ends = Number(before?.[4]) + Number(before?.[0]) * 180;

      expect(Number(after?.[4]) - ends).toBeGreaterThan(Number(tall) * 0.8);
      expect(Number(after?.[4]) + Number(after?.[0]) * 180).toBeCloseTo(Number(left) + Number(width), 6);
    });

    it("should take no letter between two tokens for a token", () => {
      expect(texts(paint(frame([{ ...TEXT, text: "~z~a~z~b" }])), "text").map(call => call.args[0])).toEqual(["ab"]);
    });

    it("should set a line on the side the text is aligned to", () => {
      const sides = [EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT].map((alignment) => {
        const aligned = { ...TEXT, alignment, position: { x: 320, y: 100 }, textSize: { x: 640, y: 400 } };

        return texts(paint(frame([aligned])), "text")[0]?.state.textAlign;
      });

      expect(sides).toEqual(["left", "center", "right"]);
    });

    it("should leave the canvas counting in its own pixels again once the lines are drawn, for the names that follow", () => {
      const calls = paint(frame([TEXT]));
      const last = calls.findLast(call => call.method === "setTransform");
      const nameAt = calls.findIndex(call => call.method === "fillText" && call.args[0] === "Title");

      expect(last?.args).toEqual([1, 0, 0, 1, 0, 0]);
      expect(calls.lastIndexOf(last!)).toBeLessThan(nameAt);
    });

    it("should leave what a line says out once its letters would be specks, and keep its rectangle and the name", () => {
      const calls = paint(frame([{ ...TEXT, letterSize: { x: 1, y: 0.2 } }]));

      expect(texts(calls, "text")).toEqual([]);
      expect(rects(calls, 0.5)).toHaveLength(4);
      expect(texts(calls, "name").map(call => call.args[0])).toEqual(["Title"]);
    });

    it("should be a dot where it is when the game draws nothing of it", () => {
      const empty = createTextDraw({ id: "e", name: "Empty", text: "", position: { x: 100, y: 100 } });

      expect(rects(paint(frame([empty])))).toEqual([[100, 100, 1, 1]]);
    });
  });

  describe("a name", () => {
    it("should stand over the corner of the rectangle the TextDraw takes, whole while that is as wide as the name", () => {
      const [name] = texts(paint(frame([SPRITE])), "name");

      expect(name?.args).toEqual(["Logo", 100, 96]);
      expect(name?.state).toMatchObject({ font: "500 10px Inter", textAlign: "left", textBaseline: "alphabetic" });
    });

    it("should be shortened to the letters that fit before an ellipsis where the rectangle is narrower than it", () => {
      const long = { ...SPRITE, name: "A name that is far too long", textSize: { x: 60, y: 64 } };
      const [name] = texts(paint(frame([long])), "name");

      expect(String(name?.args[0])).toMatch(/^A name.*…$/);
      expect(String(name?.args[0]).length).toBeLessThan(long.name.length);
    });

    it("should be shortened again when the room it has changes", () => {
      const long = { ...SPRITE, name: "A name that is far too long", textSize: { x: 60, y: 64 } };
      const painter = createOutlinePainter(TEST_THEME);
      const { context, calls } = createRecordingContext();
      const near = frame([long]);

      painter.paint(context, near);
      painter.paint(context, { ...near, camera: { x: 0, y: 0, zoom: 2 } });

      // At twice the zoom the rectangle has room for what the sprite is of too, which is said before its name.
      const [first, , second] = texts(calls, "name").map(call => String(call.args[0]));

      expect(second?.length).toBeGreaterThan(first?.length ?? 0);
    });

    it("should be left out once the rectangle is too narrow for it to say anything", () => {
      expect(texts(paint(frame([{ ...SPRITE, textSize: { x: 20, y: 64 } }])), "name")).toEqual([]);
    });
  });

  describe("what is drawn", () => {
    it("should be nothing of a TextDraw that is hidden in the editor, neither its rectangle nor its name", () => {
      expect(paint(frame([SPRITE], { hidden: new Set(["a"]) }))).toEqual([]);
    });

    it("should be only the TextDraws it is asked to outline", () => {
      const calls = paint(frame([SPRITE, { ...TEXT, position: { x: 300, y: 300 } }]), id => id === "t");

      expect(rects(calls)).toEqual([]);
      expect(texts(calls, "name").map(call => call.args[0])).toEqual(["Title"]);
    });

    it("should be nothing of a TextDraw that is nowhere on the canvas, which is only measured", () => {
      for (const camera of [{ x: 2000, y: 0, zoom: 1 }, { x: 0, y: -2000, zoom: 1 }, { x: -2000, y: 0, zoom: 1 }, { x: 0, y: 2000, zoom: 1 }]) {
        const drawn = paint(frame([SPRITE], { camera })).filter(call => ["fillRect", "fillText", "stroke"].includes(call.method));

        expect(drawn).toEqual([]);
      }
    });

    it("should be a TextDraw only a part of which is on the canvas", () => {
      expect(rects(paint(frame([SPRITE], { camera: { x: 150, y: 150, zoom: 1 } })))).toHaveLength(4);
    });

    it("should be a single line for a rectangle that has no width", () => {
      const [top, , left] = rects(paint(frame([{ ...SPRITE, textSize: { x: 0, y: 64 } }])));

      expect(top).toEqual([100, 100, 1, 1]);
      expect(left).toEqual([100, 100, 1, 64]);
    });

    it("should be in the order of the document, kind by kind: the rectangles, the quiet lines, what the lines say, what the pictures are of, the names", () => {
      const calls = paint(frame([{ ...SPRITE, textSize: { x: 200, y: 64 } }, { ...TEXT, position: { x: 300, y: 300 } }, { ...BOX, position: { x: 100, y: 300 }, textSize: { x: 250, y: 0 } }]));
      const at = (find: (call: IContextCall) => boolean): number => calls.findIndex(find);
      const lastRect = calls.findLastIndex(call => call.method === "fillRect" && call.state.globalAlpha === 1);
      const firstQuiet = at(call => call.method === "fillRect" && call.state.globalAlpha === 0.5);
      const stroke = at(call => call.method === "stroke");
      const said = at(call => call.method === "fillText" && call.state.fillStyle === "text");
      const caption = at(call => call.args[0] === "hud:radardisc");
      const name = at(call => call.args[0] === "Logo");

      expect(lastRect).toBeLessThan(firstQuiet);
      expect(firstQuiet).toBeLessThan(stroke);
      expect(stroke).toBeLessThan(said);
      expect(said).toBeLessThan(caption);
      expect(caption).toBeLessThan(name);
      expect(texts(calls, "name").map(call => call.args[0])).toEqual(["hud:radardisc", "Logo", "Title", "Panel"]);
    });
  });

  describe("a dense display", () => {
    it("should draw lines and words as many device pixels larger as the display has to a pixel", () => {
      const calls = paint(frame([SPRITE], { ratio: 2, pixels: { width: 2000, height: 1400 } }));

      expect(rects(calls)[0]).toEqual([200, 200, 128, 2]);
      expect(texts(calls, "name")[0]?.state.font).toBe("500 20px Inter");
    });

    it("should keep lines one device pixel thick where a pixel takes one and a half, as the borders of the interface are", () => {
      const calls = paint(frame([SPRITE], { ratio: 1.5, pixels: { width: 1500, height: 1050 } }));

      expect(rects(calls)[0]).toEqual([150, 150, 96, 1]);
    });
  });

  describe("what a player points at", () => {
    const BUTTON = { ...TEXT, id: "u", name: "", text: "Buy", useBox: true, textSize: { x: 300, y: 20 }, position: { x: 100, y: 300 } };

    /**
     * @description
     * Paint some TextDraws as what a player points at
     *
     * @param change - What differs from the frame of the tests
     * @returns Every call the painting made, in order
     */
    const paintPointed = (change?: Partial<IContentFrame>): Array<IContextCall> => {
      const { context, calls } = createRecordingContext();

      createOutlinePainter(TEST_THEME).paint(context, frame([{ ...SPRITE, name: "", textSize: { x: 200, y: 64 } }, BUTTON], change), () => true, "hover");

      return calls;
    };

    it.each([
      ["black", {}],
      ["what may be light", { background: { kind: EBackground.COLOR, color: 0xFFFFFFFF } }],
    ] as const)("should have the color the game gives it over %s, in its letters and in all of a picture", (_, change) => {
      const calls = paintPointed(change);

      expect(texts(calls, "hover").map(call => call.args[0])).toEqual(["Buy", SPRITE.text]);
      expect(calls.filter(call => call.method === "fillRect" && call.state.fillStyle === "hover").map(call => call.args)[0]).toEqual([100, 100, 200, 1]);
      expect(calls.filter(call => call.method === "stroke").at(-1)?.state.strokeStyle).toBe("hover");
    });

    it("should keep the color of its box, and of the quiet rectangle around its letters", () => {
      const colors = paintPointed().filter(call => call.method === "fillRect").map(call => call.state.fillStyle);

      // The four sides of the picture, those of the box, and those around the letters.
      expect(colors).toEqual([...Array.from({ length: 4 }).fill("hover"), ...Array.from({ length: 8 }).fill("outline")]);
    });

    /**
     * @description
     * Tell what a text says in the hover color and what in that of a token
     *
     * @param text - The text, with its tokens
     * @returns For each time something is written, its color, what is written, and how far along its line
     */
    const readColors = (text: string): Array<ReadonlyArray<unknown>> => {
      const { context, calls } = createRecordingContext();

      createOutlinePainter(TEST_THEME).paint(context, frame([{ ...TEXT, name: "", text }]), () => true, "hover");

      return calls.filter(call => call.method === "fillText").map(call => [call.state.fillStyle, call.args[0], call.args[1]]);
    };

    it("should leave the words a token colors as they are, from the token on", () => {
      expect(readColors("Buy ~r~now")).toEqual([["hover", "Buy", 0], ["rgb(180 25 29 / 1)", "now", 240]]);
    });

    it("should leave what follows a token on the next line as it is too", () => {
      expect(readColors("Buy~n~it")).toEqual([["hover", "Buy", 0], ["hover", "it", 0]]);
      expect(readColors("Buy~g~~n~it")).toEqual([["hover", "Buy", 0], ["rgb(54 104 44 / 1)", "it", 0]]);
    });

    it.each(["~h~Buy", "~L~Buy", "~z~Buy"])("should have the hover color in %s, whose token gives the letters no color of their own", (text) => {
      expect(readColors(text)).toEqual([["hover", "Buy", 0]]);
    });
  });

  describe("the painter", () => {
    it("should work out what it draws of a TextDraw once, and only place it in the frames that follow", () => {
      const painter = createOutlinePainter(TEST_THEME);
      const { context, calls } = createRecordingContext();
      const first = frame([TEXT, SPRITE]);

      painter.paint(context, first);

      const measured = calls.filter(call => call.method === "measureText").length;

      painter.paint(context, { ...first, camera: { x: 10, y: 10, zoom: 2 } });

      // The ellipsis a name ends in is asked for by every frame, and was measured by the first.
      expect(measured).toBeGreaterThan(0);
      expect(calls.filter(call => call.method === "measureText")).toHaveLength(measured);
    });

    it("should work a TextDraw out again once the layout puts it elsewhere", () => {
      const painter = createOutlinePainter(TEST_THEME);
      const { context, calls } = createRecordingContext();

      painter.paint(context, frame([SPRITE]));
      painter.paint(context, frame([SPRITE], { screen: { width: 1280, height: 448 } }));

      const tops = rects(calls).filter((_, index) => index % 4 === 0);

      expect(tops).toEqual([[100, 100, 64, 1], [200, 100, 128, 1]]);
    });

    it("should measure each letter of a name and each line once, however many TextDraws and frames it is in", () => {
      const painter = createOutlinePainter(TEST_THEME);
      const { context, calls } = createRecordingContext();
      const twins = frame([{ ...TEXT, text: "aaa", name: "bbb" }, { ...TEXT, id: "u", text: "aaa", name: "bbb" }]);

      painter.paint(context, twins);
      painter.paint(context, twins);

      const measured = calls.filter(call => call.method === "measureText").map(call => `${String(call.state.font)} ${String(call.args[0])}`);

      expect(measured).toEqual([...new Set(measured)]);
      expect(measured).toEqual(expect.arrayContaining(["100px Inter aaa", "500 100px Inter b", "500 100px Inter …"]));
    });

    it("should show none of an earlier frame in a later one", () => {
      const painter = createOutlinePainter(TEST_THEME);
      const { context, calls } = createRecordingContext();

      painter.paint(context, frame([SPRITE, { ...SPRITE, id: "c", name: "Other" }]));

      const before = calls.length;

      painter.paint(context, frame([SPRITE]));

      expect(texts(calls.slice(before), "name").map(call => call.args[0])).toEqual(["Logo"]);
    });
  });
});
