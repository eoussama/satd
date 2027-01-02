import { afterEach, describe, expect, it, vi } from "vitest";

import { onceNear } from "./near.ts";



describe("onceNear", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("should do it at once in a browser that cannot tell", () => {
    vi.stubGlobal("IntersectionObserver", undefined);

    const act = vi.fn();

    onceNear(document.createElement("i"), act);

    expect(act).toHaveBeenCalledTimes(1);
  });

  it("should do it once, as soon as the element is near, and not at all once it is no longer waited for", () => {
    const watching = new Set<(entries: ReadonlyArray<{ isIntersecting: boolean }>) => void>();
    const say = (isIntersecting: boolean): void => [...watching].forEach(tell => tell([{ isIntersecting }]));

    vi.stubGlobal("IntersectionObserver", class {
      private readonly tell: (entries: ReadonlyArray<{ isIntersecting: boolean }>) => void;

      public constructor(tell: (entries: ReadonlyArray<{ isIntersecting: boolean }>) => void) {
        this.tell = tell;
      }

      public observe(): void {
        watching.add(this.tell);
      }

      public disconnect(): void {
        watching.delete(this.tell);
      }
    });

    const [act, never] = [vi.fn(), vi.fn()];

    onceNear(document.createElement("i"), act);
    onceNear(document.createElement("i"), never)();
    say(false);

    expect(act).not.toHaveBeenCalled();

    say(true);
    say(true);

    expect(act).toHaveBeenCalledTimes(1);
    expect(never).not.toHaveBeenCalled();
  });
});
