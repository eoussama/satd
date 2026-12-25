import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAppStore } from "../../state/app.state.ts";
import { isStandalone, promptInstall, watchInstall } from "./install.helper.ts";



let stop: () => void;

/**
 * @description
 * Have the browser offer to install the editor
 *
 * @param prompt - What taking the offer up does
 * @returns The offer, as the window was told of it
 */
function offerInstall(prompt: () => Promise<unknown> = async () => ({ outcome: "accepted" })): Event {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt });

  window.dispatchEvent(event);

  return event;
}

/**
 * @description
 * Have the window be the app's own, or a tab of the browser
 *
 * @param standalone - Whether the window is the app's own
 */
function standIn(standalone: boolean): void {
  vi.spyOn(window, "matchMedia").mockImplementation(query => ({ matches: standalone && query === "(display-mode: standalone)" }) as MediaQueryList);
}

describe("installing the editor", () => {
  beforeEach(() => {
    stop = watchInstall();
  });

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
  });

  it("should not be offered until the browser offers it", () => {
    expect(useAppStore.getState().installable).toBe(false);
  });

  it("should be offered once the browser offers it, which is kept from offering it in its own way", () => {
    const event = offerInstall();

    expect(useAppStore.getState().installable).toBe(true);
    expect(event.defaultPrevented).toBe(true);
  });

  it("should not be offered in a window that is the app's own", () => {
    standIn(true);
    offerInstall();

    expect(isStandalone()).toBe(true);
    expect(useAppStore.getState().installable).toBe(false);
  });

  it("should tell a tab of the browser from a window of the app", () => {
    standIn(false);

    expect(isStandalone()).toBe(false);
  });

  it("should have the browser ask the user when the offer is taken up, once", async () => {
    const prompt = vi.fn(async () => ({ outcome: "dismissed" }));

    offerInstall(prompt);
    await promptInstall();
    await promptInstall();

    expect(prompt).toHaveBeenCalledTimes(1);
    expect(useAppStore.getState().installable).toBe(false);
  });

  it("should be offered again when the browser offers it again, after the user said no", async () => {
    const again = vi.fn(async () => ({ outcome: "accepted" }));

    offerInstall();
    await promptInstall();
    offerInstall(again);

    expect(useAppStore.getState().installable).toBe(true);

    await promptInstall();

    expect(again).toHaveBeenCalledTimes(1);
  });

  it("should no longer be offered once the editor is installed", async () => {
    const prompt = vi.fn(async () => ({ outcome: "accepted" }));

    offerInstall(prompt);
    window.dispatchEvent(new Event("appinstalled"));

    expect(useAppStore.getState().installable).toBe(false);

    await promptInstall();

    expect(prompt).not.toHaveBeenCalled();
  });

  it("should do nothing when there is no offer to take up, and not fail when the browser refuses to ask", async () => {
    await expect(promptInstall()).resolves.toBeUndefined();

    offerInstall(async () => {
      throw new DOMException("The prompt() method must be called with a user gesture", "NotAllowedError");
    });

    await expect(promptInstall()).resolves.toBeUndefined();
    expect(useAppStore.getState().installable).toBe(false);
  });

  it("should take no offer once it is no longer watched, and let go of the one it kept", async () => {
    const prompt = vi.fn(async () => ({ outcome: "accepted" }));

    offerInstall(prompt);
    stop();

    expect(useAppStore.getState().installable).toBe(false);

    await promptInstall();
    offerInstall();

    expect(prompt).not.toHaveBeenCalled();
    expect(useAppStore.getState().installable).toBe(false);
  });
});
