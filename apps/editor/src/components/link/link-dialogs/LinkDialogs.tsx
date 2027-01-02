import type { JSX } from "react";

import { t } from "@satd/language";
import { Link } from "lucide-react";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { unlockScreen } from "../../../core/link/open.helper.ts";
import { copyLockedLink } from "../../../core/link/share.helper.ts";
import { useLinkStore } from "../../../state/link.state.ts";
import PasswordDialog from "../password-dialog/PasswordDialog.tsx";



/**
 * @description
 * The two dialogs of a link with a password: the one that asks for the password it is to have and copies it, and the one that asks for the password of one that was opened.
 * The first says that nobody can get the password back, and the second says at once when another one was typed.
 *
 * @returns The rendered dialogs, or nothing while both are closed
 */
function LinkDialogs(): JSX.Element {
  const locked = useLinkStore(state => state.locked);

  return (
    <>
      <PasswordDialog dialog={EDialog.LOCK_LINK} title={t("link.copyLinkWithAPassword")} description={t("link.itOpensWithThePasswordOnly")} onSubmit={async (password, isAsked) => copyLockedLink(password, isAsked).then(() => null)}>
        <Link />
        {t("link.copyLink")}
      </PasswordDialog>

      <PasswordDialog dialog={EDialog.OPEN_LINK} title={t("link.thisScreenIsLocked")} description={t("link.whoeverSentItHasThePassword")} onSubmit={async (password, isAsked) => locked === null || await unlockScreen(locked, password, isAsked) ? null : t("link.thatIsNotThePassword")}>
        {t("common.open")}
      </PasswordDialog>
    </>
  );
}

export default LinkDialogs;
