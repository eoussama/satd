import type { ITextDraw } from "@satd/model";

import type { IContextCall } from "../../test/context.ts";
import type { IHudImage } from "../types/hud.type.ts";
import type { IGamePainter } from "../types/painter.type.ts";
import type { IPlayFrame, IPlayPainter } from "../types/play.type.ts";

import { EHudPart } from "@satd/hud";
import { createDocument, createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getRecording } from "../../test/context.ts";
import { layOut } from "../../test/layout.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { createPlayPainter } from "./painter.helper.ts";



const SCREEN = { width: 640, height: 448 };
const BUY = createTextDraw({ id: "buy", name: "", text: "Buy", position: { x: 100, y: 100 }, shadow: 0, useBox: true, textSize: { x: 200, y: 20 } });
const SELL = createTextDraw({ id: "sell", name: "", text: "Sell", position: { x: 100, y: 300 }, shadow: 0 });
const ICON = createTextDraw({ id: "icon", name: "", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 150, y: 90 }, textSize: { x: 200, y: 64 } });

const NO_HUD: ReadonlyArray<IHudImage> = [];
const HEALTH: IHudImage = { part: EHudPart.HEALTH, isOver: false, rect: { x: 500, y: 60, width: 60, height: 9 }, image: document.createElement("canvas") };
const CHAT: IHudImage = { part: EHudPart.CHAT, isOver: true, rect: { x: 45, y: 10, width: 200, height: 150 }, image: document.createElement("canvas") };

let host: HTMLElement;

/**
 * @description
 * Make a frame of the preview that shows a screen of 640 by 448 at a pixel for each of its own
 *
 * @param change - What differs from a frame in outline with nothing pointed at
 * @param textdraws - The TextDraws on it
 * @returns The frame
 */
function frame(change: Partial<IPlayFrame> = {}, textdraws: ReadonlyArray<ITextDraw> = [BUY, SELL, ICON]): IPlayFrame {
  const layout = change.layout ?? layOut(textdraws, { screen: SCREEN });

  return {
    document: createDocument({ name: "Shop", textdraws }),
    hidden: new Set(),
    layout,
    tint: () => layout,
    pointed: new Set(),
    hoverColor: 0xFF0000FF,
    mode: EViewMode.OUTLINE,
    revision: 0,
    background: DEFAULT_BACKGROUND,
    picture: null,
    hud: NO_HUD,
    camera: { x: 0, y: 0, zoom: 1 },
    screen: SCREEN,
    pixels: SCREEN,
    ratio: 1,
    ...change,
  };
}

/**
 * @description
 * Read what was drawn on one of the canvases
 *
 * @param layer - Which one
 * @returns Every call so far, in order
 */
function callsOf(layer: string): Array<IContextCall> {
  return getRecording(host.querySelector<HTMLCanvasElement>(`[data-layer=${layer}]`)!).calls;
}

/**
 * @description
 * Read what was written while something was painted
 *
 * @param work - Paints something
 * @returns Each text, with the color it was written in
 */
function written(work: () => void): Array<readonly [text: unknown, color: unknown]> {
  const before = callsOf("lines").length;

  work();

  return callsOf("lines").slice(before).filter(call => call.method === "fillText").map(call => [call.args[0], call.state.fillStyle] as const);
}

