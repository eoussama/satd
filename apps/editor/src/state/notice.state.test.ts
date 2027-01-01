import { describe, expect, it, vi } from "vitest";

import { NOTICES_STORAGE_KEY } from "../core/consts/storage.const.ts";
import { EOutlineReason } from "../core/enums/outline-reason.enum.ts";
import { useNoticeStore } from "./notice.state.ts";



describe("the notice store", () => {
  it("should start with no notice sent away when the browser kept nothing", () => {
    expect(useNoticeStore.getState().dismissed.size).toBe(0);
  });

  it("should send a notice away, and keep that in the browser", () => {
    useNoticeStore.getState().dismiss(EOutlineReason.NO_GAME);

    expect(useNoticeStore.getState().dismissed.has(EOutlineReason.NO_GAME)).toBe(true);
    expect(useNoticeStore.getState().dismissed.has(EOutlineReason.NO_WEBGL)).toBe(false);
    expect(JSON.parse(localStorage.getItem(NOTICES_STORAGE_KEY) ?? "null")).toEqual([EOutlineReason.NO_GAME]);
  });

  it("should tell no listener of a notice that was sent away already", () => {
    useNoticeStore.getState().dismiss(EOutlineReason.NO_GAME);

    const listener = vi.fn();
    const unsubscribe = useNoticeStore.subscribe(listener);

    useNoticeStore.getState().dismiss(EOutlineReason.NO_GAME);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });

  it("should start with the notices the browser kept as sent away, and with nothing of what it kept that is no notice", async () => {
    localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify([EOutlineReason.NO_WEBGL, "something", 4]));
    vi.resetModules();
    await import("@satd/language/english");

    const { useNoticeStore: fresh } = await import("./notice.state.ts");

    expect([...fresh.getState().dismissed]).toEqual([EOutlineReason.NO_WEBGL]);
  });

  it("should start with no notice sent away when what the browser kept is no list", async () => {
    localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify({ dismissed: true }));
    vi.resetModules();
    await import("@satd/language/english");

    const { useNoticeStore: fresh } = await import("./notice.state.ts");

    expect(fresh.getState().dismissed.size).toBe(0);
  });

  it("should be sent away here too once another window kept that it was", () => {
    localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify([EOutlineReason.NO_WEBGL]));
    useNoticeStore.getState().follow();

    expect([...useNoticeStore.getState().dismissed]).toEqual([EOutlineReason.NO_WEBGL]);
  });

  it("should be kept again once the browser lost them", () => {
    useNoticeStore.getState().dismiss(EOutlineReason.NO_GAME);
    localStorage.clear();
    useNoticeStore.getState().keep();

    expect(localStorage.getItem(NOTICES_STORAGE_KEY)).toBe(JSON.stringify([EOutlineReason.NO_GAME]));
  });
});
