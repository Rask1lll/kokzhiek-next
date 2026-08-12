"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useSchoolMembers } from "@/app/hooks/useSchoolMembers";
import { useAuth } from "@/app/hooks/useAuth";
import { isSchool as checkIsSchool } from "@/app/libs/roles";
import { MemberRole, Member } from "@/app/types/member";
import ResetPasswordModal from "@/app/components/ResetPasswordModal/ResetPasswordModal";
import { Mountains, Tulip, Yurt } from "@/app/components/mosaic/tiles";
import { Avatar, Badge, EmptyState, PageHeader } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { DataTable, TableSkeleton, type TableColumn } from "@/app/components/ui/DataTable";
import { CompactSelect } from "@/app/components/ui/fields";
import { formatDate } from "@/app/libs/formatDate";
import { PiKey } from "react-icons/pi";

export default function MembersPage() {
  const t = useTranslations("membersPage");
  const locale = useLocale();
  const { user } = useAuth();
  const { members, isLoading, getMembers, resetPassword } = useSchoolMembers();
  const [roleFilter, setRoleFilter] = useState<MemberRole | "">("");
  const [showResetModal, setShowResetModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  const isSchool = checkIsSchool(user);

  useEffect(() => {
    getMembers({
      role: roleFilter || undefined,
    });
  }, [getMembers, roleFilter]);

  const handleResetPasswordClick = (member: Member) => {
    setSelectedMember(member);
    setShowResetModal(true);
  };

  const handleResetPasswordSubmit = async (password: string, confirmPassword: string) => {
    if (!selectedMember) return { success: false, message: "Member not selected" };

    const result = await resetPassword(selectedMember.id, {
      password,
      password_confirmation: confirmPassword,
    });

    return result;
  };

  const handleCloseModal = () => {
    setShowResetModal(false);
    setSelectedMember(null);
  };

  const columns: TableColumn<Member>[] = [
    {
      label: t("userColumn"),
      main: true,
      cell: (member) => (
        <span className="flex items-center gap-3">
          <Avatar id={member.id} />
          <span className="min-w-0 font-medium wrap-anywhere">{member.name || t("noName")}</span>
        </span>
      ),
    },
    { label: t("emailColumn"), cell: (member) => member.email },
    { label: t("dateColumn"), cell: (member) => formatDate(member.created_at, locale) },
  ];
  if (isSchool) {
    columns.splice(2, 0, {
      label: t("roleColumn"),
      cell: (member) => (
        <Badge tone={member.role.alias === "teacher" ? "ice" : "neutral"}>
          {t(member.role.alias === "teacher" ? "teacher" : "student")}
        </Badge>
      ),
    });
    columns.push({
      label: t("actionsColumn"),
      actions: true,
      cell: (member) => (
        <button type="button" onClick={() => handleResetPasswordClick(member)} className={buttonClass("ghost", "sm")}>
          <PiKey className="size-4" />
          {t("resetPassword")}
        </button>
      ),
    });
  }

  return (
    <div>
      <PageHeader title={t(isSchool ? "title" : "studentsTitle")}>
        {t(isSchool ? "schoolDescription" : "teacherDescription")}
      </PageHeader>

      {isSchool && (
        <CompactSelect
          aria-label={t("roleColumn")}
          className="mt-6"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as MemberRole | "")}
        >
          <option value="">{t("allRoles")}</option>
          <option value="teacher">{t("teachers")}</option>
          <option value="student">{t("students")}</option>
        </CompactSelect>
      )}

      <div className="mt-4">
        {isLoading ? (
          <TableSkeleton />
        ) : members.length === 0 ? (
          <EmptyState
            title={t("noMembers")}
            tiles={
              <>
                <Yurt x={0} y={0} />
                <Tulip x={1} y={0} />
                <Mountains x={2} y={0} />
              </>
            }
          />
        ) : (
          <DataTable rows={members} columns={columns} />
        )}
      </div>

      {/* Reset Password Modal - only for school_admin */}
      {isSchool && (
        <ResetPasswordModal
          isOpen={showResetModal && !!selectedMember}
          userName={selectedMember?.name || ""}
          userEmail={selectedMember?.email || ""}
          onClose={handleCloseModal}
          onSubmit={handleResetPasswordSubmit}
          translationNamespace="membersPage"
        />
      )}
    </div>
  );
}
