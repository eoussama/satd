import type { TNullable } from "@eoussama/core";
import type { ITemplate } from "@satd/template";
import type { JSX } from "react";

import { t } from "@satd/language";
import { TEMPLATES } from "@satd/template";
import { useEffect, useState } from "react";
import { TEMPLATE_WORDS } from "../../../core/consts/template.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { Dialog, DialogContent, DialogTitle } from "../../ui/dialog.tsx";
import StartSection from "../start-section/StartSection.tsx";
import TemplateTile from "../template-tile/TemplateTile.tsx";
import TemplateView from "../template-view/TemplateView.tsx";



/**
 * @description
 * The part of the start page with the templates: whole screens a project can begin with, each with its code. A click on one shows it in a dialog first.
 *
 * @returns The rendered section, with the dialog of the one that was clicked
 */
function StartTemplates(): JSX.Element {
  const isOpen = useDialogStore(state => state.dialog === EDialog.TEMPLATE);
  const [picked, setPicked] = useState<TNullable<ITemplate>>(null);

  // A file that is dropped or a link that is opened puts the start page away, and the dialog with it. The keys wait for one that is said to be open.
  useEffect(() => () => {
    const { closeDialog, dialog } = useDialogStore.getState();

    if (dialog === EDialog.TEMPLATE) {
      closeDialog();
    }
  }, []);

  return (
    <StartSection title={t("start.templates")} note={t("start.wholeScreensWithTheirPawnCode")}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-3">
        {TEMPLATES.map(template => (
          <TemplateTile
            key={template.id}
            template={template}
            onPick={() => {
              setPicked(template);
              useDialogStore.getState().openDialog(EDialog.TEMPLATE);
            }}
          />
        ))}
      </div>

      <Dialog open={isOpen && picked !== null} onOpenChange={next => !next && useDialogStore.getState().closeDialog()}>
        <DialogContent className="flex max-h-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(61rem,calc(100%-2rem))]">
          {picked !== null && (
            <>
              <DialogTitle className="flex h-11 shrink-0 items-center border-b bg-panel pe-12 ps-4">{TEMPLATE_WORDS[picked.id].title}</DialogTitle>
              <TemplateView key={picked.id} template={picked} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </StartSection>
  );
}

export default StartTemplates;
