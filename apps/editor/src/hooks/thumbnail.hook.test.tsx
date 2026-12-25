import type { JSX } from "react";

import type { IGameService, IThumbnail } from "../core/types/game.type.ts";

import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useGameStore } from "../state/game.state.ts";
import { getRecording } from "../test/context.ts";
import { TEST_REPORT } from "../test/report.ts";
import { TEST_SERVICE } from "../test/service.ts";
import { useThumbnail } from "./thumbnail.hook.ts";



vi.mock("../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../test/service.ts")).getTestService }));

let answers: Array<(thumbnail: IThumbnail | null) => void>;
let asked: Array<string>;

/**
 * @description
 * A canvas that shows the small picture of a texture, or the word "missing" beside it when the game has none
 *
 * @param props - What the canvas is of
 * @param props.texture - The name of the texture, in the library hud
 * @returns The rendered canvas
 */
function Picture(props: { texture: string }): JSX.Element {
  const [ref, missing] = useThumbnail("hud", props.texture);

  return (
    <>
      <canvas ref={ref} />
      {missing && "missing"}
    </>
  );
}

/**
 * @description
 * Read how wide each picture was that was put on the canvas so far, which tells one from another
 *
 * @returns The widths, in order
 */
function drawn(): Array<number> {
  const canvas = document.querySelector("canvas");

  return canvas === null ? [] : getRecording(canvas).calls.filter(call => call.method === "putImageData").map(call => (call.args[0] as ImageData).width);
}

/**
 * @description
 * Make a small picture that is one pixel tall
 *
 * @param width - How many pixels wide it is
 * @returns The picture
 */
function picture(width: number): IThumbnail {
  return { width, height: 1, pixels: new Uint8ClampedArray(width * 4) };
}

describe("useThumbnail", () => {
  beforeEach(() => {
    answers = [];
    asked = [];
    TEST_SERVICE.current = {
      thumbnail: async (_library: string, texture: string) => new Promise((resolve) => {
        asked.push(texture);
        answers.push(resolve);
      }),
    } as unknown as IGameService;
    useGameStore.getState().take({ ...TEST_REPORT });
    vi.stubGlobal("IntersectionObserver", undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be drawn on the canvas once the game gives it", async () => {
    render(<Picture texture="radardisc" />);

    expect(drawn()).toEqual([]);

    await act(async () => answers[0]?.(picture(2)));

    expect(asked).toEqual(["radardisc"]);
    expect(drawn()).toEqual([2]);
  });

  it("should not be drawn when the canvas shows another texture by the time it arrives", async () => {
    const { rerender } = render(<Picture texture="radardisc" />);

    rerender(<Picture texture="fist" />);
    await act(async () => answers[1]?.(picture(3)));
    await act(async () => answers[0]?.(picture(2)));

    expect(asked).toEqual(["radardisc", "fist"]);
    expect(drawn()).toEqual([3]);
  });

  it("should be told to be missing when the game has none, until it is of a texture the game has", async () => {
    const { container, rerender } = render(<Picture texture="nothing" />);

    await act(async () => answers[0]?.(null));

    expect(container.textContent).toBe("missing");

    rerender(<Picture texture="fist" />);
    await act(async () => answers[1]?.(picture(3)));

    expect(container.textContent).toBe("");
    expect(drawn()).toEqual([3]);
  });
});
