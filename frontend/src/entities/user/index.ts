export { logout } from "./api/authApi";
export { canAccessDashboard, canAccessSection, canCreateBooks, canEditBook, getAccessibleSections, isBookOwner } from "./lib/permissions";
export type { DashboardSection } from "./lib/permissions";
export { getRoleLabel, isAdmin, isAuthor, isModerator, isSchool, isStudent } from "./lib/roles";
export type { UserData } from "./model/types";
export { useAuth } from "./model/useAuth";
