import { closeSearchPanel, openSearchPanel } from "@codemirror/search";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createCodeField } from "./field.helper.ts";



let view: EditorView;

/**
 * @description
 * Press Escape on something, as the browser tells of it
 *
 * @param target - What has the focus
 */
function escape(target: Element): void {
  target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true, cancelable: true }));
}

describe("the editor of code", () => {
  beforeEach(() => {
    view = new EditorView({ parent: document.body, state: EditorState.create({ doc: "a\nb\n", extensions: [createCodeField({ label: "Code", description: "Any code" })] }) });
  });

  afterEach(() => {
    view.destroy();
  });

  it("should have a name and what is said of it, and be no place to check the spelling in", () => {
    expect(view.contentDOM.getAttribute("aria-label")).toBe("Code");
    expect(view.contentDOM.getAttribute("aria-description")).toBe("Any code");
    expect(view.contentDOM.getAttribute("spellcheck")).toBe("false");
  });

  it("should keep an Escape that closes the search to itself, and leave any other to what it stands in", () => {
    const onKeyDown = vi.fn();

    document.addEventListener("keydown", onKeyDown);
    openSearchPanel(view);
    escape(view.contentDOM);

    expect(view.dom.querySelector(".cm-search")).toBeNull();
    expect(onKeyDown).not.toHaveBeenCalled();

    escape(view.contentDOM);
    document.removeEventListener("keydown", onKeyDown);

    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it("should have what is pressed in the search say that the Tab key stops at it, each time it opens", () => {
    for (let time = 0; time < 2; time++) {
      openSearchPanel(view);

      const controls = [...view.dom.querySelectorAll(".cm-search :is(button, [type=checkbox])")];

      expect(controls.length).toBeGreaterThan(5);
      expect(controls.filter(control => control.getAttribute("tabindex") !== "0")).toEqual([]);

      closeSearchPanel(view);
    }
  });

  it("should take what is pasted and cut while it has the focus alone, wherever the browser says that is done", () => {
    const clipboardData = { getData: () => "pasted", setData: vi.fn(), clearData: vi.fn(), files: [] };
    const send = (type: string): Event => {
      const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { clipboardData });

      view.contentDOM.dispatchEvent(event);

      return event;
    };

    expect(send("paste").defaultPrevented).toBe(true);
    expect(send("cut").defaultPrevented).toBe(true);
    expect(view.state.doc.toString()).toBe("a\nb\n");

    view.focus();

    const dispatch = vi.spyOn(view, "dispatch").mockImplementation(() => {});

    send("paste");

    expect(dispatch).toHaveBeenCalledOnce();
  });
});
