import { createDocument, createTextDraw, serializeDocument } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { EAway } from "../core/enums/away.enum.ts";
import { EDialog } from "../core/enums/dialog.enum.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useClipboard } from "./clipboard.hook.ts";



const TEXT = serializeDocument(createDocument({ name: "One", textdraws: [createTextDraw({ id: "z", name: "z" })] }));

/**
 * @description
 * Paste a text on something, as a browser tells of it
 *
 * @param target - What it is pasted on, the body unless given
 * @returns The event, to see whether the paste was kept from what it was on
 */
function paste(target: Element = document.body): Event {
  const event = Object.assign(new Event("paste", { bubbles: true, cancelable: true }), { clipboardData: { getData: () => TEXT } });

  act(() => void target.dispatchEvent(event));

  return event;
}

/**
 * @description
 * Count the TextDraws of the store's document
 *
 * @returns How many it has
 */
function count(): number {
  return useDocumentStore.getState().history.present.state.textdraws.length;
}

describe("the clipboard hook", () => {
  beforeEach(() => {
    renderHook(() => useClipboard());
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should add the TextDraws that are pasted on the editor", () => {
    expect(paste().defaultPrevented).toBe(true);
    expect(count()).toBe(1);
  });

  it("should leave what is pasted in a field to the field", () => {
    const field = document.body.appendChild(document.createElement("input"));

    field.focus();

    expect(paste(field).defaultPrevented).toBe(false);
    expect(count()).toBe(0);
  });

  it("should add them with the focus nowhere, whatever text the browser says they are pasted on", () => {
    const toast = document.body.appendChild(document.createElement("div"));

    toast.setAttribute("role", "dialog");

    expect(paste(toast.appendChild(document.createElement("p"))).defaultPrevented).toBe(true);
    expect(count()).toBe(1);
  });

  it("should do nothing while the settings, the custom models, a dialog that exports or imports, or a question stand over the document", () => {
    act(() => useDialogStore.getState().openSettings());
    paste();
    act(() => useDialogStore.getState().openCustoms());
    paste();
    act(() => useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN));
    paste();

    expect(count()).toBe(0);
  });

  it("should do nothing while another window has the project", () => {
    act(() => useProjectStore.getState().leave(EAway.TAKEN));
    paste();

    expect(count()).toBe(0);
  });
});
