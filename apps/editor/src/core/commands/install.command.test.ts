import { afterEach, describe, expect, it, vi } from "vitest";

import { useAppStore } from "../../state/app.state.ts";
import { watchInstall } from "../app/install.helper.ts";
import { KEYMAP } from "../consts/keymap.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { runCommand } from "./command.helper.ts";
import { installCommand } from "./install.command.ts";



describe("the install command", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should not be available until the browser offers to install the editor", () => {
    expect(installCommand.isAvailable()).toBe(false);
    expect(runCommand(ECommand.INSTALL)).toBe(false);
  });

  it("should have the browser ask the user once it offers to, and no longer be available from then on", async () => {
    const prompt = vi.fn(async () => ({ outcome: "accepted" }));
    const stop = watchInstall();

    window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt }));

    expect(installCommand.isAvailable()).toBe(true);
    expect(runCommand(ECommand.INSTALL)).toBe(true);

    await vi.waitFor(() => expect(prompt).toHaveBeenCalledTimes(1));

    expect(installCommand.isAvailable()).toBe(false);

    stop();
  });

  it("should not be available in a window that is the app's own", () => {
    const stop = watchInstall();

    vi.spyOn(window, "matchMedia").mockImplementation(() => ({ matches: true }) as MediaQueryList);
    window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: vi.fn() }));

    expect(installCommand.isAvailable()).toBe(false);

    stop();
  });

  it("should follow what the app store says of the browser's offer", () => {
    useAppStore.getState().offer(true);

    expect(installCommand.isAvailable()).toBe(true);

    useAppStore.getState().offer(false);

    expect(installCommand.isAvailable()).toBe(false);
  });

  it("should start with no shortcut, which the user gives it like any other command", () => {
    expect(installCommand.shortcuts).toEqual([]);
    expect(KEYMAP.some(binding => binding.command === ECommand.INSTALL)).toBe(false);
    expect(installCommand.whileTyping).toBe(false);
    expect(installCommand.repeats).toBe(false);
  });
});
