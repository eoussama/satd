import { createDocument, createTextDraw } from "@satd/model";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { loadParts, readCode } from "../../../test/code.ts";
import ScriptView from "./ScriptView.tsx";



describe("the exported code with what it is made with", () => {
  it("should load the field once it shows, and hand it what it is asked for", async () => {
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "clock" })] }));
    render(<ScriptView shown selects />);

    expect(screen.queryByRole("textbox")).toBeNull();

    await loadParts();

    expect(readCode("Exported code")).toContain("clock = TextDrawCreate(");
  });
});
