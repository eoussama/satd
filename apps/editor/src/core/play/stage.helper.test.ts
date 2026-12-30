import type { ITextDraw } from "@satd/model";

import type { ITestPointerInit } from "../../test/pointer.ts";

import { EHudPart } from "@satd/hud";
import { createTextDraw, EFont, EScope } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { usePlayStore } from "../../state/play.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getRecording } from "../../test/context.ts";
import { fitScreen, openStage } from "./stage.helper.ts";



/**
 * @description
 * Make something a player can select on a screen of 640 by 448, where a unit is a pixel
 *
 * @param id - Its id, which is its name too
 * @param x - Its left
 * @param y - Its top
 * @param init - What differs from a sprite of 100 by 50
 * @returns The TextDraw
 */
function button(id: string, x: number, y: number, init: Partial<ITextDraw> = {}): ITextDraw {
  return createTextDraw({ id, name: id, font: EFont.SPRITE, text: "hud:radardisc", selectable: true, position: { x, y }, textSize: { x: 100, y: 50 }, ...init });
}

/**
 * @description
 * Put TextDraws on the screen in place of the ones that are there
 *
 * @param textdraws - The TextDraws
 */
function put(...textdraws: ReadonlyArray<ITextDraw>): void {
  useDocumentStore.getState().change("Set", document => ({ ...document, textdraws }));
}

describe("how large the preview shows the screen", () => {
  it("should be as large as there is room for, whole and in its own shape", () => {
    expect(fitScreen({ width: 1000, height: 900 }, { width: 1920, height: 1080 }, 1)).toMatchObject({ pixels: { width: 1000, height: 563 } });
    expect(fitScreen({ width: 1000, height: 270 }, { width: 1920, height: 1080 }, 1)).toMatchObject({ pixels: { width: 480, height: 270 }, zoom: 0.25 });
    expect(fitScreen({ width: 2000, height: 1400 }, { width: 640, height: 480 }, 1)).toMatchObject({ pixels: { width: 1866, height: 1400 } });
  });

  it("should be counted in the pixels of the display, and never be nothing", () => {
    expect(fitScreen({ width: 500, height: 900 }, { width: 1920, height: 1080 }, 2)).toMatchObject({ pixels: { width: 1000, height: 563 }, ratio: 2 });
    expect(fitScreen({ width: 0.2, height: 900 }, { width: 1920, height: 1080 }, 1).pixels).toEqual({ width: 1, height: 1 });
  });
});

