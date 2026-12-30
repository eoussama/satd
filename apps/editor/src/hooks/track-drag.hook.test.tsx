import type { JSX } from "react";

import type { ITrackPoint } from "../core/types/track.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useTrackDrag } from "./track-drag.hook.ts";



const onStart = vi.fn<() => void>();
const onMove = vi.fn<(point: ITrackPoint) => void>();
const onEnd = vi.fn<(keep: boolean) => void>();

/**
 * @description
 * A track of 200 by 100 pixels, 50 from the left of the window and 20 from its top
 *
 * @returns The rendered track
 */
function Track(): JSX.Element {
  const drag = useTrackDrag<HTMLDivElement>({ onStart, onMove, onEnd });

  return (
    <div
      data-testid="track"
      ref={(element) => {
        if (element !== null) {
          element.getBoundingClientRect = () => new DOMRect(50, 20, 200, 100);
        }
      }}
      {...drag}
    />
  );
}

/**
 * @description
 * Render the track
 *
 * @returns The track
 */
function track(): HTMLElement {
  render(<Track />);

  return screen.getByTestId("track");
}

describe("useTrackDrag", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should begin a drag when the main button goes down, and tell the place that is pressed", () => {
    fireEvent.pointerDown(track(), { button: 0, pointerId: 1, clientX: 100, clientY: 70 });

    expect(onStart).toHaveBeenCalledOnce();
    expect(onMove).toHaveBeenCalledExactlyOnceWith({ x: 0.25, y: 0.5 });
    expect(onStart.mock.invocationCallOrder[0]).toBeLessThan(onMove.mock.invocationCallOrder[0] ?? 0);
  });

  it("should tell where the pointer is as the drag moves on", () => {
    const element = track();

    fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientX: 50, clientY: 20 });
    fireEvent.pointerMove(element, { pointerId: 1, clientX: 250, clientY: 120 });
    fireEvent.pointerMove(element, { pointerId: 1, clientX: 150, clientY: 45 });

    expect(onMove.mock.calls).toEqual([[{ x: 0, y: 0 }], [{ x: 1, y: 1 }], [{ x: 0.5, y: 0.25 }]]);
  });

  it("should tell a pointer off the track as the nearest place on it", () => {
    const element = track();

    fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientX: 100, clientY: 70 });
    fireEvent.pointerMove(element, { pointerId: 1, clientX: -500, clientY: 900 });

    expect(onMove).toHaveBeenLastCalledWith({ x: 0, y: 1 });
  });

  it("should end the drag when the button is released, and keep what it changed", () => {
    const element = track();

    fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientX: 100, clientY: 70 });
    fireEvent.pointerUp(element, { pointerId: 1 });
    fireEvent.pointerMove(element, { pointerId: 1, clientX: 150, clientY: 45 });

    expect(onEnd).toHaveBeenCalledExactlyOnceWith(true);
    expect(onMove).toHaveBeenCalledOnce();
  });

  it("should end the drag and give up what it changed when the pointer is taken away", () => {
    const element = track();

    fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientX: 100, clientY: 70 });
    fireEvent.pointerCancel(element, { pointerId: 1 });

    expect(onEnd).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("should follow nothing while no drag is under way", () => {
    const element = track();

    fireEvent.pointerMove(element, { pointerId: 1, clientX: 150, clientY: 45 });
    fireEvent.pointerUp(element, { pointerId: 1 });

    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("should not begin a drag with another button, nor a second one while one is under way", () => {
    const element = track();

    fireEvent.pointerDown(element, { button: 2, pointerId: 1, clientX: 100, clientY: 70 });

    expect(onStart).not.toHaveBeenCalled();

    fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientX: 100, clientY: 70 });
    fireEvent.pointerDown(element, { button: 0, pointerId: 2, clientX: 100, clientY: 70 });
    fireEvent.pointerUp(element, { pointerId: 2 });

    expect(onStart).toHaveBeenCalledOnce();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("should not begin a drag with Control held on a Mac, where that is a right click", () => {
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    fireEvent.pointerDown(track(), { button: 0, pointerId: 1, clientX: 100, clientY: 70, ctrlKey: true });

    expect(onStart).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});
