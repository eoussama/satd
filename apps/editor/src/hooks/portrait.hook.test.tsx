import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IThumbnail } from "../core/types/game.type.ts";

import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { watchPortrait } from "../core/model/portrait.helper.ts";
import { usePortrait } from "./portrait.hook.ts";



const stop = vi.fn();

let show: (portrait: TNullable<IThumbnail>) => void = () => {};

vi.mock("../core/model/portrait.helper.ts", () => ({ watchPortrait: vi.fn() }));

/**
 * @description
 * A canvas that shows the picture of the Infernus, and says what is known of it
 *
 * @returns The rendered canvas
 */
function Shown(): JSX.Element {
  const [ref, state] = usePortrait(411);

  return <canvas ref={ref} data-state={state} />;
}

describe("usePortrait", () => {
  beforeEach(() => {
    stop.mockClear();
    vi.mocked(watchPortrait).mockImplementation((_model, told) => {
      show = told;

      return stop;
    });
  });

  it("should draw the picture of the model once it was made", () => {
    const { container } = render(<Shown />);
    const canvas = container.querySelector("canvas")!;

    expect(watchPortrait).toHaveBeenCalledWith(411, expect.any(Function));
    expect(canvas.dataset.state).toBe("waiting");

    act(() => show({ width: 3, height: 5, pixels: new Uint8ClampedArray(60) }));

    expect(canvas.dataset.state).toBe("drawn");
    expect([canvas.width, canvas.height]).toEqual([3, 5]);
  });

  it("should say that a model has no picture, and stop waiting once it is gone", () => {
    const { container, unmount } = render(<Shown />);

    act(() => show(null));
    expect(container.querySelector("canvas")!.dataset.state).toBe("none");
    expect(stop).not.toHaveBeenCalled();

    unmount();
    expect(stop).toHaveBeenCalledOnce();
  });
});
