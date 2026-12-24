import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import App from "./App.tsx";



describe("the app", () => {
  afterEach(cleanup);

  it("should name the editor and say which version it is", () => {
    render(<App />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("EO TextDraw Editor");
    expect(screen.getByText(/^v\d+\.\d+\.\d+$/)).toBeDefined();
  });

  it("should lay the game's screen out at the canvas's proportions", () => {
    render(<App />);

    expect(screen.getByRole("region", { name: "Game screen" }).style.aspectRatio).toBe("640 / 448");
  });
});
