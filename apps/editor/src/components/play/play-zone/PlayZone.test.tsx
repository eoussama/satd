import type { IPlayZone } from "../../../core/types/play.type.ts";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import PlayZone from "./PlayZone.tsx";



const SCREEN = { width: 640, height: 448 };
const ZONE: IPlayZone = { id: "buy", label: "Buy, ~g~Buy", rect: { x: 64, y: 112, width: 320, height: 56 }, isHit: true, place: { x: 200, y: 140 } };

describe("what can be selected in the preview", () => {
  it("should be a stop of the Tab key where it is on the screen, called by its name", () => {
    render(<PlayZone zone={ZONE} screen={SCREEN} isLive isShown={false} />);

    const stop = screen.getByRole("button", { name: "Buy, ~g~Buy" });

    expect(stop.dataset.zone).toBe("buy");
    expect(stop.tabIndex).toBe(0);
    expect([stop.style.left, stop.style.top, stop.style.width, stop.style.height]).toEqual(["10%", "25%", "50%", "12.5%"]);
  });

  it("should not be there while the player does not select, or no click can name it", () => {
    const { container, rerender } = render(<PlayZone zone={ZONE} screen={SCREEN} isLive={false} isShown={false} />);

    expect(container.childElementCount).toBe(0);

    rerender(<PlayZone zone={{ ...ZONE, place: null }} screen={SCREEN} isLive isShown={false} />);

    expect(container.childElementCount).toBe(0);
  });

  it("should show its rectangle once that is asked for, and tell one that never reacts from the others", () => {
    const { container, rerender } = render(<PlayZone zone={ZONE} screen={SCREEN} isLive={false} isShown />);

    expect(container.querySelector("[data-slot=play-area]")?.hasAttribute("data-dead")).toBe(false);

    rerender(<PlayZone zone={{ ...ZONE, isHit: false, place: null }} screen={SCREEN} isLive isShown />);

    expect(container.querySelector("[data-slot=play-area]")?.hasAttribute("data-dead")).toBe(true);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
