import type { JSX } from "react";

import type { IModelNoteProps } from "../../../core/types/props/model-note.props.type.ts";

import { EPreviewLack } from "../../../core/enums/preview-lack.enum.ts";
import { usePreviewStore } from "../../../state/preview.state.ts";
import FolderButton from "../folder-button/FolderButton.tsx";



/**
 * @description
 * What there is to say of the picture of a model preview, under the field its model is chosen in: why there is none,
 * or what stands in for what. A model that needs the user's game folder has the button that brings the folder back.
 *
 * @param props - The model note props
 * @returns The rendered note, or nothing while the picture is the model as the game shows it
 */
function ModelNote(props: IModelNoteProps): JSX.Element | null {
  const note = usePreviewStore(state => state.notes.get(props.id));

  if (note === undefined || note.reasons.length === 0) {
    return null;
  }

  return (
    <div role="status" data-slot="model-note" className="flex flex-col items-start gap-1.5 text-[0.6875rem] leading-4 text-pretty text-warning">
      {note.reasons.map(reason => <p key={reason}>{reason}</p>)}
      {note.lack === EPreviewLack.AWAY && <FolderButton />}
    </div>
  );
}

export default ModelNote;
