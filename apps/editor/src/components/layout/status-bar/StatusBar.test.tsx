import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { runCommand } from "../../../core/commands/command.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESaveStatus } from "../../../core/enums/save-status.enum.ts";
import { useCursorStore } from "../../../state/cursor.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import StatusBar from "./StatusBar.tsx";



describe("the status bar", () => {
  it("should count no TextDraws in an empty document", () => {
    render(<StatusBar />);

    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");
  });

  it("should count the TextDraws of the document as they come and go", () => {
    render(<StatusBar />);

    act(() => void runCommand(ECommand.NEW_TEXTDRAW));
    act(() => void runCommand(ECommand.NEW_TEXTDRAW));
    act(() => useDocumentStore.getState().select([]));

    expect(screen.getByRole("status").textContent).toBe("2 TextDraws");

    act(() => useDocumentStore.getState().undo());
    act(() => useDocumentStore.getState().undo());

    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");
  });

  it("should say TextDraw for one of them", () => {
    render(<StatusBar />);

    act(() => void runCommand(ECommand.NEW_TEXTDRAW));
    act(() => useDocumentStore.getState().select([]));

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw");
  });

  it("should say how many are selected, when any is", () => {
    render(<StatusBar />);

    act(() => void runCommand(ECommand.NEW_TEXTDRAW));
    act(() => void runCommand(ECommand.NEW_TEXTDRAW));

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

  it("should show the zoom, and follow it", () => {
    render(<StatusBar />);

    expect(screen.getByTitle("Zoom").textContent).toBe("100%");

    act(() => useViewStore.getState().zoomTo(0.4712));

    expect(screen.getByTitle("Zoom").textContent).toBe("47%");
  });

  it("should show where the pointer is on the game's screen while it is over the stage, and not otherwise", () => {
    render(<StatusBar />);

    expect(screen.queryByTitle("Cursor position, in canvas units")).toBeNull();

    act(() => useCursorStore.getState().move({ x: 960, y: 540 }));

    expect(screen.getByTitle("Cursor position, in canvas units").textContent).toBe("X 320.0Y 224.0");
    expect(screen.getByTitle("Cursor position, in pixels of the target screen").textContent).toBe("960, 540 px");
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
