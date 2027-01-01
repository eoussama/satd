import type { ICustomEntry } from "../../../core/types/custom.type.ts";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { addCustom } from "../../../core/custom/custom.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { createCustom } from "../../../test/custom.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import CustomForm from "./CustomForm.tsx";



vi.mock("../../../core/custom/custom.helper.ts", () => ({ addCustom: vi.fn() }));
vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));

const SHAPE = new File(["model"], "chair.dff");
const TEXTURES = new File(["textures"], "chair.txd");
const onDone = vi.fn();

/**
 * @description
 * Render the form
 *
 * @param entry - The model that is given files, none to add one
 */
function form(entry: ICustomEntry | null = null): void {
  render(<TooltipProvider><CustomForm entry={entry} onDone={onDone} /></TooltipProvider>);
}

/**
 * @description
 * Read a field of the form
 *
 * @param name - What the field is called
 * @returns What it holds
 */
function field(name: string): string {
  return screen.getByRole<HTMLInputElement>("spinbutton", { name }).value;
}

/**
 * @description
 * Choose files for the model
 *
 * @param files - The files
 */
function choose(...files: ReadonlyArray<File>): void {
  fireEvent.change(screen.getByLabelText("The model file and the texture dictionary"), { target: { files } });
}

describe("the form of a custom model", () => {
  beforeEach(() => {
    onDone.mockClear();
    vi.mocked(addCustom).mockReset().mockResolvedValue([true, []]);
  });

  it("should propose a number of the kind the project has free, and a base it can be made from", () => {
    useCustomStore.getState().open([createCustom(-1000), createCustom(20001, 7)]);
    form();
    expect([field("Number"), field("Base number")]).toEqual(["-1001", "1337"]);

    fireEvent.click(screen.getByRole("button", { name: "Skin" }));
    expect([field("Number"), field("Base number")]).toEqual(["20002", "7"]);
  });

  it("should take the two files together or one by one, and give the model to the project once both are there", async () => {
    form();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Add a model" }).disabled).toBe(true);

    choose(SHAPE);
    expect(screen.getByText("chair.dff, 5 bytes")).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Add a model" }).disabled).toBe(true);

    choose(TEXTURES);
    fireEvent.click(screen.getByRole("button", { name: "Add a model" }));

    await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    expect(addCustom).toHaveBeenCalledExactlyOnceWith({ model: -1000, base: 1337 }, SHAPE, TEXTURES);
    expect(screen.queryByText(/chair\.dff/)).toBeNull();
  });

  it("should take files that are dropped on it, and keep the browser from opening them", () => {
    form();

    const area = document.querySelector("[data-slot=custom-drop]")!;

    expect(fireEvent.drop(area, { dataTransfer: { files: [TEXTURES, SHAPE] } })).toBe(false);
    expect(screen.getByText("chair.dff, 5 bytes")).toBeTruthy();
    expect(screen.getByText("chair.txd, 8 bytes")).toBeTruthy();
  });

  it("should say what is wrong with a file, and keep what was given", async () => {
    vi.mocked(addCustom).mockResolvedValue([false, ["The model file is not one the game reads."]]);
    form();
    choose(new File(["x"], "readme.txt"));
    expect(screen.getByRole("alert").textContent).toBe("readme.txt is neither a model file (.dff) nor a texture dictionary (.txd).");

    choose(SHAPE, TEXTURES);
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add a model" }));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("The model file is not one the game reads."));
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByText("chair.dff, 5 bytes")).toBeTruthy();
  });

  it("should say that a number is taken already", () => {
    useCustomStore.getState().open([createCustom(-1500)]);
    form();
    fireEvent.change(screen.getByRole("spinbutton", { name: "Number" }), { target: { value: "-1500" } });
    fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Number" }), { key: "Enter" });

    expect(screen.getByText(/^The project has a model -1500 already/)).toBeTruthy();
  });

  it("should ask for the files alone of a model the project knows, and be given up", async () => {
    form(createCustom(-2000, 1501));
    expect(screen.getByRole("heading").textContent).toBe("Give the files of model -2000");
    expect(screen.queryByRole("spinbutton", { name: "Number" })).toBeNull();
    expect(field("Base number")).toBe("1501");

    choose(SHAPE, TEXTURES);
    fireEvent.click(screen.getByRole("button", { name: "Give files" }));
    await waitFor(() => expect(addCustom).toHaveBeenCalledWith({ model: -2000, base: 1501 }, SHAPE, TEXTURES));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onDone).toHaveBeenCalled();
  });
});
