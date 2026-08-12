"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useActivationKeys } from "@/app/hooks/useActivationKeys";
import {
  ActivationKey,
  RoleType,
  ActivationKeyStatus,
  CreateActivationKeyPayload,
} from "@/app/types/activationKey";
import { QoshqarMuiz, Shanyrak, Tumar } from "@/app/components/mosaic/tiles";
import { Dialog } from "@/app/components/ui/Dialog";
import { Avatar, Badge, EmptyState, PageHeader } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { DataTable, TableSkeleton } from "@/app/components/ui/DataTable";
import { CompactSelect, FormAlert, TextField } from "@/app/components/ui/fields";
import { confirmDelete, showError } from "@/app/libs/dialogs";
import { formatDate } from "@/app/libs/formatDate";
import { PiCheck, PiCopy, PiPlus, PiTrash, PiX } from "react-icons/pi";

export default function KeysPage() {
  const t = useTranslations("keysPage");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const { keys, isLoading, getKeys, createKey, deleteKey } =
    useActivationKeys();
  const [roleFilter, setRoleFilter] = useState<RoleType | "">("");
  const [statusFilter, setStatusFilter] = useState<ActivationKeyStatus | "">(
    ""
  );
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createdKeys, setCreatedKeys] = useState<ActivationKey[]>([]);

  useEffect(() => {
    getKeys({
      role_type: roleFilter || undefined,
      status: statusFilter || undefined,
    });
  }, [getKeys, roleFilter, statusFilter]);

  const handleCopy = async (key: string, id: number) => {
    await navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: number) => {
    if (!(await confirmDelete(t("deleteConfirm")))) return;

    setDeletingId(id);
    const result = await deleteKey(id);
    if (!result.success) {
      showError(result.message);
    }
    setDeletingId(null);
  };

  const getKeyStatus = (key: ActivationKey): ActivationKeyStatus => {
    if (key.is_used) return "used";
    if (key.expires_at && new Date(key.expires_at) < new Date())
      return "expired";
    return "active";
  };

  const statusTone = { active: "mint", used: "neutral", expired: "red" } as const;

  const handleKeysCreated = (newKeys: ActivationKey[]) => {
    setCreatedKeys((prev) => [...newKeys, ...prev]);
  };

  const copyButton = (key: ActivationKey) => (
    <button
      type="button"
      onClick={() => handleCopy(key.key, key.id)}
      title={t("copy")}
      aria-label={`${t("copy")}: ${key.key}`}
      className={buttonClass("ghost", "icon", copiedId === key.id ? "!text-leaf" : "")}
    >
      {copiedId === key.id ? <PiCheck /> : <PiCopy />}
    </button>
  );

  const createButton = (
    <button type="button" onClick={() => setShowCreateModal(true)} className={buttonClass()}>
      <PiPlus className="size-5" />
      {t("createKey")}
    </button>
  );

  const isFiltered = Boolean(roleFilter || statusFilter);

  return (
    <div>
      <PageHeader title={t("title")} action={createButton}>
        {t("description")}
      </PageHeader>

      {createdKeys.length > 0 && (
        <section className="mt-6 rounded-2xl bg-mint/40 p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">
              {t("createdKeys")} ({createdKeys.length})
            </h2>
            <button
              type="button"
              onClick={() => setCreatedKeys([])}
              aria-label={tCommon("close")}
              className={buttonClass("ghost", "icon")}
            >
              <PiX />
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {createdKeys.map((key) => (
              <li key={key.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-white py-2 pl-4 pr-2">
                <code className="min-w-0 flex-1 font-mono text-base font-semibold wrap-anywhere">{key.key}</code>
                <Badge tone="ice">{t(key.role_type)}</Badge>
                <button type="button" onClick={() => handleCopy(key.key, key.id)} className={buttonClass("secondary", "sm")}>
                  {copiedId === key.id ? <PiCheck className="size-4" /> : <PiCopy className="size-4" />}
                  {t(copiedId === key.id ? "copied" : "copy")}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-4 mt-6 flex flex-wrap gap-2">
        <CompactSelect
          aria-label={t("typeColumn")}
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as RoleType | "")}
        >
          <option value="">{t("allRoles")}</option>
          <option value="teacher">{t("teacher")}</option>
          <option value="student">{t("student")}</option>
        </CompactSelect>
        <CompactSelect
          aria-label={t("statusColumn")}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ActivationKeyStatus | "")}
        >
          <option value="">{t("allStatuses")}</option>
          <option value="active">{t("activeKeys")}</option>
          <option value="used">{t("usedKeys")}</option>
          <option value="expired">{t("expiredKeys")}</option>
        </CompactSelect>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : keys.length === 0 ? (
        <EmptyState
          title={isFiltered ? tCommon("noResults") : t("noKeys")}
          tiles={
            <>
              <Tumar x={0} y={0} />
              <QoshqarMuiz x={1} y={0} />
              <Shanyrak x={2} y={0} />
            </>
          }
        >
          {!isFiltered && createButton}
        </EmptyState>
      ) : (
        <DataTable
          rows={keys}
          columns={[
            {
              label: t("keyColumn"),
              main: true,
              cell: (key) => (
                <span className="flex items-center gap-1">
                  <code className="font-mono text-[15px] font-semibold wrap-anywhere">{key.key}</code>
                  {copyButton(key)}
                </span>
              ),
            },
            { label: t("typeColumn"), cell: (key) => t(key.role_type) },
            {
              label: t("statusColumn"),
              cell: (key) => <Badge tone={statusTone[getKeyStatus(key)]}>{t(getKeyStatus(key))}</Badge>,
            },
            {
              label: t("usedByColumn"),
              cell: (key) =>
                key.is_used && key.user ? (
                  <span className="flex items-center gap-2.5 text-left">
                    <Avatar id={key.user.id} />
                    <span className="min-w-0">
                      <span className="block font-medium">{key.user.name || key.user.email}</span>
                      {key.used_at && (
                        <span className="block text-[13px] text-slate-600">{formatDate(key.used_at, locale, true)}</span>
                      )}
                    </span>
                  </span>
                ) : (
                  <span className="text-slate-500">–</span>
                ),
            },
            {
              label: t("expiresColumn"),
              cell: (key) => (key.expires_at ? formatDate(key.expires_at, locale) : t("unlimited")),
            },
            {
              label: t("actionsColumn"),
              actions: true,
              cell: (key) =>
                !key.is_used && (
                  <button
                    type="button"
                    onClick={() => handleDelete(key.id)}
                    disabled={deletingId === key.id}
                    title={tCommon("delete")}
                    aria-label={`${tCommon("delete")}: ${key.key}`}
                    className={buttonClass("dangerGhost", "icon")}
                  >
                    <PiTrash />
                  </button>
                ),
            },
          ]}
        />
      )}

      {showCreateModal && (
        <CreateKeyModal onClose={() => setShowCreateModal(false)} onCreated={handleKeysCreated} createKey={createKey} />
      )}
    </div>
  );
}

