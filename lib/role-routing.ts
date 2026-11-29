export function protectedRouteRedirect(
  pathname: string,
  hasToken: boolean,
  role: string | null | undefined,
): string | null {
  const isSuperAdminRoute =
    pathname === "/superadmin" || pathname.startsWith("/superadmin/");
  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  if (!isSuperAdminRoute && !isDashboardRoute) return null;
  if (!hasToken) return "/login";

  if (isSuperAdminRoute) {
    return role === "SUPER_ADMIN" ? null : "/login";
  }

  if (role === "SUPER_ADMIN") return "/superadmin";
  if (role !== "DOCTOR" && role !== "RECEPTIONIST") return "/login";

  const isSettingsRoute =
    pathname === "/dashboard/settings" ||
    pathname.startsWith("/dashboard/settings/");
  if (isSettingsRoute && role !== "DOCTOR") return "/dashboard/queue";

  if (pathname === "/dashboard" && role === "RECEPTIONIST") {
    return "/dashboard/queue";
  }

  return null;
}
