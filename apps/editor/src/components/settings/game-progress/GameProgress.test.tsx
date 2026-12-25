import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import GameProgress from "./GameProgress.tsx";



describe("the progress of a reading", () => {
  it("should say which file is being read, and how many were read of how many", () => {
    render(<GameProgress progress={{ done: 3, total: 27, path: "models/txd/LD_BEAT.txd" }} />);

    const bar = screen.getByRole("progressbar", { name: "Reading the game's files" });

    expect(bar.getAttribute("aria-valuenow")).toBe("3");
    expect(bar.getAttribute("aria-valuemax")).toBe("27");
    expect(bar.getAttribute("aria-valuetext")).toBe("Reading models/txd/LD_BEAT.txd");
    expect(screen.getByText("Reading models/txd/LD_BEAT.txd")).toBeDefined();
    expect(screen.getByText("3 of 27")).toBeDefined();
  });

  it("should fill its bar by the share of the files that were read", () => {
    render(<GameProgress progress={{ done: 7, total: 28, path: "models/hud.txd" }} />);

    expect((screen.getByRole("progressbar").firstElementChild as HTMLElement).style.width).toBe("25%");
  });

  it("should say that the folder is being looked through before the first file is known", () => {
    render(<GameProgress progress={{ done: 0, total: 0, path: null }} />);

    expect(screen.getByText("Looking through the folder")).toBeDefined();
    expect(screen.queryByText(/ of /)).toBeNull();
    expect((screen.getByRole("progressbar").firstElementChild as HTMLElement).style.width).toBe("0%");
  });

  it("should say that the files are being kept once the last was read", () => {
    render(<GameProgress progress={{ done: 27, total: 27, path: null }} />);

    expect(screen.getByText("Keeping the files in this browser")).toBeDefined();
    expect(screen.getByText("27 of 27")).toBeDefined();
  });
});
