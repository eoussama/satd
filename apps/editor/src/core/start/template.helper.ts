import type { ITemplate } from "@satd/template";
import type { ITemplateChoice } from "../types/template.type.ts";

import { t } from "@satd/language";
import { colorSheet } from "@satd/template";
import { useProjectStore } from "../../state/project.state.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { ENGINE_PART } from "../consts/part.const.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { createProject } from "../project/project.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { beginWith } from "./begin.helper.ts";



/**
 * @description
 * Begin the project of the tab that is on with a template: its screen under a name and in a color, with a palette of its own, over the picture it looks well over,
 * and with its code ready for a gamemode. It is kept in the browser at once, as one that was made by hand is by then.
 *
 * @param template - The template
 * @param choice - What was chosen of it
 * @param isAsked - Tells whether it is still to begin once what reads the template is there, which it always is unless given
 * @returns A promise that settles with whether the project shows. It does not when what reads the template could not be loaded, which is said.
 */
export async function beginTemplate(template: ITemplate, choice: ITemplateChoice, isAsked: () => boolean = () => true): Promise<boolean> {
  const { color, name, target } = choice;
  const { id } = useProjectStore.getState();
  const [, engine] = await ENGINE_PART.load();

  if (!isAsked()) {
    return false;
  }

  const read = engine?.readDocument(colorSheet(template, color), name) ?? null;

  if (read === null) {
    notify(t("start.theTemplateCouldNotBeRead"), { tone: EToastTone.ERROR });

    return false;
  }

  const project = createProject(renameDocument(read, name), {
    background: { ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene: template.scene },
    export: {
      ...DEFAULT_EXPORT_SETTINGS,
      pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, target, functions: true, functionName: template.functionName, gamemode: true, paletteColors: EPaletteColors.NAMES },
    },
  });

  return beginWith(id, project);
}
