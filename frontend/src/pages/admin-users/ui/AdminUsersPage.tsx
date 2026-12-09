"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { PiKey, PiMagnifyingGlass, PiPencilSimple } from "react-icons/pi";
import { ResetPasswordModal } from "@/features/reset-password";
import { formatDate } from "@/shared/lib/date";
import { showError, useAlertStore } from "@/shared/lib/dialogs";
import { Avatar } from "@/shared/ui/avatar";
import { Badge, type Tone } from "@/shared/ui/badge";
import { buttonClass } from "@/shared/ui/button";
import { DataTable, type TableColumn, TableSkeleton } from "@/shared/ui/data-table";
import { Dialog } from "@/shared/ui/dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { CompactSelect, SelectField } from "@/shared/ui/fields";
import { Mountains, Tulip, Yurt } from "@/shared/ui/mosaic";
import { PageHeader } from "@/shared/ui/page-header";
import { type AdminUser, getAdminRoles, getAdminUsers, resetUserPassword, type Role, updateUserRole } from "../api/adminUsersApi";

const ROLE_TONE: Record<string, Tone> = {
  admin: "red",
  school_admin: "sun",
  author: "mint",
  teacher: "ice",
  student: "neutral",
};

export function AdminUsersPage() {
  const t = useTranslations("adminUsersPage");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const showAlert = useAlertStore((state) => state.showAlert);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<number | null>(null);
  const [editRoleId, setEditRoleId] = useState<number | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  
  // Reset password state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetUser, setResetUser] = useState<AdminUser | null>(null);

  // Загрузка ролей
  useEffect(() => {
    getAdminRoles().then((result) => {
      if (result.success) setRoles(result.data);
    });
  }, []);

  // Пока грузится новый поиск, на экране заглушка, а ответ на старый отбрасываем
  const query = `${searchQuery}|${roleFilter}`;
  const loading = loadedQuery !== query;
  useEffect(() => {
    let isStale = false;
    getAdminUsers({ search: searchQuery || undefined, role_id: roleFilter || undefined }).then((result) => {
      if (isStale) return;
      setUsers(result.success ? result.data : []);
      setLoadedQuery(query);
    });
    return () => {
      isStale = true;
    };
  }, [searchQuery, roleFilter, query]);

  const openUserModal = (user: AdminUser) => {
    setSelectedUser(user);
    setEditRoleId(user.role.id);
  };

  const closeUserModal = () => {
    setSelectedUser(null);
    setEditRoleId(null);
  };

  // Reset password handlers
  const openResetModal = (user: AdminUser) => {
    setResetUser(user);
    setShowResetModal(true);
  };

  const closeResetModal = () => {
    setShowResetModal(false);
    setResetUser(null);
  };

  const handleResetPassword = async (password: string, confirmPassword: string) => {
    if (!resetUser) return { success: false, message: "User not selected" };

    const result = await resetUserPassword(resetUser.id, {
      password,
      password_confirmation: confirmPassword,
    });

    if (result.success) {
      showAlert(t("resetPasswordSuccess"), "success", 3000);
    }

    return result;
  };

  const handleModalUpdateRole = async () => {
    if (!selectedUser || !editRoleId) return;

    setSavingId(selectedUser.id);
    const result = await updateUserRole(selectedUser.id, editRoleId);
    setSavingId(null);

    if (result.success) {
      const newRole = roles.find((r) => r.id === editRoleId);
      if (newRole) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === selectedUser.id ? { ...u, role: newRole } : u
          )
        );
      }
      closeUserModal();
      showAlert(t("roleUpdated"), "success", 3000);
    } else {
      showError(result.message);
    }
  };

  const columns: TableColumn<AdminUser>[] = [
    {
      label: t("userColumn"),
      main: true,
      cell: (user) => (
        <span className="flex items-center gap-3">
          <Avatar id={user.id} />
          <span className="min-w-0 font-medium wrap-anywhere">{user.name || user.email}</span>
        </span>
      ),
    },
    { label: t("emailColumn"), cell: (user) => user.email },
    { label: t("roleColumn"), cell: (user) => <Badge tone={ROLE_TONE[user.role.alias]}>{user.role.name}</Badge> },
    { label: t("dateColumn"), cell: (user) => formatDate(user.created_at, locale) },
    {
      label: t("actionsColumn"),
      actions: true,
      cell: (user) => (
        <>
          <button
            type="button"
            onClick={() => openUserModal(user)}
            title={t("changeRole")}
            aria-label={`${t("changeRole")}: ${user.name || user.email}`}
            className={buttonClass("ghost", "icon")}
          >
            <PiPencilSimple />
          </button>
          <button
            type="button"
            onClick={() => openResetModal(user)}
            title={t("resetPassword")}
            aria-label={`${t("resetPassword")}: ${user.name || user.email}`}
            className={buttonClass("ghost", "icon")}
          >
            <PiKey />
          </button>
        </>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title={t("title")} />

      <form
        className="mb-4 mt-6 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearchQuery(search);
        }}
      >
        <div className="relative min-w-52 flex-1 sm:max-w-sm">
          <PiMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="h-10 w-full rounded-[10px] border border-slate-300 bg-white pl-10 pr-3 text-[15px] outline-none placeholder:text-slate-500 hover:border-slate-400 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
          />
        </div>
        <button type="submit" className={buttonClass("secondary", "sm", "!h-10")}>
          {t("searchButton")}
        </button>
        <CompactSelect
          aria-label={t("roleColumn")}
          value={roleFilter ?? ""}
          onChange={(e) => setRoleFilter(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">{t("allRoles")}</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </CompactSelect>
      </form>

      {loading ? (
        <TableSkeleton />
      ) : users.length === 0 ? (
        <EmptyState
          title={t("noUsers")}
          tiles={
            <>
              <Yurt x={0} y={0} />
              <Tulip x={1} y={0} />
              <Mountains x={2} y={0} />
            </>
          }
        />
      ) : (
        <DataTable rows={users} columns={columns} />
      )}

      {selectedUser && (
        <Dialog
          onClose={closeUserModal}
          title={t("changeRole")}
          footer={
            <>
              <button type="button" onClick={closeUserModal} className={buttonClass("secondary")}>
                {tCommon("cancel")}
              </button>
              <button
                type="button"
                onClick={handleModalUpdateRole}
                disabled={savingId === selectedUser.id || editRoleId === selectedUser.role.id}
                className={buttonClass()}
              >
                {tCommon(savingId === selectedUser.id ? "saving" : "save")}
              </button>
            </>
          }
        >
          <div className="mb-5 flex items-center gap-3">
            <Avatar id={selectedUser.id} className="size-12" />
            <div className="min-w-0">
              <p className="font-semibold wrap-anywhere">{selectedUser.name || selectedUser.email}</p>
              <p className="text-sm text-slate-600 wrap-anywhere">{selectedUser.email}</p>
            </div>
          </div>
          <SelectField label={t("roleColumn")} value={editRoleId ?? ""} onChange={(e) => setEditRoleId(Number(e.target.value))}>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </SelectField>
        </Dialog>
      )}

      {/* Модальное окно сброса пароля */}
      <ResetPasswordModal
        isOpen={showResetModal && !!resetUser}
        userName={resetUser?.name || ""}
        userEmail={resetUser?.email || ""}
        onClose={closeResetModal}
        onSubmit={handleResetPassword}
        translationNamespace="adminUsersPage"
      />
    </div>
  );
}
