import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { runCommand } from "../../../core/commands/command.helper.ts";
import { addNewTextDraw } from "../../../core/commands/create.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESaveStatus } from "../../../core/enums/save-status.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useCursorStore } from "../../../state/cursor.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useTypingStore } from "../../../state/typing.state.ts";
import StatusBar from "./StatusBar.tsx";



describe("the status bar", () => {
  it("should count no TextDraws in an empty document", () => {
    render(<StatusBar />);

    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");
  });

  it("should count the TextDraws of the document as they come and go", () => {
    render(<StatusBar />);

    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    act(() => useDocumentStore.getState().select([]));

    expect(screen.getByRole("status").textContent).toBe("2 TextDraws");

    act(() => useDocumentStore.getState().undo());
    act(() => useDocumentStore.getState().undo());

    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");
  });

  it("should say TextDraw for one of them", () => {
    render(<StatusBar />);

    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    act(() => useDocumentStore.getState().select([]));

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw");
  });

  it("should say what there is to know while a text is typed on the canvas, in the place of what is selected", () => {
    render(<StatusBar />);

    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    act(() => useTypingStore.getState().tell({ first: "Type the text.", more: "Enter for a new line, Esc when you are done." }));

    expect(screen.queryByTitle("Selection")).toBeNull();
    expect(screen.getByText("Type the text.")).toBeDefined();

    act(() => useTypingStore.getState().tell(null));

    expect(screen.getByTitle("Selection")).toBeDefined();
  });

  it("should say what a tool draws that is taken up, in the place of what is selected", () => {
    render(<StatusBar />);

    act(() => addNewTextDraw(ETextDrawKind.SPRITE));

    expect(screen.getByTitle("Selection")).toBeDefined();

    act(() => useToolStore.getState().take(ETextDrawKind.BOX));

    expect(screen.queryByTitle("Selection")).toBeNull();
    expect(screen.getByText("Drag to draw a box.")).toBeDefined();

    act(() => useToolStore.getState().take(null));

    expect(screen.queryByText("Drag to draw a box.")).toBeNull();
  });

  it("should say how many are selected, when any is", () => {
    render(<StatusBar />);

    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    expect(screen.getByRole("status").textContent).toBe("2 TextDraws, 1 selected");

    act(() => void runCommand(ECommand.SELECT_ALL));

    expect(screen.getByRole("status").textContent).toBe("2 TextDraws, 2 selected");

    act(() => void runCommand(ECommand.DESELECT));

    expect(screen.getByRole("status").textContent).toBe("2 TextDraws");
  });

  it("should count the issues of the document, in a button that shows them", () => {
    render(<StatusBar />);

    expect(screen.getByRole("button", { name: "No issues" })).toBeDefined();
  });

  it("should say which version the editor is", () => {
    render(<StatusBar />);

    expect(screen.getByText(/^v\d+\.\d+\.\d+$/)).toBeDefined();
  });

  it("should leave the zoom to the top bar", () => {
    render(<StatusBar />);

    expect(screen.queryByTitle("Zoom")).toBeNull();
    expect(screen.queryByText("100%")).toBeNull();
  });

  it("should show where the pointer is on the game's screen while it is over the stage, and not otherwise", () => {
    render(<StatusBar />);

    expect(screen.queryByTitle("Cursor position, in canvas units")).toBeNull();

    act(() => useCursorStore.getState().move({ x: 960, y: 540 }));

    expect(screen.getByTitle("Cursor position, in canvas units").textContent).toBe("X 320.0Y 224.0 units");
    expect(screen.getByTitle("Cursor position, in pixels of the target screen").textContent).toBe("X 960Y 540 px");
  });

  it("should say whether everything is saved", () => {
    render(<StatusBar />);

    expect(document.querySelector("[data-slot=save-status]")?.textContent).toBe("Saved");

    act(() => useProjectStore.getState().report(ESaveStatus.SAVING));

    expect(document.querySelector("[data-slot=save-status]")?.textContent).toBe("Saving");
  });

  it("should leave the count of TextDraws to be the one thing a reader is told of as it changes", () => {
    render(<StatusBar />);
    act(() => useCursorStore.getState().move({ x: 960, y: 540 }));

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");
  });
});
