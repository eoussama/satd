import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { SELECTION_PART } from "../../../core/consts/part.const.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { ETheme } from "../../../core/enums/theme.enum.ts";
import { notify } from "../../../core/toast/toast.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { FakeContainer } from "../../../test/workers.ts";
import App from "./App.tsx";



// Loading every part takes longer than a test waits for anything.
vi.mock("../../../core/app/part.helper.ts", async original => ({ ...await original<typeof import("../../../core/app/part.helper.ts")>(), loadAhead: async () => {} }));

/**
 * @description
 * Add a sprite to the document from the toolbox: the tool that draws one is taken up, and Enter puts one in the middle once its picker is closed.
 * That goes on to what it shows, in a field that is left again.
 */
function addTextDraw(): void {
  fireEvent.click(screen.getByRole("button", { name: "Sprite" }));
  act(() => useToolStore.getState().openPicker(null));
  fireEvent.keyDown(document.body, { key: "Enter", code: "Enter" });
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Picture, texture" }), { key: "Escape", code: "Escape" });
}

describe("the app", () => {
  beforeAll(async () => void await SELECTION_PART.load());

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute("data-look");
  });

  it("should name the editor and say which version it is", () => {
    render(<App />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("SATD");
    expect(screen.getByText(/^v\d+\.\d+\.\d+$/)).toBeDefined();
  });

  it("should have the look the settings ask for, and take another as they change", () => {
    useSettingsStore.getState().setEditor({ theme: ETheme.LIGHT });
    render(<App />);

    expect(document.documentElement.dataset.look).toBe("light");

    act(() => useSettingsStore.getState().setEditor({ theme: ETheme.DARK }));

    expect(document.documentElement.dataset.look).toBe("dark");
  });

  it("should lay out its frame: the top bar, the two panels around the stage, and the status bar", () => {
    render(<App />);

    expect(screen.getByRole("banner")).toBeDefined();
    expect(screen.getByRole("complementary", { name: "Layers" })).toBeDefined();
    expect(screen.getByRole("main")).toBeDefined();
    expect(screen.getByRole("complementary", { name: "Properties" })).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");
  });

  it("should have its parts in the order the keyboard goes through them: the bar, the toolbox, the tabs, the stage, the text, the properties, the layers and the status bar", () => {
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    render(<App />);

    const areas = [...document.querySelectorAll<HTMLElement>("[data-area]")].map(area => area.dataset.area);

    expect(areas.filter(area => area !== "toasts")).toEqual(["top-bar", "toolbox", "stage-bar", "stage", "sheet", "properties", "layers", "status-bar"]);
  });

  it("should show the game's screen on the stage", () => {
    render(<App />);

    expect(screen.getByRole("main").contains(screen.getByRole("img", { name: "Game screen" }))).toBe(true);
  });

  it("should give the stage the room of the side panel once that is closed from the top bar", () => {
    render(<App />);

    const area = screen.getByRole("main").parentElement?.parentElement?.parentElement;

    expect(area?.previousElementSibling).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Toggle side panel" }));

    expect(screen.queryByRole("complementary")).toBeNull();
    expect(area?.nextElementSibling?.childElementCount).toBe(0);

    fireEvent.click(screen.getByRole("button", { name: "Toggle side panel" }));

    expect(screen.getAllByRole("complementary").map(part => part.getAttribute("aria-label"))).toEqual(["Properties", "Layers"]);
  });

  it("should add a TextDraw from the toolbox, count it, and undo and redo it from the top bar", () => {
    render(<App />);
    addTextDraw();

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");

    fireEvent.click(screen.getByRole("button", { name: "Redo" }));

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");
  });

  it("should run the commands of the shortcuts pressed anywhere in it", () => {
    render(<App />);
    addTextDraw();

    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");

    fireEvent.keyDown(document.body, { key: "Z", code: "KeyZ", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(document.body, { key: "a", code: "KeyA", ctrlKey: true });

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");

    fireEvent.keyDown(document.body, { key: "d", code: "KeyD", ctrlKey: true });

    expect(screen.getByRole("status").textContent).toBe("2 TextDraws, 1 selected");

    fireEvent.keyDown(document.body, { key: "Delete", code: "Delete" });

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw");

    fireEvent.keyDown(document.body, { key: "b", code: "KeyB", ctrlKey: true });

    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("should open the settings over the editor with their shortcut, and keep the keys of the canvas away from them", async () => {
    render(<App />);
    fireEvent.keyDown(document.body, { key: ",", code: "Comma", ctrlKey: true });

    const dialog = await screen.findByRole("dialog", { name: "Settings" });

    fireEvent.keyDown(within(dialog).getByRole("tab", { name: "Shortcuts" }), { key: "t", code: "KeyT" });

    expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);

    fireEvent.keyDown(dialog, { key: ",", code: "Comma", ctrlKey: true });

    expect(useDialogStore.getState().settings).toBe(false);
  });

  it("should ask what the editor asks before doing something, and run no command meanwhile", async () => {
    render(<App />);
    addTextDraw();

    const answer = act(async () => useDialogStore.getState().ask({ title: "Delete Untitled?", message: "It is gone.", confirm: "Delete", destructive: true, alternative: null }));
    const question = await screen.findByRole("alertdialog", { name: "Delete Untitled?" });

    fireEvent.keyDown(question, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);

    fireEvent.click(within(question).getByRole("button", { name: "Cancel" }));

    await expect(answer).resolves.toBe("cancel");
  });

  it("should show what just happened in a toast", async () => {
    render(<App />);
    act(() => void notify("Settings imported"));

    expect((await screen.findAllByText("Settings imported")).length).toBeGreaterThan(0);
  });

  it("should say that a file can be dropped while one is dragged over the window", () => {
    render(<App />);

    const event = new Event("dragenter", { bubbles: true, cancelable: true });

    Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], items: [], files: [] } });
    act(() => void window.dispatchEvent(event));

    expect(document.querySelector("[data-slot=drop-overlay]")?.textContent).toContain("Drop project files, prefabs, a script, a picture or your game folder");
  });

  it("should say in the status bar whether everything is saved", () => {
    render(<App />);

    expect(document.querySelector("[data-slot=save-status]")?.textContent).toBe("Saved");
  });

  it("should have the browser keep the editor, which is only said the first time", async () => {
    const container = new FakeContainer();

    vi.stubEnv("PROD", true);
    vi.stubGlobal("navigator", { serviceWorker: container, platform: "Win32" });
    render(<App />);

    // The browser answers the registration later, and the first worker serves the page later still.
    await act(async () => new Promise(resolve => setTimeout(resolve)));
    await act(async () => container.serve());

    expect(await screen.findByText("SATD now works with no network")).toBeDefined();
    expect(container.registered).toEqual(["./sw.js"]);
  });

  it("should leave the keys to the field while the document is renamed", () => {
    render(<App />);
    addTextDraw();
    fireEvent.click(screen.getByRole("button", { name: "File" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename project" }));

    const field = screen.getByRole("textbox", { name: "Project name" });

    fireEvent.keyDown(field, { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.keyDown(field, { key: "Backspace", code: "Backspace" });
    fireEvent.keyDown(field, { key: "a", code: "KeyA", ctrlKey: true });

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
  });

  it("should not deselect on the Escape that gives up on renaming the document", () => {
    render(<App />);
    addTextDraw();
    fireEvent.click(screen.getByRole("button", { name: "File" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename project" }));

    fireEvent.keyDown(screen.getByRole("textbox", { name: "Project name" }), { key: "Escape", code: "Escape" });

    expect(screen.queryByRole("textbox", { name: "Project name" })).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");
  });

  it("should zoom with the shortcuts, and say the zoom in the top bar", () => {
    render(<App />);

    fireEvent.keyDown(document.body, { key: "=", code: "Equal", ctrlKey: true });

    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Zoom" }).value).toBe("150%");

    fireEvent.keyDown(document.body, { key: "+", code: "Equal", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(document.body, { key: "-", code: "Minus", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "-", code: "Minus", ctrlKey: true });

    expect(useViewStore.getState().camera.zoom).toBe(1);

    fireEvent.keyDown(document.body, { key: "-", code: "Minus", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "0", code: "Digit0", ctrlKey: true });

    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Zoom" }).value).toBe("100%");
  });

  it("should keep the browser from zooming the interface with those shortcuts, even while a name is typed", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "File" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename project" }));

    const field = screen.getByRole("textbox", { name: "Project name" });

    expect(fireEvent.keyDown(field, { key: "=", code: "Equal", ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(field, { key: "-", code: "Minus", ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(field, { key: "0", code: "Digit0", ctrlKey: true })).toBe(false);
    expect(useViewStore.getState().camera.zoom).toBe(1);
  });

  it("should toggle the grid, the rulers, snapping and the hand tool with their shortcuts", () => {
    render(<App />);

    fireEvent.keyDown(document.body, { key: "'", code: "Quote", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "R", code: "KeyR", shiftKey: true });
    fireEvent.keyDown(document.body, { key: ";", code: "Semicolon", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "h", code: "KeyH" });

    expect(useViewStore.getState().options).toMatchObject({ grid: true, rulers: false, snapping: false });
    expect(useViewStore.getState().hand).toBe(true);
    expect(screen.getByRole("button", { name: "Hand" }).getAttribute("aria-pressed")).toBe("true");
  });
});
