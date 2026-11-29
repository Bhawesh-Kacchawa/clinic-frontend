import { NextResponse, type NextRequest } from "next/server";
import { parseAccountMetadata } from "@/lib/account-metadata";
import { protectedRouteRedirect } from "@/lib/role-routing";

export function middleware(request: NextRequest) {
  const account = parseAccountMetadata(
    request.cookies.get("account_metadata")?.value,
  );
  const destination = protectedRouteRedirect(
    request.nextUrl.pathname,
    Boolean(request.cookies.get("access_token")?.value),
    account?.role,
  );
  return destination
    ? NextResponse.redirect(new URL(destination, request.url))
    : NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/superadmin/:path*"],
};
