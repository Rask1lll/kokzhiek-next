"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import PasswordStrengthIndicator from "@/app/components/PasswordStrengthIndicator/PasswordStrengthIndicator";
import { Dialog } from "@/app/components/ui/Dialog";
import { buttonClass } from "@/app/components/ui/button";
import { FormAlert, PasswordField } from "@/app/components/ui/fields";

type ResetPasswordModalProps = {
  isOpen: boolean;
  userName: string;
  userEmail: string;
  onClose: () => void;
  onSubmit: (password: string, confirmPassword: string) => Promise<{ success: boolean; message?: string }>;
  translationNamespace?: "membersPage" | "adminUsersPage";
};

export default function ResetPasswordModal({
  isOpen,
  userName,
  userEmail,
  onClose,
  onSubmit,
  translationNamespace = "membersPage",
}: ResetPasswordModalProps) {
  const t = useTranslations(translationNamespace);
  const tCommon = useTranslations("common");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleClose = () => {
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    onClose();
  };

  const handleSubmit = async () => {
    if (newPassword.length < 8) {
      setError(t("passwordTooShort"));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t("passwordsDoNotMatch"));
      return;
    }

    setIsSubmitting(true);
    setError("");

    const result = await onSubmit(newPassword, confirmPassword);

    setIsSubmitting(false);

    if (result.success) {
      handleClose();
    } else {
      setError(result.message || t("resetPasswordError"));
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog
      onClose={handleClose}
      title={t("resetPasswordTitle")}
      subtitle={t("resetPasswordDescription", { name: userName || userEmail })}
      footer={
        <>
          <button type="button" onClick={handleClose} className={buttonClass("secondary")}>
            {tCommon("cancel")}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !newPassword || !confirmPassword}
            className={buttonClass()}
          >
            {isSubmitting ? tCommon("loading") : tCommon("save")}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <PasswordField
          label={t("newPassword")}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder={t("passwordPlaceholder")}
          autoComplete="new-password"
          below={<PasswordStrengthIndicator password={newPassword} />}
        />
        <PasswordField
          label={t("confirmPassword")}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder={t("confirmPasswordPlaceholder")}
          autoComplete="new-password"
        />
        <FormAlert>{error}</FormAlert>
      </div>
    </Dialog>
  );
}
