import type { ICommand } from "../types/command.type.ts";

import { ALIGN_COMMANDS } from "../commands/align.command.ts";
import { bringForwardCommand } from "../commands/bring-forward.command.ts";
import { bringToFrontCommand } from "../commands/bring-to-front.command.ts";
import { closeProjectCommand } from "../commands/close-project.command.ts";
import { CLOSE_TABS_COMMANDS } from "../commands/close-tabs.command.ts";
import { colorToolCommand } from "../commands/color-tool.command.ts";
import { colorWordsCommand } from "../commands/color-words.command.ts";
import { commandMenuCommand } from "../commands/command-menu.command.ts";
import { copyAsPawnCommand } from "../commands/copy-as-pawn.command.ts";
import { copyAsTextCommand } from "../commands/copy-as-text.command.ts";
import { copyGuideCommand } from "../commands/copy-guide.command.ts";
import { copyLinkCommand } from "../commands/copy-link.command.ts";
import { copyLockedLinkCommand } from "../commands/copy-locked-link.command.ts";
import { copyCommand } from "../commands/copy.command.ts";
import { cutCommand } from "../commands/cut.command.ts";
import { deleteCommand } from "../commands/delete.command.ts";
import { deselectCommand } from "../commands/deselect.command.ts";
import { DISTRIBUTE_COMMANDS } from "../commands/distribute.command.ts";
import { downloadAsPawnCommand } from "../commands/download-as-pawn.command.ts";
import { duplicateCommand } from "../commands/duplicate.command.ts";
import { editContentCommand } from "../commands/edit-content.command.ts";
import { editPrefabCommand } from "../commands/edit-prefab.command.ts";
import { exportPawnCommand } from "../commands/export-pawn.command.ts";
import { exportPictureCommand } from "../commands/export-picture.command.ts";
import { findLayerCommand } from "../commands/find-layer.command.ts";
import { FLIP_COMMANDS } from "../commands/flip.command.ts";
import { GO_TO_AREA_COMMANDS } from "../commands/go-to-area.command.ts";
import { GO_TO_PROJECT_COMMANDS } from "../commands/go-to-project.command.ts";
import { groupCommand } from "../commands/group.command.ts";
import { handToolCommand } from "../commands/hand-tool.command.ts";
import { helpCommand } from "../commands/help.command.ts";
import { HUD_COMMANDS } from "../commands/hud.command.ts";
import { importPawnCommand } from "../commands/import-pawn.command.ts";
import { installCommand } from "../commands/install.command.ts";
import { makePrefabCommand } from "../commands/make-prefab.command.ts";
import { makeUniqueCommand } from "../commands/make-unique.command.ts";
import { MOVE_TAB_COMMANDS } from "../commands/move-tab.command.ts";
import { newBoxCommand } from "../commands/new-box.command.ts";
import { NEW_GUIDE_COMMANDS } from "../commands/new-guide.command.ts";
import { newPrefabCommand } from "../commands/new-prefab.command.ts";
import { newPreviewCommand } from "../commands/new-preview.command.ts";
import { newProjectCommand } from "../commands/new-project.command.ts";
import { newSpriteCommand } from "../commands/new-sprite.command.ts";
import { newTextDrawCommand } from "../commands/new-textdraw.command.ts";
import { NUDGE_COMMANDS } from "../commands/nudge.command.ts";
import { openFileCommand } from "../commands/open-file.command.ts";
import { PALETTE_COMMANDS } from "../commands/palette.command.ts";
import { palettesCommand } from "../commands/palettes.command.ts";
import { PAN_COMMANDS } from "../commands/pan.command.ts";
import { pasteCommand } from "../commands/paste.command.ts";
import { pinTabCommand } from "../commands/pin-tab.command.ts";
import { previewCommand } from "../commands/preview.command.ts";
import { putBackCommand } from "../commands/put-back.command.ts";
import { redoCommand } from "../commands/redo.command.ts";
import { removeGuidesCommand } from "../commands/remove-guides.command.ts";
import { renameCommand } from "../commands/rename.command.ts";
import { reopenProjectCommand } from "../commands/reopen-project.command.ts";
import { repeatInGridCommand } from "../commands/repeat-in-grid.command.ts";
import { RESIZE_COMMANDS } from "../commands/resize.command.ts";
import { saveAsTemplateCommand } from "../commands/save-as-template.command.ts";
import { saveAsTextCommand } from "../commands/save-as-text.command.ts";
import { saveFileAsCommand } from "../commands/save-file-as.command.ts";
import { saveFileCommand } from "../commands/save-file.command.ts";
import { selectAllCommand } from "../commands/select-all.command.ts";
import { selectAroundCommand } from "../commands/select-around.command.ts";
import { selectInsideCommand } from "../commands/select-inside.command.ts";
import { SELECT_STEP_COMMANDS } from "../commands/select-step.command.ts";
import { selectToolCommand } from "../commands/select-tool.command.ts";
import { sendBackwardCommand } from "../commands/send-backward.command.ts";
import { sendToBackCommand } from "../commands/send-to-back.command.ts";
import { settingsCommand } from "../commands/settings.command.ts";
import { STEP_PROJECT_COMMANDS } from "../commands/step-project.command.ts";
import { THEME_COMMANDS } from "../commands/theme.command.ts";
import { toggleAlignTargetCommand } from "../commands/toggle-align-target.command.ts";
import { toggleGridCommand } from "../commands/toggle-grid.command.ts";
import { toggleGuidesCommand } from "../commands/toggle-guides.command.ts";
import { TOGGLE_HIDDEN_SCOPE_COMMANDS } from "../commands/toggle-hidden-scope.command.ts";
import { toggleHiddenCommand } from "../commands/toggle-hidden.command.ts";
import { toggleLayersCommand } from "../commands/toggle-layers.command.ts";
import { toggleLockedCommand } from "../commands/toggle-locked.command.ts";
import { toggleOutlineCommand } from "../commands/toggle-outline.command.ts";
import { togglePawnCommand } from "../commands/toggle-pawn.command.ts";
import { togglePropertiesCommand } from "../commands/toggle-properties.command.ts";
import { toggleRulersCommand } from "../commands/toggle-rulers.command.ts";
import { toggleScopeCommand } from "../commands/toggle-scope.command.ts";
import { toggleSheetCommand } from "../commands/toggle-sheet.command.ts";
import { toggleSideCommand } from "../commands/toggle-side.command.ts";
import { toggleSnappingCommand } from "../commands/toggle-snapping.command.ts";
import { undoCommand } from "../commands/undo.command.ts";
import { ungroupCommand } from "../commands/ungroup.command.ts";
import { updateCopiesCommand } from "../commands/update-copies.command.ts";
import { updateCopyCommand } from "../commands/update-copy.command.ts";
import { zoomActualCommand } from "../commands/zoom-actual.command.ts";
import { zoomFitCommand } from "../commands/zoom-fit.command.ts";
import { zoomInCommand } from "../commands/zoom-in.command.ts";
import { zoomOutCommand } from "../commands/zoom-out.command.ts";
import { zoomSelectionCommand } from "../commands/zoom-selection.command.ts";
import { zoomToolCommand } from "../commands/zoom-tool.command.ts";



