import { createDocument, createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { EPanel } from "../../../core/enums/panel.enum.ts";
import { watchSheet } from "../../../core/sheet/sync.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useSheetStore } from "../../../state/sheet.state.ts";
import SheetField from "./SheetField.tsx";



let stop: () => void;

describe("the text and what is under it", () => {
  beforeEach(() => {
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    useSheetStore.getState().open("$gold: gold;\na { color: $gold; shadow: x; }\n");
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a", color: 0xFFD700FF })] }));
    stop = watchSheet();
  });

  afterEach(() => {
    stop();
  });

  it("should tell what is wrong with it", () => {
    render(<SheetField />);

    expect(screen.getByRole("region", { name: "Problems" }).textContent).toContain("1 problem");
  });

  it("should tell what was just written into it for the user to know", async () => {
    render(<SheetField />);
    act(() => useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: 1 })) })));

    expect(await screen.findByText(/The color of a is a value of its own now/)).toBeDefined();
  });

  it("should open the picker for a color of the text, and write what is picked in its place", async () => {
    render(<SheetField />);
    fireEvent.click(document.querySelector(".cm-swatch")!);

    const white = await screen.findByRole("button", { name: /White/i });

    fireEvent.click(white);

    expect(useSheetStore.getState().said?.reading.source).toContain("$gold: #FFFFFFFF;");
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.color).toBe(0xFFFFFFFF);
  });
});
