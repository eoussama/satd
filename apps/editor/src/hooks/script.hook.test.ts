import { createDocument, createTextDraw } from "@satd/model";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../state/document.state.ts";
import { useScriptStore } from "../state/script.state.ts";
import { useScript } from "./script.hook.ts";



describe("useScript", () => {
  it("should have the code written while it is shown, and let go of it otherwise", () => {
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "Clock" })] }));

    const { rerender, unmount } = renderHook(({ shown }) => useScript(shown), { initialProps: { shown: false } });

    expect(useScriptStore.getState().script).toBeNull();

    rerender({ shown: true });

    expect(useScriptStore.getState().script?.code).toContain("Clock = TextDrawCreate(");

    rerender({ shown: false });

    expect(useScriptStore.getState().script).toBeNull();

    rerender({ shown: true });
    unmount();

    expect(useScriptStore.getState().script).toBeNull();
  });
});