/**
 * @description
 * The commands of the editor: the registry every button, menu item and shortcut runs from.
 * They are in the order they are listed in, group after group.
 * Where two commands have one shortcut, the first of them here is the one it runs, unless one of them has a context that holds.
 */
export const COMMANDS: ReadonlyArray<ICommand> = [
  newProjectCommand,
  openFileCommand,
  closeProjectCommand,
  ...CLOSE_TABS_COMMANDS,
  reopenProjectCommand,
  saveFileCommand,
  saveFileAsCommand,
  saveAsTemplateCommand,
  importPawnCommand,
  exportPawnCommand,
  copyAsPawnCommand,
  downloadAsPawnCommand,
  copyLinkCommand,
  copyLockedLinkCommand,
  exportPictureCommand,
  copyAsTextCommand,
  saveAsTextCommand,
  copyGuideCommand,
  settingsCommand,
  commandMenuCommand,
  installCommand,
  newTextDrawCommand,
  newBoxCommand,
  newSpriteCommand,
  newPreviewCommand,
  newPrefabCommand,
  ...PALETTE_COMMANDS,
  undoCommand,
  redoCommand,
  selectAllCommand,
  ...SELECT_STEP_COMMANDS,
  deselectCommand,
  selectInsideCommand,
  selectAroundCommand,
  findLayerCommand,
  cutCommand,
  copyCommand,
  pasteCommand,
  duplicateCommand,
  repeatInGridCommand,
  deleteCommand,
  editContentCommand,
  colorWordsCommand,
  renameCommand,
  groupCommand,
  ungroupCommand,
  makePrefabCommand,
  editPrefabCommand,
  updateCopyCommand,
  updateCopiesCommand,
  putBackCommand,
  makeUniqueCommand,
  toggleScopeCommand,
  toggleHiddenCommand,
  ...TOGGLE_HIDDEN_SCOPE_COMMANDS,
  toggleLockedCommand,
  bringForwardCommand,
  sendBackwardCommand,
  bringToFrontCommand,
  sendToBackCommand,
  ...ALIGN_COMMANDS,
  ...DISTRIBUTE_COMMANDS,
  toggleAlignTargetCommand,
  ...FLIP_COMMANDS,
  ...NUDGE_COMMANDS,
  ...RESIZE_COMMANDS,
  palettesCommand,
  toggleSideCommand,
  helpCommand,
  togglePropertiesCommand,
  toggleLayersCommand,
  toggleSheetCommand,
  togglePawnCommand,
  zoomInCommand,
  zoomOutCommand,
  zoomActualCommand,
  zoomFitCommand,
  zoomSelectionCommand,
  ...PAN_COMMANDS,
  ...GO_TO_AREA_COMMANDS,
  previewCommand,
  toggleOutlineCommand,
  toggleGridCommand,
  toggleRulersCommand,
  toggleGuidesCommand,
  toggleSnappingCommand,
  ...NEW_GUIDE_COMMANDS,
  removeGuidesCommand,
  ...HUD_COMMANDS,
  ...THEME_COMMANDS,
  ...STEP_PROJECT_COMMANDS,
  ...GO_TO_PROJECT_COMMANDS,
  ...MOVE_TAB_COMMANDS,
  pinTabCommand,
  selectToolCommand,
  handToolCommand,
  zoomToolCommand,
  colorToolCommand,
];
