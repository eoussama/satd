import type { JSX } from "react";

import type { IFolderButtonProps } from "../../../core/types/props/folder-button.props.type.ts";

import { t } from "@satd/language";
import { FolderSync } from "lucide-react";
import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { bringFolderBack } from "../../../core/game/game.helper.ts";
import { hasUnreadable } from "../../../core/game/unreadable.helper.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * The button that brings the user's game folder back within reach, wherever something says that a model needs it.
 * It is one click where the browser keeps a handle of the folder, and leads to the settings anywhere else.
 * After a reading by an editor that did not look for models, or once the browser lost files it kept, it says what it does then: read the folder again.
 *
 * @param props - The folder button props
 * @returns The rendered button
 */
function FolderButton(props: IFolderButtonProps): JSX.Element {
  const isUnread = useGameStore(state => state.game?.archives === EArchiveReach.UNREAD || hasUnreadable(state.game));
  const isReading = useGameStore(state => state.reading !== null);

  return (
    <Button variant="outline" size="sm" className={props.className} disabled={isReading} onClick={() => void bringFolderBack()}>
      <FolderSync className="size-3.5" />
      {isUnread ? t("common.readTheFolderAgain") : t("common.bringTheFolderBack")}
    </Button>
  );
}

export default FolderButton;
