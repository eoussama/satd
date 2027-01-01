import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TIP_STORAGE_KEY } from "../../../core/consts/storage.const.ts";
import TipLink from "./TipLink.tsx";



describe("a link to leave a tip", () => {
  beforeEach(() => {
    render(<TipLink className="underline">Leave a tip</TipLink>);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("should go to the page for it, as any link to the web does", () => {
    const link = screen.getByRole<HTMLAnchorElement>("link", { name: "Leave a tip" });

    expect([link.href, link.target, link.className]).toEqual(["https://to.ouss.es/tip", "_blank", "underline"]);
  });

  it("should have it noted that it was followed, by a click and by the wheel of the mouse, and by nothing else", () => {
    // The link itself is kept from opening: a test asks nothing of the web.
    window.addEventListener("click", event => event.preventDefault(), { once: true });

    const link = screen.getByRole("link");

    fireEvent(link, new MouseEvent("auxclick", { button: 2, bubbles: true, cancelable: true }));

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toBeNull();

    fireEvent(link, new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }));

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toContain("tippedAt");

    localStorage.clear();
    fireEvent.click(link);

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toContain("tippedAt");
  });

  it("should have nothing noted where it opens nothing for want of a network", () => {
    vi.stubGlobal("navigator", { onLine: false });
    fireEvent.click(screen.getByRole("link"));

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toBeNull();
  });
});
