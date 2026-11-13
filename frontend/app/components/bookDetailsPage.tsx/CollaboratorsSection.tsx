"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Collaborator } from "@/app/types/book";
import {
  handleGetCollaborators,
  handleAddCollaborator,
  handleRemoveCollaborator,
} from "@/app/services/book/collaboratorsApi";
import { PiUserPlus, PiX } from "react-icons/pi";
import { Avatar } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { Dialog } from "@/app/components/ui/Dialog";
import { FormAlert, TextField } from "@/app/components/ui/fields";

type CollaboratorsSectionProps = {
  bookId: number;
  isOwner: boolean;
};

export default function CollaboratorsSection({
  bookId,
  isOwner,
}: CollaboratorsSectionProps) {
  const t = useTranslations("collaborators");
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [email, setEmail] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCollaborators = useCallback(async () => {
    const result = await handleGetCollaborators(bookId);
    if (result.success) {
      setCollaborators(result.data);
    }
  }, [bookId]);

  useEffect(() => {
    fetchCollaborators();
  }, [fetchCollaborators]);

  const handleAdd = async () => {
    if (!email.trim()) return;
    setIsAdding(true);
    setError(null);

    const result = await handleAddCollaborator(bookId, email.trim());
    setIsAdding(false);

    if (result.success) {
      setEmail("");
      await fetchCollaborators();
    } else {
      setError(result.message);
    }
  };

  const handleRemove = async (userId: number) => {
    const result = await handleRemoveCollaborator(bookId, userId);
    if (result.success) {
      setCollaborators((prev) => prev.filter((c) => c.id !== userId));
    }
  };

  if (!isOwner) return null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {collaborators.map((c) => (
          <span key={c.id} title={c.email} className="flex items-center gap-2 text-sm font-medium">
            <Avatar id={c.id} className="size-7 !rounded-lg" />
            {c.name}
          </span>
        ))}
        <button type="button" onClick={() => setShowModal(true)} className={buttonClass("ghost", "sm", "-ml-1 !px-2.5")}>
          <PiUserPlus className="size-5" />
          {t(collaborators.length > 0 ? "manage" : "addFirst")}
        </button>
      </div>

      {showModal && (
        <Dialog onClose={() => setShowModal(false)} title={t("title")}>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleAdd();
            }}
          >
            <div className="min-w-0 flex-1">
              <TextField
                label={t("emailPlaceholder")}
                type="email"
                value={email}
                placeholder="name@example.com"
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
              />
            </div>
            <button type="submit" disabled={isAdding || !email.trim()} className={buttonClass("primary", "lg", "!px-5")}>
              {t("add")}
            </button>
          </form>
          {error && (
            <div className="mt-4">
              <FormAlert>{error}</FormAlert>
            </div>
          )}

          {collaborators.length > 0 ? (
            <ul className="mt-6 divide-y divide-slate-200 border-t border-slate-200">
              {collaborators.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-3">
                  <Avatar id={c.id} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{c.name}</span>
                    <span className="block truncate text-sm text-slate-600">{c.email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(c.id)}
                    title={t("remove", { name: c.name })}
                    aria-label={t("remove", { name: c.name })}
                    className={buttonClass("dangerGhost", "icon")}
                  >
                    <PiX />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-slate-600">{t("empty")}</p>
          )}
        </Dialog>
      )}
    </>
  );
}
