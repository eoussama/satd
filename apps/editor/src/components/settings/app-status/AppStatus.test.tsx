import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { watchInstall } from "../../../core/app/install.helper.ts";
import { watchWorker } from "../../../core/app/worker.helper.ts";
import { TAKE_OVER_MESSAGE } from "../../../core/consts/worker.const.ts";
import { EOfflineStatus } from "../../../core/enums/offline-status.enum.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { FakeContainer } from "../../../test/workers.ts";
import AppStatus from "./AppStatus.tsx";



describe("what the about section says of the editor as an app", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("should say nothing while nothing is known, as in an editor that is not the published one", () => {
    const { container } = render(<AppStatus />);

    expect(container.textContent).toBe("");
  });

  it("should say that the editor works with no network once the browser keeps it", () => {
    render(<AppStatus />);
    act(() => useAppStore.getState().report(EOfflineStatus.READY));

    expect(screen.getByRole("region", { name: "The app" })).toBeDefined();
    expect(screen.getByText(/^SATD works with no network\./)).toBeDefined();
    expect(screen.queryAllByRole("button")).toEqual([]);
  });

  it("should say that the editor opens only with a network when the browser did not keep it", () => {
    render(<AppStatus />);
    act(() => useAppStore.getState().report(EOfflineStatus.FAILED));

    expect(screen.getByText(/so SATD opens only with a network\.$/)).toBeDefined();
    expect(screen.queryByText(/works with no network/)).toBeNull();
    expect(screen.queryAllByRole("button")).toEqual([]);
  });

  it("should say that a new version is ready, and ask the worker that waits to take over from its button", async () => {
    const workers = new FakeContainer();

    vi.stubEnv("PROD", true);
    vi.stubGlobal("navigator", { serviceWorker: workers });
    workers.serve();

    const stop = watchWorker();

    render(<AppStatus />);
    await act(async () => new Promise(resolve => setTimeout(resolve)));

    expect(screen.queryByText("A new version is ready")).toBeNull();

    act(() => {
      workers.registration.begin();
      workers.registration.finish();
    });

    expect(screen.getByText("A new version is ready")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Reload into the new version" }));

    await vi.waitFor(() => expect(workers.registration.waiting?.messages).toEqual([TAKE_OVER_MESSAGE]));

    stop();
  });

  it("should offer to install the editor only while the browser offers to, and have the browser ask from its button", async () => {
    const prompt = vi.fn(async () => ({ outcome: "accepted" }));
    const stop = watchInstall();

    render(<AppStatus />);

    expect(screen.queryByRole("button", { name: "Install SATD" })).toBeNull();

    act(() => void window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt })));

    expect(screen.getByText("As an app, with a window and an icon of its own.")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Install SATD" }));
    await vi.waitFor(() => expect(prompt).toHaveBeenCalledTimes(1));

    expect(screen.queryByRole("button", { name: "Install SATD" })).toBeNull();

    stop();
  });
});
