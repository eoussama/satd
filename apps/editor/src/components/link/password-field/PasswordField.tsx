import type { JSX } from "react";

import type { IPasswordFieldProps } from "../../../core/types/props/password-field.props.type.ts";

import { t } from "@satd/language";
import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import FieldProblem from "../../generic/field-problem/FieldProblem.tsx";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The field a password is typed in. What is typed shows as dots until the button in it shows it. Every character is the one that was typed: nothing is made of it that is usually meant.
 *
 * @param props - The password field props
 * @returns The rendered field, under its name
 */
function PasswordField(props: IPasswordFieldProps): JSX.Element {
  const { problem, value, onChange } = props;
  const [isShown, setIsShown] = useState(false);
  const [fieldId, problemId] = [useId(), useId()];
  const says = isShown ? t("link.hideThePassword") : t("link.showThePassword");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-xs font-medium">{t("link.password")}</label>

      <div className="relative">
        <Input
          id={fieldId}
          type={isShown ? "text" : "password"}
          // No browser is to keep it, or to offer one it keeps: it is the password of a screen, and not one of this site.
          autoComplete="one-time-code"
          autoCapitalize="none"
          spellCheck={false}
          data-as-typed=""
          data-first-focus
          dir="auto"
          // The button stands where the lines of the editor end, whichever way the password itself runs.
          className="pr-8 rtl:pr-2 rtl:pl-8"
          value={value}
          aria-invalid={problem !== null || undefined}
          aria-describedby={problem === null ? undefined : problemId}
          onChange={event => onChange(event.target.value)}
        />

        <Tooltip>
          <TooltipTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={says} className="absolute inset-y-0 end-0.5 my-auto" onClick={() => setIsShown(!isShown)} />}>
            {isShown ? <EyeOff /> : <Eye />}
          </TooltipTrigger>
          <TooltipContent>{says}</TooltipContent>
        </Tooltip>

        {problem !== null && <FieldProblem id={problemId} message={problem} className="start-0 end-auto" />}
      </div>
    </div>
  );
}

export default PasswordField;
