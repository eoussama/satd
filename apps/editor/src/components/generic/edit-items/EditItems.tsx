import type { JSX } from "react";

import type { TArrangeCommand } from "../../../core/consts/arrange.const.ts";
import type { IEditItemsProps } from "../../../core/types/props/edit-items.props.type.ts";

import { t } from "@satd/language";
import { EScope } from "@satd/model";
import { ClipboardPaste, Component, Copy, CopyPlus, CornerDownRight, Eye, EyeOff, Globe, Grid2x2Plus, Group, Layers, Lock, LockOpen, PencilLine, RefreshCw, Scissors, SquareArrowOutUpRight, TextCursor, Trash2, Undo2, Ungroup, Unlink, User } from "lucide-react";
import { useSyncExternalStore } from "react";
import { getPieceTextLabel } from "../../../core/commands/edit-content.command.ts";
import { getNextScope } from "../../../core/commands/toggle-scope.command.ts";
import { ALIGN_IDS, DISTRIBUTE_IDS, FLIP_IDS, ORDER_IDS } from "../../../core/consts/arrange.const.ts";
import { ASK_TITLES } from "../../../core/consts/ask.const.ts";
import { REPEAT_TITLE } from "../../../core/consts/repeat.const.ts";
import { SCOPE_ACTIONS } from "../../../core/consts/scope.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";
import ArrangeIcon from "../arrange-icon/ArrangeIcon.tsx";
import CommandMenuCheckboxItem from "../command-menu-checkbox-item/CommandMenuCheckboxItem.tsx";
import CommandMenuItem from "../command-menu-item/CommandMenuItem.tsx";
import KindIcon from "../kind-icon/KindIcon.tsx";



/**
 * @description
 * Render an item for each of some commands, with its icon
 *
 * @param commands - The ids of the commands
 * @returns The rendered items
 */
function toItems(commands: ReadonlyArray<TArrangeCommand>): ReadonlyArray<JSX.Element> {
  return commands.map(command => (
    <CommandMenuItem key={command} command={command}>
      <ArrangeIcon command={command} />
    </CommandMenuItem>
  ));
}

/**
 * @description
 * The items of a menu for what can be done with the selected TextDraws. They are the same in the Edit menu of the top bar,
 * in the menu of the canvas and in the one of the list of layers.
 *
 * - Cut, copy, paste, duplicate and delete, which is red.
 * - Change what one shows, by what it is: its text, its texture, its model or the color of its box, or go into a group. Of what is ready-made that is its text as well,
 *   where it has one. And rename it.
 * - Hold them together in a group, take a group apart, and make a prefab of them.
 * - Of what is ready-made: put back what was changed on it by hand, where anything was.
 * - Of a copy of a prefab: open the original, bring the copy up to date, put back what was changed on it, and have it follow nothing.
 * - Move them in the order of their scope, align and distribute them, and mirror pictures, each in a menu of its own.
 * - Give the other scope, hide or show and lock or unlock in the editor.
 *
 * Each item runs a command, so it is available when the command is, and says the shortcut of the command, unless that does something else for what is selected.
 * An item that undoes what is on says so: Show for what is hidden, Unlock for what is locked.
 *
 * @param props - The edit items props
 * @returns The rendered items
 */
