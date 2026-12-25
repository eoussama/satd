import type { IPreviewNote } from "../core/types/preview.type.ts";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { EPreviewLack } from "../core/enums/preview-lack.enum.ts";
import { usePreviewStore } from "./preview.state.ts";



const SHOWN: IPreviewNote = { model: 411, lack: null, reasons: [] };
const AWAY: IPreviewNote = { model: 522, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] };

describe("the store of the model previews", () => {
  beforeEach(() => {
    usePreviewStore.setState(usePreviewStore.getInitialState(), true);
  });

  it("should hold what each preview came to by its TextDraw, the last one told", () => {
    const { note } = usePreviewStore.getState();

    note("a", SHOWN);
    note("b", AWAY);
    note("a", AWAY);

    expect(Array.from(usePreviewStore.getState().notes)).toEqual([["a", AWAY], ["b", AWAY]]);
  });

  it("should tell nobody of a note that says what is known already", () => {
    const { note } = usePreviewStore.getState();
    const listener = vi.fn();

    note("a", AWAY);

    const stop = usePreviewStore.subscribe(listener);

    note("a", { ...AWAY, reasons: [...AWAY.reasons] });
    expect(listener).not.toHaveBeenCalled();

    note("a", { ...AWAY, model: 521 });
    expect(listener).toHaveBeenCalledOnce();
    stop();
  });

  it("should let go of what is said of the previews that are gone, and of nothing when none is known", () => {
    const { note, forget } = usePreviewStore.getState();

    note("a", SHOWN);
    note("b", AWAY);
    forget(["a", "c"]);

    const { notes } = usePreviewStore.getState();

    expect([...notes.keys()]).toEqual(["b"]);
    forget(["a"]);
    expect(usePreviewStore.getState().notes).toBe(notes);
  });
});
