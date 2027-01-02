import type { JSX } from "react";

import type { ISavedTemplateProps } from "../../../core/types/props/saved-template.props.type.ts";

import { t } from "@satd/language";
import { FileDown, FilePlus, PencilLine, Trash2 } from "lucide-react";
import { getBackdrop } from "../../../core/background/backdrop.helper.ts";
import { formatCount } from "../../../core/project/time.helper.ts";
import { beginOwn, removeTemplate, renameTemplate, saveTemplate } from "../../../core/start/own.helper.ts";
import { useScreenPicture } from "../../../hooks/document-picture.hook.ts";
import { useKeptProject } from "../../../hooks/kept-project.hook.ts";
import { useRenaming } from "../../../hooks/renaming.hook.ts";
import NameField from "../../generic/name-field/NameField.tsx";
import { DropdownMenuItem, DropdownMenuSeparator } from "../../ui/dropdown-menu.tsx";
import SavedMenu from "../saved-menu/SavedMenu.tsx";



/**
 * @description
 * A template of the user's own: a small picture of its screen, its name and how much is in it, which together begin a project with it,
 * and a menu with what else is done with it.
 *
 * @param props - The saved template props
 * @returns The rendered tile
 */
function SavedTemplate(props: ISavedTemplateProps): JSX.Element {
  const { template } = props;
  const { count, name } = template;
  const [ref, kept] = useKeptProject<HTMLDivElement>(template);
  const canvasRef = useScreenPicture(kept?.document ?? null);
  const { begin, isRenaming, menuRef, onClose } = useRenaming(text => void renameTemplate(template, text));

  return (
    <div ref={ref} data-slot="saved-template" className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border bg-panel transition-colors hover:border-muted-foreground">
      <button type="button" tabIndex={0} aria-label={t("start.beginWithName", { name })} className="aspect-video w-full cursor-pointer bg-screen bg-cover bg-center forced-color-adjust-none focus-frame [--frame-offset:-2px]" style={kept === null ? undefined : getBackdrop(kept.editor.background)} onClick={() => void beginOwn(template)}>
        <canvas ref={canvasRef} aria-hidden="true" className="block size-full" />
      </button>

      <div className="flex items-center gap-1 py-2 pe-1.5 ps-3">
        <div className="flex min-w-0 flex-1 flex-col">
          {isRenaming
            ? (
                <NameField
                  name={name}
                  label={t("start.nameOfTheTemplate")}
                  onClose={onClose}
                />
              )
            : <span dir="auto" title={name} className="truncate text-sm font-medium">{name}</span>}
          <span className="truncate text-xs text-muted-foreground tabular-nums">{formatCount(count)}</span>
        </div>

        <SavedMenu name={name} buttonRef={menuRef}>
          <DropdownMenuItem onClick={() => void beginOwn(template)}>
            <FilePlus />
            {t("start.use")}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={begin}>
            <PencilLine />
            {t("common.rename")}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => void saveTemplate(template)}>
            <FileDown />
            {t("common.saveToAFile")}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem variant="destructive" onClick={() => void removeTemplate(template)}>
            <Trash2 />
            {t("common.delete")}
          </DropdownMenuItem>
        </SavedMenu>
      </div>
    </div>
  );
}

export default SavedTemplate;