describe("the painter of the preview", () => {
  let painter: IPlayPainter;

  beforeEach(() => {
    host = document.body.appendChild(document.createElement("div"));
    document.documentElement.style.setProperty("--wire-text", "#e8ebf5");
    painter = createPlayPainter(host, () => null);
  });

  afterEach(() => {
    painter.dispose();
    host.remove();
    document.documentElement.removeAttribute("style");
  });

  it("should have a canvas for what lies behind, one for what is in outline and one for SA-MP, as large as the screen shows, that nothing is said of", () => {
    painter.paint(frame());

    const canvases = [...host.querySelectorAll("canvas")];

    expect(canvases.map(canvas => canvas.dataset.layer)).toEqual(["ground", "lines", "client"]);
    expect(canvases.map(({ width, height }) => [width, height])).toEqual([[640, 448], [640, 448], [0, 0]]);
    expect(canvases.every(canvas => canvas.getAttribute("aria-hidden") === "true")).toBe(true);
  });

  it("should draw every TextDraw in outline without the game's files, and say that it shows what was asked for", () => {
    expect(written(() => expect(painter.paint(frame())).toBe(true))).toEqual([["Buy", "#e8ebf5"], ["Sell", "#e8ebf5"], ["hud:radardisc", expect.anything()]]);
  });

  it("should draw what is pointed at in the hover color, alpha included", () => {
    expect(written(() => painter.paint(frame({ pointed: new Set(["buy"]), hoverColor: 0xFF000080 }))).filter(([, color]) => String(color).startsWith("rgb"))).toEqual([["Buy", expect.stringMatching(/^rgb\(255 0 0 \/ 0?\.5/)]]);
  });

  it("should draw only what lies around it again as something else is pointed at", () => {
    const { layout } = frame();

    painter.paint(frame({ layout }));

    const pointing = written(() => painter.paint(frame({ layout, pointed: new Set(["buy"]) })));

    // The sprite lies over the button, and the other text is far away.
    expect(pointing.map(([text]) => text)).toEqual(["hud:radardisc", "Buy"]);
    expect(callsOf("lines").filter(call => call.method === "clip")).toHaveLength(1);
    expect(written(() => painter.paint(frame({ layout }))).map(([text]) => text)).toEqual(["Buy", "hud:radardisc"]);
  });

  it("should draw nothing again while the same is pointed at", () => {
    const { layout } = frame();
    const pointed = frame({ layout, pointed: new Set(["buy"]) });

    painter.paint(pointed);

    expect(written(() => painter.paint({ ...pointed, pointed: new Set(["buy"]) }))).toEqual([]);
  });

  it("should draw all of it again with another hover color, another layout, or something else behind it", () => {
    const { layout } = frame();
    const base = frame({ layout, pointed: new Set(["buy"]) });

    painter.paint(base);

    for (const change of [{ hoverColor: 0x00FF00FF }, { layout: layOut([BUY, SELL, ICON], { screen: SCREEN }) }, { background: { kind: EBackground.WHITE, color: 0xFF } }]) {
      expect(written(() => painter.paint({ ...base, ...change })).map(([text]) => text).sort()).toEqual(["Buy", "Sell", "hud:radardisc"]);
      painter.paint(base);
    }
  });

  it("should paint what lies behind only when it is another", () => {
    const base = frame();

    painter.paint(base);

    const before = callsOf("ground").length;

    painter.paint({ ...base, pointed: new Set(["buy"]) });

    expect(callsOf("ground")).toHaveLength(before);

    painter.paint({ ...base, background: { kind: EBackground.COLOR, color: 0x102030FF } });

    expect(callsOf("ground").at(-1)).toMatchObject({ method: "fillRect", args: [0, 0, 640, 448] });
  });

  it("should paint the HUD over what lies behind and the chat over everything, each where it is on the screen, and only as they change", () => {
    const base = frame({ hud: [HEALTH, CHAT], pixels: { width: 1280, height: 896 }, camera: { x: 0, y: 0, zoom: 2 } });
    const drawn = (layer: string): Array<ReadonlyArray<unknown>> => callsOf(layer).filter(call => call.method === "drawImage").map(call => call.args);

    painter.paint(base);

    expect(callsOf("ground").at(-2)).toMatchObject({ method: "drawImage", args: [HEALTH.image, 1000, 120, 120, 18] });
    expect(drawn("client")).toEqual([[CHAT.image, 90, 20, 400, 300]]);

    painter.paint({ ...base, pointed: new Set(["buy"]) });

    expect([drawn("ground"), drawn("client")].map(calls => calls.length)).toEqual([1, 1]);

    painter.paint({ ...base, hud: [HEALTH] });

    expect([drawn("ground"), drawn("client")].map(calls => calls.length)).toEqual([2, 1]);
    expect(host.querySelector<HTMLCanvasElement>("[data-layer=client]")).toMatchObject({ width: 0, height: 0 });
  });

  describe("with the graphics card", () => {
    const canvas = document.createElement("canvas");
    const game = { paint: vi.fn<IGamePainter["paint"]>() };

    beforeEach(() => {
      painter.dispose();
      game.paint.mockReset().mockReturnValue(new Set());
      painter = createPlayPainter(host, () => ({ canvas, painter: game }));
    });

    it("should have it paint the layout with the hover color in it, over what lies behind and under what is in outline", () => {
      const tinted = layOut([{ ...BUY, color: 0xFF0000FF }], { screen: SCREEN });

      expect(written(() => expect(painter.paint(frame({ mode: EViewMode.GAME, tint: () => tinted, pointed: new Set(["buy"]) }))).toBe(true))).toEqual([]);
      expect(game.paint).toHaveBeenCalledWith(expect.objectContaining({ layout: tinted }));
      expect([...host.querySelectorAll("canvas")].map(({ dataset }) => dataset.layer)).toEqual(["ground", "game", "lines", "client"]);
      expect(canvas.style.visibility).toBe("visible");
    });

    it("should draw in outline what it has no pixels for, in the hover color when it is pointed at", () => {
      game.paint.mockReturnValue(new Set(["icon"]));

      expect(written(() => painter.paint(frame({ mode: EViewMode.GAME, pointed: new Set(["icon", "buy"]) }))).map(([text]) => text)).toEqual(["hud:radardisc"]);
    });

    it("should draw all of it in outline when it paints nothing, and say so", () => {
      game.paint.mockReturnValue(null);

      expect(written(() => expect(painter.paint(frame({ mode: EViewMode.GAME }))).toBe(false))).toHaveLength(3);
      expect(canvas.style.visibility).toBe("hidden");
    });

    it("should ask it for nothing without the game's files", () => {
      painter.paint(frame());

      expect(game.paint).not.toHaveBeenCalled();
    });

    it("should take its canvas out of the page with the others once it is over", () => {
      painter.paint(frame({ mode: EViewMode.GAME }));
      painter.dispose();

      expect(host.querySelectorAll("canvas")).toHaveLength(0);
    });
  });
});
