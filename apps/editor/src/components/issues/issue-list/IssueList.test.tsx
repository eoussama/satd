import type { IEditorIssue } from "../../../core/types/issue.type.ts";

import { createTextDraw, EIssueCode, ESeverity } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { EPreviewIssue } from "../../../core/enums/preview-issue.enum.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { createCustom } from "../../../test/custom.ts";
import IssueList from "./IssueList.tsx";



const EMPTY: IEditorIssue = { code: EIssueCode.EMPTY_TEXT, severity: ESeverity.ERROR, textdrawId: "a", message: "The text is empty." };
const COLOR: IEditorIssue = { code: EIssueCode.EMBEDDED_COLOR, severity: ESeverity.WARNING, textdrawId: "b", message: "The text holds a color." };
const TEXTURES: IEditorIssue = { code: EIssueCode.TOO_MANY_TEXTURES, severity: ESeverity.WARNING, textdrawId: null, message: "There are 201 sprites and model previews." };

/**
 * @description
 * Render the list with some issues found
 *
 * @param issues - The issues the validation found
 */
function list(issues: ReadonlyArray<IEditorIssue>): void {
  act(() => useIssuesStore.getState().report(issues));
  render(<IssueList />);
}

describe("the issue list", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "Score", text: "" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "Title" })));
  });

  it("should say that there is no issue while the game takes the document as it is", () => {
    list([]);

    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("No issues")).toBeDefined();
  });

  it("should list each issue with how much it matters, the TextDraw it is with and what is wrong", () => {
    list([EMPTY, COLOR]);

    const rows = screen.getAllByRole("button");

    expect(rows.map(row => row.textContent)).toEqual(["Error: ScoreThe text is empty.", "Warning: TitleThe text holds a color."]);
    expect(rows.map(row => row.getAttribute("data-severity"))).toEqual(["error", "warning"]);
    expect(rows[0]?.querySelector("svg")?.getAttribute("data-severity")).toBe("error");
  });

  it("should part one issue from the next with a line, and have none under the last", () => {
    list([EMPTY, COLOR]);

    expect(screen.getAllByRole("button").map(row => row.classList.contains("border-b"))).toEqual([true, false]);
  });

  it("should say what is wrong in whole in a tooltip, where the row cuts it", () => {
    list([EMPTY]);

    expect(screen.getByRole("button").getAttribute("title")).toBe("The text is empty.");
  });

  it("should select the TextDraw of the issue that is clicked", () => {
    list([EMPTY, COLOR]);
    fireEvent.click(screen.getByRole("button", { name: /Title/ }));

    expect(useDocumentStore.getState().selection).toEqual(["b"]);
  });

  it("should light the issues of the selected TextDraws", () => {
    list([EMPTY, COLOR]);

    act(() => useDocumentStore.getState().select(["a"]));

    expect(screen.getByRole("button", { name: /Score/ }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("button", { name: /Title/ }).getAttribute("aria-current")).toBeNull();
  });

  it("should list an issue with the document as a whole under Document, which selects nothing", () => {
    list([TEXTURES]);

    const row = screen.getByRole<HTMLButtonElement>("button");

    expect(row.textContent).toContain("Document");
    expect(row.disabled).toBe(true);
  });

  it("should follow the issues as they are found and fixed", () => {
    list([EMPTY]);

    act(() => useIssuesStore.getState().report([EMPTY, COLOR]));

    expect(screen.getAllByRole("button")).toHaveLength(2);

    act(() => useIssuesStore.getState().report([]));

    expect(screen.getByText("No issues")).toBeDefined();
  });

  it("should call a TextDraw by the name it has now", () => {
    list([EMPTY]);

    act(() => useDocumentStore.getState().change("Rename", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, name: "Points" } : textdraw) })));

    expect(screen.getByRole("button").textContent).toContain("Points");
  });

  it("should put each row under the one before it, and render only the rows in view of thousands", () => {
    list(Array.from({ length: 2304 }, (_, index) => ({ ...EMPTY, textdrawId: `t${index}` })));

    const rows = screen.getAllByRole("button");

    expect(rows.length).toBeLessThan(20);
    expect((rows[1]?.parentElement as HTMLElement).style.top).toBe("88px");
  });

  it("should offer to give the files of a custom model on the issue that says they are missing, and on no other", () => {
    useDocumentStore.getState().change("Model", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, preview: { ...textdraw.preview, model: -2000 } })) }));
    useCustomStore.getState().open([createCustom(-2000)]);
    useCustomStore.getState().settle([{ model: -2000, isMissing: true, problem: null }]);
    list([
      { code: EPreviewIssue.LOST, severity: ESeverity.WARNING, textdrawId: "a", message: "The files of custom model -2000 are not in this browser." },
      { code: EPreviewIssue.NOTED, severity: ESeverity.WARNING, textdrawId: "a", message: "Too near." },
    ]);

    const rows = screen.getAllByRole("listitem");

    expect(within(rows[0]!).getByRole("button", { name: "Give its files" })).toBeTruthy();
    expect(within(rows[1]!).queryByRole("button", { name: "Give its files" })).toBeNull();
  });

  it("should offer to bring the game folder back on an issue that needs it, and on no other", () => {
    list([
      { code: EPreviewIssue.AWAY, severity: ESeverity.WARNING, textdrawId: "a", message: "Infernus (411) is not kept in this browser." },
      { code: EPreviewIssue.NOTED, severity: ESeverity.WARNING, textdrawId: "a", message: "No model has the number 12345." },
    ]);

    const rows = screen.getAllByRole("listitem");

    expect(within(rows[0]!).getByRole("button", { name: "Bring the folder back" })).toBeTruthy();
    expect(within(rows[1]!).queryByRole("button", { name: "Bring the folder back" })).toBeNull();
  });
});