type CreateKeyModalProps = {
  onClose: () => void;
  onCreated: (keys: ActivationKey[]) => void;
  createKey: (
    payload: CreateActivationKeyPayload
  ) => Promise<
    | { success: true; data: ActivationKey[] }
    | { success: false; errors: Record<string, string[]>; message: string }
  >;
};

function CreateKeyModal({
  onClose,
  onCreated,
  createKey,
}: CreateKeyModalProps) {
  const t = useTranslations("keysPage");
  const [roleType, setRoleType] = useState<RoleType>("student");
  const [expiresAt, setExpiresAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async () => {
    setLoading(true);
    setError("");

    const payload: CreateActivationKeyPayload = {
      role_type: roleType,
    };
    if (expiresAt) {
      payload.expires_at = expiresAt;
    }

    const result = await createKey(payload);

    if (result.success) {
      onCreated(result.data);
      onClose();
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  return (
    <Dialog
      onClose={onClose}
      title={t("createModal.title")}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonClass("secondary")}>
            {t("createModal.cancel")}
          </button>
          <button type="button" onClick={handleCreate} disabled={loading} className={buttonClass()}>
            {t(loading ? "createModal.creating" : "createModal.create")}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <FormAlert>{error}</FormAlert>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-800">{t("createModal.roleType")}</legend>
          <div className="grid grid-cols-2 gap-3">
            {(["student", "teacher"] as RoleType[]).map((role) => (
              <label
                key={role}
                className="flex h-12 cursor-pointer items-center justify-center rounded-[10px] border border-slate-300 font-semibold text-slate-700 transition-colors hover:border-slate-400 has-checked:border-blue-700 has-checked:bg-ice has-checked:text-blue-800 has-focus-visible:ring-3 has-focus-visible:ring-blue-700/30"
              >
                <input
                  type="radio"
                  name="role"
                  className="sr-only"
                  checked={roleType === role}
                  onChange={() => setRoleType(role)}
                />
                {t(role)}
              </label>
            ))}
          </div>
        </fieldset>
        <TextField
          type="date"
          label={`${t("createModal.expiresAt")} (${t("createModal.optional")})`}
          hint={t("createModal.unlimitedHint")}
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          min={new Date().toISOString().split("T")[0]}
        />
      </div>
    </Dialog>
  );
}
