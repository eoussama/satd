import type { JSX } from "react";

import { render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it } from "vitest";

import { useViewStore } from "../state/view.state.ts";
import { useCanvas } from "./canvas.hook.ts";



/**
 * @description
 * An element that uses the hook, as the stage does
 *
 * @returns The rendered element
 */
function Probe(): JSX.Element {
  const ref = useCanvas<HTMLDivElement>();

  return <div ref={ref} data-testid="stage" />;
}

describe("useCanvas", () => {
  it("should put the canvases of the stage in the element: the game view over the content, what SA-MP shows over that, and the overlay over all", () => {
    render(<Probe />);

    const layers = [...screen.getByTestId("stage").querySelectorAll("canvas")].map(canvas => canvas.dataset.layer);

    expect(layers).toEqual(["content", "game", "client", "overlay"]);
  });

  it("should make the element navigable: the wheel pans the view", () => {
    render(<Probe />);

    screen.getByTestId("stage").dispatchEvent(new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true }));

    expect(useViewStore.getState().camera.y).toBe(100);
  });

  it("should take the canvases away, and stop listening, when the element goes away", () => {
    const { unmount } = render(<Probe />);
    const stage = screen.getByTestId("stage");

    unmount();
    stage.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true }));

    expect(stage.querySelectorAll("canvas")).toHaveLength(0);
    expect(useViewStore.getState().camera.y).toBe(0);
  });

  it("should leave one set of canvases and one listener when the effect runs twice, as it does in development", () => {
    render(<StrictMode><Probe /></StrictMode>);

    const stage = screen.getByTestId("stage");

    stage.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true }));

    expect(stage.querySelectorAll("canvas")).toHaveLength(4);
    expect(useViewStore.getState().camera.y).toBe(100);
  });
});
