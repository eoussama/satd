import type { ILiveScript, IScriptNote } from "../core/types/script.type.ts";

import { ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS } from "../core/consts/export.const.ts";
import { EReach } from "../core/enums/reach.enum.ts";
import { useScriptStore } from "./script.state.ts";



const SCRIPT: ILiveScript = { code: "", issues: [], added: null, renamed: 0, places: new Map(), defined: new Map(), textdraws: [], design: [], groups: [], palettes: [], prefabs: [], settings: DEFAULT_EXPORT_SETTINGS, hoverColor: 0xFFD166FF, project: "one", picked: null };

const NOTE: IScriptNote = { id: "a", name: "my td", severity: ESeverity.WARNING, message: "It is exported as my_td." };

describe("the store of the code", () => {
  it("should start with none, and with every TextDraw to be written", () => {
    expect(useScriptStore.getState()).toMatchObject({ reach: EReach.ALL, script: null, notes: [], isBehind: false });
  });

  it("should take the code, which is behind the document no more", () => {
    useScriptStore.getState().wait(true);

    expect(useScriptStore.getState().isBehind).toBe(true);

    useScriptStore.getState().take(SCRIPT, [NOTE]);

    expect(useScriptStore.getState()).toMatchObject({ script: SCRIPT, notes: [NOTE], isBehind: false });
  });

  it("should keep the very list of what could not be written while it says the same, so that nothing renders with every move of a drag", () => {
    useScriptStore.getState().take(SCRIPT, [NOTE]);

    const { notes } = useScriptStore.getState();

    useScriptStore.getState().take({ ...SCRIPT }, [{ ...NOTE }]);

    expect(useScriptStore.getState().notes).toBe(notes);

    useScriptStore.getState().take({ ...SCRIPT }, [{ ...NOTE, name: "your td" }]);

    expect(useScriptStore.getState().notes).not.toBe(notes);
  });

  it("should let go of the code and not of what is to be written of the document", () => {
    useScriptStore.getState().setReach(EReach.SELECTED);
    useScriptStore.getState().take(SCRIPT, [NOTE]);
    useScriptStore.getState().drop();

    expect(useScriptStore.getState()).toMatchObject({ reach: EReach.SELECTED, script: null, notes: [], isBehind: false });
  });

  it("should tell nobody of what is so already", () => {
    let told = 0;
    const stop = useScriptStore.subscribe(() => told++);

    useScriptStore.getState().setReach(EReach.ALL);
    useScriptStore.getState().wait(false);
    stop();

    expect(told).toBe(0);
  });
});
