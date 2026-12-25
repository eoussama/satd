import type { ITextDraw } from "@satd/model";
import type { JSX } from "react";

import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PREVIEWS, resetPreviews } from "../core/preview/previews.helper.ts";
import { useGameStore } from "../state/game.state.ts";
import { getRecording } from "../test/context.ts";
import { usePreviewPicture } from "./preview-picture.hook.ts";



vi.mock("../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../test/service.ts")).getTestService }));

const renders = vi.fn();

/**
 * @description
 * A canvas that shows the picture of a preview, and says whether it has one
 *
 * @param props - The TextDraw whose picture it shows
 * @returns The rendered canvas
 */
function Shown(props: Pick<ITextDraw, "id">): JSX.Element {
  const [ref, shown] = usePreviewPicture(props.id);

  renders();

  return <canvas ref={ref} data-shown={shown} />;
}

/**
 * @description
 * Give a preview a picture, and tell whatever draws with textures
 *
 * @param id - The id of the TextDraw
 * @param size - How many pixels wide and tall the picture is
 */
function arrive(id: string, size: number): void {
  PREVIEWS.set(id, { width: size, height: size, pixels: new Uint8Array(size * size * 4) });
  act(() => useGameStore.getState().bump());
}

describe("usePreviewPicture", () => {
  afterEach(() => {
    resetPreviews();
    renders.mockClear();
  });

  it("should draw the picture once it arrives, and say that there is one", () => {
    const { container } = render(<Shown id="a" />);
    const canvas = container.querySelector("canvas")!;

    expect(canvas.dataset.shown).toBe("false");

    arrive("a", 4);

    expect(canvas.dataset.shown).toBe("true");
    expect(canvas.width).toBe(4);
    expect(getRecording(canvas).calls.map(call => call.method)).toContain("putImageData");
  });

  it("should draw each picture that follows with nothing rendered", () => {
    const { container } = render(<Shown id="a" />);

    arrive("a", 4);

    const count = renders.mock.calls.length;

    arrive("a", 8);
    arrive("b", 2);

    expect(container.querySelector("canvas")!.width).toBe(8);
    expect(renders).toHaveBeenCalledTimes(count);
  });

  it("should show the picture of another TextDraw when it is given one", () => {
    const { container, rerender } = render(<Shown id="a" />);

    arrive("a", 4);
    arrive("b", 2);
    rerender(<Shown id="b" />);

    expect(container.querySelector("canvas")!.width).toBe(2);
  });
});
