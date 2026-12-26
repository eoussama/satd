import { afterEach, describe, expect, it, vi } from "vitest";

import { hasOnlyShown, isOnlyShown, putShownBack, setOnlyShown, showOnly } from "./shown.helper.ts";



describe("what only shows", () => {
  afterEach(() => setOnlyShown(null));

  it("should be there until it is put back, which is done by whoever cannot wait for the end", () => {
    const putBack = vi.fn(() => setOnlyShown(null));

    putShownBack();

    expect(hasOnlyShown()).toBe(false);

    setOnlyShown(putBack);

    expect(hasOnlyShown()).toBe(true);

    putShownBack();
    putShownBack();

    expect(putBack).toHaveBeenCalledOnce();
    expect(hasOnlyShown()).toBe(false);
  });

  it("should be told from what is set while it is shown or put back, and not after", () => {
    const heard: Array<boolean> = [];

    showOnly(() => heard.push(isOnlyShown()));
    heard.push(isOnlyShown());

    expect(heard).toEqual([true, false]);
  });
});
