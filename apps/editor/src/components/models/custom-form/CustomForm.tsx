import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, DragEvent, FormEvent, JSX } from "react";

import type { ICustomFormProps } from "../../../core/types/props/custom-form.props.type.ts";

import { CUSTOM_OBJECT_MODELS, CUSTOM_SKIN_MODELS } from "@satd/game";
import { joinParts, t } from "@satd/language";
import { FileCheck, FileUp } from "lucide-react";
import { useId, useRef, useState } from "react";
import { CUSTOM_ACCEPT } from "../../../core/consts/file.const.ts";
import { BASE_SHELVES, FIRST_BASES } from "../../../core/consts/shelf.const.ts";
import { addCustom } from "../../../core/custom/custom.helper.ts";
import { proposeNumber } from "../../../core/custom/entry.helper.ts";
import { NO_FILES, sortFiles } from "../../../core/custom/given.helper.ts";
import { formatBytes } from "../../../core/game/format.helper.ts";
import { isCustomSkinNumber } from "../../../core/model/number.helper.ts";
import { clampNumber } from "../../../core/properties/number.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import NumberField from "../../generic/number-field/NumberField.tsx";
import { Button } from "../../ui/button.tsx";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import ModelPicker from "../model-picker/ModelPicker.tsx";



/**
 * @description
 * What a custom model can be, as the two buttons that choose it tell it
 */
const KINDS = { skin: "skin", object: "object" } as const;

/**
 * @description
 * The form a custom model is given to the project with: whether it is a skin or an object, its number, the model it is based on,
 * and its two files, which are chosen or dropped together or one by one. What is wrong with a file or a number
 * is said in place, and nothing is taken in until all of it is right.
 * For a model the project knows already it asks for the files alone, with what else is known filled in.
 *
 * @param props - The custom form props
 * @returns The rendered form
 */
