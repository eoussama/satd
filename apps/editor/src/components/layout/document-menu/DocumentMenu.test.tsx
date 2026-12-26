import { undoLabel } from "@satd/history";
import { act, fireEvent, render, screen } from "@testing-library/react";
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
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import DocumentMenu from "./DocumentMenu.tsx";



/**
 * @description
 * Open the document menu from its button
 */
function open(): void {
  fireEvent.click(screen.getByRole("button", { name: /^Document/ }));
}

/**
 * @description
 * Open the field the document is renamed in, from the menu
 *
 * @returns The field
 */
function rename(): HTMLInputElement {
  open();
  fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));

  return screen.getByRole<HTMLInputElement>("textbox", { name: "Document name" });
}

describe("the document menu", () => {
  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should show the name of the document on its button", () => {
    render(<DocumentMenu />);

    expect(screen.getByRole("button", { name: "Document Untitled" })).toBeDefined();
  });

  it("should follow the name of the document as it changes", () => {
    render(<DocumentMenu />);

    act(() => useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer")));

    expect(screen.getByRole("button", { name: "Document Speedometer" })).toBeDefined();
  });

  it("should be closed until its button is clicked", () => {
    render(<DocumentMenu />);

    expect(screen.queryByRole("menu")).toBeNull();

    open();

    expect(screen.getAllByRole("menuitem").map(item => item.textContent)).toEqual([
      "New projectCtrl+Alt+N",
      "Open recent",
      "Close projectAlt+Shift+W",
      "Reopen closed projectAlt+Shift+Z",
      "Open file…Ctrl+O",
      "Save fileCtrl+S",
      "Save file as…Ctrl+Shift+S",
      "Import from Pawn…Ctrl+I",
      "Export to Pawn…Ctrl+E",
      "Export as a picture…Ctrl+Shift+E",
      "Save as text…",
      "Rename",
      "Duplicate",
      "Delete",
      "Support SATD",
    ]);
  });

  it("should offer to install the editor only where the browser offers to, and have the browser ask when it is picked", async () => {
    const prompt = vi.fn(async () => ({ outcome: "accepted" }));
    const stop = watchInstall();

    render(<DocumentMenu />);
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

      render(<DocumentMenu />);
      open();
      fireEvent.click(screen.getByRole("menuitem", { name: /^New project/ }));

      await vi.waitFor(() => expect(useProjectStore.getState().id).not.toBe(id));
    });

    it("should make a copy of the project, and show the copy under its name", async () => {
      vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
      render(<DocumentMenu />);
      open();
      fireEvent.click(screen.getByRole("menuitem", { name: "Duplicate" }));

      expect(await screen.findByRole("button", { name: "Document Untitled copy" })).toBeDefined();
    });

    it("should delete the project, and show another in its place", async () => {
      vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
      act(() => useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer")));
      render(<DocumentMenu />);
      open();
      fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));

      // The editor asks first, unless the settings have it not ask.
      await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe("Delete Speedometer?"));
      act(() => useDialogStore.getState().answer(EAnswer.CONFIRM));

      expect(await screen.findByRole("button", { name: "Document Untitled" })).toBeDefined();
    });

    it("should save the project as a file", async () => {
      const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
      render(<DocumentMenu />);
      open();
      fireEvent.click(screen.getByRole("menuitem", { name: /^Save file ?Ctrl\+S$/ }));

      await vi.waitFor(() => expect(useProjectStore.getState().file?.name).toBe("Untitled.satd.json"));

      expect(click).toHaveBeenCalledOnce();
    });
  });

  describe("renaming", () => {
    it("should turn the name into a field, in place of the button", () => {
      render(<DocumentMenu />);

      const field = rename();

      expect(field.value).toBe("Untitled");
      expect(screen.queryByRole("button", { name: /^Document/ })).toBeNull();
    });

    it("should rename the document on Enter, as one step, and show the button again", () => {
      render(<DocumentMenu />);

      const field = rename();

      fireEvent.change(field, { target: { value: "Speedometer" } });
      fireEvent.keyDown(field, { key: "Enter" });

      expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename document");
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(screen.getByRole("button", { name: "Document Speedometer" })).toBeDefined();
    });

    it("should rename the document when the field loses the focus", () => {
      render(<DocumentMenu />);

      const field = rename();

      fireEvent.change(field, { target: { value: "Fuel gauge" } });
      fireEvent.blur(field);

      expect(useDocumentStore.getState().history.present.state.name).toBe("Fuel gauge");
      expect(screen.queryByRole("textbox")).toBeNull();
    });

    it("should leave the document as it is on Escape", () => {
      render(<DocumentMenu />);

      const field = rename();
      const { history } = useDocumentStore.getState();

      fireEvent.change(field, { target: { value: "Speedometer" } });
      fireEvent.keyDown(field, { key: "Escape" });

      expect(useDocumentStore.getState().history).toBe(history);
      expect(screen.getByRole("button", { name: "Document Untitled" })).toBeDefined();
    });

    it("should record no step for a name that is empty or the one the document has", () => {
      render(<DocumentMenu />);

      const { history } = useDocumentStore.getState();

      fireEvent.change(rename(), { target: { value: "   " } });
      fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });

      expect(useDocumentStore.getState().history).toBe(history);

      fireEvent.keyDown(rename(), { key: "Enter" });

      expect(useDocumentStore.getState().history).toBe(history);
    });

    it("should give the focus to the canvas once the name is taken, and back to the button when it is given up", () => {
      render(
        <>
          <DocumentMenu />
          <div data-slot="canvas" data-testid="canvas" tabIndex={0} />
        </>,
      );

      fireEvent.keyDown(rename(), { key: "Enter" });

      expect(document.activeElement).toBe(screen.getByTestId("canvas"));

      fireEvent.keyDown(rename(), { key: "Escape" });

      expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Document/ }));
    });

    it("should leave the focus where it went when the field is left", () => {
      render(
        <>
          <DocumentMenu />
          <button type="button">Elsewhere</button>
        </>,
      );

      fireEvent.change(rename(), { target: { value: "Fuel gauge" } });
      act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());

      expect(screen.getByRole("button", { name: "Document Fuel gauge" })).toBeDefined();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Elsewhere" }));
    });
  });
});
