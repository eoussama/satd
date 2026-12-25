import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Stage from "./Stage.tsx";



describe("the stage", () => {
  it("should be the main part of the editor", () => {
    render(<Stage />);

    expect(screen.getByRole("main")).toBeDefined();
  });

  it("should lay the game's screen out at the proportions of the canvas", () => {
    render(<Stage />);

    const game = screen.getByRole("region", { name: "Game screen" });

    expect(screen.getByRole("main").contains(game)).toBe(true);
    expect(game.style.aspectRatio).toBe("640 / 448");
  });

  it("should make the screen as large as the stage has room for, on either axis", () => {
    render(<Stage />);

    const game = screen.getByRole("region", { name: "Game screen" });

    expect(Number(game.style.getPropertyValue("--screen-ratio"))).toBe(640 / 448);
    expect(game.className).toContain("w-[min(100cqw,calc(100cqh*var(--screen-ratio)))]");
  });

  it("should say how large the canvas is", () => {
    render(<Stage />);

    expect(screen.getByText("640 × 448")).toBeDefined();
  });
});
