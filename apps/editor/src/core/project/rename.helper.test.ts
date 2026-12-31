import { undoLabel } from "@satd/history";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { renameProject, toProjectWord } from "./rename.helper.ts";



/** What says that the project that is on is a prefab */
const MARK = { version: 1000, shaped: 1000, origin: { x: 0, y: 0 } };

describe("renaming what is on", () => {
  it("should be a step called as the File menu calls it, for a project and for a prefab", () => {
    renameProject("Speedometer");

    expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer");
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename project");

    useProjectStore.setState({ prefab: MARK });
    renameProject("Button");

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename prefab");
  });

  it("should tell a prefab from a project", () => {
    expect(toProjectWord({ prefab: null })).toBe("project");
    expect(toProjectWord({ prefab: MARK })).toBe("prefab");
  });
});
