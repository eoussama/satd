import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { watchInstall } from "../../../core/app/install.helper.ts";
import { renameDocument } from "../../../core/document/document.helper.ts";
import { EAnswer } from "../../../core/enums/answer.enum.ts";
import { keepProject } from "../../../core/project/autosave.helper.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import FileMenu from "./FileMenu.tsx";



/**
 * @description
 * Open the File menu from its button
 */
function open(): void {
  fireEvent.click(screen.getByRole("button", { name: "File" }));
}

describe("the file menu", () => {
  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should be closed until its button is clicked", () => {
    render(<FileMenu />);

    expect(screen.queryByRole("menu")).toBeNull();

    open();

    expect(screen.getAllByRole("menuitem").map(item => item.textContent)).toEqual([
      "New projectCtrl+Alt+N",
      "Open file…Ctrl+O",
      "Save fileCtrl+S",
      "Save file as…Ctrl+Shift+S",
      "Save as a template",
      "Import from Pawn…Ctrl+I",
      "Open recent",
      "Reopen closed projectAlt+Shift+Z",
      "Rename project",
      "Duplicate project",
      "Close projectAlt+Shift+W",
      "Delete project",
      "Support SATD",
    ]);
  });

  it("should call a prefab that is open one in everything that is done with it", () => {
    useProjectStore.setState({ prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });
    render(<FileMenu />);
    open();

    expect(screen.getAllByRole("menuitem", { name: /prefab/ }).map(item => item.textContent)).toEqual(["Rename prefab", "Duplicate prefab", "Close prefabAlt+Shift+W", "Delete prefab"]);
  });

  it("should offer to install the editor only where the browser offers to, and have the browser ask when it is picked", async () => {
    const prompt = vi.fn(async () => ({ outcome: "accepted" }));
    const stop = watchInstall();

    render(<FileMenu />);
    act(() => void window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt })));
    open();

    expect(screen.getAllByRole("menuitem").map(item => item.textContent).slice(-2)).toEqual(["Install SATD", "Support SATD"]);

    fireEvent.click(screen.getByRole("menuitem", { name: "Install SATD" }));
    await vi.waitFor(() => expect(prompt).toHaveBeenCalledTimes(1));
    open();

    expect(screen.queryByRole("menuitem", { name: "Install SATD" })).toBeNull();
    expect(useAppStore.getState().installable).toBe(false);

    stop();
  });

  describe("the projects", () => {
    it("should leave the project being edited for a new one", async () => {
      const { id } = useProjectStore.getState();

      render(<FileMenu />);
      open();
      fireEvent.click(screen.getByRole("menuitem", { name: /^New project/ }));

      await vi.waitFor(() => expect(useProjectStore.getState().id).not.toBe(id));
    });

    it("should make a copy of the project, and show the copy under its name", async () => {
      vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
      render(<FileMenu />);
      open();
      fireEvent.click(screen.getByRole("menuitem", { name: "Duplicate project" }));

      await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.name).toBe("Untitled copy"));
    });

    it("should delete the project, and show another in its place", async () => {
      vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
      act(() => useDocumentStore.getState().change("Rename project", document => renameDocument(document, "Speedometer")));
      render(<FileMenu />);
      open();
      fireEvent.click(screen.getByRole("menuitem", { name: "Delete project" }));

      // The editor asks first, unless the settings have it not ask.
      await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe("Delete Speedometer?"));
      act(() => useDialogStore.getState().answer(EAnswer.CONFIRM));

      await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.name).toBe("Untitled"));
    });

    it("should save the project as a file", async () => {
      const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
      render(<FileMenu />);
      open();
      fireEvent.click(screen.getByRole("menuitem", { name: /^Save file ?Ctrl\+S$/ }));

      await vi.waitFor(() => expect(useProjectStore.getState().file?.name).toBe("Untitled.satd.json"));

      expect(click).toHaveBeenCalledOnce();
    });
  });

  it("should turn the name of the project into a field on its tab, which has the focus then", async () => {
    render(<FileMenu />);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename project" }));

    expect(useTabsStore.getState().renaming).toBe(true);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).not.toBe(screen.getByRole("button", { name: "File" }));
  });
});
