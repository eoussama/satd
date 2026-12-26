import type { IDocument, ITextDraw } from "@satd/model";

import type { IUses } from "../types/cleaning.type.ts";
import type { ICustomEntry } from "../types/custom.type.ts";
import type { IProject } from "../types/project.type.ts";

import { isPreviewFont, isSpriteFont, splitSpriteText } from "@satd/model";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { toModelNumber } from "../preview/command.helper.ts";



/**
 * @description
 * What is still used by what can be brought back from a toast, for as long as it can
 */
const held = new Set<IUses>();

/**
 * @description
 * List what documents and custom models use of what the browser keeps beside the projects.
 * A TextDraw that several documents share, as the steps of a history do, is looked at once.
 *
 * @param documents - The documents
 * @param customs - The custom models
 * @returns What they use
 */
export function listUses(documents: Iterable<IDocument>, customs: ReadonlyArray<ICustomEntry>): IUses {
  const seen = new Set<ITextDraw>();
  const models = new Set<number>();
  const libraries = new Set<string>();

  for (const document of documents) {
    for (const textdraw of document.textdraws) {
      if (seen.has(textdraw)) {
        continue;
      }

      seen.add(textdraw);

      if (isPreviewFont(textdraw.font)) {
        models.add(toModelNumber(textdraw.preview.model));
      }

      const library = isSpriteFont(textdraw.font) ? splitSpriteText(textdraw.text)?.library : undefined;

      if (library !== undefined) {
        libraries.add(library);
      }
    }
  }

  return { models, libraries, customs: new Set(customs.flatMap(custom => [custom.shape.hash, custom.textures.hash])) };
}

/**
 * @description
 * List what a project uses
 *
 * @param project - The project
 * @returns What it uses
 */
export function listProjectUses(project: IProject): IUses {
  return listUses([project.document], project.editor.customs);
}

/**
 * @description
 * List what this window uses: its project as it is, as every step that can be undone or redone has it,
 * and what can still be brought back from a toast
 *
 * @returns What each of them uses
 */
export function listWindowUses(): Array<IUses> {
  const { past, present, future } = useDocumentStore.getState().history;

  return [listUses([...past, present, ...future].map(entry => entry.state), useCustomStore.getState().customs), ...held];
}

/**
 * @description
 * Count something as used for as long as it can be brought back, as after a project was deleted
 *
 * @param uses - What it uses
 * @returns Lets go of it, once it can no longer be brought back, or was
 */
export function holdUses(uses: IUses): () => void {
  held.add(uses);

  return () => void held.delete(uses);
}

/**
 * @description
 * Put what several things use together
 *
 * @param all - What each uses
 * @returns What any of them uses
 */
export function mergeUses(all: ReadonlyArray<IUses>): IUses {
  return {
    models: new Set(all.flatMap(({ models }) => Array.from(models))),
    libraries: new Set(all.flatMap(({ libraries }) => Array.from(libraries))),
    customs: new Set(all.flatMap(({ customs }) => Array.from(customs))),
  };
}
