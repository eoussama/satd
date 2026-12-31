import { createDocument } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { hashContent } from "./content.helper.ts";
import { createNewProject } from "./new.helper.ts";
import { createProject, parseProject, serializeProject } from "./project.helper.ts";



describe("a new project", () => {
  it("should be written as one was before the settings said a server and a background, with the same hash, while they say what they come with", () => {
    const before = createProject(createDocument({ name: "Untitled" }));
    const project = createNewProject("Untitled");

    expect(serializeProject(project)).toBe(serializeProject(before));
    expect(hashContent(project)).toBe(hashContent(before));
    expect(project.editor).toMatchObject({ background: null, export: null });
  });

  it("should say the server and the picture the settings say, in fields every version of the editor has", () => {
    useSettingsStore.getState().setEditor({ server: EPawnTarget.SAMP, scene: "desert" });

    const project = createNewProject("Bank");
    const [, read] = parseProject(serializeProject(project));

    expect(project.document).toEqual(createDocument({ name: "Bank" }));
    expect(project.editor.background).toEqual({ kind: EBackground.PICTURE, color: DEFAULT_BACKGROUND.color, scene: "desert" });
    expect(project.editor.export).toEqual({ ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, target: EPawnTarget.SAMP } });
    expect(Object.keys(project.editor)).toEqual(Object.keys(createProject(createDocument({ name: "Bank" })).editor));
    expect(read).toEqual(project);
  });

  it("should say each of the two by itself", () => {
    useSettingsStore.getState().setEditor({ scene: "base" });

    expect(createNewProject("A").editor).toMatchObject({ background: { scene: "base" }, export: null });

    useSettingsStore.getState().setEditor({ server: EPawnTarget.SAMP, scene: null });

    expect(createNewProject("B").editor).toMatchObject({ background: null, export: { pawn: { target: EPawnTarget.SAMP } } });
  });
});
