import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";

import type { IProjectMark } from "../types/project.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { isSameDocument } from "./same.helper.ts";



/**
 * @description
 * Take another document as the one the project has, for something that is found out about it after it was opened and that nobody changed.
 * It is no step of the history, and a project that was kept, or is as its file, still is.
 *
 * @param document - The document
 */
export function amendDocument(document: IDocument): void {
  const { history, amend } = useDocumentStore.getState();
  const { file, kept } = useProjectStore.getState();
  const before = history.present.state;
  const follow = <T extends TNullable<IProjectMark>>(mark: T): T => mark !== null && isSameDocument(mark.document, before) ? { ...mark, document } : mark;

  // Those who keep the project compare the document with what was kept as they hear of it.
  useProjectStore.setState({ kept: follow(kept), file: file === null ? null : { ...file, mark: follow(file.mark), left: follow(file.left) } });
  amend(document);
}
