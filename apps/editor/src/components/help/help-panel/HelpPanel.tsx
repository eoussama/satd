import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
import { HELP_WIDTH } from "../../../core/consts/help-panel.const.ts";
import { HELP_PART } from "../../../core/consts/part.const.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useAtStart } from "../../../hooks/at-start.hook.ts";
import { useHelpStore } from "../../../state/help.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";



/**
 * @description
 * The panel of the help, beside the toolbox. It stays open while somebody works, and is there again after a reload.
 * In a window too narrow for it and the stage it lies over that, and leaves the toolbox and the bar over the stage uncovered.
 *
 * @returns The rendered panel, or null while it is closed
 */
function HelpPanel(): TNullable<JSX.Element> {
  const isOpen = useHelpStore(state => state.isOpen);
  const isStart = useAtStart();

  if (!isOpen) {
    return null;
  }

  return (
    <div
      data-slot="panel"
      data-panel="help"
      className={cn("relative flex max-w-full shrink-0 flex-col border-e bg-panel max-lg:absolute max-lg:top-8 max-lg:bottom-0 max-lg:z-30 max-lg:shadow-lg", isStart ? "max-lg:inset-s-0" : "max-lg:inset-s-11 max-lg:max-w-[calc(100%-2.75rem)]")}
      style={{ width: HELP_WIDTH }}
    >
      <LoadedPart part={HELP_PART} what={t("help.theHelp")} props={{}} />
    </div>
  );
}

export default HelpPanel;