describe("the stage of the preview", () => {
  let room: HTMLElement;
  let board: HTMLElement;
  let host: HTMLElement;
  let close: () => void;

  /**
   * @description
   * Do something with a pointer over the screen, which is 640 by 448 pixels from (100, 50) of the window
   *
   * @param type - What it does, such as "pointermove"
   * @param x - Where it is, across the screen
   * @param y - Where it is, down the screen
   * @param init - What else the event says
   */
  const pointer = (type: string, x: number, y: number, init: ITestPointerInit = {}): void => {
    const event = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: type === "pointermove" ? -1 : 0, isPrimary: true, ...init });

    Object.defineProperty(event, "clientX", { value: x + 100 });
    Object.defineProperty(event, "clientY", { value: y + 50 });
    board.dispatchEvent(event);
  };

  const click = (x: number, y: number): void => ["pointermove", "pointerdown", "pointerup"].forEach(type => pointer(type, x, y));
  const pointed = (): ReadonlyArray<string> => usePlayStore.getState().pointed;
  const told = (): string | undefined => usePlayStore.getState().click?.call;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "setTimeout", "clearTimeout", "requestIdleCallback", "cancelIdleCallback"] });
    useViewStore.getState().setScreen({ width: 640, height: 448 });
    put(button("under", 100, 100), button("over", 150, 100), button("mine", 400, 300, { scope: EScope.PLAYER }), button("still", 400, 100, { selectable: false }));

    room = document.body.appendChild(document.createElement("div"));
    board = room.appendChild(document.createElement("div"));
    host = board.appendChild(document.createElement("div"));
    room.getBoundingClientRect = () => new DOMRect(100, 50, 640, 448);
    board.getBoundingClientRect = () => new DOMRect(100, 50, 640, 448);
    close = openStage(room, board, host);
  });

  afterEach(() => {
    close();
    room.remove();
    vi.useRealTimers();
  });

  it("should give the screen its size in the middle of the room there is, and paint it at once", () => {
    expect([board.style.width, board.style.height, board.style.left, board.style.top]).toEqual(["640px", "448px", "0px", "0px"]);
    expect(host.querySelectorAll("canvas").length).toBeGreaterThan(1);
    expect(getRecording(host.querySelector("canvas")!).calls.length).toBeGreaterThan(0);
  });

  it("should tell what can be selected, in the order of the screen", () => {
    expect(usePlayStore.getState().zones.map(({ id }) => id)).toEqual(["under", "over", "mine"]);
  });

  describe("under the pointer", () => {
    it("should point at everything whose rectangle holds it, and at nothing off all of them", () => {
      pointer("pointermove", 120, 110);

      expect(pointed()).toEqual(["under"]);

      pointer("pointermove", 180, 110);

      expect(pointed()).toEqual(["under", "over"]);

      pointer("pointermove", 420, 110);

      expect(pointed()).toEqual([]);
    });

    it("should tell the script of the one with the highest id once the button is let go of, and leave the others alone", () => {
      pointer("pointermove", 180, 110);
      pointer("pointerdown", 180, 110);

      expect(told()).toBeUndefined();

      pointer("pointerup", 180, 110);

      expect(told()).toBe("OnPlayerClickTextDraw(playerid, Text:over)");
      expect(pointed()).toEqual(["under", "over"]);
      expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("The script is told OnPlayerClickTextDraw(playerid, Text:over)");
    });

    it("should click where the button is let go of, wherever on the screen it went down", () => {
      pointer("pointerdown", 420, 110);
      pointer("pointermove", 420, 310);
      pointer("pointerup", 420, 310);

      expect(told()).toBe("OnPlayerClickPlayerTextDraw(playerid, PlayerText:mine[playerid])");
    });

    it("should tell the script nothing of a click beside everything, of another button, and of a press that began elsewhere", () => {
      click(420, 110);
      pointer("pointerdown", 420, 310, { button: 2 });
      pointer("pointerup", 420, 310, { button: 2 });
      pointer("pointerup", 420, 310);

      expect(told()).toBeUndefined();
    });

    it("should have the names the code is exported with", () => {
      useExportStore.getState().setPawn({ variables: "array", globalArray: "Shop" });
      click(180, 110);

      expect(told()).toBe("OnPlayerClickTextDraw(playerid, Text:Shop[1])");
    });

    it("should point at nothing once the pointer leaves the screen", () => {
      pointer("pointermove", 180, 110);
      pointer("pointerleave", 700, 110);

      expect(pointed()).toEqual([]);
    });

    it("should paint on the next frame, once for all the moves before it", () => {
      const { calls } = getRecording(host.querySelector<HTMLCanvasElement>("[data-layer=lines]")!);

      vi.advanceTimersToNextFrame();

      const before = calls.length;

      pointer("pointermove", 120, 110);
      pointer("pointermove", 180, 110);

      expect(calls).toHaveLength(before);

      vi.advanceTimersToNextFrame();

      expect(calls.slice(before).filter(({ method }) => method === "clip")).toHaveLength(1);

      const painted = calls.length;

      pointer("pointermove", 181, 111);
      vi.advanceTimersToNextFrame();

      expect(calls).toHaveLength(painted);
    });

    it("should keep the menu of the browser away", () => {
      const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });

      board.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe("under a finger", () => {
    const FINGER = { pointerType: "touch" };

    it("should point while it is down, click as it is lifted, and point at nothing after", () => {
      pointer("pointerdown", 180, 110, FINGER);

      expect(pointed()).toEqual(["under", "over"]);

      pointer("pointerup", 180, 110, FINGER);

      expect(told()).toBe("OnPlayerClickTextDraw(playerid, Text:over)");
      expect(pointed()).toEqual([]);
    });

    it("should click nothing when it is lifted off the screen, and when the system takes it away", () => {
      pointer("pointerdown", 180, 110, FINGER);
      pointer("pointermove", 180, -20, FINGER);

      expect(pointed()).toEqual([]);

      pointer("pointerup", 180, -20, FINGER);
      pointer("pointerdown", 180, 110, FINGER);
      pointer("pointercancel", 180, 110, FINGER);

      expect(told()).toBeUndefined();
      expect(pointed()).toEqual([]);
    });
  });

  describe("from the keyboard", () => {
    const focus = (id: string): HTMLButtonElement => {
      const stop = board.appendChild(document.createElement("button"));

      stop.dataset.zone = id;
      stop.focus();

      return stop;
    };

    it("should point at what has the focus, where a click names it", () => {
      focus("under");

      expect(pointed()).toEqual(["under"]);

      focus("over");

      expect(pointed().at(-1)).toBe("over");
    });

    it("should click what is pressed", () => {
      focus("under").click();

      expect(told()).toBe("OnPlayerClickTextDraw(playerid, Text:under)");
    });

    it("should go back to what the pointer is on as the focus goes on", () => {
      pointer("pointermove", 420, 310);

      const stop = focus("under");

      expect(pointed()).toEqual(["under"]);

      stop.blur();

      expect(pointed()).toEqual(["mine"]);
    });
  });

  it("should go on pointing at what has the focus as the pointer leaves the screen", () => {
    const stop = board.appendChild(document.createElement("button"));

    stop.dataset.zone = "under";
    stop.focus();
    pointer("pointermove", 420, 310);

    expect(pointed()).toEqual(["mine"]);

    pointer("pointerleave", 700, 310);

    expect(pointed()).toEqual(["under"]);
  });

  it("should point at nothing and click nothing while the player does not select, and at what is under the pointer once they do", () => {
    pointer("pointermove", 180, 110);
    usePlayStore.getState().setSelecting(false);

    expect(pointed()).toEqual([]);

    click(180, 110);

    expect(told()).toBeUndefined();

    usePlayStore.getState().setSelecting(true);

    expect(pointed()).toEqual(["under", "over"]);
  });

  it("should leave out what is hidden in the editor, and forget what was told of TextDraws that changed since", () => {
    click(180, 110);
    useDocumentStore.getState().setHidden(["over"], true);

    expect(pointed()).toEqual(["under"]);
    expect(usePlayStore.getState().zones.map(({ id }) => id)).toEqual(["under", "mine"]);
    expect(told()).toBeDefined();

    put(button("under", 0, 0));

    expect(told()).toBeUndefined();
    expect(pointed()).toEqual([]);
  });

  it("should paint what a player sees alone: no name of a TextDraw, and nothing that is hidden in the editor", () => {
    const { calls } = getRecording(host.querySelector<HTMLCanvasElement>("canvas[data-layer=lines]")!);
    const words = (from: number): Array<unknown> => calls.slice(from).filter(call => call.method === "fillText").map(call => call.args[0]);

    expect(words(0)).toEqual(["hud:radardisc", "hud:radardisc", "hud:radardisc", "hud:radardisc"]);

    const before = calls.length;

    useDocumentStore.getState().setHidden(["over", "still"], true);
    vi.advanceTimersToNextFrame();

    expect(words(before)).toEqual(["hud:radardisc", "hud:radardisc"]);
  });

  it("should have what shows of the game and of SA-MP over the canvas, and react under it as before", () => {
    const image = document.createElement("canvas");
    const drawn = (layer: string): number => getRecording(host.querySelector<HTMLCanvasElement>(`canvas[data-layer=${layer}]`)!).calls.filter(call => call.method === "drawImage").length;

    useHudStore.getState().show([
      { part: EHudPart.MAP, isOver: false, rect: { x: 90, y: 90, width: 300, height: 200 }, image },
      { part: EHudPart.CHAT, isOver: true, rect: { x: 90, y: 90, width: 300, height: 200 }, image },
    ]);
    vi.advanceTimersToNextFrame();

    expect([drawn("ground"), drawn("client")]).toEqual([1, 1]);

    click(180, 110);

    expect(told()).toBe("OnPlayerClickTextDraw(playerid, Text:over)");
  });

  it("should give another screen its own size", () => {
    useViewStore.getState().setScreen({ width: 1280, height: 720 });

    expect([board.style.width, board.style.height, board.style.top]).toEqual(["640px", "360px", "44px"]);
  });

  it("should leave nothing of it in the page and hear of nothing once it is over", () => {
    pointer("pointermove", 180, 110);
    close();

    expect(host.children).toHaveLength(0);
    expect(pointed()).toEqual([]);

    pointer("pointermove", 120, 110);
    useViewStore.getState().setHoverColor(0xFF0000FF);

    expect(vi.getTimerCount()).toBe(0);
  });
});
