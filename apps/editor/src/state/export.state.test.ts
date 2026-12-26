import { EPawnTarget } from "@satd/pawn";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_EXPORT_SETTINGS } from "../core/consts/export.const.ts";
import { EReach } from "../core/enums/reach.enum.ts";
import { useExportStore } from "./export.state.ts";



describe("the export store", () => {
  it("should start with a project that is exported as every new one is", () => {
    expect(useExportStore.getState().settings).toBe(DEFAULT_EXPORT_SETTINGS);
  });

  it("should change the options it is given, and leave the others", () => {
    const { setPawn, setPicture } = useExportStore.getState();

    setPawn({ target: EPawnTarget.SAMP });
    setPawn({ functions: true });
    setPicture({ scale: 2 });

    expect(useExportStore.getState().settings).toEqual({
      ...DEFAULT_EXPORT_SETTINGS,
      pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, target: EPawnTarget.SAMP, functions: true },
      picture: { scale: 2, background: true, hud: false },
    });
  });

  it("should take how a project that is opened is exported, and let go of it for one that says nothing", () => {
    const settings = { ...DEFAULT_EXPORT_SETTINGS, picture: { scale: 4, background: false, hud: false } };

    useExportStore.getState().open(settings);

    expect(useExportStore.getState().settings).toBe(settings);

    useExportStore.getState().open(null);

    expect(useExportStore.getState().settings).toBe(DEFAULT_EXPORT_SETTINGS);
  });

  it("should have pictures be of all of the screen, until it is told otherwise and again for the next project", () => {
    expect(useExportStore.getState().area).toBe(EReach.ALL);

    useExportStore.getState().setArea(EReach.SELECTED);

    expect(useExportStore.getState().area).toBe(EReach.SELECTED);

    useExportStore.getState().open(null);

    expect(useExportStore.getState().area).toBe(EReach.ALL);
  });

  it("should remember what is read of imported code beside what it remembers already", () => {
    const { remember } = useExportStore.getState();
    const [first, second] = [{ setters: [], arguments: {} }, { setters: [], arguments: {} }];

    remember({ a: first });
    remember({ b: second });

    expect(useExportStore.getState().settings.read).toEqual({ a: first, b: second });
  });

  it("should let go of what was read of some TextDraws, and tell no listener when it knows nothing of them", () => {
    const { remember, forget } = useExportStore.getState();
    const kept = { setters: [], arguments: {} };

    remember({ a: { setters: [], arguments: {} }, b: kept });
    forget(["a", "z"]);

    expect(useExportStore.getState().settings.read).toEqual({ b: kept });

    const { settings } = useExportStore.getState();

    forget(["a"]);

    expect(useExportStore.getState().settings).toBe(settings);
  });

  it("should tell no listener when there is nothing to remember", () => {
    const listener = vi.fn();
    const unsubscribe = useExportStore.subscribe(listener);

    useExportStore.getState().remember({});
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
