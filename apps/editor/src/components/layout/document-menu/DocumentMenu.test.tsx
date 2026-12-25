import { undoLabel } from "@satd/history";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renameDocument } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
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

    expect(screen.getAllByRole("menuitem").map(item => item.textContent)).toEqual(["New TextDraw", "Rename"]);
  });

  it("should add a TextDraw to the document from its first item", () => {
    render(<DocumentMenu />);
    open();

    fireEvent.click(screen.getByRole("menuitem", { name: "New TextDraw" }));

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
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

    it("should give the focus back to the button when the field is closed from the keyboard", () => {
      render(<DocumentMenu />);

      fireEvent.keyDown(rename(), { key: "Enter" });

      expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Document/ }));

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
