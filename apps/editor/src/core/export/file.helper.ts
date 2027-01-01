import type { TPawnTarget } from "@satd/pawn";

import type { IChoice } from "../types/choice.type.ts";
import type { ICopy } from "../types/copy.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { copyMade } from "../clipboard/text.helper.ts";
import { PAWN_FILE } from "../consts/file.const.ts";
import { WRITER_PART } from "../consts/part.const.ts";
import { TARGET_CHOICES } from "../consts/target.const.ts";
import { downloadFile, toFileName } from "../file/file.helper.ts";
import { formatCount } from "../project/time.helper.ts";
import { noteUse } from "../support/use.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * What writes the code, as it is called when it could not be loaded
 */
const WRITER = "The Pawn export";

/**
 * @description
 * Check if the document has a TextDraw, without which there is no code
 *
 * @returns True if it has, false otherwise
 */
export function hasScript(): boolean {
  return useDocumentStore.getState().history.present.state.textdraws.length > 0;
}

/**
 * @description
 * Copy the Pawn code for the other server than the project is written for, which it is from then on.
 * It is asked for from a message, which can stand there while another project is gone to. That one is left as it is.
 *
 * @param project - The id of the project the message is about
 * @param target - The server
 */
function copyFor(project: string, target: IChoice<TPawnTarget>): void {
  if (useProjectStore.getState().id === project) {
    useExportStore.getState().setPawn({ target: target.value });
    void copyScript();
  }
  else {
    notify(t("export.anotherProjectIsOpenNowGoBack", { label: target.label }));
  }
}

/**
 * @description
 * Copy the Pawn code to the clipboard as everything is now, and say how much it is of, since only what is selected may be written,
 * and which server it is for, with the way to have it for the other one: neither shows in what is pasted until it does not compile.
 *
 * @returns A promise that settles once the clipboard has it, or the user was told that it does not
 */
export async function copyScript(): Promise<void> {
  /**
   * @description
   * Write the code as everything is now
   *
   * @param writer - What writes it
   * @returns The code, and what is said once the clipboard has it
   */
  const write = (writer: typeof import("./live.helper.ts")): ICopy => {
    const { code, textdraws } = writer.readScript();
    const { target } = useExportStore.getState().settings.pawn;
    const { id } = useProjectStore.getState();
    const server = TARGET_CHOICES.find(({ value }) => value === target);
    const other = TARGET_CHOICES.find(({ value }) => value !== target);

    return {
      text: code,
      said: t("export.copiedTheCodeOfTextdraws", { textdraws: formatCount(textdraws.length), server: server?.label ?? target }),
      action: other === undefined ? undefined : { label: t("export.file.copyForLabel", { label: other.label }), run: () => copyFor(id, other) },
      onCopied: noteUse,
    };
  };

  const writer = WRITER_PART.get();

  return copyMade(() => writer !== null ? write(writer) : askForPart(WRITER_PART, WRITER).then(loaded => loaded === null ? null : write(loaded)));
}

/**
 * @description
 * Download the Pawn code as everything is now, as a script named after the project, in the bytes its letters need
 *
 * @returns A promise that settles once the browser has it, or the user was told that it could not be written
 */
export async function downloadScript(): Promise<void> {
  const writer = await askForPart(WRITER_PART, WRITER);

  if (writer !== null) {
    downloadFile(PAWN_FILE, toFileName(useDocumentStore.getState().history.present.state.name, PAWN_FILE), writer.readScriptContent());
    noteUse();
  }
}
