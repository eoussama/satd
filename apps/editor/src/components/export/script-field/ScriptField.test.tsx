import { createDocument, createTextDraw } from "@satd/model";
import { EVariableShape } from "@satd/pawn";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { useScriptStore } from "../../../state/script.state.ts";
import { readCode } from "../../../test/code.ts";
import ScriptField from "./ScriptField.tsx";



describe("the exported code and what is under it", () => {
  beforeEach(() => {
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "clock" }), createTextDraw({ id: "b", name: "my td" })] }));
  });

  it("should show the code, and how much of it could not be written", () => {
    render(<ScriptField shown selects />);

    expect(readCode("Exported code")).toContain("clock = TextDrawCreate(");
    expect(screen.getByRole("button", { name: /^1 could not be written as it is/ })).toBeDefined();
  });

  it("should be one line under the code while there is nothing to say, and say when there is nothing to write", async () => {
    render(<ScriptField shown selects />);
    act(() => useDocumentStore.getState().change("Rename", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "clock" })] })));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Everything is written as it is"));

    expect(screen.queryByRole("list")).toBeNull();

    act(() => useDocumentStore.getState().change("Clear", document => ({ ...document, textdraws: [] })));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Nothing to write"));
  });

  it("should select the TextDraw of a note that is clicked beside the canvas, and only mark its lines and the note in a dialog", () => {
    const { rerender } = render(<ScriptField shown selects={false} />);
    const note = (): HTMLElement => within(screen.getByRole("list", { name: "Could not be written as it is" })).getByRole("button", { name: /my td/ });

    fireEvent.click(note());

    expect(note().getAttribute("aria-current")).toBe("true");
    expect(document.querySelector(".cm-picked")?.textContent).toContain("my_td = ");
    expect(useDocumentStore.getState().selection).toEqual([]);

    rerender(<ScriptField shown selects />);
    fireEvent.click(note());

    expect(note().getAttribute("aria-current")).toBeNull();
    expect(useDocumentStore.getState().selection).toEqual(["b"]);
  });

  it("should say how much is named as in the script, and list quietly what is not", () => {
    const home = { handle: "td[0]", player: null, setter: null, players: [], declaration: "new Text:td[2]", turn: 0, isCopy: false, array: { place: 0, size: 2, taken: [] } };

    useExportStore.getState().remember({ a: { setters: [], arguments: {}, home } });
    useExportStore.getState().setPawn({ variables: EVariableShape.SCRIPT });
    render(<ScriptField shown selects />);

    expect(readCode("Exported code")).toContain("td[0] = TextDrawCreate(");
    expect(screen.getByRole("button", { name: "1 named as in the script, 1 added" })).toBeDefined();

    const note = within(screen.getByRole("list", { name: "What to know of the code" })).getByRole("button", { name: /my td.*td\[1\], the next free place/ });

    expect(note.dataset.severity).toBe("note");
    expect(document.querySelector("[data-slot=code-mark] [data-severity=note]")).not.toBeNull();
  });

  it("should say that the code is behind while it is", () => {
    const { container } = render(<ScriptField shown selects />);

    expect(container.querySelector("[aria-busy]")).toBeNull();

    act(() => useScriptStore.getState().wait(true));

    expect(container.querySelector("[aria-busy=true]")).not.toBeNull();
    expect(container.querySelector("[data-slot=script-field]")?.hasAttribute("data-behind")).toBe(true);
    expect(screen.getByText("Behind the change").hasAttribute("data-behind")).toBe(true);
  });
});
