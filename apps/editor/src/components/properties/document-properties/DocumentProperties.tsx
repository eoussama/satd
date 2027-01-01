import type { TNullable } from "@eoussama/core";
import type { ISize } from "@satd/viewport";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import { inOrder, t } from "@satd/language";
import { EScope, MAX_TEXTURES } from "@satd/model";
import { useRef, useState } from "react";
import { readTyped } from "../../../core/commands/shortcut.helper.ts";
import { PALETTE_SECTION_PART, PREFAB_SETTINGS_PART } from "../../../core/consts/part.const.ts";
import { SCOPE_LIMITS, SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { SCREEN_MAX, SCREEN_MIN } from "../../../core/consts/screen.const.ts";
import { GRID_SIZE_MAX, GRID_SIZE_MIN } from "../../../core/consts/view.const.ts";
import { EViewOption } from "../../../core/enums/view-option.enum.ts";
import { renameProject } from "../../../core/project/rename.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { leaveField } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { getScreenShape } from "../../../core/view/screen.helper.ts";
import { useScreenLayout } from "../../../hooks/screen-layout.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import NumberField from "../../generic/number-field/NumberField.tsx";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Switch } from "../../ui/switch.tsx";
import BackgroundProperty from "../background-property/BackgroundProperty.tsx";
import HudProperties from "../hud-properties/HudProperties.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";



/**
 * @description
 * What the properties panel shows while nothing is selected: the settings of the screen, of the canvas and of the document, by what is changed most.
 *
 * - Settings of this prefab, on the tab of one: what each of its copies can have its own of.
 * - Screen: the resolution the game's screen is laid out at, in pixels, and its shape. The view fits the screen again when it changes.
 *   And what the screen shows behind the TextDraws: black, a color, a checkerboard, or a picture of the user's own.
 * - Palettes: the colors that go by a name, and what is done with them.
 * - What the game shows: the parts of the HUD of the game and of SA-MP that show over the screen.
 * - Canvas: the grid and how far apart its lines are, the rulers, the guides, and snapping.
 * - Document: its name, which is typed in place, and how many TextDraws of each scope it has, of how many a server holds.
 *   A count over its limit is shown as an error. Then how many of the game's 200 texture slots the screen takes,
 *   which is what the layout knows and the document alone does not: one for each sprite and each model preview
 *   that is shown and holds one. Pictures the game has no slot left for are counted beside it, as an error.
 *   Last come the custom models of the server the project is for, with the way to add one.
 *
 * The screen and the canvas are settings of the editor, kept with it and not with the document, so changing them is no step of the history.
 *
 * @returns The rendered settings
 */
function DocumentProperties(): JSX.Element {
  const name = useSettledDocument(state => state.history.present.state.name);
  const textdraws = useSettledDocument(state => state.history.present.state.textdraws);
  const screen = useViewStore(state => state.screen);
  const options = useViewStore(state => state.options);
  const [draft, setDraft] = useState<TNullable<string>>(null);
  const draftRef = useRef<TNullable<string>>(null);
  const originRef = useRef<ISize>(screen);
  const { slots, slotless } = useScreenLayout();
  const customs = useCustomStore(state => state.customs.length);
  const isPrefab = useProjectStore(state => state.prefab !== null);
  const players = textdraws.filter(textdraw => textdraw.scope === EScope.PLAYER).length;
  const counts = [
    [SCOPE_TITLES[EScope.GLOBAL], textdraws.length - players, SCOPE_LIMITS[EScope.GLOBAL]],
    [SCOPE_TITLES[EScope.PLAYER], players, SCOPE_LIMITS[EScope.PLAYER]],
  ] as const;

  /**
   * @description
   * Take what is typed as the name, or that nothing is being typed anymore
   *
   * @param text - What the field holds while it is typed in, or null once it is not
   */
  const edit = (text: TNullable<string>): void => {
    draftRef.current = text;
    setDraft(text);
  };

  /**
   * @description
   * Rename the document to what was typed, as one step
   */
  const commit = (): void => {
    const typed = draftRef.current;

    edit(null);

    if (typed !== null) {
      renameProject(typed);
    }
  };

  /**
   * @description
   * Leave the field with the document renamed on Enter, or with what was typed given up on Escape:
   * the key of a tool that is pressed next is not typed over the name
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isFieldEnter(event)) {
      event.preventDefault();
      commit();
      leaveField(event.currentTarget);
    }
    else if (event.key === "Escape") {
      event.preventDefault();
      edit(null);
      leaveField(event.currentTarget);
    }
  };

  /**
   * @description
   * Set one side of the target screen, and keep the other
   *
   * @param side - The side to set
   * @param from - The screen the side is counted from
   * @param value - How many pixels the side is to have
   */
  const resize = (side: keyof ISize, from: ISize, value: number): void => {
    useViewStore.getState().setScreen({ ...from, [side]: value });
  };

  return (
    <div className="flex flex-col">
      {isPrefab && <LoadedPart part={PREFAB_SETTINGS_PART} what={t("properties.theSettingsOfThePrefab")} props={{}} standIn={<PropertySection title={t("properties.settingsOfThisPrefab")}>{null}</PropertySection>} />}

      <PropertySection title={t("properties.documentProperties.screen")}>
        <PropertyRow label={t("properties.documentProperties.size")}>
          {(["width", "height"] as const).map(side => (
            <NumberField
              key={side}
              label={side === "width" ? "W" : "H"}
              title={side === "width" ? t("properties.documentProperties.width") : t("properties.documentProperties.height")}
              hint={t("properties.theResolutionTheGamesScreenIsLaid")}
              value={screen[side]}
              step={1}
              min={SCREEN_MIN[side]}
              max={SCREEN_MAX[side]}
              integer
              onSet={value => resize(side, screen, value)}
              onStep={delta => resize(side, screen, screen[side] + delta)}
              onScrubStart={() => {
                originRef.current = screen;
              }}
              onScrub={delta => resize(side, originRef.current, originRef.current[side] + delta)}
              onScrubEnd={(keep) => {
                if (!keep) {
                  useViewStore.getState().setScreen(originRef.current);
                }
              }}
            />
          ))}
        </PropertyRow>

        <PropertyRow label={t("properties.documentProperties.shape")}>
          <span className="text-xs tabular-nums">{getScreenShape(screen)}</span>
        </PropertyRow>

        <BackgroundProperty />
      </PropertySection>

      <LoadedPart part={PALETTE_SECTION_PART} what={t("properties.documentProperties.thePalettes")} props={{}} standIn={<PropertySection title={t("properties.documentProperties.palettes")}>{null}</PropertySection>} />

      <HudProperties />

      <PropertySection title={t("properties.documentProperties.canvas")}>
        <PropertyRow label={t("properties.documentProperties.grid")}>
          <Switch aria-label={t("properties.documentProperties.grid")} checked={options.grid} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.GRID)} />

          <NumberField
            label={t("properties.documentProperties.every")}
            title={t("properties.everyGridSize")}
            hint={t("properties.howFarApartTheLinesOfThe")}
            value={options.gridSize}
            step={1}
            min={GRID_SIZE_MIN}
            max={GRID_SIZE_MAX}
            integer
            onSet={value => useViewStore.getState().setGridSize(value)}
            onStep={delta => useViewStore.getState().setGridSize(options.gridSize + delta)}
            onScrubStart={() => {
              originRef.current = { width: options.gridSize, height: 0 };
            }}
            onScrub={delta => useViewStore.getState().setGridSize(originRef.current.width + delta)}
            onScrubEnd={(keep) => {
              if (!keep) {
                useViewStore.getState().setGridSize(originRef.current.width);
              }
            }}
          />
        </PropertyRow>

        <PropertyRow label={t("properties.documentProperties.rulers")}>
          <Switch aria-label={t("properties.documentProperties.rulers")} checked={options.rulers} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.RULERS)} />
        </PropertyRow>

        <PropertyRow label={t("properties.documentProperties.guides")}>
          <Switch aria-label={t("properties.documentProperties.guides")} checked={options.guides} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.GUIDES)} />
        </PropertyRow>

        <PropertyRow label={t("properties.documentProperties.snapping")}>
          <Switch aria-label={t("properties.documentProperties.snapping")} checked={options.snapping} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.SNAPPING)} />
        </PropertyRow>
      </PropertySection>

      <PropertySection title={t("properties.documentProperties.document")}>
        <PropertyRow label={t("properties.documentProperties.name")}>
          <Input
            aria-label={t("properties.documentProperties.name")}
            spellCheck={false}
            autoComplete="off"
            data-free-name=""
            data-settled={draft === null ? "" : undefined}
            value={draft ?? name}
            className="h-6 px-2 text-xs"
            onChange={(event: ChangeEvent<HTMLInputElement>) => edit(readTyped(event.target.value, name, (event.nativeEvent as Partial<InputEvent>).inputType))}
            onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
            onKeyDown={onKeyDown}
            onBlur={commit}
          />
        </PropertyRow>

        {counts.map(([title, count, limit]) => (
          <PropertyRow key={title} label={title}>
            <span className={cn("text-xs tabular-nums", count > limit && "text-destructive")}>{inOrder(`${count} / ${limit}`)}</span>
          </PropertyRow>
        ))}

        <PropertyRow label={t("properties.documentProperties.textureSlots")}>
          <span className={cn("text-xs tabular-nums", slotless.size > 0 && "text-destructive")}>
            {slotless.size > 0 ? t("properties.slotsMaxtexturesCountLeftOut", { slots, maxTextures: MAX_TEXTURES, count: slotless.size }) : inOrder(`${slots} / ${MAX_TEXTURES}`)}
          </span>
        </PropertyRow>

        <PropertyRow label={t("properties.documentProperties.models")}>
          <span className="flex-1 text-xs tabular-nums">{t("commandMenu.countCustom", { count: customs })}</span>
          <Button variant="outline" size="sm" aria-label={t("properties.manageCustomModels")} onClick={() => useDialogStore.getState().openCustoms()}>{t("properties.documentProperties.manage")}</Button>
        </PropertyRow>
      </PropertySection>
    </div>
  );
}

export default DocumentProperties;
