import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import * as files from "../file/file.helper.ts";
import { downloadAsPawnCommand } from "./download-as-pawn.command.ts";



describe("the download as Pawn command", () => {
  it("should download the code of the document, whatever has the focus, once there is some", async () => {
    const download = vi.spyOn(files, "downloadFile").mockReturnValue();

    expect(downloadAsPawnCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] }));

    expect(downloadAsPawnCommand.isAvailable()).toBe(true);
    expect(downloadAsPawnCommand.whileTyping).toBe(true);

    downloadAsPawnCommand.run();

    await vi.waitFor(() => expect(download).toHaveBeenCalled());
    expect(download).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ extension: ".pwn" }), "Bank.pwn", expect.stringContaining("a = TextDrawCreate("));
    download.mockRestore();
  });
});
