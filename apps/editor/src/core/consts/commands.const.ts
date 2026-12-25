import type { ICommand } from "../types/command.type.ts";

import { deleteCommand } from "../commands/delete.command.ts";
import { deselectCommand } from "../commands/deselect.command.ts";
import { duplicateCommand } from "../commands/duplicate.command.ts";
import { handToolCommand } from "../commands/hand-tool.command.ts";
import { newBoxCommand } from "../commands/new-box.command.ts";
import { newPreviewCommand } from "../commands/new-preview.command.ts";
import { newSpriteCommand } from "../commands/new-sprite.command.ts";
import { newTextDrawCommand } from "../commands/new-textdraw.command.ts";
import { redoCommand } from "../commands/redo.command.ts";
import { selectAllCommand } from "../commands/select-all.command.ts";
import { toggleGridCommand } from "../commands/toggle-grid.command.ts";
import { toggleLayersCommand } from "../commands/toggle-layers.command.ts";
import { togglePropertiesCommand } from "../commands/toggle-properties.command.ts";
import { toggleRulersCommand } from "../commands/toggle-rulers.command.ts";
import { toggleSnappingCommand } from "../commands/toggle-snapping.command.ts";
import { undoCommand } from "../commands/undo.command.ts";
import { zoomActualCommand } from "../commands/zoom-actual.command.ts";
import { zoomFitCommand } from "../commands/zoom-fit.command.ts";
import { zoomInCommand } from "../commands/zoom-in.command.ts";
import { zoomOutCommand } from "../commands/zoom-out.command.ts";
import { zoomSelectionCommand } from "../commands/zoom-selection.command.ts";



/**
 * @description
 * The commands of the editor: the registry every button, menu item and shortcut runs from.
 * They are in the order they are listed in, group after group.
 * Where two commands have one shortcut, the first of them here is the one it runs.
 */
export const COMMANDS: ReadonlyArray<ICommand> = [
  newTextDrawCommand,
  newBoxCommand,
  newSpriteCommand,
  newPreviewCommand,
  undoCommand,
  redoCommand,
  selectAllCommand,
  deselectCommand,
  duplicateCommand,
  deleteCommand,
  toggleLayersCommand,
  togglePropertiesCommand,
  zoomInCommand,
  zoomOutCommand,
  zoomActualCommand,
  zoomFitCommand,
  zoomSelectionCommand,
  toggleGridCommand,
  toggleRulersCommand,
  toggleSnappingCommand,
  handToolCommand,
];
