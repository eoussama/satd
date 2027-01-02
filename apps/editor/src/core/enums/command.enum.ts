/**
 * @description
 * The ids of the commands of the editor, each its group and what it does.
 * The user's own shortcuts are kept under these ids, so an id never changes once a build has shipped with it.
 */
export const ECommand = {

  /**
   * @description
   * Leave the project being edited for a new one
   */
  NEW_PROJECT: "file.new",

  /**
   * @description
   * Open a project from a file
   */
  OPEN_FILE: "file.open",

  /**
   * @description
   * Close the tab of the project
   */
  CLOSE_PROJECT: "file.close",

  /**
   * @description
   * Close the tabs of every other project
   */
  CLOSE_OTHERS: "file.close-others",

  /**
   * @description
   * Close the tabs before the one that is on
   */
  CLOSE_LEFT: "file.close-left",

  /**
   * @description
   * Close the tabs behind the one that is on
   */
  CLOSE_RIGHT: "file.close-right",

  /**
   * @description
   * Close the tabs that lose nothing by it
   */
  CLOSE_SAVED: "file.close-saved",

  /**
   * @description
   * Open the project again whose tab was closed last
   */
  REOPEN_PROJECT: "file.reopen",

  /**
   * @description
   * Save the project to the file it is tied to, or to one the user is asked for
   */
  SAVE_FILE: "file.save",

  /**
   * @description
   * Save the project to a new file
   */
  SAVE_FILE_AS: "file.save-as",

  /**
   * @description
   * Save the project as a template, for new projects to begin with
   */
  SAVE_AS_TEMPLATE: "file.save-as-template",

  /**
   * @description
   * Open the dialog that reads TextDraws from Pawn code, or close it
   */
  IMPORT_PAWN: "file.import-pawn",

  /**
   * @description
   * Open the dialog that writes the project as Pawn code, or close it
   */
  EXPORT_PAWN: "file.export-pawn",

  /**
   * @description
   * Open the dialog that exports the game's screen as a picture, or close it
   */
  EXPORT_PICTURE: "file.export-picture",

  /**
   * @description
   * Copy a link to the screen
   */
  COPY_LINK: "file.copy-link",

  /**
   * @description
   * Open the dialog that copies a link with a password, or close it
   */
  COPY_LOCKED_LINK: "file.copy-locked-link",

  /**
   * @description
   * Copy the document as text
   */
  COPY_AS_TEXT: "file.copy-as-text",

  /**
   * @description
   * Copy the guide for AI chats
   */
  COPY_GUIDE: "file.copy-guide",

  /**
   * @description
   * Save the document as a file of text
   */
  SAVE_AS_TEXT: "file.save-as-text",

  /**
   * @description
   * Copy the document as Pawn code
   */
  COPY_AS_PAWN: "file.copy-as-pawn",

  /**
   * @description
   * Download the document as a file of Pawn code
   */
  DOWNLOAD_AS_PAWN: "file.download-as-pawn",

  /**
   * @description
   * Open the settings dialog, or close it
   */
  SETTINGS: "file.settings",

  /**
   * @description
   * Open the command menu, or close it
   */
  COMMAND_MENU: "file.command-menu",

  /**
   * @description
   * Install the editor as an app, where the browser offers to
   */
  INSTALL: "file.install",

  /**
   * @description
   * Undo the last step of the document
   */
  UNDO: "edit.undo",

  /**
   * @description
   * Redo the step that was undone last
   */
  REDO: "edit.redo",

  /**
   * @description
   * Select every TextDraw of the document
   */
  SELECT_ALL: "edit.select-all",

  /**
   * @description
   * Select the TextDraw after the one that is selected, down the list of layers
   */
  SELECT_NEXT: "edit.select-next",

  /**
   * @description
   * Select the TextDraw before the one that is selected, up the list of layers
   */
  SELECT_PREVIOUS: "edit.select-previous",

  /**
   * @description
   * Select nothing
   */
  DESELECT: "edit.deselect",

  /**
   * @description
   * Select what is right in the selected groups
   */
  SELECT_INSIDE: "edit.select-inside",

  /**
   * @description
   * Select the group around what is selected
   */
  SELECT_AROUND: "edit.select-around",

  /**
   * @description
   * Search the list of layers
   */
  FIND_LAYER: "edit.find-layer",

  /**
   * @description
   * Copy the selected TextDraws to the clipboard and take them out of the document
   */
  CUT: "edit.cut",

  /**
   * @description
   * Copy the selected TextDraws to the clipboard
   */
  COPY: "edit.copy",

  /**
   * @description
   * Paste the TextDraws the clipboard holds
   */
  PASTE: "edit.paste",

  /**
   * @description
   * Delete the selected TextDraws
   */
  DELETE: "edit.delete",

  /**
   * @description
   * Duplicate the selected TextDraws
   */
  DUPLICATE: "edit.duplicate",

  /**
   * @description
   * Repeat the selected TextDraws in columns and rows
   */
  REPEAT_IN_GRID: "edit.grid",

  /**
   * @description
   * Rename the selected TextDraw or group, in the list of layers
   */
  RENAME: "edit.rename",

  /**
   * @description
   * Hold what is selected together in a group
   */
  GROUP: "edit.group",

  /**
   * @description
   * Take the selected groups apart
   */
  UNGROUP: "edit.ungroup",

  /**
   * @description
   * Make a prefab of what is selected
   */
  MAKE_PREFAB: "edit.make-prefab",

  /**
   * @description
   * Open the prefab the selected copy is of
   */
  EDIT_PREFAB: "edit.edit-prefab",

  /**
   * @description
   * Bring the selected copies up to date with their prefabs
   */
  UPDATE_COPY: "edit.update-copy",

  /**
   * @description
   * Bring every copy of the document up to date with its prefab
   */
  UPDATE_COPIES: "edit.update-copies",

  /**
   * @description
   * Have what was changed on the selected copies be as the prefab has it again
   */
  PUT_BACK: "edit.put-back",

  /**
   * @description
   * Turn the selected copies into plain groups
   */
  MAKE_UNIQUE: "edit.make-unique",

  /**
   * @description
   * Change what the selected TextDraw shows: its text, its texture, its model or the color of its box
   */
  EDIT_CONTENT: "edit.content",

  /**
   * @description
   * Go to the colors of the words that are selected in a text
   */
  COLOR_WORDS: "edit.color-words",

  /**
   * @description
   * Move the selected TextDraws over the next one of their scope
   */
  BRING_FORWARD: "arrange.bring-forward",

  /**
   * @description
   * Move the selected TextDraws under the one before them in their scope
   */
  SEND_BACKWARD: "arrange.send-backward",

  /**
   * @description
   * Move the selected TextDraws to the left by the nudge of the settings
   */
  NUDGE_LEFT: "arrange.nudge-left",

  /**
   * @description
   * Move the selected TextDraws to the right by the nudge of the settings
   */
  NUDGE_RIGHT: "arrange.nudge-right",

  /**
   * @description
   * Move the selected TextDraws up by the nudge of the settings
   */
  NUDGE_UP: "arrange.nudge-up",

  /**
   * @description
   * Move the selected TextDraws down by the nudge of the settings
   */
  NUDGE_DOWN: "arrange.nudge-down",

  /**
   * @description
   * Move the selected TextDraws to the left by the big nudge of the settings
   */
  BIG_NUDGE_LEFT: "arrange.big-nudge-left",

  /**
   * @description
   * Move the selected TextDraws to the right by the big nudge of the settings
   */
  BIG_NUDGE_RIGHT: "arrange.big-nudge-right",

  /**
   * @description
   * Move the selected TextDraws up by the big nudge of the settings
   */
  BIG_NUDGE_UP: "arrange.big-nudge-up",

  /**
   * @description
   * Move the selected TextDraws down by the big nudge of the settings
   */
  BIG_NUDGE_DOWN: "arrange.big-nudge-down",

  /**
   * @description
   * Make what is selected wider by the nudge of the settings
   */
  WIDEN: "arrange.widen",

  /**
   * @description
   * Make what is selected narrower by the nudge of the settings
   */
  NARROW: "arrange.narrow",

  /**
   * @description
   * Make what is selected taller by the nudge of the settings
   */
  HEIGHTEN: "arrange.heighten",

  /**
   * @description
   * Make what is selected shorter by the nudge of the settings
   */
  SHORTEN: "arrange.shorten",

  /**
   * @description
   * Make what is selected wider by the big nudge of the settings
   */
  BIG_WIDEN: "arrange.big-widen",

  /**
   * @description
   * Make what is selected narrower by the big nudge of the settings
   */
  BIG_NARROW: "arrange.big-narrow",

  /**
   * @description
   * Make what is selected taller by the big nudge of the settings
   */
  BIG_HEIGHTEN: "arrange.big-heighten",

  /**
   * @description
   * Make what is selected shorter by the big nudge of the settings
   */
  BIG_SHORTEN: "arrange.big-shorten",

  /**
   * @description
   * Move the selected TextDraws to the left by a pixel of the target screen
   */
  PIXEL_NUDGE_LEFT: "arrange.pixel-nudge-left",

  /**
   * @description
   * Move the selected TextDraws to the right by a pixel of the target screen
   */
  PIXEL_NUDGE_RIGHT: "arrange.pixel-nudge-right",

  /**
   * @description
   * Move the selected TextDraws up by a pixel of the target screen
   */
  PIXEL_NUDGE_UP: "arrange.pixel-nudge-up",

  /**
   * @description
   * Move the selected TextDraws down by a pixel of the target screen
   */
  PIXEL_NUDGE_DOWN: "arrange.pixel-nudge-down",

  /**
   * @description
   * Move the selected TextDraws over all the others of their scope
   */
  BRING_TO_FRONT: "edit.bring-to-front",

  /**
   * @description
   * Move the selected TextDraws under all the others of their scope
   */
  SEND_TO_BACK: "edit.send-to-back",

  /**
   * @description
   * Align the selected TextDraws by their left sides
   */
  ALIGN_LEFT: "arrange.align-left",

  /**
   * @description
   * Align the selected TextDraws by their middles, across
   */
  ALIGN_CENTER: "arrange.align-center",

  /**
   * @description
   * Align the selected TextDraws by their right sides
   */
  ALIGN_RIGHT: "arrange.align-right",

  /**
   * @description
   * Align the selected TextDraws by their tops
   */
  ALIGN_TOP: "arrange.align-top",

  /**
   * @description
   * Align the selected TextDraws by their middles, down
   */
  ALIGN_MIDDLE: "arrange.align-middle",

  /**
   * @description
   * Align the selected TextDraws by their bottoms
   */
  ALIGN_BOTTOM: "arrange.align-bottom",

  /**
   * @description
   * Spread the selected TextDraws evenly from left to right
   */
  DISTRIBUTE_HORIZONTALLY: "arrange.distribute-horizontally",

  /**
   * @description
   * Spread the selected TextDraws evenly from top to bottom
   */
  DISTRIBUTE_VERTICALLY: "arrange.distribute-vertically",

  /**
   * @description
   * Align and spread against the screen, or against the selection
   */
  TOGGLE_ALIGN_TARGET: "arrange.toggle-align-target",

  /**
   * @description
   * Mirror the selected pictures, left for right
   */
  FLIP_HORIZONTALLY: "arrange.flip-horizontally",

  /**
   * @description
   * Mirror the selected pictures, top for bottom
   */
  FLIP_VERTICALLY: "arrange.flip-vertically",

  /**
   * @description
   * Give the selected TextDraws the other scope: a player's own when they are all global, and global otherwise
   */
  TOGGLE_SCOPE: "edit.toggle-scope",

  /**
   * @description
   * Hide the selected TextDraws in the editor, or show them again
   */
  TOGGLE_HIDDEN: "edit.toggle-hidden",

  /**
   * @description
   * Hide every global TextDraw in the editor, or show them again
   */
  TOGGLE_HIDDEN_GLOBAL: "edit.toggle-hidden-global",

  /**
   * @description
   * Hide every per-player TextDraw in the editor, or show them again
   */
  TOGGLE_HIDDEN_PLAYER: "edit.toggle-hidden-player",

  /**
   * @description
   * Lock the selected TextDraws in the editor, or unlock them
   */
  TOGGLE_LOCKED: "edit.toggle-locked",

  /**
   * @description
   * Add a text TextDraw to the document
   */
  NEW_TEXTDRAW: "document.new-textdraw",

  /**
   * @description
   * Add a box to the document
   */
  NEW_BOX: "document.new-box",

  /**
   * @description
   * Add a sprite to the document
   */
  NEW_SPRITE: "document.new-sprite",

  /**
   * @description
   * Add a model preview to the document
   */
  NEW_PREVIEW: "document.new-preview",

  /**
   * @description
   * Take up the tool that puts a prefab on the canvas
   */
  NEW_PREFAB: "document.new-prefab",

  /**
   * @description
   * Make a palette with no color in it
   */
  NEW_PALETTE: "document.new-palette",

  /**
   * @description
   * Make a palette of the colors the project has
   */
  COLLECT_PALETTE: "document.collect-palette",

  /**
   * @description
   * Bring the project to the palettes of the browser that have other colors
   */
  TAKE_PALETTES: "document.take-palettes",

  /**
   * @description
   * Go to the palettes in the side panel
   */
  PALETTES: "view.palettes",

  /**
   * @description
   * Close or open the side panel, which has the properties over the layers
   */
  TOGGLE_SIDE: "view.toggle-side",

  /**
   * @description
   * Open the help beside the toolbox, or close it
   */
  HELP: "view.help",

  /**
   * @description
   * Collapse or open the properties in the side panel
   */
  TOGGLE_PROPERTIES: "view.toggle-properties",

  /**
   * @description
   * Collapse or open the layers in the side panel
   */
  TOGGLE_LAYERS: "view.toggle-layers",

  /**
   * @description
   * Show the document as text beside the canvas, or close the panel it shows in
   */
  TOGGLE_SHEET: "view.toggle-sheet",

  /**
   * @description
   * Show the Pawn code the document is exported as beside the canvas, or close the panel it shows in
   */
  TOGGLE_PAWN: "view.toggle-pawn",

  /**
   * @description
   * Step the zoom in to the next stop
   */
  ZOOM_IN: "view.zoom-in",

  /**
   * @description
   * Step the zoom out to the previous stop
   */
  ZOOM_OUT: "view.zoom-out",

  /**
   * @description
   * Set the zoom to 100%, where a pixel of the target screen is a pixel of the display
   */
  ZOOM_ACTUAL: "view.zoom-actual",

  /**
   * @description
   * Fit the game's screen in the view
   */
  ZOOM_FIT: "view.zoom-fit",

  /**
   * @description
   * Fit the selected TextDraws in the view
   */
  ZOOM_SELECTION: "view.zoom-selection",

  /**
   * @description
   * Move the view up over the canvas
   */
  PAN_UP: "view.pan-up",

  /**
   * @description
   * Move the view down over the canvas
   */
  PAN_DOWN: "view.pan-down",

  /**
   * @description
   * Move the view to the left over the canvas
   */
  PAN_LEFT: "view.pan-left",

  /**
   * @description
   * Move the view to the right over the canvas
   */
  PAN_RIGHT: "view.pan-right",

  /**
   * @description
   * Give the focus to the next part of the editor: a bar, a panel or the canvas
   */
  NEXT_AREA: "view.next-area",

  /**
   * @description
   * Give the focus to the part of the editor before the one that has it
   */
  PREVIOUS_AREA: "view.previous-area",

  /**
   * @description
   * Show or hide the grid
   */
  TOGGLE_GRID: "view.toggle-grid",

  /**
   * @description
   * Show or hide the rulers
   */
  TOGGLE_RULERS: "view.toggle-rulers",

  /**
   * @description
   * Show or hide the guides
   */
  TOGGLE_GUIDES: "view.toggle-guides",

  /**
   * @description
   * Make a level guide at a place that is typed
   */
  NEW_HORIZONTAL_GUIDE: "view.new-horizontal-guide",

  /**
   * @description
   * Make an upright guide at a place that is typed
   */
  NEW_VERTICAL_GUIDE: "view.new-vertical-guide",

  /**
   * @description
   * Delete every guide
   */
  REMOVE_GUIDES: "view.remove-guides",

  /**
   * @description
   * Turn snapping on or off
   */
  TOGGLE_SNAPPING: "view.toggle-snapping",

  /**
   * @description
   * Open the preview, which has the game's screen as a player sees it over all of the window, or close it
   */
  PREVIEW: "view.preview",

  /**
   * @description
   * Show or hide the map of the game over the screen
   */
  TOGGLE_HUD_MAP: "view.toggle-hud-map",

  /**
   * @description
   * Show or hide the bars of the health and the armor
   */
  TOGGLE_HUD_HEALTH: "view.toggle-hud-health",

  /**
   * @description
   * Show or hide the money
   */
  TOGGLE_HUD_MONEY: "view.toggle-hud-money",

  /**
   * @description
   * Show or hide the weapon in hand and its ammunition
   */
  TOGGLE_HUD_WEAPON: "view.toggle-hud-weapon",

  /**
   * @description
   * Show or hide the clock
   */
  TOGGLE_HUD_CLOCK: "view.toggle-hud-clock",

  /**
   * @description
   * Show or hide the wanted stars
   */
  TOGGLE_HUD_STARS: "view.toggle-hud-stars",

  /**
   * @description
   * Show or hide the chat of SA-MP
   */
  TOGGLE_HUD_CHAT: "view.toggle-hud-chat",

  /**
   * @description
   * Show or hide the list of kills of SA-MP
   */
  TOGGLE_HUD_KILLS: "view.toggle-hud-kills",

  /**
   * @description
   * Show everything the game and SA-MP show over the screen
   */
  SHOW_HUD: "view.show-hud",

  /**
   * @description
   * Hide everything the game and SA-MP show over the screen
   */
  HIDE_HUD: "view.hide-hud",

  /**
   * @description
   * Switch the stage between the game view and the outline view
   */
  TOGGLE_OUTLINE: "view.toggle-outline",

  /**
   * @description
   * Go to the next tab
   */
  NEXT_PROJECT: "view.next-project",

  /**
   * @description
   * Go to the tab before
   */
  PREVIOUS_PROJECT: "view.previous-project",

  /**
   * @description
   * Go to the first tab
   */
  PROJECT_1: "view.project-1",

  /**
   * @description
   * Go to the second tab
   */
  PROJECT_2: "view.project-2",

  /**
   * @description
   * Go to the third tab
   */
  PROJECT_3: "view.project-3",

  /**
   * @description
   * Go to the fourth tab
   */
  PROJECT_4: "view.project-4",

  /**
   * @description
   * Go to the fifth tab
   */
  PROJECT_5: "view.project-5",

  /**
   * @description
   * Go to the sixth tab
   */
  PROJECT_6: "view.project-6",

  /**
   * @description
   * Go to the seventh tab
   */
  PROJECT_7: "view.project-7",

  /**
   * @description
   * Go to the eighth tab
   */
  PROJECT_8: "view.project-8",

  /**
   * @description
   * Go to the last tab
   */
  LAST_PROJECT: "view.last-project",

  /**
   * @description
   * Put the tab that is on before the one at its left
   */
  MOVE_TAB_LEFT: "view.move-tab-left",

  /**
   * @description
   * Put the tab that is on after the one at its right
   */
  MOVE_TAB_RIGHT: "view.move-tab-right",

  /**
   * @description
   * Pin the tab that is on, or unpin it
   */
  PIN_TAB: "view.pin-tab",

  /**
   * @description
   * Have the editor as light or as dark as the system is
   */
  THEME_AUTO: "view.theme-auto",

  /**
   * @description
   * Have the editor dark
   */
  THEME_DARK: "view.theme-dark",

  /**
   * @description
   * Have the editor light
   */
  THEME_LIGHT: "view.theme-light",

  /**
   * @description
   * Have the pointer select again, with no tool taken up to draw and the hand tool off
   */
  SELECT_TOOL: "tool.select",

  /**
   * @description
   * Turn the hand tool on or off, with which a drag pans the canvas
   */
  HAND_TOOL: "tool.hand",

  /**
   * @description
   * Take up the tool that zooms where it is clicked and to what it frames, or put it down
   */
  ZOOM_TOOL: "tool.zoom",

  /**
   * @description
   * Take up the tool that takes a color from the screen for what is selected, or put it down
   */
  COLOR_TOOL: "tool.color",
} as const;

export type TCommand = (typeof ECommand)[keyof typeof ECommand];
