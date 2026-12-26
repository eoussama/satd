import { createDocument, createTextDraw, EFont, EIssueCode, ESeverity, MAX_TEXT_LENGTH, MAX_TEXTURES } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { usePreviewStore } from "../../state/preview.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { leaveFor } from "../../test/tabs.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EPreviewIssue } from "../enums/preview-issue.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { EScriptIssue } from "../enums/script-issue.enum.ts";
import { ETextIssue } from "../enums/text-issue.enum.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { watchIssues } from "./validation.helper.ts";



/**
 * @description
 * Add a TextDraw to the document, as one step
 *
 * @param id - The id of the TextDraw, which is its name too
 * @param text - Its text
 */
function add(id: string, text: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, text })));
}

/**
 * @description
 * Read the rules the issues of the store break
 *
 * @returns The code of each issue
 */
function codes(): Array<string> {
  return useIssuesStore.getState().issues.map(issue => issue.code);
}

describe("watching the document for issues", () => {
  let stop: () => void = () => {};

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("should validate the document as it is when the watching starts, at once", () => {
    add("a", "*");
    stop = watchIssues(150);

    expect(codes()).toEqual([EIssueCode.LEADING_ASTERISK]);
  });

  it("should find what the includes of a script have already too, as soon as those names are there", async () => {
    add("main", "Bank");
    stop = watchIssues(150);
    await vi.waitFor(() => expect(codes()).toEqual([EIssueCode.INVALID_NAME]));

    useDocumentStore.getState().change("Rename", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, name: "title" })) }));
    vi.advanceTimersByTime(150);

    expect(codes()).toEqual([]);
  });

  it("should validate a moment after the document changes, and not as it changes", () => {
    stop = watchIssues(150);
    add("a", "*");

    expect(codes()).toEqual([]);

    vi.advanceTimersByTime(149);

    expect(codes()).toEqual([]);

    vi.advanceTimersByTime(1);

    expect(codes()).toEqual([EIssueCode.LEADING_ASTERISK]);
  });

  it("should say what the script a TextDraw came from computes, for as long as an export writes it back", () => {
    useExportStore.getState().remember({ a: { setters: [], arguments: { text: { source: "GetIcon()", value: "_" } } } });
    useDocumentStore.getState().change("Import from Pawn", document => addTextDraw(document, createTextDraw({ id: "a", name: "a", font: EFont.SPRITE })));
    stop = watchIssues(150);

    expect(codes()).toEqual([EScriptIssue.COMPUTED]);

    useExportStore.getState().setPawn({ keepsArguments: false });
    vi.advanceTimersByTime(150);

    expect(codes()).toEqual([EIssueCode.SPRITE_WITHOUT_COLON]);
  });

  it("should wait a drag on the canvas out, however long it rests", () => {
    stop = watchIssues(150);
    useToolStore.getState().hold(useDocumentStore.getState());
    add("a", "*");
    vi.advanceTimersByTime(1000);

    expect(codes()).toEqual([]);

    useToolStore.getState().hold(null);
    vi.advanceTimersByTime(150);

    expect(codes()).toEqual([EIssueCode.LEADING_ASTERISK]);
  });

  it("should start the wait anew with every change, and validate once when they stop", () => {
    const report = vi.spyOn(useIssuesStore.getState(), "report");

    stop = watchIssues(150);
    report.mockClear();
    add("a", "*");
    vi.advanceTimersByTime(100);
    add("b", "{FF0000}");
    vi.advanceTimersByTime(100);

    expect(report).not.toHaveBeenCalled();

    vi.advanceTimersByTime(50);

    expect(report).toHaveBeenCalledTimes(1);
    expect(codes()).toEqual([EIssueCode.LEADING_ASTERISK, EIssueCode.EMBEDDED_COLOR]);
  });

  it("should have no issue left once what was wrong is fixed, or undone", () => {
    stop = watchIssues(150);
    add("a", "*");
    vi.advanceTimersByTime(150);
    useDocumentStore.getState().undo();
    vi.advanceTimersByTime(150);

    expect(codes()).toEqual([]);
  });

  it("should not validate for what changes neither the document nor what the game is shown: the selection, and what is locked", () => {
    add("a", "Score");
    stop = watchIssues(150);

    const report = vi.spyOn(useIssuesStore.getState(), "report");

    useDocumentStore.getState().select(["a"]);
    useDocumentStore.getState().setLocked(["a"], true);
    vi.advanceTimersByTime(1000);

    expect(report).not.toHaveBeenCalled();
  });

  it("should validate a text as it is written, and list what is good to know of it after what is wrong", () => {
    add("long", `${"x".repeat(MAX_TEXT_LENGTH)}   `);
    add("empty", " ");
    add("b", "*");
    stop = watchIssues(150);

    expect(useIssuesStore.getState().issues.map(({ code, severity, textdrawId }) => [textdrawId, code, severity])).toEqual([
      ["b", EIssueCode.LEADING_ASTERISK, ESeverity.ERROR],
      ["long", ETextIssue.SPACE_AT_END, null],
      ["empty", ETextIssue.NOTHING_IN_IT, null],
    ]);
    expect([...useIssuesStore.getState().severities]).toEqual([["b", ESeverity.ERROR]]);
  });

  it("should give up on a validation that was waiting once it is stopped", () => {
    stop = watchIssues(150);
    add("a", "*");
    stop();
    vi.advanceTimersByTime(1000);

    expect(codes()).toEqual([]);
  });

  describe("what only the layout knows", () => {
    /**
     * @description
     * Fill the document with more sprites than the game has texture slots
     *
     * @param extra - How many more
     */
    function fill(extra: number): void {
      const textdraws = Array.from({ length: MAX_TEXTURES + extra }, (_, index) => createTextDraw({ id: `s${index}`, name: `s${index}`, font: EFont.SPRITE, text: "hud:radardisc" }));

      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws }));
    }

    it("should tell, after what the model says, which pictures the game has no texture slot left for", () => {
      fill(2);
      stop = watchIssues(150);

      const { issues } = useIssuesStore.getState();

      expect(issues.map(issue => [issue.code, issue.textdrawId === null])).toEqual([
        [EIssueCode.TOO_MANY_TEXTURES, true],
        [EIssueCode.TOO_MANY_TEXTURES, false],
        [EIssueCode.TOO_MANY_TEXTURES, false],
      ]);
      expect(issues.at(-1)?.message).toContain("draws it as text");
    });

    it("should validate again when a TextDraw is hidden or shown again, which changes what the game has slots for", () => {
      fill(1);
      stop = watchIssues(150);

      expect(codes()).toHaveLength(2);

      useDocumentStore.getState().setHidden(["s0"], true);
      vi.advanceTimersByTime(150);

      expect(useIssuesStore.getState().issues.filter(issue => issue.textdrawId !== null)).toEqual([]);

      useDocumentStore.getState().setHidden(["s0"], false);
      vi.advanceTimersByTime(150);

      expect(useIssuesStore.getState().issues.filter(issue => issue.textdrawId !== null)).toHaveLength(1);
    });
  });

  it("should tell what the user's game has to say of a model preview once it was rendered, after what the model finds", () => {
    stop = watchIssues(150);
    useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, preview: { model: 411 } })));
    vi.advanceTimersByTime(150);
    expect(codes()).toEqual([]);

    usePreviewStore.getState().note("a", { model: 411, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] });
    expect(codes()).toEqual([]);

    vi.advanceTimersByTime(150);
    expect(codes()).toEqual([EPreviewIssue.AWAY]);
  });

  it("should take what is found out of a preview during a drag once the drag ends, though the document is what it was", () => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "a", font: EFont.PREVIEW, preview: { model: 411 } })));
    stop = watchIssues(150);
    useToolStore.getState().hold(useDocumentStore.getState());
    usePreviewStore.getState().note("a", { model: 411, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] });
    vi.advanceTimersByTime(1000);

    expect(codes()).toEqual([]);

    useToolStore.getState().hold(null);
    vi.advanceTimersByTime(150);

    expect(codes()).toEqual([EPreviewIssue.AWAY]);
  });

  it("should have the issues of a project at once as it is gone back to, and find them again only once it changes", () => {
    stop = watchIssues(150);
    leaveFor(createDocument({ name: "one", textdraws: [createTextDraw({ id: "a", name: "a", text: "*" })] }));
    vi.advanceTimersByTime(150);

    const { issues } = useIssuesStore.getState();

    leaveFor(createDocument({ name: "two" }));

    expect(codes()).toEqual([]);

    vi.advanceTimersByTime(150);
    void goToTab("one");

    expect(useIssuesStore.getState().issues).toBe(issues);

    const report = vi.spyOn(useIssuesStore.getState(), "report");

    vi.advanceTimersByTime(300);

    expect(report).not.toHaveBeenCalled();

    add("b", "*");
    vi.advanceTimersByTime(150);

    expect(report).toHaveBeenCalledOnce();
  });

  it("should find the issues of a project that was left before they were found, as it is gone back to", () => {
    stop = watchIssues(150);
    leaveFor(createDocument({ name: "one", textdraws: [createTextDraw({ id: "a", name: "a", text: "*" })] }));
    leaveFor(createDocument({ name: "two" }));
    vi.advanceTimersByTime(150);
    void goToTab("one");

    expect(codes()).toEqual([]);

    vi.advanceTimersByTime(150);

    expect(codes()).toEqual([EIssueCode.LEADING_ASTERISK]);
  });
});
