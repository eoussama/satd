import type { JSX } from "react";

import { CHAT_PAGE_MAX, CHAT_PAGE_MIN } from "@satd/hud";
import { t } from "@satd/language";
import { useId, useRef } from "react";
import { HUD_CLIENT_HINTS, HUD_CLIENT_OPTIONS, HUD_OFFERS } from "../../../core/consts/hud.const.ts";
import { isAnyHudShown, showAllHud, showHudPart } from "../../../core/hud/parts.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import NumberField from "../../generic/number-field/NumberField.tsx";
import { Button } from "../../ui/button.tsx";
import { Switch } from "../../ui/switch.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import SelectProperty from "../select-property/SelectProperty.tsx";



/**
 * @description
 * What of the game and of SA-MP shows over the screen: a switch for each part, two in a row, with a button in the header
 * that shows all of them or none. Once anything shows, the client it is shown as is picked under them, with a line that says which that is,
 * and once the chat does, how many lines it has and whether the line a player types in shows with it.
 *
 * It is a setting of the editor and not of the project: it is a sight to lay a screen out around, and nothing of it is exported.
 *
 * @returns The rendered section
 */
function HudProperties(): JSX.Element {
  const hud = useSettingsStore(state => state.settings.hud);
  const setHud = useSettingsStore(state => state.setHud);
  const originRef = useRef(hud.chatLines);
  const id = useId();
  const isShown = isAnyHudShown(hud);
  // The list of layers has a button of the same words while it is searched, so this one says what it is of to whoever only hears it.
  const all = isShown ? t("properties.hudProperties.hideAll") : t("properties.hudProperties.showAll");

  return (
    <section aria-labelledby={id} className="flex flex-col gap-1.5 border-b px-3 py-2.5">
      <div className="flex h-5 items-center justify-between gap-1">
        <h3 id={id} className="text-xs font-semibold">{t("properties.whatTheGameShows")}</h3>
        <Button variant="ghost" size="sm" className="-mr-2.25 h-6 px-2 text-xs" aria-label={t(isShown ? "properties.hideAllOfTheHud" : "properties.showAllOfTheHud")} onClick={() => showAllHud(!isShown)}>{all}</Button>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-1.5">
        {HUD_OFFERS.map(({ label, part, title }) => (
          <div key={part} data-slot="hud-part" className="flex min-h-6 items-center justify-between gap-2">
            <span className="truncate text-xs text-muted-foreground">{label}</span>
            <Switch aria-label={title} checked={hud.parts[part]} onCheckedChange={checked => showHudPart(part, checked)} />
          </div>
        ))}
      </div>

      {isShown && (
        <>
          <PropertyRow label={t("properties.hudProperties.client")}>
            <SelectProperty title={t("properties.hudProperties.client")} value={hud.client} options={HUD_CLIENT_OPTIONS} onChange={client => setHud({ client })} />
          </PropertyRow>

          <p data-slot="hud-client" className="text-[0.6875rem] leading-4 text-pretty text-muted-foreground">{HUD_CLIENT_HINTS[hud.client]}</p>
        </>
      )}

      {hud.parts.chat && (
        <>
          <PropertyRow label={t("properties.hudProperties.chatLines")}>
            <NumberField
              label="L"
              title={t("properties.hudProperties.chatLines")}
              hint={t("properties.howManyLinesTheChatHasAs")}
              value={hud.chatLines}
              step={1}
              min={CHAT_PAGE_MIN}
              max={CHAT_PAGE_MAX}
              integer
              onSet={chatLines => setHud({ chatLines })}
              onStep={delta => setHud({ chatLines: hud.chatLines + delta })}
              onScrubStart={() => {
                originRef.current = hud.chatLines;
              }}
              onScrub={delta => setHud({ chatLines: originRef.current + delta })}
              onScrubEnd={(keep) => {
                if (!keep) {
                  setHud({ chatLines: originRef.current });
                }
              }}
            />
          </PropertyRow>

          <PropertyRow label={t("properties.hudProperties.typingLine")}>
            <Switch aria-label={t("properties.hudProperties.typingLine")} checked={hud.typing} onCheckedChange={typing => setHud({ typing })} />
          </PropertyRow>
        </>
      )}
    </section>
  );
}

export default HudProperties;
