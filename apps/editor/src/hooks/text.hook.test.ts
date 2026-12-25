import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EPanel } from "../core/enums/panel.enum.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useSheetStore } from "../state/sheet.state.ts";
import { useText } from "./text.hook.ts";



describe("useText", () => {
  it("should have the document written as text once the panel is opened", async () => {
    renderHook(() => useText());
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    await waitFor(() => expect(useSheetStore.getState().said?.reading.source).toBe("@name \"Untitled\";\n"));
  });
});
