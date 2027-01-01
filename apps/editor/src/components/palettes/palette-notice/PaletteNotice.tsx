import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
import { Palette } from "lucide-react";
import { useEffect, useState } from "react";
import { EPaletteStanding } from "../../../core/enums/palette-standing.enum.ts";
import { listPalettes } from "../../../core/palette/list.helper.ts";
import { takePalettes } from "../../../core/palette/show.helper.ts";
import { joinNames } from "../../../core/utils/names.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { usePaletteStore } from "../../../state/palette.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import StageNote from "../../generic/stage-note/StageNote.tsx";



/**
 * @description
 * The palettes of the browser a project was left without
 */
interface IDismissed {

  /**
   * @description
   * The id of the project
   */
  readonly project: string;

  /**
   * @description
   * The palette as the browser has it, as JSON
   */
  readonly palette: string;
}

/**
 * @description
 * What the stage says of a project whose palettes have other colors in this browser, as one that was closed while they were changed, or that came from somebody else:
 * which those are, with one button that brings the project to them as one step. Neither is said to be newer, and nothing changes until it is pressed.
 * Sent away, it is back once one of them is changed again, or the project is opened anew.
 *
 * @returns The rendered notice, or null when every palette is as in the browser
 */
function PaletteNotice(): TNullable<JSX.Element> {
  const project = useProjectStore(state => state.id);
  const isAway = useProjectStore(state => state.away !== null);
  const palettes = useSettledDocument(state => state.history.present.state.palettes);
  const shared = usePaletteStore(state => state.palettes);
  const typed = usePaletteStore(state => state.typed);
  const [dismissed, setDismissed] = useState<ReadonlyArray<IDismissed>>([]);
  const others = listPalettes({ palettes }, shared, typed)
    .filter(({ standing }) => standing === EPaletteStanding.OTHER)
    .map(({ palette: { id, name } }) => ({ id, name, palette: JSON.stringify(shared.find(palette => palette.id === id)) }))
    .filter(({ palette }) => !dismissed.some(known => known.project === project && known.palette === palette));

  // A project that is closed is forgotten, and is told of again once it is opened anew.
  useEffect(() => useTabsStore.subscribe(({ tabs }, before) => {
    if (tabs !== before.tabs) {
      setDismissed(known => known.every(one => tabs.some(({ id }) => id === one.project)) ? known : known.filter(one => tabs.some(({ id }) => id === one.project)));
    }
  }), []);

  if (others.length === 0 || isAway) {
    return null;
  }

  return (
    <StageNote
      label={t("palettes.palettesWithOtherColors")}
      slot="palette-notice"
      icon={<Palette className="size-3.5 shrink-0" />}
      text={t("palettes.thisBrowserHasOtherColorsForOthers", { others: joinNames(others.map(({ name }) => name)) })}
      action={t("palettes.paletteNotice.useThem")}
      leave={t("palettes.leaveThisProjectAsItIs")}
      onAct={() => takePalettes(others.map(({ id }) => id))}
      onDismiss={() => setDismissed([...dismissed, ...others.map(({ palette }) => ({ project, palette }))])}
    />
  );
}

export default PaletteNotice;
