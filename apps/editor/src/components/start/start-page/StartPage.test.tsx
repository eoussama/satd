import { createDocument, createTextDraw } from "@satd/model";
import { TEMPLATES } from "@satd/template";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SAVED_PART, TEMPLATES_PART } from "../../../core/consts/part.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { createProject } from "../../../core/project/project.helper.ts";
import { showStart } from "../../../core/project/session.helper.ts";
import { isAtStart } from "../../../core/start/shown.helper.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { writeProject } from "../../../core/storage/projects.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import StartPage from "./StartPage.tsx";



/**
 * @description
 * Have the browser keep projects with a TextDraw each, the first edited last
 *
 * @param names - What they are called, which is their ids too
 * @returns A promise that settles once they are kept
 */
async function keep(...names: ReadonlyArray<string>): Promise<void> {
  for (const [index, id] of names.toReversed().entries()) {
    const [, summary] = await writeProject(id, createProject(createDocument({ name: id, textdraws: [createTextDraw({ id: "a", name: "A" })] })), 1000 + index);

    useProjectStore.getState().keep(summary!, null);
  }
}

/**
 * @description
 * List the projects that show
 *
 * @returns What each says
 */
function recent(): Array<string> {
  return [...document.querySelectorAll("[data-slot=recent-project]")].map(({ textContent }) => textContent);
}

/**
 * @description
 * Render the page
 */
function mount(): void {
  render(<TooltipProvider><StartPage /></TooltipProvider>);
}

describe("the start page", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await Promise.all([TEMPLATES_PART.load(), SAVED_PART.load()]);
    showStart("one");
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should begin an empty project with Enter, on the button that has the focus", () => {
    mount();

    const empty = screen.getByRole("button", { name: /^Empty project/ });

    expect(document.activeElement).toBe(empty);
    expect(empty.textContent).toContain("open.mp");

    act(() => fireEvent.click(empty));

    expect(isAtStart()).toBe(false);
  });

  it("should say the shortcut of whatever has one", () => {
    mount();

    expect(screen.getByRole("button", { name: /^Open a file/ }).textContent).toMatch(/Ctrl\+O$/);
  });

  it("should show no list of projects while the browser keeps none, and the ones edited last while it does", async () => {
    mount();

    expect(screen.queryByRole("heading", { name: "Recent" })).toBeNull();

    await act(async () => keep("a", "b", "c", "d", "e"));

    expect(recent().map(text => text[0])).toEqual(["a", "b", "c", "d"]);

    fireEvent.click(screen.getByRole("button", { name: "All 5 projects" }));

    expect(recent()).toHaveLength(5);

    fireEvent.click(screen.getByRole("button", { name: "Show less" }));

    expect(recent()).toHaveLength(4);
  });

  it("should show every template, and the one that is clicked in a dialog with what is chosen before", async () => {
    mount();

    expect(document.querySelectorAll("[data-slot=template-tile]")).toHaveLength(TEMPLATES.length);

    fireEvent.click(screen.getByRole("button", { name: /^Login/ }));

    const dialog = await screen.findByRole("dialog", { name: "Login" });
    const colors = within(within(dialog).getByRole("group", { name: "Color" })).getAllByRole("button");

    expect(dialog.textContent).toContain("ShowLogin(playerid);");
    expect(colors.map(color => color.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"]);

    fireEvent.click(colors[1]!);

    expect(within(dialog).getByRole("img", { name: "Login as it looks in the game" }).getAttribute("src")).toBe("./templates/login-2.webp");

    fireEvent.change(within(dialog).getByLabelText("Name"), { target: { value: " Welcome " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Use this template" }));
    await waitFor(() => expect(isAtStart()).toBe(false));

    expect(useDocumentStore.getState().history.present.state.name).toBe("Welcome");
    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should begin nothing with a template whose dialog is closed before what reads it is there", async () => {
    mount();
    fireEvent.click(document.querySelector("[data-slot=template-tile] button, button[data-slot=template-tile]")!);
    fireEvent.submit(screen.getByRole("dialog").querySelector("form")!);
    act(() => useDialogStore.getState().closeDialog());
    await act(async () => new Promise((resolve) => {
      setTimeout(resolve, 200);
    }));

    expect(isAtStart()).toBe(true);
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(0);
  });

  it("should leave no dialog said to be open as it goes with a template in one, which the keys would wait for", () => {
    const { unmount } = render(<TooltipProvider><StartPage /></TooltipProvider>);

    fireEvent.click(document.querySelector("[data-slot=template-tile] button, button[data-slot=template-tile]")!);

    expect(useDialogStore.getState().dialog).toBe(EDialog.TEMPLATE);

    unmount();

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should have what was saved on a page of its own", () => {
    mount();

    fireEvent.click(screen.getByRole("button", { name: "Saved" }));

    expect(screen.getByText("Nothing is saved yet")).toBeDefined();
    expect(document.querySelectorAll("[data-slot=template-tile]")).toHaveLength(0);

    const start = screen.getByRole("button", { name: "Start" });

    start.focus();
    fireEvent.click(start);

    expect(document.querySelectorAll("[data-slot=template-tile]")).toHaveLength(TEMPLATES.length);
    expect(document.activeElement).toBe(start);
  });
});
