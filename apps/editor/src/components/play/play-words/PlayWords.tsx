import type { JSX } from "react";

import { t } from "@satd/language";
import { CLICK_FIELD } from "../../../core/consts/fields.const.ts";
import { writeSelectCall } from "../../../core/play/select.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import CodeLine from "../code-line/CodeLine.tsx";



/**
 * @description
 * What the script has to do with the selection, in one place under the screen of the preview: the line that starts it, with the hover color,
 * and the callback it was told of the last click with. Both can be copied.
 * Where nothing can be clicked it says so in place of them, with what to do about it.
 * There is room for all of it from the start, so that the screen over it stays as large as it is once a click is told.
 *
 * @returns The rendered words
 */
function PlayWords(): JSX.Element {
  const hoverColor = useViewStore(state => state.hoverColor);
  const hoverNamed = useViewStore(state => state.hoverNamed);
  const document = useSettledDocument(({ history }) => history.present.state);
  const settings = useExportStore(state => state.settings);
  const zones = usePlayStore(state => state.zones);
  const isSelecting = usePlayStore(state => state.isSelecting);
  const click = usePlayStore(state => state.click);
  const isHidden = useDocumentStore(({ hidden, history }) => hidden.size > 0 && history.present.state.textdraws.some(({ id, selectable }) => selectable && hidden.has(id)));
  const start = <CodeLine code={writeSelectCall({ hoverColor, hoverNamed }, document, settings)} label={t("common.copyTheLineThatStartsTheSelection")} said={t("common.copiedTheLineThatStartsTheSelection")} />;

  /**
   * @description
   * Say what there is to say now
   *
   * @returns The words, and the code among them
   */
  const say = (): JSX.Element => {
    if (zones.length === 0) {
      return (
        <p>
          {isHidden
            ? t("play.whatCanBeClickedOnThisScreen")
            : t("play.nothingOnThisScreenCanBeClicked", { title: CLICK_FIELD.title })}
        </p>
      );
    }

    if (!isSelecting) {
      return (
        <>
          <span>{t("play.aPlayerSelectsNothingUntilYourScript")}</span>
          {" "}
          {start}
        </>
      );
    }

    if (zones.every(zone => zone.place === null)) {
      return <p>{t("play.nothingHereReactsToAClickWhat")}</p>;
    }

    return (
      <>
        <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1">
          {t("play.yourScriptStartsThisWith")}
          {" "}
          {start}
        </span>
        {" "}

        {click === null
          ? <span>{t("play.pointAtSomethingAndClickItWhat")}</span>
          : (
              <span key={click.count} className="inline-flex max-w-full animate-told flex-wrap items-center justify-center gap-x-2 gap-y-1">
                {t("play.andIsTold")}
                {" "}
                <CodeLine code={click.call} label={t("play.copyTheCallback")} said={t("play.copiedTheCallback")} />
              </span>
            )}
      </>
    );
  };

  return (
    <div data-slot="play-words" className="flex min-h-18 shrink-0 flex-wrap content-center items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-xs text-pretty text-muted-foreground max-sm:min-h-32">
      {say()}
    </div>
  );
}

export default PlayWords;
