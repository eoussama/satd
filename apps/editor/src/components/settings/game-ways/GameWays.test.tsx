import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EGameReading } from "../../../core/enums/game-reading.enum.ts";
import { pickGameFolder, takeGameInput } from "../../../core/game/game.helper.ts";
import { hasDirectoryPicker, hasFolderInput } from "../../../core/game/listing.helper.ts";
import GameWays from "./GameWays.tsx";



vi.mock("../../../core/game/game.helper.ts", () => ({ pickGameFolder: vi.fn(async () => {}), takeGameInput: vi.fn(async () => {}) }));
vi.mock("../../../core/game/listing.helper.ts", () => ({ hasDirectoryPicker: vi.fn(() => true), hasFolderInput: vi.fn(() => true) }));

/**
 * @description
 * Give files to a file input of the component, as a browser does once the user has chosen
 *
 * @param name - What the input is called
 * @param files - The files
 * @returns The input
 */
function give(name: string, files: ReadonlyArray<File>): HTMLInputElement {
  const input = screen.getByLabelText<HTMLInputElement>(name);

  Object.defineProperty(input, "files", { value: files, configurable: true });
  fireEvent.change(input);

  return input;
}

describe("the ways of handing the game's folder over", () => {
  beforeEach(() => {
    vi.mocked(hasDirectoryPicker).mockReturnValue(true);
    vi.mocked(hasFolderInput).mockReturnValue(true);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should offer every way the browser has: the picker, a drop, the folder input and files", () => {
    render(<GameWays reading={EGameReading.REPLACE} disabled={false} />);

    expect(screen.getByRole("button", { name: "Pick folder" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Choose folder" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Choose files" })).toBeDefined();
    expect(screen.getByText("Drop the folder")).toBeDefined();
  });

  it("should say before the user runs into it that the picker refuses a folder under Program Files, and what to do then", () => {
    render(<GameWays reading={EGameReading.REPLACE} disabled={false} />);

    expect(screen.getByText(/Chrome and Edge refuse a folder under Program Files.*use one of the ways below\./)).toBeDefined();
    expect(screen.getByText(/It works wherever the folder is, under Program Files too\./)).toBeDefined();
  });

  it("should say that the upload a browser asks to confirm sends nothing anywhere", () => {
    render(<GameWays reading={EGameReading.REPLACE} disabled={false} />);

    expect(screen.getByText(/It asks to confirm an upload.*nothing is sent anywhere\./)).toBeDefined();
  });

  it("should leave out the picker in a browser that has none, and the folder input in one that takes no folder", () => {
    vi.mocked(hasDirectoryPicker).mockReturnValue(false);
    vi.mocked(hasFolderInput).mockReturnValue(false);
    render(<GameWays reading={EGameReading.REPLACE} disabled={false} />);

    expect(screen.queryByRole("button", { name: "Pick folder" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Choose folder" })).toBeNull();
    expect(screen.getByRole("button", { name: "Choose files" })).toBeDefined();
    expect(screen.getByText("Drop the folder")).toBeDefined();
  });

  it("should ask for the folder with the picker, for what the folder is read for", () => {
    render(<GameWays reading={EGameReading.REFRESH} disabled={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Pick folder" }));

    expect(pickGameFolder).toHaveBeenCalledWith(EGameReading.REFRESH);
  });

  it("should open the folder input from its button, and the file input from its own", () => {
    render(<GameWays reading={EGameReading.REPLACE} disabled={false} />);

    const folder = vi.spyOn(screen.getByLabelText<HTMLInputElement>("Game folder"), "click");
    const files = vi.spyOn(screen.getByLabelText<HTMLInputElement>("Game files"), "click");

    fireEvent.click(screen.getByRole("button", { name: "Choose folder" }));
    fireEvent.click(screen.getByRole("button", { name: "Choose files" }));

    expect(folder).toHaveBeenCalledOnce();
    expect(files).toHaveBeenCalledOnce();
  });

  it("should take a whole folder through one input, and files of the two kinds the editor reads through the other", () => {
    render(<GameWays reading={EGameReading.REPLACE} disabled={false} />);

    expect(screen.getByLabelText("Game folder").hasAttribute("webkitdirectory")).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>("Game files").multiple).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>("Game files").accept).toBe(".txd,.dat");
  });

  it("should read the files an input was given, for what they are read for, and empty the input", () => {
    const files = [new File(["x"], "fonts.dat"), new File(["y"], "fonts.txd")];

    render(<GameWays reading={EGameReading.REFRESH} disabled={false} />);

    const input = give("Game folder", files);

    expect(takeGameInput).toHaveBeenCalledWith(files, EGameReading.REFRESH);
    expect(input.value).toBe("");
  });

  it("should read nothing when the user chose nothing", () => {
    render(<GameWays reading={EGameReading.REPLACE} disabled={false} />);
    give("Game files", []);

    expect(takeGameInput).not.toHaveBeenCalled();
  });

  it("should be off while a folder is being read", () => {
    render(<GameWays reading={EGameReading.REPLACE} disabled />);

    for (const name of ["Pick folder", "Choose folder", "Choose files"]) {
      expect(screen.getByRole<HTMLButtonElement>("button", { name }).disabled).toBe(true);
    }
  });
});
