import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import * as file from "../export/file.helper.ts";
import { copyAsPawnCommand } from "./copy-as-pawn.command.ts";



describe("the copy as Pawn command", () => {
  it("should copy the code of the document, whatever has the focus, once there is some", () => {
    const run = vi.spyOn(file, "copyScript").mockResolvedValue();

    expect(copyAsPawnCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] }));

    expect(copyAsPawnCommand.isAvailable()).toBe(true);
    expect(copyAsPawnCommand.whileTyping).toBe(true);

    copyAsPawnCommand.run();

    expect(run).toHaveBeenCalledOnce();
    run.mockRestore();
  });
});