function CustomForm(props: ICustomFormProps): JSX.Element {
  const { entry, onDone } = props;
  const customs = useCustomStore(state => state.customs);
  const [isSkin, setIsSkin] = useState(() => entry !== null && isCustomSkinNumber(entry.model));
  const [model, setModel] = useState(() => entry?.model ?? proposeNumber(false, customs));
  const [base, setBase] = useState(entry?.base ?? FIRST_BASES.object);
  const [given, setGiven] = useState(NO_FILES);
  const [problems, setProblems] = useState<ReadonlyArray<string>>([]);
  const [isTaking, setIsTaking] = useState(false);
  const [isOver, setIsOver] = useState(false);
  const originRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [min, max] = isSkin ? CUSTOM_SKIN_MODELS : CUSTOM_OBJECT_MODELS;
  const isReplacing = entry === null && customs.some(custom => custom.model === model);

  /**
   * @description
   * Make the model a skin or an object, with a number of its kind and a base it can be made from
   *
   * @param pressed - The kinds that are pressed after the click, which is none when the pressed one is clicked
   */
  const onKind = (pressed: ReadonlyArray<string>): void => {
    const [kind] = pressed;

    if (kind !== undefined) {
      const skin = kind === KINDS.skin;

      setIsSkin(skin);
      setModel(proposeNumber(skin, customs));
      setBase(FIRST_BASES[skin ? KINDS.skin : KINDS.object]);
      setProblems([]);
    }
  };

  /**
   * @description
   * Take files the user chose or dropped, each for what its extension says it is
   *
   * @param files - The files
   */
  const take = (files: Iterable<File>): void => {
    const [next, refused] = sortFiles(given, files);

    setGiven(next);
    setProblems(refused === null ? [] : [refused]);
  };

  /**
   * @description
   * Take the files that are dropped on the form, and keep the window from taking them for a sprite library of the game
   *
   * @param event - The drop
   */
  const onDrop = (event: DragEvent): void => {
    event.preventDefault();
    setIsOver(false);
    take(event.dataTransfer.files);
  };

  /**
   * @description
   * Give the model to the project, or say what is wrong
   *
   * @param event - The form being sent
   */
  const onSubmit = (event: FormEvent): void => {
    const { shape, textures } = given;

    event.preventDefault();

    if (shape === null || textures === null) {
      return;
    }

    setIsTaking(true);
    void addCustom({ model, base }, shape, textures).then(([taken, wrong]) => {
      setIsTaking(false);
      setProblems(wrong);

      if (taken) {
        setGiven(NO_FILES);
        setModel(proposeNumber(isSkin, useCustomStore.getState().customs));

        if (wrong.length === 0) {
          onDone();
        }
      }
    });
  };

  /**
   * @description
   * Show one of the two files, or that it is still to be given
   *
   * @param title - What the file is
   * @param extension - Its extension
   * @param file - The file, or null while it was not given
   * @returns The rendered line
   */
  const slot = (title: string, extension: string, file: TNullable<File>): JSX.Element => (
    <span className="flex min-w-0 items-center gap-2">
      <FileCheck aria-hidden className={cn("size-3.5 shrink-0", file === null ? "text-muted-foreground opacity-40" : "text-foreground")} />
      <span className="shrink-0">{title}</span>
      <span className="truncate text-muted-foreground">{file === null ? extension : joinParts([file.name, formatBytes(file.size)])}</span>
    </span>
  );

  return (
    <form aria-labelledby={`${id}-title`} className="flex flex-col gap-3 text-xs" onSubmit={onSubmit}>
      <h3 id={`${id}-title`} className="text-xs font-semibold">{entry === null ? t("models.addAModel") : t("models.giveTheFilesOfModelModel", { model: entry.model })}</h3>

      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_5.5rem_minmax(0,1fr)] items-center gap-x-2 gap-y-2">
        <span className="text-muted-foreground">{t("models.customForm.kind")}</span>
        <ToggleGroup aria-label={t("models.customForm.kind")} className="w-full" disabled={entry !== null} value={[isSkin ? KINDS.skin : KINDS.object]} onValueChange={onKind}>
          <ToggleGroupItem value={KINDS.object}>{t("models.customForm.object")}</ToggleGroupItem>
          <ToggleGroupItem value={KINDS.skin}>{t("models.customForm.skin")}</ToggleGroupItem>
        </ToggleGroup>

        <span className="ps-2 text-muted-foreground">{t("models.customForm.number")}</span>
        {entry === null
          ? (
              <NumberField
                label="ID"
                title={t("models.customForm.number")}
                hint={isSkin ? t("models.theNewIdOfAddcharmodelFrom20001") : t("models.theNewIdOfAddsimplemodelFrom1000")}
                value={model}
                step={1}
                min={min}
                max={max}
                integer
                onSet={setModel}
                onStep={delta => setModel(clampNumber(model + delta, { min, max, integer: true }))}
                onScrubStart={() => {
                  originRef.current = model;
                }}
                onScrub={delta => setModel(clampNumber(originRef.current + delta, { min, max, integer: true }))}
                onScrubEnd={keep => keep || setModel(originRef.current)}
              />
            )
          : <span className="tabular-nums">{entry.model}</span>}

        <span className="text-muted-foreground">{t("models.customForm.basedOn")}</span>
        <ModelPicker title={isSkin ? t("models.pickTheSkinItIsBasedOn") : t("models.pickTheObjectItIsBasedOn")} value={base} shelves={BASE_SHELVES[isSkin ? KINDS.skin : KINDS.object]} onPick={setBase} />

        <span className="ps-2 text-muted-foreground">{t("models.customForm.baseNumber")}</span>
        <NumberField
          label="ID"
          title={t("models.customForm.baseNumber")}
          hint={t("models.theBaseIdTheScriptDeclaresThe")}
          value={base}
          step={1}
          min={0}
          max={19999}
          integer
          onSet={setBase}
          onStep={delta => setBase(clampNumber(base + delta, { min: 0, max: 19999, integer: true }))}
          onScrubStart={() => {
            originRef.current = base;
          }}
          onScrub={delta => setBase(clampNumber(originRef.current + delta, { min: 0, max: 19999, integer: true }))}
          onScrubEnd={keep => keep || setBase(originRef.current)}
        />
      </div>

      <div
        data-slot="custom-drop"
        data-over={isOver ? "" : undefined}
        className="flex items-center gap-3 rounded-md border border-dashed border-input bg-stage p-3 data-over:border-primary"
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={onDrop}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {slot(t("models.customForm.model"), ".dff", given.shape)}
          {slot(t("models.customForm.textures"), ".txd", given.textures)}
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={CUSTOM_ACCEPT}
          aria-label={t("models.theModelFileAndTheTextureDictionary")}
          className="sr-only"
          tabIndex={-1}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            take(event.target.files ?? []);
            // The same files can be chosen again after something was wrong with them.
            event.target.value = "";
          }}
        />

        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
          <FileUp className="size-3.5" />
          {t("models.customForm.chooseFiles")}
        </Button>
      </div>

      {problems.length > 0 && <div role="alert" className="flex flex-col gap-1 text-pretty text-destructive">{problems.map(problem => <p key={problem}>{problem}</p>)}</div>}
      {isReplacing && <p className="text-pretty text-warning">{t("models.theProjectHasAModelModelAlready", { model })}</p>}

      <div className="flex justify-end gap-2">
        {entry !== null && <Button variant="ghost" size="sm" onClick={onDone}>{t("models.customForm.cancel")}</Button>}
        <Button type="submit" size="sm" disabled={given.shape === null || given.textures === null || isTaking}>{entry === null ? t("models.customForm.addModel") : t("models.customForm.giveFiles")}</Button>
      </div>
    </form>
  );
}

export default CustomForm;
