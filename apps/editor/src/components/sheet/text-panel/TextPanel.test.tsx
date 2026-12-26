import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import { showSheet } from "../../../core/panel/sheet.helper.ts";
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

    await loadParts();
    await waitFor(() => expect(readCode("Text of the document")).toBe("@name \"Untitled\";\n"));
  });
});
