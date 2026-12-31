import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { choosePicture } from "../../../core/background/picture.helper.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { usePictureStore } from "../../../state/picture.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import BackgroundProperty from "./BackgroundProperty.tsx";



vi.mock("../../../core/consts/scene.const.ts", async original => ({
  ...await original<typeof import("../../../core/consts/scene.const.ts")>(),
  SCENES: (await import("../../../test/scenes.ts")).TEST_SCENES,
}));

vi.mock("../../../core/background/picture.helper.ts", async original => ({
  ...await original<typeof import("../../../core/background/picture.helper.ts")>(),
  choosePicture: vi.fn(async () => {}),
}));

/**
 * @description
 * Render the rows of the background
 */
function mount(): void {
  render(<TooltipProvider><BackgroundProperty /></TooltipProvider>);
}

/**
 * @description
 * Pick what the screen shows from the select, with a whole press of the mouse: a click with no press before it is not taken
 *
 * @param name - What the choice is called
 */
function pick(name: string): void {
  fireEvent.click(screen.getByRole("combobox", { name: "Background" }));

  const option = screen.getByRole("option", { name });

  fireEvent.pointerDown(option);
  fireEvent.mouseDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
}

describe("the background of the project in the properties", () => {
  beforeEach(() => {
    vi.mocked(choosePicture).mockClear();
  });

  it("should say what the screen shows behind the TextDraws, which is black to start with", () => {
    mount();

    expect(screen.getByRole("combobox", { name: "Background" }).textContent).toBe("Black");
    expect(screen.queryByRole("textbox", { name: "Background color" })).toBeNull();
    expect(screen.queryByText("Picture")).toBeNull();
  });

  it("should offer black, white, a color, a checkerboard and a picture", () => {
    mount();
    fireEvent.click(screen.getByRole("combobox", { name: "Background" }));

    expect(screen.getAllByRole("option").map(option => option.textContent)).toEqual(["Black", "White", "Color", "Checkerboard", "Picture"]);
  });

  it("should set what the screen shows, and keep the color it has", () => {
    useViewStore.getState().setBackground({ kind: EBackground.BLACK, color: 0x112233FF });
    mount();
    pick("Checkerboard");

    expect(useViewStore.getState().background).toEqual({ kind: EBackground.CHECKERBOARD, color: 0x112233FF });
  });

  it("should show the color once the screen shows one, and take another that is typed, solid whatever its alpha", () => {
    useViewStore.getState().setBackground({ kind: EBackground.COLOR, color: 0x112233FF });
    mount();

    const field = screen.getByRole("textbox", { name: "Background color" });

    expect((field as HTMLInputElement).value).toBe("0x112233FF");

    fireEvent.change(field, { target: { value: "736FEE40" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(useViewStore.getState().background).toEqual({ kind: EBackground.COLOR, color: 0x736FEEFF });
  });

  it("should not ask in the picker of the color how opaque it is", async () => {
    useViewStore.getState().setBackground({ kind: EBackground.COLOR, color: 0x112233FF });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Pick the background color" }));

    expect(await screen.findByRole("slider", { name: "Hue" })).toBeDefined();
    expect(screen.queryByRole("slider", { name: "Alpha" })).toBeNull();
  });

  it("should say that the project has no picture yet, and offer to choose one", () => {
    useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0x112233FF });
    mount();

    expect(screen.getByText("None")).toBeDefined();
    expect(screen.getByText(/^Black shows until you pick a picture\./)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Choose" }));

    expect(choosePicture).toHaveBeenCalledOnce();
  });

  it("should name the picture the project is laid over, and offer to replace it", () => {
    useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0x112233FF });
    mount();
    act(() => usePictureStore.getState().show({ name: "server.png", width: 1920, height: 1080, image: {} as CanvasImageSource }));

    expect(screen.getByText("server.png")).toBeDefined();
    expect(screen.queryByText(/^This browser has no picture/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Replace" }));

    expect(choosePicture).toHaveBeenCalledOnce();
  });

  it("should have the pictures of San Andreas to pick, and nothing of a picture of the user's own while one of them shows", () => {
    useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0x112233FF, scene: "desert" });
    mount();

    expect(screen.getByRole("group", { name: "Pictures" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Choose" })).toBeNull();
    expect(screen.getByText(/^The picture is not there yet, and black shows in its place\./)).toBeDefined();

    act(() => usePictureStore.getState().show({ name: "Desert", width: 2560, height: 1264, image: {} as CanvasImageSource, isCover: true }));

    expect(screen.queryByText(/^The picture is not there yet/)).toBeNull();
  });

  it("should say so when a project is laid over a picture this version does not have", () => {
    useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0x112233FF, scene: "liberty-city" });
    mount();

    expect(screen.getByText("This version of SATD has no picture called liberty-city, and shows black. The project keeps its name.")).toBeDefined();
  });
});
