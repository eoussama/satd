import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { SETTINGS_PART } from "../../../core/consts/part.const.ts";
import { DEFAULT_SETTINGS } from "../../../core/consts/settings.const.ts";
import { EAnswer } from "../../../core/enums/answer.enum.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { serializeSettings } from "../../../core/settings/settings.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SettingsDialog from "./SettingsDialog.tsx";



/**
 * @description
 * Render the settings dialog, open on a section
 *
 * @param section - The section to open it on, the one it showed last unless given
 * @returns The dialog
 */
function mount(section?: (typeof ESettingsSection)[keyof typeof ESettingsSection]): HTMLElement {
  render(
    <TooltipProvider>
      <SettingsDialog />
    </TooltipProvider>,
  );
  act(() => useDialogStore.getState().openSettings(section));

  return screen.getByRole("dialog", { name: "Settings" });
}

describe("the settings dialog", () => {
  // What it holds is loaded a moment after the editor shows.
  beforeAll(async () => void await SETTINGS_PART.load());

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should show nothing while it is closed", () => {
    render(<SettingsDialog />);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("should list its sections, and show the shortcuts first", () => {
    const dialog = mount();

    expect(within(dialog).getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Shortcuts", "Canvas", "Editor", "Game files", "About"]);
    expect(within(dialog).getByRole("tab", { name: "Shortcuts" }).getAttribute("aria-selected")).toBe("true");
    expect(within(dialog).getByRole("heading", { name: "Shortcuts", level: 2 })).toBeDefined();
    expect(within(dialog).getByRole("textbox", { name: "Search commands" })).toBeDefined();
  });

  it("should say that every change is in force at once", () => {
    const dialog = mount(ESettingsSection.ABOUT);

    expect(dialog.getAttribute("aria-describedby")).toBe(screen.getByText("Every change is in force at once, and kept in this browser.").id);
  });

  it("should show the section that is picked, under its name, and remember it", async () => {
    const dialog = mount();

    fireEvent.click(within(dialog).getByRole("tab", { name: "Canvas" }));

    expect(within(dialog).getByRole("heading", { name: "Canvas", level: 2 })).toBeDefined();
    expect(within(dialog).getByRole("switch", { name: "Show the grid" })).toBeDefined();
    expect(useDialogStore.getState().section).toBe(ESettingsSection.CANVAS);
    await vi.waitFor(() => expect(within(dialog).queryByRole("textbox", { name: "Search commands" })).toBeNull());
  });

  it("should go from a section to the next with the arrow keys that go down and up, as its list is laid out", async () => {
    const dialog = mount();
    const tabs = within(dialog).getByRole("tablist");

    expect(tabs.getAttribute("aria-orientation")).toBe("vertical");

    act(() => within(dialog).getByRole("tab", { name: "Shortcuts" }).focus());
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });

    await vi.waitFor(() => expect(document.activeElement).toBe(within(dialog).getByRole("tab", { name: "Canvas" })));

    fireEvent.keyDown(document.activeElement!, { key: "ArrowUp" });

    await vi.waitFor(() => expect(document.activeElement).toBe(within(dialog).getByRole("tab", { name: "Shortcuts" })));
  });

  it("should open on the section it is told to", () => {
    const dialog = mount(ESettingsSection.ABOUT);

    expect(within(dialog).getByText("San Andreas Textdraw Editor")).toBeDefined();
  });

  it("should show each of its sections", () => {
    const dialog = mount(ESettingsSection.EDITOR);

    expect(within(dialog).getByRole("combobox", { name: "Scope" })).toBeDefined();
  });

  it("should close from the button at its corner", () => {
    const dialog = mount(ESettingsSection.ABOUT);

    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(useDialogStore.getState().settings).toBe(false);
  });

  it("should export the settings to a file", () => {
    const dialog = mount(ESettingsSection.ABOUT);
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
    fireEvent.click(within(dialog).getByRole("button", { name: "Export settings" }));

    expect(click).toHaveBeenCalledOnce();
  });

  it("should import the settings of a file, which are in force at once", async () => {
    const dialog = mount(ESettingsSection.CANVAS);
    const settings = { ...DEFAULT_SETTINGS, canvas: { ...DEFAULT_SETTINGS.canvas, nudge: 4 } };

    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
      Object.defineProperty(this, "files", { value: [new File([serializeSettings(settings)], "mine.json")] });
      this.dispatchEvent(new Event("change"));
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Import settings" }));

    await vi.waitFor(() => expect(within(dialog).getByRole<HTMLInputElement>("spinbutton", { name: "Nudge" }).value).toBe("4"));
  });

  it("should ask before it resets all the settings, and reset them once the answer is yes", async () => {
    const dialog = mount(ESettingsSection.ABOUT);

    act(() => useSettingsStore.getState().setCanvas({ nudge: 4 }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Reset settings" }));

    expect(useDialogStore.getState().question?.title).toBe("Reset all settings?");

    await act(async () => useDialogStore.getState().answer(EAnswer.CONFIRM));

    expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
  });

  it("should say so when the browser does not keep the settings, and nothing of it otherwise", () => {
    const dialog = mount(ESettingsSection.CANVAS);

    expect(within(dialog).queryByRole("alert")).toBeNull();

    act(() => useSettingsStore.setState({ isKept: false }));

    expect(within(dialog).getByRole("alert").textContent).toBe("This browser does not keep the settings. They last until this window is closed: export them to have them again.");
  });
});
