import type { TNullable } from "@eoussama/core";
import type { FormEvent, JSX } from "react";

import type { IPasswordDialogProps } from "../../../core/types/props/password-dialog.props.type.ts";

import { t } from "@satd/language";
import { useRef, useState } from "react";
import { findLastFocus } from "../../../core/command-menu/field.helper.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { Button } from "../../ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../ui/dialog.tsx";
import PasswordField from "../password-field/PasswordField.tsx";



/**
 * @description
 * A dialog that asks for a password and goes on with it, on Enter as well. What was typed is gone as it closes: nothing keeps it.
 *
 * @param props - The password dialog props
 * @returns The rendered dialog, or nothing while it is closed
 */
function PasswordDialog(props: IPasswordDialogProps): JSX.Element {
  const { children, description, dialog, title, onSubmit } = props;
  const isOpen = useDialogStore(state => state.dialog === dialog);
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<TNullable<string>>(null);
  const [isBusy, setIsBusy] = useState(false);
  const roundRef = useRef(0);
  const close = (): void => useDialogStore.getState().closeDialog();

  /**
   * @description
   * Forget what was typed once the dialog is gone, and what comes of it
   *
   * @param isShown - Whether it shows
   */
  const forget = (isShown: boolean): void => {
    if (!isShown) {
      roundRef.current++;
      setPassword("");
      setProblem(null);
      setIsBusy(false);
    }
  };

  /**
   * @description
   * Go on with what was typed, and say what is wrong with it
   *
   * @param event - The form being sent
   */
  const submit = (event: FormEvent): void => {
    event.preventDefault();

    if (isBusy || password === "") {
      return;
    }

    const round = roundRef.current;
    const isAsked = (): boolean => roundRef.current === round && useDialogStore.getState().dialog === dialog;

    setIsBusy(true);
    void onSubmit(password, isAsked).then(said => isAsked() && setProblem(said)).finally(() => roundRef.current === round && setIsBusy(false));
  };

  return (
    <Dialog open={isOpen} onOpenChange={next => !next && close()} onOpenChangeComplete={forget}>
      <DialogContent initialFocus={findFirstFocus} finalFocus={findLastFocus}>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <DialogHeader className="pe-8">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="text-pretty">{description}</DialogDescription>
          </DialogHeader>

          <PasswordField
            value={password}
            problem={problem}
            onChange={(value) => {
              setPassword(value);
              setProblem(null);
            }}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>{t("common.cancel")}</Button>
            <Button type="submit" disabled={password === "" || isBusy} focusableWhenDisabled>{children}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default PasswordDialog;