function EditItems(props: IEditItemsProps): JSX.Element {
  const { children } = props;
  const selected = useSelectedTextDraws();
  const hasGroup = useSettledDocument(state => state.selectedGroups.length > 0);
  const hasCopy = useCommand(ECommand.MAKE_UNIQUE).available;
  const canPutBack = useCommand(ECommand.PUT_BACK).available;
  const [first] = selected;
  const kind = first === undefined || selected.length > 1 ? null : getTextDrawKind(first);
  // The words of what is ready-made, which goes as one. Its key goes into the group.
  const pieceText = useSyncExternalStore(useDocumentStore.subscribe, getPieceTextLabel);
  const scope = useSyncExternalStore(useDocumentStore.subscribe, getNextScope);
  const hidden = useCommand(ECommand.TOGGLE_HIDDEN).active === true;
  const locked = useCommand(ECommand.TOGGLE_LOCKED).active === true;

  return (
    <>
      <CommandMenuItem command={ECommand.CUT}>
        <Scissors />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.COPY}>
        <Copy />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.PASTE}>
        <ClipboardPaste />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.DUPLICATE}>
        <CopyPlus />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.REPEAT_IN_GRID} label={`${REPEAT_TITLE}…`}>
        <Grid2x2Plus />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.DELETE} isDestructive>
        <Trash2 />
      </CommandMenuItem>

      <DropdownMenuSeparator />

      {children}

      {hasGroup
        ? (
            <>
              {pieceText !== null && (
                <CommandMenuItem command={ECommand.EDIT_CONTENT} label={pieceText} hasShortcut={false}>
                  <TextCursor />
                </CommandMenuItem>
              )}

              <CommandMenuItem command={ECommand.SELECT_INSIDE}>
                <CornerDownRight />
              </CommandMenuItem>
            </>
          )
        : (
            <CommandMenuItem command={ECommand.EDIT_CONTENT} label={kind === null ? undefined : ASK_TITLES[kind]}>
              {kind === null || kind === ETextDrawKind.TEXT ? <TextCursor /> : <KindIcon kind={kind} />}
            </CommandMenuItem>
          )}

      <CommandMenuItem command={ECommand.RENAME}>
        <PencilLine />
      </CommandMenuItem>

      <DropdownMenuSeparator />

      <CommandMenuItem command={ECommand.GROUP}>
        <Group />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.UNGROUP}>
        <Ungroup />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.MAKE_PREFAB}>
        <Component />
      </CommandMenuItem>

      {hasCopy && (
        <>
          <DropdownMenuSeparator />

          <CommandMenuItem command={ECommand.EDIT_PREFAB}>
            <SquareArrowOutUpRight />
          </CommandMenuItem>

          <CommandMenuItem command={ECommand.UPDATE_COPY}>
            <RefreshCw />
          </CommandMenuItem>

          <CommandMenuItem command={ECommand.PUT_BACK}>
            <Undo2 />
          </CommandMenuItem>

          <CommandMenuItem command={ECommand.MAKE_UNIQUE}>
            <Unlink />
          </CommandMenuItem>
        </>
      )}

      {!hasCopy && canPutBack && (
        <CommandMenuItem command={ECommand.PUT_BACK}>
          <Undo2 />
        </CommandMenuItem>
      )}

      <DropdownMenuSeparator />

      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Layers />
          {t("generic.editItems.order")}
        </DropdownMenuSubTrigger>

        <DropdownMenuSubContent>
          {toItems(ORDER_IDS)}
        </DropdownMenuSubContent>
      </DropdownMenuSub>

      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <ArrangeIcon command={ECommand.ALIGN_LEFT} />
          {t("generic.editItems.align")}
        </DropdownMenuSubTrigger>

        <DropdownMenuSubContent>
          {toItems(ALIGN_IDS)}
          <DropdownMenuSeparator />
          {toItems(DISTRIBUTE_IDS)}
          <DropdownMenuSeparator />
          <CommandMenuCheckboxItem command={ECommand.TOGGLE_ALIGN_TARGET} />
        </DropdownMenuSubContent>
      </DropdownMenuSub>

      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <ArrangeIcon command={ECommand.FLIP_HORIZONTALLY} />
          {t("generic.editItems.mirror")}
        </DropdownMenuSubTrigger>

        <DropdownMenuSubContent>
          {toItems(FLIP_IDS)}
        </DropdownMenuSubContent>
      </DropdownMenuSub>

      <DropdownMenuSeparator />

      <CommandMenuItem command={ECommand.TOGGLE_SCOPE} label={SCOPE_ACTIONS[scope]}>
        {scope === EScope.PLAYER ? <User /> : <Globe />}
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.TOGGLE_HIDDEN} label={hidden ? t("generic.editItems.show") : t("generic.editItems.hide")}>
        {hidden ? <Eye /> : <EyeOff />}
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.TOGGLE_LOCKED} label={locked ? t("generic.editItems.unlock") : t("generic.editItems.lock")}>
        {locked ? <LockOpen /> : <Lock />}
      </CommandMenuItem>
    </>
  );
}

export default EditItems;
