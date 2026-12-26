import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import { askSheetKeys, showSheet } from "../../../core/panel/sheet.helper.ts";
import { watchText } from "../../../core/sheet/engine.helper.ts";
import { loadParts, readCode } from "../../../test/code.ts";
import TextPanel from "./TextPanel.tsx";



let stop: () => void;

describe("the text beside the canvas", () => {
  beforeEach(() => {
    stop = watchText();
  });

  afterEach(() => {
    stop();
  });

  it("should load the field once it shows, with the text of the document in it", async () => {
    act(() => showSheet(ESheetTab.TEXT));
    render(<TextPanel />);

    expect(screen.queryByRole("textbox")).toBeNull();

    // Asked for with the keys, a plain field has them until the text is there.
    act(() => askSheetKeys());

    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Text of the document" }));

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "box" } });

    await loadParts();
    await waitFor(() => expect(readCode("Text of the document")).toBe("@name \"Untitled\";\nbox"));
  });
});
