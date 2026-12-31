import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EGameReading } from "../../../core/enums/game-reading.enum.ts";
import { pickGameFolder, takeGameInput } from "../../../core/game/game.helper.ts";
import { hasDirectoryPicker, hasFolderInput } from "../../../core/game/listing.helper.ts";
import SetupFolder from "./SetupFolder.tsx";



vi.mock("../../../core/game/game.helper.ts", () => ({ pickGameFolder: vi.fn(async () => {}), takeGameInput: vi.fn(async () => {}) }));
vi.mock("../../../core/game/listing.helper.ts", () => ({ hasDirectoryPicker: vi.fn(() => true), hasFolderInput: vi.fn(() => true) }));

/**
 * @description
 * Have the page be on a system
 *
 * @param platform - What the browser calls it
 */
function beOn(platform: string): void {
  Object.defineProperty(navigator, "platform", { value: platform, configurable: true });
}

describe("where the setup takes the folder of the game", () => {
  beforeEach(() => {
    vi.mocked(hasDirectoryPicker).mockReturnValue(true);
    vi.mocked(hasFolderInput).mockReturnValue(true);
    beOn("Win32");
  });

  afterEach(() => {
    vi.clearAllMocks();
    Reflect.deleteProperty(navigator, "platform");
  });

  it("should ask with the directory picker of the browser, and say which folder that refuses", () => {
    render(<SetupFolder isAgain={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Pick folder" }));

    expect(pickGameFolder).toHaveBeenCalledExactlyOnceWith(EGameReading.REPLACE);
    expect(screen.getByText("Chrome and Edge do not let you pick a folder under Program Files. Drop it here instead.")).toBeDefined();
    expect(document.querySelector("input")).toBeNull();
  });

  it("should not speak of Program Files on a Mac, which has none", () => {
    beOn("MacIntel");
    render(<SetupFolder isAgain={false} />);

    expect(screen.getByRole("button", { name: "Pick folder" })).toBeDefined();
    expect(screen.queryByText(/Program Files/)).toBeNull();
  });

  it("should ask with the folder input where there is no picker, and say what the browser may ask", () => {
    vi.mocked(hasDirectoryPicker).mockReturnValue(false);
    render(<SetupFolder isAgain={false} />);

    const input = screen.getByLabelText<HTMLInputElement>("Game folder");
    const click = vi.spyOn(input, "click");
    const files = [new File(["x"], "fonts.txd")];

    fireEvent.click(screen.getByRole("button", { name: "Choose folder" }));

    expect(click).toHaveBeenCalledOnce();
    expect(input.hasAttribute("webkitdirectory")).toBe(true);
    expect(screen.getByText("The browser may ask to confirm an upload. That is its word for handing files to a page: nothing is sent.")).toBeDefined();

    Object.defineProperty(input, "files", { value: files, configurable: true });
    fireEvent.change(input);

    expect(takeGameInput).toHaveBeenCalledExactlyOnceWith(files, EGameReading.REPLACE);
  });

  it("should do nothing as the input is left without a folder", () => {
    vi.mocked(hasDirectoryPicker).mockReturnValue(false);
    render(<SetupFolder isAgain={false} />);
    fireEvent.change(screen.getByLabelText("Game folder"));

    expect(takeGameInput).not.toHaveBeenCalled();
  });

  it("should ask for the files alone where the browser takes no folder, and say which are enough", () => {
    vi.mocked(hasDirectoryPicker).mockReturnValue(false);
    vi.mocked(hasFolderInput).mockReturnValue(false);
    render(<SetupFolder isAgain />);

    expect(screen.getByRole("button", { name: "Choose files" })).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Game files").multiple).toBe(true);
    expect(screen.getByText("models/fonts.txd and data/fonts.dat are enough for text.")).toBeDefined();
  });

  it("should ask for another one after one that was not right", () => {
    const { rerender } = render(<SetupFolder isAgain />);

    expect(screen.getByRole("button", { name: "Pick another folder" })).toBeDefined();

    vi.mocked(hasDirectoryPicker).mockReturnValue(false);
    rerender(<SetupFolder key="other" isAgain />);

    expect(screen.getByRole("button", { name: "Choose another folder" })).toBeDefined();
  });
});
