import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useViewStore } from "../../../state/view.state.ts";
import Stage from "./Stage.tsx";



describe("the stage", () => {
  it("should be the main part of the editor", () => {
    render(<Stage />);

    expect(screen.getByRole("main")).toBeDefined();
  });

  it("should hold the game's screen on a canvas, under the canvas of the overlay", () => {
    render(<Stage />);

    const game = screen.getByRole("img", { name: "Game screen" });

    expect(game.tagName).toBe("CANVAS");
    expect(screen.getByRole("main").firstElementChild).toBe(game);
    expect(screen.getByRole("main").querySelectorAll("canvas")).toHaveLength(2);
  });

  it("should keep what it shows within itself, and every gesture of a finger for itself", () => {
    render(<Stage />);

    expect(screen.getByRole("main").className).toContain("overflow-hidden");
    expect(screen.getByRole("main").className).toContain("touch-none");
  });

  it("should be panned by the wheel", () => {
    render(<Stage />);

    screen.getByRole("main").dispatchEvent(new WheelEvent("wheel", { deltaY: 60, bubbles: true, cancelable: true }));

    expect(useViewStore.getState().camera.y).toBe(60);
  });

  it("should not render again when the view changes, which is drawn without it", () => {
    render(<Stage />);

    const main = screen.getByRole("main");
    const game = screen.getByRole("img", { name: "Game screen" });

    useViewStore.getState().panBy({ x: 30, y: 30 });
    useViewStore.getState().zoomIn();

    expect(screen.getByRole("main")).toBe(main);
    expect(screen.getByRole("img", { name: "Game screen" })).toBe(game);
  });
});
