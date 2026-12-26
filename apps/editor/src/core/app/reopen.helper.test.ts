import { describe, expect, it, vi } from "vitest";

import { refreshParts } from "./part.helper.ts";
import { reopenEditor } from "./reopen.helper.ts";
import { reloadIntoUpdate } from "./worker.helper.ts";



vi.mock("./part.helper.ts", () => ({ refreshParts: vi.fn(async () => {}) }));
vi.mock("./worker.helper.ts", () => ({ reloadIntoUpdate: vi.fn(async () => {}) }));

describe("opening the editor again", () => {
  it("should have the browser get what it could not first, and reload after that", async () => {
    let arrive: () => void = () => {};

    vi.mocked(refreshParts).mockReturnValueOnce(new Promise(resolve => void (arrive = resolve)));

    const reopening = reopenEditor();

    expect(reloadIntoUpdate).not.toHaveBeenCalled();

    arrive();
    await reopening;

    expect(reloadIntoUpdate).toHaveBeenCalledOnce();
  });
});
